"""Disposable HTTP checkout recovery test. Never target production."""
import json, os, uuid, urllib.parse, urllib.request, urllib.error
db=urllib.parse.urlsplit(os.environ["DATABASE_URL"])
assert os.environ.get("CI")=="true" and db.hostname=="127.0.0.1" and db.path=="/eclat_test"
base="http://127.0.0.1:13300"
def request(path,body=None,key=None,expected=200):
    headers={"Content-Type":"application/json"}
    if key:headers["Idempotency-Key"]=key
    req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=30) as res:
            assert res.status==expected,(res.status,expected)
            return json.load(res)
    except urllib.error.HTTPError as e:
        assert e.code==expected,(e.code,expected)
        return json.load(e)
catalog=request("/catalogue.json")
sample=next(p for p in catalog["products"] if urllib.parse.urlsplit(p["url"]).path=="/products/ci-merchant-batch")
items=[{"productId":sample["id"],"quantity":1}]
q=request("/api/quote",{"items":items})
assert q["total"]==750 and q["shippingCost"]==250
key=str(uuid.uuid4())
payload={"email":"ci-recovery@example.test","phone":"03001234567","shippingAddress":{"fullName":"CI Recovery","houseNumber":"10","street":"Street 5","city":"Lahore","area":"Gulberg","province":"Punjab","country":"PK","shippingMethod":"standard"},"paymentMethod":"cod","items":items}
conflict=request("/api/orders",{**payload,"quoteToken":"0"*64},key,409)
assert conflict["quote"]["quoteToken"]==q["quoteToken"]
# Simulate losing the committed response: do not rely on the original receipt.
request("/api/orders",{**payload,"quoteToken":q["quoteToken"]},key,201)
recovery={"action":"recover","email":payload["email"],"phone":payload["phone"]}
receipt=request("/api/orders",recovery,key)["order"]
assert receipt["total"]==750 and receipt["items"][0]["quantity"]==1 and receipt["delivery"]=={"city":"Lahore","province":"Punjab"}
assert not {"email","phone","shippingAddress","idempotencyKey"}.intersection(receipt)
tracked=request("/api/track",{"orderNumber":receipt["orderNumber"],"email":payload["email"],"phone":payload["phone"]})["order"]
assert tracked["total"]==750 and tracked["status"]=="PENDING"
print("HTTP quote conflict, committed-attempt recovery, redacted receipt and authenticated tracking passed.")
