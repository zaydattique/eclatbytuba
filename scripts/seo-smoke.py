"""Synthetic CI read-only crawl: sitemap, canonical URLs, titles, schema, feed and links."""
import sys, json, urllib.request, urllib.error, urllib.parse, xml.etree.ElementTree as ET
from html.parser import HTMLParser
base=sys.argv[1].rstrip("/")
def get(path):
    with urllib.request.urlopen(base+path,timeout=30) as response:
        assert response.status==200,path
        return response.read().decode()
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.canon=[]; self.links=[]; self.schema=[]; self.title=""; self.in_title=False; self.in_schema=False; self.buffer=""
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="title": self.in_title=True
        if tag=="link" and a.get("rel")=="canonical":self.canon.append(a.get("href"))
        if tag=="a" and a.get("href"):self.links.append(a["href"])
        if tag=="script" and a.get("type")=="application/ld+json":self.in_schema=True;self.buffer=""
    def handle_data(self,data):
        if self.in_title:self.title+=data
        if self.in_schema:self.buffer+=data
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
titles=set(); links=set()
for path in urls:
    page=Page(); page.feed(get(path))
    assert page.title,path
    if path.startswith("/products/"):
        assert page.title not in titles,path
        titles.add(page.title)
        nodes=[node for schema in page.schema for node in schema.get("@graph",[schema])]
        assert any(n.get("@type") in ("Product","ProductGroup") for n in nodes),path
        assert "100% original" not in page.title.lower(),path
        assert "100% original" not in json.dumps(nodes).lower(),path
        assert len(page.canon)==1,path
    links.update(urllib.parse.urlsplit(h).path for h in page.links if h.startswith("/") and not h.startswith("//"))
assert not (set(urls)-links- {"/"}),set(urls)-links
for path in ["/feeds/products.jsonl","/feeds/google.xml","/delivery/not-a-city"]:
    try:get(path);raise AssertionError(path)
    except urllib.error.HTTPError as e:assert e.code==404,(path,e.code)
print("SEO smoke passed: %s sitemap pages, %s catalogue entries, unique product titles and parseable JSON-LD"%(len(urls),len(catalog["products"])))
