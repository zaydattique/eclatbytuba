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
paths={"/products/ci-merchant-batch","/products/ci-merchant-pack"}
samples={p["id"]:p for p in catalog["products"] if urllib.parse.urlsplit(p["url"]).path in paths}
assert len(samples)==2,samples
ns={"g":"http://base.google.com/ns/1.0"}
items=ET.fromstring(get("/feeds/google.xml")).findall("./channel/item")
ids=[i.findtext("g:id",namespaces=ns) for i in items]
assert len(ids)==2 and set(ids)==set(samples),"Only the two explicitly approved fixtures should be exported"
for item in items:
    def g(key):return item.findtext("g:"+key,namespaces=ns)
    sample=samples[g("id")]
    assert g("price")=="500.00 PKR" and sample["price"]==500
    assert g("availability")==sample["availability"]=="in_stock"
    assert g("link")==sample["url"] and g("image_link")==sample["image_url"]
    assert g("description")==sample["description"]
    assert g("brand")==sample["brand"]=="CI sample brand"
    assert item.findtext("g:shipping/g:country",namespaces=ns)=="PK"
    assert item.findtext("g:shipping/g:price",namespaces=ns)=="250.00 PKR"
    if urllib.parse.urlsplit(sample["url"]).path=="/products/ci-merchant-pack":
        assert g("mpn")==sample["mpn"]=="CI-PACK"
        assert g("multipack")=="3" and sample["multipack"]==3 and not g("is_bundle")
        assert "3 × Synthetic gloss" in g("description")
    else:
        assert g("mpn")==sample["mpn"]=="CI-SAMPLE-001"
        assert not g("multipack") and not g("is_bundle")
print("Synthetic approved canaries: exact offer set, ID, link, price, stock, image URL, identity, description, multipack and shipping passed. External photo decoding and Google acceptance not tested.")
