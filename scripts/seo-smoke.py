"""Synthetic CI read-only crawl: sitemap, canonical URLs, titles, schema, feed and links."""
import sys, json, struct, urllib.request, urllib.error, urllib.parse, xml.etree.ElementTree as ET
from html.parser import HTMLParser
base=sys.argv[1].rstrip("/")
def get(path):
    with urllib.request.urlopen(base+path,timeout=30) as response:
        assert response.status==200,path
        return response.read().decode()
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.canon=[]; self.links=[]; self.schema=[]; self.title=""; self.in_title=False; self.in_schema=False; self.buffer=""; self.description=[]; self.headings=0; self.in_main=False; self.main_text=[]; self.robots=[]; self.og_images=[]; self.twitter_images=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title": self.in_title=True
        if tag=="main": self.in_main=True
        if tag=="h1" and self.in_main: self.headings+=1
        if tag=="meta" and a.get("name")=="description":self.description.append(a.get("content",""))
        if tag=="meta" and a.get("name")=="robots":self.robots.append(a.get("content",""))
        if tag=="meta" and a.get("property")=="og:image":self.og_images.append(a.get("content",""))
        if tag=="meta" and a.get("name")=="twitter:image":self.twitter_images.append(a.get("content",""))
        if tag=="link" and a.get("rel")=="canonical":self.canon.append(a.get("href"))
        if tag=="a" and a.get("href"):self.links.append(a["href"])
        if tag=="script" and a.get("type")=="application/ld+json":self.in_schema=True;self.buffer=""
    def handle_data(self,data):
        if self.in_title:self.title+=data
        if self.in_schema:self.buffer+=data
        elif self.in_main:self.main_text.append(data)
    def handle_endtag(self,tag):
        if tag=="title":self.in_title=False
        if tag=="script" and self.in_schema:self.schema.append(json.loads(self.buffer));self.in_schema=False
ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
urls=[urllib.parse.urlsplit(n.text).path or "/" for n in ET.fromstring(get("/sitemap.xml")).findall("s:url/s:loc",ns)]
assert len(urls)==len(set(urls))
assert len([p for p in urls if p.startswith("/products/")])==68
assert len([p for p in urls if p.startswith("/delivery/")])==6
assert "/guides/rhode-vs-kiko" in urls
ET.fromstring(get("/sitemap-images.xml"))
catalog=json.loads(get("/catalogue.json"))
assert len(catalog["products"])>=68
assert not catalog["payment_methods"]
assert all(p["availability"]=="out_of_stock" for p in catalog["products"])
assert len({p["id"] for p in catalog["products"]})==len(catalog["products"])
with urllib.request.urlopen(base+"/share-card.png",timeout=30) as response:
    assert response.headers.get_content_type()=="image/png"
    header=response.read(24)
    assert header[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack(">II",header[16:24])==(1200,630),"Invalid social image"
for path in ["/","/products","/collections/lip-gloss"]:
    share=Page();share.feed(get(path))
    for images in [share.og_images,share.twitter_images]:
        assert images and urllib.parse.urlsplit(images[0]).path=="/share-card.png",(path,"Social preview missing",images)
titles=set(); descriptions=set(); links=set()
editorial_text=open("packages/db/src/catalog-editorial.ts",encoding="utf-8").read()
# Parse the JSON object of manually written product-specific buying notes.
notes,_=json.JSONDecoder().raw_decode(editorial_text.split("export const shoppingNotes:Record<string,string>=",1)[1]);assert len(notes)==68 and len(set(notes.values()))==68
from collections import Counter
assert len(set(urls))==len(urls)
robots=get("/robots.txt");assert "OAI-SearchBot" in robots and "Sitemap:" in robots
for private in ["/cart","/wishlist","/checkout","/track"]:
    with urllib.request.urlopen(base+private,timeout=30) as response:
        assert "noindex" in response.headers.get("X-Robots-Tag","").lower(),private
assert len([p for p in urls if p.startswith("/guides/")])>=24
for path in urls:
    page=Page(); page.feed(get(path))
    assert page.title,path
    assert page.headings==1,(path,"main h1 count",page.headings)
    assert len(page.canon)==1,(path,"canonical count")
    assert page.description and page.description[0].strip(),(path,"description missing")
    assert not any("noindex" in x for x in page.robots),(path,"sitemap page is noindex")
    if path.startswith("/products/"):
        assert "Price & ordering at a glance" in "".join(page.main_text),(path,"Live product facts missing")
        assert page.title not in titles,path
        titles.add(page.title)
        desc=page.description[0];assert desc not in descriptions,(path,"duplicate product description");descriptions.add(desc)
        assert len(desc)<=160,(path,"meta description length",len(desc))
        slug=path.rsplit("/",1)[1];assert notes[slug] in "".join(page.main_text),(path,"missing unique buying note")
        nodes=[node for schema in page.schema for node in schema.get("@graph",[schema])]
        assert any(n.get("@type") in ("Product","ProductGroup") for n in nodes),path
        assert "100% original" not in page.title.lower(),path
        assert "100% original" not in json.dumps(nodes).lower(),path
        assert len(page.canon)==1,path
        product=next(n for n in nodes if n.get("@type") in ("Product","ProductGroup"))
        offers=[v["offers"] for v in product["hasVariant"]] if product["@type"]=="ProductGroup" else [product["offers"]]
        assert all(o["priceCurrency"]=="PKR" and float(o["price"])>0 and o["availability"].endswith("/OutOfStock") for o in offers),path
        if product["@type"]=="ProductGroup":
            assert all(urllib.parse.urlsplit(o["url"]).query.startswith("shade=") for o in offers),path
            for o in offers:
                target=urllib.parse.urlsplit(o["url"]);assert target.path+"?"+target.query in page.links,(path,"variant not crawlable")
    links.update(urllib.parse.urlsplit(h).path for h in page.links if h.startswith("/") and not h.startswith("//"))
assert not (set(urls)-links- {"/"}),set(urls)-links
for missing in ["/eclat-ci-page-not-found","/products/eclat-ci-missing-product","/collections/eclat-ci-missing-collection"]:
    try:get(missing);raise AssertionError(("expected 404",missing))
    except urllib.error.HTTPError as e:
        assert e.code==404,(missing,e.code)
        body=e.read().decode();assert "Oops, a little lost?" in body,(missing,"custom 404 missing")
        assert not any(x in body for x in ["PrismaClientKnownRequestError","DATABASE_URL=","/root/eclat-deploy/"]),(missing,"internal detail exposed")
for path in ["/feeds/products.jsonl","/feeds/google.xml","/delivery/not-a-city"]:
    try:get(path);raise AssertionError(path)
    except urllib.error.HTTPError as e:assert e.code==404,(path,e.code)
for old in ["/collections/eye-makeup","/pages/eyes"]:
    with urllib.request.urlopen(base+old,timeout=30) as response:assert urllib.parse.urlsplit(response.url).path=="/collections/eyes",old
shared=Page();shared.feed(get("/products?selection=rhode-lip-tint"));assert any("noindex" in x for x in shared.robots),"Shared list must not be indexed"
shop=Page();shop.feed(get("/products"));assert len(shop.canon)==1 and urllib.parse.urlsplit(shop.canon[0]).path=="/products" and not urllib.parse.urlsplit(shop.canon[0]).query,shop.canon
assert shared.canon==shop.canon,("Shared list canonical",shared.canon,shop.canon)
print("SEO smoke passed: %s sitemap pages, %s catalogue entries, unique product titles and parseable JSON-LD"%(len(urls),len(catalog["products"])))
