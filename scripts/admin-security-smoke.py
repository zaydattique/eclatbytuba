"""Owner/staff and CMS fixtures, disposable database and loopback only."""
import io, json, os, pathlib, urllib.parse, urllib.request, urllib.error
from PIL import Image
db=urllib.parse.urlsplit(os.environ["DATABASE_URL"])
assert os.environ.get("CI")=="true" and db.hostname=="127.0.0.1" and db.path=="/eclat_test"
base="http://127.0.0.1:13301"
origin=os.environ["NEXT_PUBLIC_ADMIN_URL"]
password="isolated-ci-password-long"

def request(path,method="GET",body=None,cookie=None,expected=200,extra=None,raw=False):
    headers={"Origin":origin,"Content-Type":"application/json","X-Real-IP":"192.0.2.101"}
    if cookie:headers["Cookie"]=cookie
    if extra:headers.update(extra)
    data=body if isinstance(body,bytes) else json.dumps(body).encode() if body is not None else None
    req=urllib.request.Request(base+path,data=data,method=method,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=30) as res:
            assert res.status in (expected if isinstance(expected,tuple) else (expected,)),(path,res.status,expected)
            payload=res.read()
            return (payload if raw else json.loads(payload)),res.headers
    except urllib.error.HTTPError as e:
        assert e.code in (expected if isinstance(expected,tuple) else (expected,)),(path,e.code,expected)
        return None,e.headers

def login(email,pw,ip="192.0.2.101"):
    _,headers=request("/api/auth/login","POST",{"email":email,"password":pw},extra={"X-Real-IP":ip})
    return headers["Set-Cookie"].split(";",1)[0]

owner=login("owner@example.test",password)
request("/api/export?kind=orders",expected=401)
request("/api/staff",cookie=owner,method="POST",body={},expected=403,extra={"Origin":"https://invalid.example.test"})
cat,_=request("/api/categories","POST",{"name":"CI Collection","slug":"ci-collection","description":"Synthetic fixture","sortOrder":999},owner,201)
request("/api/categories","PUT",{**cat,"name":"CI Collection edited"},owner)
request("/api/categories","PUT",{**cat,"name":"CI stale edit"},owner,409)
# Multipart upload to local test storage, never a network image fetch.
im=io.BytesIO();Image.new("RGB",(600,600),"pink").save(im,"PNG")
def upload(data,expected):
    boundary="eclat-fixture-boundary"
    body=(f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"fixture.png\"\r\nContent-Type: image/png\r\n\r\n").encode()+data+f"\r\n--{boundary}--\r\n".encode()
    return request("/api/upload","POST",body,owner,expected,{"Content-Type":"multipart/form-data; boundary="+boundary})[0]
photo=upload(im.getvalue(),200)
assert photo["url"]=="https://eclatbytuba.store/media/uploads/"+photo["filename"]
with Image.open(pathlib.Path(os.environ["ECLAT_MEDIA_DIR"])/"uploads"/photo["filename"]) as saved:
    assert saved.format=="WEBP" and saved.size==(600,600);saved.load()
upload(b"\x89PNG\r\n\x1a\ninvalid",400)
p,_=request("/api/products","POST",{"name":"CI Product","slug":"ci-admin-product","description":"Synthetic test only","price":100,"inventory":5,"categoryId":cat["id"],"isActive":True,"images":[photo["url"]]},owner,201)
p=p["product"]
row={"id":p["id"],"variant":False,"version":p["updatedAt"],"inventory":3}
preview,_=request("/api/inventory","POST",{"rows":[row],"reason":"CI stock test","apply":False},owner)
assert preview["changes"][0]["sellableDelta"]==-2
before,_=request("/api/products?id="+p["id"],cookie=owner)
assert before["product"]["inventory"]==5
request("/api/inventory","POST",{"rows":[row],"reason":"CI stock test","apply":True},owner)
request("/api/inventory","POST",{"rows":[row],"reason":"CI stale stock","apply":True},owner,409)
after,_=request("/api/products?id="+p["id"],cookie=owner)
p=after["product"];assert p["inventory"]==3
page,_=request("/api/inventory?q=CI%20Product&limit=1",cookie=owner)
assert page["totalProducts"]==1 and page["pageProducts"]==1 and page["nextCursor"] is None
assert page["rows"][0]["id"]==p["id"] and page["rows"][0]["inventory"]==3
first,_=request("/api/inventory?limit=1",cookie=owner)
assert first["nextCursor"] and first["totalProducts"]>=68
second,_=request("/api/inventory?limit=1&cursor="+first["nextCursor"],cookie=owner)
assert first["rows"][0]["slug"]<second["rows"][0]["slug"]
request("/api/inventory?limit=0",cookie=owner,expected=400)
# A description save must not rewrite an unrelated shade whose stock changed.
kiko_data,_=request("/api/products",cookie=owner)
kiko=next(v for v in kiko_data["products"] if v["slug"]=="kiko-3d-hydra-lipgloss")
shade=kiko["variants"][0]
request("/api/inventory","POST",{"rows":[{"id":shade["id"],"variant":True,"version":shade["updatedAt"],"inventory":shade["inventory"]+1}],"reason":"CI unrelated shade adjustment","apply":True},owner)
kiko_after_stock,_=request("/api/products?id="+kiko["id"],cookie=owner)
stock_version=next(v["updatedAt"] for v in kiko_after_stock["product"]["variants"] if v["id"]==shade["id"])
payload={"id":kiko["id"],"expectedUpdatedAt":kiko["updatedAt"],"name":kiko["name"],"slug":kiko["slug"],"description":(kiko["description"] or "")+" CI description only","price":kiko["price"],"compareAtPrice":kiko["compareAtPrice"],"categoryId":kiko["categoryId"],"images":kiko["images"],"variantPatch":True,"variants":[],"isActive":kiko["isActive"],"isFeatured":kiko["isFeatured"]}
request("/api/products","PUT",payload,owner)
saved,_=request("/api/products?id="+kiko["id"],cookie=owner)
saved_shade=next(v for v in saved["product"]["variants"] if v["id"]==shade["id"])
assert saved_shade["inventory"]==shade["inventory"]+1 and saved_shade["updatedAt"]==stock_version
request("/api/products","PUT",{**payload,"expectedUpdatedAt":saved["product"]["updatedAt"],"variants":[{"id":shade["id"],"inventory":shade["inventory"],"expectedUpdatedAt":shade["updatedAt"]}]},owner,409)

request("/api/products","PUT",{"id":p["id"],"expectedUpdatedAt":p["updatedAt"],"name":"CI archived product","slug":p["slug"],"description":p["description"],"price":p["price"],"inventory":3,"images":p["images"],"categoryId":p["categoryId"],"variants":[],"isActive":False,"isFeatured":False},owner)
archived,_=request("/api/products?id="+p["id"],cookie=owner)
assert archived["product"]["isActive"] is False
revision,_=request("/api/content",cookie=owner)
draft={**revision["content"],"heroTitle":"CI draft headline"}
published,_=request("/api/content","PUT",{"content":draft,"version":revision["version"]},owner)
assert published["content"]["heroTitle"]=="CI draft headline"
request("/api/content","PUT",{"content":draft,"version":revision["version"]},owner,409)
restored,_=request("/api/content","PUT",{"undo":True,"version":published["version"]},owner)
assert restored["content"]==revision["content"]
request("/api/discounts","POST",{"code":"CIADMIN","kind":"PERCENT","amount":10,"minimumMinor":0,"maxUses":2,"active":False},owner,201)
request("/api/discounts","PATCH",{"code":"CIADMIN","active":True},owner)
request("/api/discounts","PATCH",{"code":"CIADMIN","active":False},owner)
settings,_=request("/api/settings",cookie=owner)
request("/api/settings","PUT",{"play":{"enabled":True,"tipText":"CI setting"},"pixels":settings["pixels"]},owner)
request("/api/settings","PUT",{"play":settings["play"],"pixels":settings["pixels"]},owner)
# Role fixture: owner confirmation is required for every staff mutation.
users={}
for scope,ip in [("CATALOG","192.0.2.102"),("FULFILMENT","192.0.2.103"),("ANALYTICS","192.0.2.104")]:
    email=scope.lower()+"@example.test"
    staff,_=request("/api/staff","POST",{"name":"CI "+scope,"email":email,"password":password,"scope":scope,"ownerPassword":password},owner,201)
    users[scope]=(staff,login(email,password,ip))
catalog=users["CATALOG"][1];fulfil=users["FULFILMENT"][1];analytics=users["ANALYTICS"][1]
request("/api/products",cookie=catalog)
request("/api/export?kind=products&meta=1",cookie=catalog)
request("/api/export?kind=orders",cookie=catalog,expected=403)
request("/api/products","PATCH",{"action":"merchantBatch","confirm":True,"rows":[]},catalog,403)
request("/api/export?kind=orders&meta=1",cookie=fulfil)
csv,headers=request("/api/export?kind=orders&page=1",cookie=fulfil,raw=True)
assert "X-Export-Pages" in headers and not any(x in csv.splitlines()[0].lower() for x in (b"email",b"phone",b"address",b"customer"))
request("/api/export?kind=products",cookie=fulfil,expected=403)
request("/api/analytics?days=7",cookie=analytics)
request("/api/products",cookie=analytics,expected=403)
request("/api/settings",cookie=analytics,expected=403)
request("/api/staff",cookie=catalog,expected=403)
staff=users["CATALOG"][0]
request("/api/staff","PATCH",{"id":staff["id"],"scope":"CATALOG","active":False,"ownerPassword":password},owner)
request("/api/products",cookie=catalog,expected=401)
# Fifth valid privileged action: revoke owner token and prove stale logout clears it.
request("/api/auth/revoke","POST",{"ownerPassword":password},owner)
request("/api/settings",cookie=owner,expected=401)
_,headers=request("/api/auth/logout","POST",{},owner)
assert "Max-Age=0" in headers["Set-Cookie"]
new=login("owner@example.test",password,"192.0.2.105")
request("/api/settings",cookie=new)
request("/api/auth/logout","POST",{},new)
print("Isolated CMS, media, stock preview/apply, content version/undo, discounts, settings, export roles, staff revocation and owner logout checks passed.")
