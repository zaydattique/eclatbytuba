#!/usr/bin/env python3
"""Owner-operated, read-only catalogue coverage and Merchant gate audit."""
import argparse,collections,json,re,subprocess,urllib.request,urllib.error,urllib.parse,xml.etree.ElementTree as ET
from html.parser import HTMLParser
BASE="https://eclatbytuba.store"
PREMIUM={"rhode-lip-tint","4-rhode-lip-peptide","kiko-3d-hydra-lipgloss","3-givenchy-rouge-grain-lipstick-set","givenchy-matte-lipstick-nude"}
def load():
    sql="""SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) FROM (
      SELECT p.id,p.slug,p.name,p.images,p.metadata,p.price,p.inventory,p."trackInventory",
        c.slug AS category,coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'active',v."isActive",'image',v."imageUrl",'price',v.price,'inventory',v.inventory)) FROM product_variants v WHERE v."productId"=p.id),'[]'::jsonb) AS variants
      FROM products p LEFT JOIN categories c ON c.id=p."categoryId" WHERE p."isActive"
    ) p"""
    return json.loads(subprocess.check_output(["runuser","-u","postgres","--","psql","-XqAt","-v","ON_ERROR_STOP=1","-d","eclatbytuba","-c","BEGIN READ ONLY; "+sql+"; COMMIT;"],text=True).strip())
def fetch(path):
    with urllib.request.urlopen(BASE+path,timeout=30) as r:return r.read(8*1024*1024)
def record(v):return v if isinstance(v,dict) else {}
def photo(v):
    if not isinstance(v,str):return False
    import re
    u=urllib.parse.urlsplit(urllib.parse.urljoin(BASE,v))
    if u.scheme!="https" or u.fragment or u.username or u.password:return False
    if u.netloc=="eclatbytuba.store":
        return not u.query and bool(re.fullmatch(r"/media/(catalog|uploads)/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)",u.path,re.I))
    return u.netloc=="cdn.shopify.com" and bool(re.fullmatch(r"/s/files/1/0765/0679/1981/files/[^/]+\.(jpg|jpeg|png|webp)",u.path,re.I)) and (not u.query or bool(re.fullmatch(r"v=\d+",u.query)))
def gtin(v):
    return isinstance(v,str) and len(v) in (8,12,13,14) and v.isascii() and v.isdigit() and int(v)>0 and (10-sum(int(d)*(3 if i%2==0 else 1) for i,d in enumerate(reversed(v[:-1])))%10)%10==int(v[-1])
def pack_required(p):
    return p["category"]=="cosmetic-kits" or p["slug"]=="4-rhode-lip-peptide" or bool(re.search(r"\b(?:sets?|kits?|bundles?|deals?|packs?|multipacks?)\b",p["name"].replace("-"," "),re.I|re.ASCII))
def pack_valid(value):
    p=record(value);kind=p.get("kind");mode=p.get("shadeMode");items=p.get("items")
    if kind not in ("single","manufacturer_set","retailer_multipack","retailer_bundle","retailer_set") or mode not in ("fixed","assorted","not_applicable") or not isinstance(items,list) or not 1<=len(items)<=50:return False
    def text(v,n):return isinstance(v,str) and len(v)<=n and not re.search(r"[<>\x00-\x1f]",v)
    for i in items:
        if not isinstance(i,dict) or not text(i.get("name"),150) or not i["name"].strip() or type(i.get("quantity")) is not int or not 1<=i["quantity"]<=100 or not text(i.get("size"),80) or not text(i.get("shade"),100) or type(i.get("main")) is not bool:return False
    count=sum(i["quantity"] for i in items);main=[i for i in items if i["main"]]
    if count>100 or (kind=="single" and count!=1) or (kind!="single" and count<2):return False
    if kind=="retailer_multipack" and (len(items)!=1 or mode=="assorted"):return False
    if kind=="retailer_bundle":return len(items)>=2 and len(main)==1 and main[0]["quantity"]==1
    return not main
def group(p):
    return 0 if p["slug"] in PREMIUM else 1 if p["category"]=="cosmetic-kits" else 2
class Links(HTMLParser):
    def __init__(self):super().__init__();self.paths=set()
    def handle_starttag(self,tag,attrs):
        if tag=="a":
            href=dict(attrs).get("href")
            if href:self.paths.add(urllib.parse.urlsplit(href).path)
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--require-all',action='store_true',help='Require every active offer to be eligible and exported exactly once.')
    args=parser.parse_args()
    products=load()
    paths={"/products/"+p["slug"] for p in products}
    sitemap={urllib.parse.urlsplit(n.text).path for n in ET.fromstring(fetch("/sitemap.xml")).findall("{*}url/{*}loc")}
    links=Links();links.feed(fetch("/site-map").decode())
    print("Active products:",len(paths),"XML sitemap coverage:",len(paths&sitemap),"HTML sitemap coverage:",len(paths&links.paths))
    for path in sorted((paths-sitemap)|(paths-links.paths)):print("DISCOVERY GAP:",path)
    totals=collections.Counter();eligible=set();count=0;expected=set();feed_ok=False
    for p in sorted(products,key=lambda p:(group(p),p["slug"])):
        m=record(p["metadata"]);merchant=record(m.get("merchant"))
        common=[]
        if pack_required(p) and not pack_valid(m.get("pack")):common.append("verified pack contents/classification")
        if not isinstance(m.get("brand"),str) or len(m["brand"])>100 or re.search(r"[<>]",m["brand"]) or (bool(m["brand"].strip()) if m.get("unbranded") is True else not m["brand"].strip()):common.append("brand")
        if m.get("discoveryApproved") is not True:common.append("identity/photo approval")
        if merchant.get("approved") is not True or merchant.get("condition")!="new":common.append("merchant approval/new condition")
        if not photo((p["images"] or [None])[0]):common.append("permitted parent photo URL")
        variants=p["variants"]
        photos=[(p["images"] or [None])[0]]+[v["image"] for v in variants if v["active"]]
        if not all(photo(v) for v in photos):common.append("complete parent and shade photos")
        elif len({urllib.parse.urljoin(BASE,v) for v in photos})!=len(photos):common.append("duplicate parent or shade photo URL")
        options=[(v["id"],v["image"],v["price"] if v["price"] is not None else p["price"],record(record(merchant.get("variants")).get(v["id"]))) for v in variants if v["active"]] if variants else [(p["id"],(p["images"] or [None])[0],p["price"],merchant)]
        if not options:totals["no active shade"]+=1;print("BLOCKED",p["slug"],"| no active shade");continue
        issues=collections.Counter();ready=0
        for oid,img,price,identity in options:
            expected.add(oid)
            missing=list(common)
            if not photo(img):missing.append("permitted product photo URL")
            if not isinstance(price,(int,float)) or price<=0:missing.append("price")
            g=identity.get("gtin");g=g.strip() if isinstance(g,str) else ""
            mpn=identity.get("mpn");mpn=mpn.strip() if isinstance(mpn,str) else ""
            brand=m.get("brand");brand=brand.strip() if isinstance(brand,str) else ""
            absence=identity.get("noIdentifiers") is True
            if (g and not gtin(g)) or (mpn and (not brand or len(mpn)>70 or re.search(r"[<>]",mpn))) or (absence and (g or mpn)) or (not absence and not (g or mpn)):
                missing.append("GTIN/MPN or confirmed absence")
            if missing:
                issues.update(missing);totals.update(missing)
                print("  OFFER BLOCKED",p["slug"],oid,"|","; ".join(missing),"| evidence: actual packaging/identifiers, approved photos and pack manifest as applicable")
            else:
                ready+=1;eligible.add(oid)
                print("  OFFER ELIGIBLE",p["slug"],oid,"| technical readiness only; Google status unknown")
        count+=ready
        print(("READY" if ready==len(options) else "PARTIAL" if ready else "BLOCKED"),p["slug"],str(ready)+"/"+str(len(options)),"|",", ".join(k+" ("+str(v)+")" for k,v in issues.items()))
    print("Expected eligible offers:",count,"/",len(expected))
    print("Missing fields across offers:",dict(totals))
    catalogue=json.loads(fetch("/catalogue.json"))["products"]
    by_id={v["id"]:v for v in catalogue}
    catalogue_ok=len(by_id)==len(catalogue) and set(by_id)==expected
    if not catalogue_ok:print("Catalogue JSON offer set mismatch")
    print("Public catalogue offers:",len(catalogue),"eligible in-stock offers:",sum(v["id"] in eligible and v["availability"]=="in_stock" for v in catalogue))
    pending=False
    try:
        root=ET.fromstring(fetch("/feeds/google.xml"))
        items=root.findall("./channel/item")
        listed=[i.findtext("{http://base.google.com/ns/1.0}id") for i in root.findall("./channel/item")]
        ids=set(listed)
        feed_ok=bool(ids) and None not in ids and len(ids)==len(listed) and ids==eligible
        if len(ids)!=len(listed):print("Duplicate live feed IDs")
        if not catalogue_ok:feed_ok=False
        ns={"g":"http://base.google.com/ns/1.0"}
        for item in items:
            def g(key):return item.findtext("g:"+key,namespaces=ns)
            offer=by_id.get(g("id"))
            if not offer:
                feed_ok=False;continue
            attrs={"link":offer["url"],"image_link":offer["image_url"],"price":f'{offer["price"]:.2f} PKR',"availability":offer["availability"],"description":offer["description"],"brand":offer.get("brand"),"gtin":offer.get("gtin"),"mpn":offer.get("mpn"),"is_bundle":"yes" if offer.get("is_bundle") else None,"multipack":str(offer["multipack"]) if "multipack" in offer else None,"identifier_exists":"no" if offer.get("identifier_exists") is False else None}
            for key,value in attrs.items():
                if g(key)!=value:
                    print("FEED/JSON MISMATCH",g("id"),key);feed_ok=False
        for oid in sorted(eligible-ids):print("MISSING FEED ID",oid)
        for oid in sorted(ids-eligible,key=str):print("UNEXPECTED FEED ID",oid)
        print("Live feed offers:",len(ids),"missing expected IDs:",len(eligible-ids),"unexpected IDs:",len(ids-eligible))
    except urllib.error.HTTPError as e:
        print("Live Merchant feed HTTP",e.code)
        pending=e.code==503 and not eligible and e.read(128).decode("utf-8",errors="replace").strip()=="No eligible products"
        if pending:print("Merchant pending: zero eligible offers. No Google submission or approval implied.")
    print("This is technical coverage and catalogue eligibility, not Google's indexed-page count or acceptance.")
    if paths-sitemap or paths-links.paths or not catalogue_ok or not (feed_ok or pending) or (args.require_all and (not expected or expected!=eligible or not feed_ok or totals)):raise SystemExit(1)
if __name__=="__main__":main()
