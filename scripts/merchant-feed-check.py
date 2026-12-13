#!/usr/bin/env python3
"""Read-only production feed checks. No customer details or credentials."""
import re,sys,urllib.request,urllib.error,urllib.parse
import xml.etree.ElementTree as ET

BASE="https://eclatbytuba.store"
NS={"g":"http://base.google.com/ns/1.0"}
def main():
    try:
        with urllib.request.urlopen(BASE+"/feeds/google.xml",timeout=40) as response:
            root=ET.fromstring(response.read(8*1024*1024))
    except urllib.error.HTTPError as e:
        print("Merchant feed HTTP",e.code)
        if e.code==404:print("Check explicit feed/COD environment settings on web service.")
        if e.code==503:
            reason=e.read(128).decode("utf-8",errors="replace").strip()
            if reason=="No eligible products":
                print("Catalogue approval pending: zero eligible offers. Open CMS Products > Search listing checks.")
                return 2
            print("Feed unavailable: investigate web service logs; do not assume catalogue approval is the cause.")
        return 1
    items=root.findall("./channel/item")
    assert items,"Empty merchant feed"
    ids=set();products=set();groups={}
    for item in items:
        def g(key):return item.findtext("g:"+key,default="",namespaces=NS)
        ident=g("id");assert ident and ident not in ids,"Duplicate/missing feed ID";ids.add(ident)
        for key in ("title","description","link","image_link","price","availability","brand","condition"):
            assert g(key),"Missing "+key
        for key in ("link","image_link"):
            u=urllib.parse.urlsplit(g(key));assert u.scheme=="https" and not u.username and not u.password and not u.fragment,key
            if key=="link":assert u.netloc=="eclatbytuba.store",key
            else:assert (u.netloc=="eclatbytuba.store" and not u.query and re.fullmatch(r"/media/(catalog|uploads)/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)",u.path,re.I)) or (u.netloc=="cdn.shopify.com" and re.fullmatch(r"/s/files/1/0765/0679/1981/files/[^/]+\.(jpg|jpeg|png|webp)",u.path,re.I) and (not u.query or re.fullmatch(r"v=\d+",u.query))),key
        assert g("price").endswith(" PKR") and float(g("price").split()[0])>0
        assert g("availability") in ("in_stock","out_of_stock")
        assert g("condition")=="new"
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
    print("This is feed eligibility, not Merchant Center acceptance.")
    return 0
if __name__=="__main__":
    try:sys.exit(main())
    except Exception as e:
        print("Merchant feed check failed:",str(e) if isinstance(e,AssertionError) else type(e).__name__)
        sys.exit(1)
