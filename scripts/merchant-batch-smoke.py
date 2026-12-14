"""Disposable build database only; no external requests or real catalogue writes."""
import json,os,urllib.parse,urllib.request,urllib.error,sys
assert os.environ.get("CI")=="true"
db=urllib.parse.urlsplit(os.environ["DATABASE_URL"])
assert db.hostname=="127.0.0.1" and db.path=="/eclat_test"
base="http://127.0.0.1:13301"
origin=os.environ["NEXT_PUBLIC_ADMIN_URL"]
def request(path,method="GET",data=None,cookie=None,expected=200):
    headers={"Origin":origin,"Content-Type":"application/json"}
    if cookie:headers["Cookie"]=cookie
    req=urllib.request.Request(base+path,data=json.dumps(data).encode() if data is not None else None,method=method,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            assert r.status==expected,(r.status,expected)
            return json.load(r),r.headers
    except urllib.error.HTTPError as e:
        assert e.code==expected,(e.code,expected,e.read())
        return None,e.headers
_,headers=request("/api/auth/login","POST",{"email":"owner@example.test","password":"isolated-ci-password-long"})
cookie=headers["Set-Cookie"].split(";",1)[0]
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
try:
    urllib.request.build_opener(NoRedirect()).open(base+"/products/merchant",timeout=30)
    raise AssertionError("Anonymous Merchant page must not return 200")
except urllib.error.HTTPError as e:
    assert e.code in (301,302,303,307,308,401,403,404),e.code
with urllib.request.urlopen(urllib.request.Request(base+"/products/merchant",headers={"Cookie":cookie}),timeout=30) as response:
    assert response.status==200
    assert urllib.parse.urlsplit(response.url).path=="/products/merchant"
    assert "Bulk Merchant review" in response.read().decode()
print("Owner Merchant page and anonymous route guard passed.")
photo="https://cdn.shopify.com/s/files/1/0765/0679/1981/files/ci-example.jpg?v=123"
created,_=request("/api/products","POST",{"name":"CI Merchant sample","slug":"ci-merchant-batch","description":"Isolated test only.","price":500,"inventory":7,"isActive":True,"isFeatured":False,"images":[photo]},cookie,201)
p=created["product"]
row={"id":p["id"],"expectedUpdatedAt":p["updatedAt"],"brand":"CI sample brand","base":{"gtin":"","mpn":"","noIdentifiers":False},"identifiers":{}}
payload={"action":"merchantBatch","confirm":True,"rows":[row]}
request("/api/products","PATCH",payload,None,401)
request("/api/products","PATCH",payload,cookie,400)
row["base"]["mpn"]="CI-SAMPLE-001"
request("/api/products","PATCH",{**payload,"confirm":False},cookie,400)
response,_=request("/api/products","PATCH",payload,cookie)
assert response=={"products":1,"offers":1}
request("/api/products","PATCH",payload,cookie,409)
result,_=request("/api/products?id="+p["id"],cookie=cookie)
after=result["product"]
assert after["inventory"]==7 and float(after["price"])==500
assert after["images"]==[photo] and after["metadata"]["merchant"]["approved"] is True
assert after["metadata"]["merchant"]["mpn"]=="CI-SAMPLE-001"
# Evidence import dry-run, atomic validation and explicit hold-only apply.
fixture={"productId":p["id"],"offerId":p["id"],"sku":after.get("sku") or "","expectedUpdatedAt":after["updatedAt"],"expectedVariantUpdatedAt":"","description":"Synthetic fixture description only.","evidence":"Fixture package checked."}
evidence={"action":"merchantEvidence","preview":True,"rows":[fixture]}
request("/api/products","PATCH",evidence,None,401)
preview,_=request("/api/products","PATCH",evidence,cookie)
assert preview["preview"] is True and preview["products"]==1 and preview["changes"]
before,_=request("/api/products?id="+p["id"],cookie=cookie)
assert before["product"]["updatedAt"]==after["updatedAt"]
request("/api/products","PATCH",{**evidence,"preview":False,"confirm":False},cookie,400)
request("/api/products","PATCH",{**evidence,"rows":[fixture,fixture]},cookie,400)
request("/api/products","PATCH",{**evidence,"rows":[{**fixture,"sku":"wrong-sku"}]},cookie,400)
saved,_=request("/api/products","PATCH",{**evidence,"preview":False,"confirm":True},cookie)
assert saved["products"]==1
held,_=request("/api/products?id="+p["id"],cookie=cookie)
held=held["product"]
assert held["metadata"]["merchant"]["approved"] is False and held["metadata"]["discoveryApproved"] is False
assert held["metadata"]["merchant"]["evidence"][p["id"]]=="Fixture package checked."
assert held["inventory"]==7 and float(held["price"])==500 and held["images"]==[photo]
request("/api/products","PATCH",{**evidence,"preview":False,"confirm":True},cookie,409)
# Restore the explicitly approved synthetic canary for the next isolated feed test.
row["expectedUpdatedAt"]=held["updatedAt"]
request("/api/products","PATCH",payload,cookie)
approved,_=request("/api/products?id="+p["id"],cookie=cookie)
assert approved["product"]["metadata"]["merchant"]["evidence"][p["id"]]=="Fixture package checked."
# Isolated pack fixture; approval is permitted only after valid evidence is saved.
pack_sample,_=request("/api/products","POST",{"name":"CI Gloss Pack","slug":"ci-merchant-pack","description":"Isolated pack test.","price":500,"inventory":7,"isActive":True,"images":[photo]},cookie,201)
pack_sample=pack_sample["product"]
pack_row={"id":pack_sample["id"],"expectedUpdatedAt":pack_sample["updatedAt"],"brand":"CI sample brand","base":{"gtin":"","mpn":"CI-PACK","noIdentifiers":False},"identifiers":{}}
pack_approve={"action":"merchantBatch","confirm":True,"rows":[pack_row]}
request("/api/products","PATCH",pack_approve,cookie,400)
pack_fixture={"productId":pack_sample["id"],"offerId":pack_sample["id"],"sku":pack_sample.get("sku") or "","expectedUpdatedAt":pack_sample["updatedAt"],"pack":{"kind":"retailer_multipack","shadeMode":"fixed","items":[{"name":"Synthetic gloss","quantity":3,"size":"","shade":"","main":False}]}}
pack_evidence={"action":"merchantEvidence","preview":True,"rows":[pack_fixture]}
request("/api/products","PATCH",{**pack_evidence,"rows":[{**pack_fixture,"pack":{"kind":"retailer_bundle","items":[]}}]},cookie,400)
pack_preview,_=request("/api/products","PATCH",pack_evidence,cookie)
assert any(d["field"]=="pack manifest" for d in pack_preview["changes"])
request("/api/products","PATCH",{**pack_evidence,"preview":False,"confirm":True},cookie)
pack_saved,_=request("/api/products?id="+pack_sample["id"],cookie=cookie)
pack_saved=pack_saved["product"]
assert pack_saved["metadata"]["pack"]==pack_fixture["pack"] and pack_saved["metadata"]["merchant"]["approved"] is False
pack_fixture["expectedUpdatedAt"]=pack_saved["updatedAt"]
unchanged,_=request("/api/products","PATCH",pack_evidence,cookie)
assert not unchanged["changes"],"Identical pack manifest must be a no-op"
pack_row["expectedUpdatedAt"]=pack_saved["updatedAt"]
request("/api/products","PATCH",pack_approve,cookie)
print("Pack fixture: missing/invalid manifest rejected, preview, apply, no-op and explicit approval verified.")
print("Evidence preview, no write, SKU mismatch, duplicate, explicit apply, hold, stale version and retained evidence passed.")
print("Owner batch approval: authorization, explicit confirmation, missing identifier, stale version, CDN image and stock/price preservation passed.")
