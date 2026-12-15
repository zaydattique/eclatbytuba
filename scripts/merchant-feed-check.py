#!/usr/bin/env python3
"""Read-only production feed checks. No customer details or credentials."""
import argparse,decimal,re,sys,urllib.request,urllib.error,urllib.parse,subprocess,hashlib
from pathlib import Path
import xml.etree.ElementTree as ET

BASE="https://eclatbytuba.store"
NS={"g":"http://base.google.com/ns/1.0"}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def allowed_photo(url):
    try:
        u=urllib.parse.urlsplit(url)
        if u.scheme!="https" or u.username or u.password or u.fragment:return False
        if u.netloc=="eclatbytuba.store":return not u.query and bool(re.fullmatch(r"/media/(catalog|uploads)/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)",u.path,re.I))
        return u.netloc=="cdn.shopify.com" and bool(re.fullmatch(r"/s/files/1/0765/0679/1981/files/[^/]+\.(jpg|jpeg|png|webp)",u.path,re.I)) and (not u.query or bool(re.fullmatch(r"v=\d+",u.query)))
    except ValueError:return False

def check_image(url):
    if not allowed_photo(url):raise ValueError("Image URL is outside the approved catalogue media allowlist")
    # Full decode, not a header signature. Keep the existing no-redirect allowlist.
    import io, warnings
    try:
        from PIL import Image
    except ImportError as exc:
        raise RuntimeError("Install Pillow in an isolated QA environment for --verify-images") from exc
    req=urllib.request.Request(url,headers={"User-Agent":"Googlebot-Image/1.0","Accept":"image/*"})
    limit=16*1024*1024
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=20) as response:
        data=response.read(limit+1)
        kind=response.headers.get_content_type()
        if response.status!=200 or len(data)>limit:
            raise ValueError("Image response failed or exceeded 16 MiB")
    formats={"image/jpeg":"JPEG","image/png":"PNG","image/webp":"WEBP"}
    with warnings.catch_warnings():
        warnings.simplefilter("error",Image.DecompressionBombWarning)
        with Image.open(io.BytesIO(data)) as image:
            if image.format!=formats.get(kind):
                raise ValueError("Image format does not match response content type")
            width,height=image.size
            if min(width,height)<500 or width*height>40_000_000:
                raise ValueError("Image dimensions outside QA limits (500x500 minimum, 40 MP maximum)")
            image.verify()
        with Image.open(io.BytesIO(data)) as image:
            image.load()
    return width,height,hashlib.sha256(data).hexdigest()

def valid_gtin(value):
    return bool(re.fullmatch(r"(?:[0-9]{8}|[0-9]{12,14})",value)) and int(value)>0 and (10-sum(int(d)*(3 if i%2==0 else 1) for i,d in enumerate(reversed(value[:-1])))%10)%10==int(value[-1])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-images",action="store_true",help="Check actual public image responses for exported offers.")
    parser.add_argument("--verify-gallery",action="store_true",help="Decode every product image listed in the public image sitemap, including held listings.")
    parser.add_argument("--require-all",action="store_true",help="Require all active offer IDs, including shades, using the local read-only catalogue audit.")
    args=parser.parse_args()
    gallery_failures=0
    if args.verify_gallery:
        with urllib.request.urlopen(BASE+"/sitemap-images.xml",timeout=30) as response:
            gallery=ET.fromstring(response.read(8*1024*1024))
        urls={n.text for n in gallery.findall(".//{http://www.google.com/schemas/sitemap-image/1.1}loc") if n.text}
        if not urls:raise ValueError("Image sitemap is empty")
        for url in sorted(urls):
            try:check_image(url)
            except Exception as e:
                gallery_failures+=1
                print("GALLERY FAILED",type(e).__name__,str(e) if isinstance(e,(ValueError,RuntimeError)) else "",url)
        print("Gallery image responses passed:",len(urls)-gallery_failures,"/",len(urls))
    try:
        with urllib.request.urlopen(BASE+"/feeds/google.xml",timeout=40) as response:
            root=ET.fromstring(response.read(8*1024*1024))
    except urllib.error.HTTPError as e:
        print("Merchant feed HTTP",e.code)
        if e.code==404:print("Check explicit feed/COD environment settings on web service.")
        if e.code==503:
            reason=e.read(128).decode("utf-8",errors="replace").strip()
            if reason=="No eligible products":
                print("Catalogue approval pending: zero eligible offers. Open CMS Products > Bulk Merchant review.")
                return 2
            print("Feed unavailable: investigate web service logs; do not assume catalogue approval is the cause.")
        return 1
    items=root.findall("./channel/item")
    assert items,"Empty merchant feed"
    ids=set();products=set();groups={};images={}
    for item in items:
        def g(key):return item.findtext("g:"+key,default="",namespaces=NS)
        ident=g("id");assert ident and ident not in ids,"Duplicate/missing feed ID";ids.add(ident)
        for key in ("title","description","link","image_link","price","availability","condition"):
            assert g(key),"Missing "+key
        for key in ("link","image_link"):
            u=urllib.parse.urlsplit(g(key));assert u.scheme=="https" and not u.username and not u.password and not u.fragment,key
            if key=="link":assert u.netloc=="eclatbytuba.store",key
            else:assert (u.netloc=="eclatbytuba.store" and not u.query and re.fullmatch(r"/media/(catalog|uploads)/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)",u.path,re.I)) or (u.netloc=="cdn.shopify.com" and re.fullmatch(r"/s/files/1/0765/0679/1981/files/[^/]+\.(jpg|jpeg|png|webp)",u.path,re.I) and (not u.query or re.fullmatch(r"v=\d+",u.query))),key
        assert re.fullmatch(r"[0-9]+\.[0-9]{2} PKR",g("price")) and decimal.Decimal(g("price").split()[0])>0
        assert len(ident)<=50 and len(g("title"))<=150 and len(g("description"))<=5000
        if g("gtin"):assert valid_gtin(g("gtin")),"Invalid GTIN: "+ident
        if g("mpn"):assert len(g("mpn"))<=70 and bool(g("brand")),"MPN without brand: "+ident
        images.setdefault(g("image_link"),[]).append(ident)
        assert g("availability") in ("in_stock","out_of_stock")
        assert g("condition")=="new"
        if g("multipack"):assert g("multipack").isdigit() and int(g("multipack"))>=2 and not g("is_bundle")
        if g("is_bundle"):assert g("is_bundle")=="yes" and not g("multipack")
        assert g("gtin") or g("mpn") or g("identifier_exists")=="no","No confirmed identifiers"
        if g("identifier_exists")=="no":assert not g("gtin") and not g("mpn")
        assert item.findtext("g:shipping/g:country",namespaces=NS)=="PK"
        assert item.findtext("g:shipping/g:price",namespaces=NS)=="250.00 PKR"
        group=g("custom_label_0") or "UNLABELLED"
        groups[group]=groups.get(group,0)+1
        products.add(urllib.parse.urlsplit(g("link")).path)
    with urllib.request.urlopen(BASE+"/sitemap.xml",timeout=30) as response:
        catalogue={urllib.parse.urlsplit(n.text).path for n in ET.fromstring(response.read()).findall("{*}url/{*}loc") if "/products/" in n.text}
    print("Merchant feed: HTTP 200, valid XML")
    print("Exported offers (including shades):",len(items))
    print("Merchant group counts:",", ".join(k+"="+str(v) for k,v in sorted(groups.items())))
    print("Unique product pages exported:",len(products),"of",len(catalogue))
    print("Product pages not exported:",len(catalogue-products))
    assert not products-catalogue,"Feed includes product pages outside sitemap"
    failed=gallery_failures
    if args.verify_images:
        digests={}
        for url,offers in images.items():
            try:
                _,_,digest=check_image(url)
                digests.setdefault(digest,[]).extend(offers)
            except Exception as e:
                failed+=1
                print("IMAGE FAILED",",".join(offers),type(e).__name__,str(e) if isinstance(e,(ValueError,RuntimeError)) else "",url)
        print("Public feed image responses decoded:",len(images)-(failed-gallery_failures),"/",len(images))
        for offers in digests.values():
            if len(offers)>1:
                failed+=1
                print("DUPLICATE IMAGE BYTES: inspect actual product/shade evidence",",".join(offers))
    print("This is feed eligibility, not Merchant Center acceptance.")
    if failed or (args.require_all and catalogue-products):
        return 1
    if args.require_all:
        # Sitemap paths collapse variants. The existing local catalogue audit
        # reads active DB offer IDs and compares the exact feed set instead.
        audit=Path(__file__).resolve().with_name("catalogue-readiness.py")
        return subprocess.run([sys.executable,str(audit),"--require-all"],check=False).returncode
    return 0
if __name__=="__main__":
    try:sys.exit(main())
    except Exception as e:
        print("Merchant feed check failed:",str(e) if isinstance(e,AssertionError) else type(e).__name__)
        sys.exit(1)
