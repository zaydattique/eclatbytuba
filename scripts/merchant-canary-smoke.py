"""Isolated, synthetic Merchant canary. Never run against production."""
import json, os, urllib.parse, urllib.request, xml.etree.ElementTree as ET
db=urllib.parse.urlsplit(os.environ["DATABASE_URL"])
assert os.environ.get("CI")=="true" and db.hostname=="127.0.0.1" and db.path=="/eclat_test"
base="http://127.0.0.1:13300"
def get(path):
    with urllib.request.urlopen(base+path,timeout=30) as response:
        assert response.status==200
        return response.read()
catalog=json.loads(get("/catalogue.json"))
sample=[p for p in catalog["products"] if urllib.parse.urlsplit(p["url"]).path=="/products/ci-merchant-batch"]
assert len(sample)==1,sample
sample=sample[0]
ns={"g":"http://base.google.com/ns/1.0"}
items=ET.fromstring(get("/feeds/google.xml")).findall("./channel/item")
assert len(items)==1,"Only the explicitly approved fixture should be exported"
def g(key):return items[0].findtext("g:"+key,namespaces=ns)
assert g("id")==sample["id"]
assert g("price")=="500.00 PKR" and sample["price"]==500
assert g("availability")==sample["availability"]=="in_stock"
assert g("link")==sample["url"]
assert g("image_link")==sample["image_url"]
assert g("brand")=="CI sample brand" and g("mpn")=="CI-SAMPLE-001"
assert items[0].findtext("g:shipping/g:country",namespaces=ns)=="PK"
assert items[0].findtext("g:shipping/g:price",namespaces=ns)=="250.00 PKR"
print("Synthetic approved canary: exact offer set, ID, link, price, stock, image URL, identity and shipping passed. External photo decoding and Google acceptance not tested.")
