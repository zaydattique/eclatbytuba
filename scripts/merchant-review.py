#!/usr/bin/env python3
"""Root-only owner catalogue review. Export, validate, then explicitly apply verified metadata.
Never infers authenticity, brand, condition, photo accuracy, or identifier absence.
"""
import argparse
import fcntl
import json
import os
import re
import subprocess
import tempfile
import urllib.parse
from pathlib import Path

BASE = "https://eclatbytuba.store"
SNAPSHOT = """jsonb_build_object('id',p.id,'slug',p.slug,'name',p.name,
'images',p.images,'barcode',p.barcode,'metadata',p.metadata,
'variants',coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,
'image',v."imageUrl",'active',v."isActive",'sku',v.sku) ORDER BY v.id)
FROM product_variants v WHERE v."productId"=p.id),'[]'::jsonb))"""
PREMIUM = {"rhode-lip-tint","4-rhode-lip-peptide","kiko-3d-hydra-lipgloss",
           "3-givenchy-rouge-grain-lipstick-set","givenchy-matte-lipstick-nude"}


def psql(sql):
    return subprocess.check_output(["runuser","-u","postgres","--","psql",
        "-XqAt","-v","ON_ERROR_STOP=1","-d","eclatbytuba"], input=sql, text=True)


def photo(value):
    if not isinstance(value,str) or not value or len(value)>1000:
        return False
    try:
        u=urllib.parse.urlsplit(urllib.parse.urljoin(BASE,value))
        if u.scheme!="https" or u.fragment or u.username or u.password:
            return False
        if u.netloc=="eclatbytuba.store":
            return not u.query and bool(re.fullmatch(r"/media/(catalog|uploads)/[a-zA-Z0-9._-]+\.(jpe?g|png|webp)",u.path,re.I))
        return (u.netloc=="cdn.shopify.com" and
            bool(re.fullmatch(r"/s/files/1/0765/0679/1981/files/[^/]+\.(jpe?g|png|webp)",u.path,re.I))
            and (not u.query or bool(re.fullmatch(r"v=\d+",u.query))))
    except ValueError:
        return False


def gtin(value):
    return (isinstance(value,str) and len(value) in (8,12,13,14) and
            value.isascii() and value.isdigit() and int(value)>0 and
            (10-sum(int(d)*(3 if i%2==0 else 1)
                for i,d in enumerate(reversed(value[:-1])))%10)%10==int(value[-1]))


def options(p):
    if p["variants"]:
        return {v["id"]:v["image"] for v in p["variants"] if v["active"]}
    return {p["id"]:(p["images"] or [None])[0]}


def export_rows():
    data=json.loads(psql("BEGIN READ ONLY; SELECT coalesce(jsonb_agg("+SNAPSHOT+
        " ORDER BY p.slug),'[]'::jsonb) FROM products p WHERE p.\"isActive\"; COMMIT;"))
    data.sort(key=lambda p:(0 if p["slug"] in PREMIUM else 1,p["slug"]))
    return [{"snapshot":p,"review":{"approved":False,
             "brand":(p["metadata"] or {}).get("brand",""),
             "new_condition":False,"identity_and_photos_verified":False,
             "evidence":"","offers":{oid:{"gtin":"","mpn":"","no_identifiers":False}
             for oid in options(p)}}} for p in data]


def validated(rows):
    if not isinstance(rows,list):
        raise ValueError("Expected a list of exported product records.")
    changes=[]
    seen=set()
    for row in rows:
        p,r=row["snapshot"],row["review"]
        if p["id"] in seen:
            raise ValueError("Duplicate product ID")
        seen.add(p["id"])
        if r["approved"] is not True:
            continue
        def require(ok,message):
            if not ok:
                raise ValueError(p["slug"]+": "+message)
        require(r["new_condition"] is True and r["identity_and_photos_verified"] is True,
                "new condition, identity, photo accuracy and usage rights must be confirmed")
        require(isinstance(r["evidence"],str) and bool(r["evidence"].strip()) and
                len(r["evidence"])<=1000,"record packaging or supplier evidence")
        brand=r["brand"]
        require(isinstance(brand,str) and 0<len(brand.strip())<=100 and
                not re.search(r"[<>]",brand),"verified brand required by current feed")
        active=options(p)
        require(bool(active) and photo((p["images"] or [None])[0]) and
                all(photo(img) for img in active.values()),"permitted parent and offer photos required")
        require(isinstance(r["offers"],dict) and set(r["offers"])==set(active),
                "all current active offers must be reviewed")
        identities={}
        for oid,identity in r["offers"].items():
            g,m,n=identity["gtin"],identity["mpn"],identity["no_identifiers"]
            require(isinstance(g,str) and isinstance(m,str) and isinstance(n,bool),
                    "identifier fields must be strings/boolean")
            g,m=g.strip(),m.strip()
            require(not g or gtin(g),"invalid GTIN for "+oid)
            require(len(m)<=70 and not re.search(r"[<>]",m),"invalid MPN for "+oid)
            require((bool(g or m) and not n) or (n and not g and not m),
                    "enter verified identifiers or confirm genuine absence for "+oid)
            identities[oid]={"gtin":g,"mpn":m,"noIdentifiers":n}
        meta=p["metadata"] or {}
        require(isinstance(meta,dict),"unexpected metadata shape")
        old_merchant=meta.get("merchant") or {}
        require(isinstance(old_merchant,dict),"unexpected merchant metadata")
        merchant={**old_merchant,"approved":True,"condition":"new"}
        if p["variants"]:
            merchant.update({"gtin":"","mpn":"","noIdentifiers":False,"variants":identities})
        else:
            merchant.update({**identities[p["id"]],"variants":{}})
        updated={**meta,"brand":brand.strip(),"discoveryApproved":True,"merchant":merchant}
        changes.append({"snapshot":p,"metadata":updated,"evidence":r["evidence"].strip()})
    return changes


def literal(obj):
    return "convert_from(decode('"+json.dumps(obj,ensure_ascii=True).encode().hex()+"','hex'),'UTF8')::jsonb"


def apply(changes):
    # Exact identity/photo/variant/metadata comparison under locks; stock, price and orders untouched.
    # Persist original reviewed snapshots privately before any write.
    backup_dir=Path("/var/backups/eclatbytuba")
    fd,backup=tempfile.mkstemp(prefix="merchant-review-",suffix=".json",dir=backup_dir)
    with os.fdopen(fd,"w") as f:
        json.dump(changes,f,ensure_ascii=False,indent=2)
        f.flush()
        os.fsync(f.fileno())
    payload=literal(changes)
    sql="""BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
CREATE TEMP TABLE reviewed ON COMMIT DROP AS SELECT value AS row FROM jsonb_array_elements("""+payload+""");
SELECT p.id FROM products p JOIN reviewed r ON p.id=r.row->'snapshot'->>'id' ORDER BY p.id FOR UPDATE OF p;
SELECT v.id FROM product_variants v JOIN reviewed r ON v."productId"=r.row->'snapshot'->>'id' ORDER BY v.id FOR UPDATE OF v;
DO $check$
BEGIN
 IF EXISTS(SELECT 1 FROM reviewed r LEFT JOIN products p ON p.id=r.row->'snapshot'->>'id'
  WHERE p.id IS NULL OR NOT p."isActive" OR ("""+SNAPSHOT+""") IS DISTINCT FROM r.row->'snapshot')
 THEN RAISE EXCEPTION 'Catalogue changed after export; regenerate and review again'; END IF;
END $check$;
UPDATE products p SET metadata=r.row->'metadata',"updatedAt"=now()
FROM reviewed r WHERE p.id=r.row->'snapshot'->>'id';
INSERT INTO admin_audit(id,actor,action,target,detail)
SELECT 'merchant-'||md5(random()::text||clock_timestamp()::text||r.row->'snapshot'->>'id'),
'owner-cli','MERCHANT_REVIEW',r.row->'snapshot'->>'id',
jsonb_build_object('evidence',r.row->>'evidence','method','explicit owner manifest')
FROM reviewed r;
COMMIT;
"""
    print(psql(sql))
    print("Applied",len(changes),"verified products. Private backup:",backup)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=["export","validate","apply"])
    parser.add_argument("manifest",type=Path)
    parser.add_argument("--confirm-reviewed",action="store_true")
    args=parser.parse_args()
    os.umask(0o077)
    if args.mode=="export":
        if os.geteuid()!=0:
            parser.error("Export must be run by the VPS owner as root.")
        with args.manifest.open("x") as f:
            rows=export_rows()
            json.dump(rows,f,ensure_ascii=False,indent=2)
        print("Exported",len(rows),"products and",sum(len(options(r["snapshot"])) for r in rows),"offers.")
        print("Review only the editable review section; do not modify snapshots. No database writes.")
        return
    changes=validated(json.loads(args.manifest.read_text()))
    print("Explicitly reviewed products:",len(changes))
    if not changes:
        raise SystemExit("No products explicitly approved; no changes made.")
    if args.mode=="validate":
        print("Manifest validation passed; database not changed. Current snapshot checked on apply.")
        return
    if os.geteuid()!=0 or not args.confirm_reviewed:
        parser.error("Apply requires root and --confirm-reviewed.")
    with open("/run/lock/eclat-vps-build.lock","a") as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        apply(changes)


if __name__=="__main__":
    main()
