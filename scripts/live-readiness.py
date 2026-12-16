#!/usr/bin/env python3
"""Read-only production crawl. Never place an order or print response bodies."""
import argparse, concurrent.futures, json, re, sys, urllib.error, urllib.parse, urllib.request, urllib.robotparser
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

BASE="https://eclatbytuba.store"
ADMIN="https://admin.eclatbytuba.store"
NS={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical=[];self.robots=[];self.og=[];self.title=False;self.description=False;self.schema=[];self.buffer=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title":self.title=True
        if tag=="link" and a.get("rel")=="canonical":self.canonical.append(a.get("href",""))
        if tag=="meta" and a.get("name","").lower() in ("robots","googlebot"):self.robots.append(a.get("content",""))
        if tag=="meta" and a.get("name")=="description":self.description=bool(a.get("content"))
        if tag=="meta" and a.get("property")=="og:image":self.og.append(a.get("content",""))
        if tag=="script" and a.get("type")=="application/ld+json":self.buffer=""
    def handle_data(self,data):
        if self.buffer is not None:self.buffer+=data
    def handle_endtag(self,tag):
        if tag=="script" and self.buffer is not None:
            self.schema.append(json.loads(self.buffer));self.buffer=None
def get(url,user_agent="EclatOwnerReadiness/1.0"):
    request=urllib.request.Request(url,headers={"User-Agent":user_agent})
    with urllib.request.urlopen(request,timeout=25) as r:
        return r.status,r.url,r.headers,r.read(8*1024*1024+1)
def public(url):
    try:
        status,final,h,body=get(url,"Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")
        p=Page();p.feed(body.decode("utf-8"))
        assert status==200 and final.rstrip("/")==url.rstrip("/"),"status or redirect"
        assert not any("noindex" in x.lower() for x in h.get_all("X-Robots-Tag",[])+p.robots),"public noindex"
        assert len(p.canonical)==1 and p.canonical[0].rstrip("/")==url.rstrip("/"),"canonical"
        assert p.title and p.description,"missing metadata"
        if "/products/" in url:
            nodes=[n for schema in p.schema for n in schema.get("@graph",[schema]) if n.get("@type") in ("Product","ProductGroup")]
            assert nodes,"product schema"
            assert b'id="reviews"' in body and b"Threezero Agency" in body,"review section missing"
            for node in nodes:
                rating=node.get("aggregateRating")
                if rating is not None:
                    assert 1<=float(rating["ratingValue"])<=5 and int(rating["reviewCount"])>0,"invalid aggregate rating"
                assert "review" not in node or bool(node["review"]),"empty review markup"
                options=node["hasVariant"] if node["@type"]=="ProductGroup" else [node]
                for option in options:
                    offer=option["offers"]
                    assert offer["priceCurrency"]=="PKR" and float(offer["price"])>0,"offer price"
                    shipping=offer["shippingDetails"]
                    assert shipping["shippingRate"]["value"]==250 and shipping["shippingRate"]["currency"]=="PKR","shipping rate"
                    assert shipping["shippingDestination"]["addressCountry"]=="PK","shipping country"
                    assert shipping["deliveryTime"]["transitTime"]["maxValue"]==4,"delivery time"
                    assert offer["hasMerchantReturnPolicy"]["merchantReturnDays"]==7,"return window"
        assert "DATABASE_URL=" not in body.decode("utf-8") and "PrismaClientKnownRequestError" not in body.decode("utf-8"),"internal details"
        return url,None
    except Exception as e:return url,str(e) if isinstance(e,AssertionError) else type(e).__name__
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--expected-release",help="Exact 40-character deployed Git SHA")
    args=cli.parse_args()
    if args.expected_release:
        if not re.fullmatch(r"[a-f0-9]{40}",args.expected_release):cli.error("Invalid expected SHA")
        health=json.loads(get(BASE+"/api/health")[3])
        assert health.get("status")=="ok" and health.get("release")==args.expected_release,"Public running release mismatch"
        print("Public running release verified:",args.expected_release)
    _,_,_,raw=get(BASE+"/sitemap.xml")
    urls=[n.text for n in ET.fromstring(raw).findall("s:url/s:loc",NS)]
    assert urls and len(urls)==len(set(urls)) and all(u and urllib.parse.urlsplit(u).netloc=="eclatbytuba.store" and urllib.parse.urlsplit(u).scheme=="https" for u in urls),"Invalid sitemap"
    paths={urllib.parse.urlsplit(u).path or "/" for u in urls}
    priority={"/products/"+slug for slug in ("rhode-lip-tint","4-rhode-lip-peptide","kiko-3d-hydra-lipgloss","eclat-everyday-glam-kit")}
    priority|={"/collections/"+slug for slug in ("lip-gloss","lip-sets","cosmetic-kits")}
    priority|={"/delivery/"+city for city in ("lahore","karachi","islamabad","rawalpindi","faisalabad","multan")}
    assert priority<=paths,"Priority pages missing from sitemap"
    image_urls=[n.text for n in ET.fromstring(get(BASE+"/sitemap-images.xml")[3]).findall("s:url/s:loc",NS)]
    assert len(image_urls)==len(set(image_urls)) and set(image_urls)<=set(urls),"Image sitemap URL mismatch"
    robots=get(BASE+"/robots.txt")[3].decode()
    assert "Sitemap:" in robots and "OAI-SearchBot" in robots,"robots"
    parser=urllib.robotparser.RobotFileParser();parser.parse(robots.splitlines())
    for bot in ("Googlebot","bingbot","OAI-SearchBot"):
        assert all(parser.can_fetch(bot,u) for u in urls),bot+" blocked from public sitemap"
        assert not parser.can_fetch(bot,BASE+"/api/orders"),bot+" private API robots rule"
    print("Priority products, collections, city pages, image sitemap and public crawler rules verified.")
    errors=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        for url,error in pool.map(public,urls):
            if error:errors.append((url,error))
    print("Public pages passed (Googlebot smartphone user agent):",len(urls)-len(errors),"/",len(urls))
    for url,error in errors[:20]:print("FAIL",urllib.parse.urlsplit(url).path,error)
    for old,target in {"/collections/eye-makeup":"/collections/eyes","/pages/eyes":"/collections/eyes","/collections/lips":"/collections/lip-gloss","/pages/lips":"/collections/lip-gloss","/pages/face":"/collections/face"}.items():
        _,final,_,_=get(BASE+old)
        assert final==BASE+target,(old,"legacy URL mismatch")
    print("Legacy Shopify landing destinations verified.")
    for route in ("/cart","/wishlist","/checkout","/track"):
        _,_,h,_=get(BASE+route)
        assert any("noindex" in x.lower() for x in h.get_all("X-Robots-Tag",[])),route
        assert "no-store" in h.get("Cache-Control","").lower(),route
    for url in (BASE+"/",ADMIN+"/login"):
        _,_,h,_=get(url)
        assert not h.get("X-Powered-By"),"Powered-by disclosure"
        assert h.get("X-Content-Type-Options")=="nosniff" or "nosniff" in h.get("X-Content-Type-Options",""),"nosniff"
        assert h.get("X-Frame-Options"),"frame protection"
        assert h.get("Strict-Transport-Security"),"HSTS missing"
        assert h.get("Content-Security-Policy"),"CSP missing"
        assert not any(c.isdigit() for c in h.get("Server","")),"server version disclosure"
        if url.startswith(ADMIN):assert "noindex" in h.get("X-Robots-Tag","").lower(),"admin noindex"
    health=json.loads(get(BASE+"/api/health")[3]);assert health.get("status")=="ok"
    settings=json.loads(get(BASE+"/api/settings")[3]);assert settings["payments"]["cod"]["enabled"] is True
    for url in (BASE+"/api/settings?admin=1",ADMIN+"/api/reviews"):
        try:get(url);raise AssertionError("unauthorized private API accessible")
        except urllib.error.HTTPError as e:assert e.code in (401,403),"private API status"
    print("Private noindex, security headers, health, COD and review/settings access verified.")
    if errors:sys.exit(1)
    print("PASS: production crawl eligibility (not Google indexing or ranking).")
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("FAIL:",str(e) if isinstance(e,AssertionError) else type(e).__name__)
        sys.exit(1)
