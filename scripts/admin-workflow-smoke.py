"""Synthetic isolated container workflow verification."""
import json, os, sys, urllib.request, urllib.error
assert os.environ.get("CI") == "true"
base="http://127.0.0.1:3301"
owner=sys.argv[1]
def request(path, method="GET", data=None, cookie=owner, expected=200):
    headers={"Origin":os.environ.get("NEXT_PUBLIC_ADMIN_URL","https://admin.example.test"),"Content-Type":"application/json"}
    if cookie:headers["Cookie"]=cookie
    req=urllib.request.Request(base+path,headers=headers,data=None if data is None else json.dumps(data).encode(),method=method)
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            assert r.status==expected,(path,r.status,expected)
            content=r.read()
            return (json.loads(content) if content and "application/json" in r.headers.get("Content-Type","") else content),r.headers
    except urllib.error.HTTPError as e:
        assert e.code==expected,(path,e.code,expected,e.read())
        return None,e.headers
staff,_=request("/api/staff","POST",{"name":"CI Catalogue","email":"catalogue@example.test","scope":"CATALOG","password":"synthetic-staff-password-2026"},expected=201)
assert "passwordHash" not in staff
_,h=request("/api/auth/login","POST",{"email":staff["email"],"password":"synthetic-staff-password-2026"},cookie=None)
cookie=h.get("Set-Cookie").split(";")[0]
request("/api/products",cookie=cookie)
request("/api/orders/not-real",cookie=cookie,expected=403)
request("/api/settings",cookie=cookie,expected=403)
request("/api/export?kind=orders",cookie=cookie,expected=403)
request("/api/staff","PATCH",{"id":staff["id"],"scope":"CATALOG","active":False})
request("/api/products",cookie=cookie,expected=401)
rows,_=request("/api/inventory")
r=next(x for x in rows if not x["variant"])
change={"id":r["id"],"variant":False,"inventory":r["inventory"]+2,"version":r["version"]}
result,_=request("/api/inventory","POST",{"rows":[change],"reason":"CI stock adjustment","apply":False})
assert not result["applied"]
result,_=request("/api/inventory","POST",{"rows":[change],"reason":"CI stock adjustment","apply":True})
assert result["applied"] and result["changes"][0]["newStock"]==r["inventory"]+2
request("/api/inventory","POST",{"rows":[change],"reason":"CI stale stock","apply":True},expected=409)
request("/api/discounts","POST",{"code":"CI-SMOKE","kind":"FIXED","amount":5000,"minimumMinor":0,"maxUses":2,"active":True,"expiresAt":None},expected=201)
request("/api/discounts","PATCH",{"code":"CI-SMOKE","active":False})
print("Admin workflow checks passed: staff scopes, session revocation, stock preview/commit/conflict and discount management.")

# Create a real synthetic catalogue item via the same admin API used by staff.
# This isolated runner is disposable; the production database is never accessed.
web="http://127.0.0.1:3300"
def storefront(path):
    with urllib.request.urlopen(web+path,timeout=30) as r:return r.read().decode()
example=json.loads(storefront("/api/shopping?slug=rhode-lip-tint"))["product"]
created,_=request("/api/products","POST",{"name":"CI Pink Everyday Lip Gloss","slug":"ci-pink-everyday-lip-gloss","description":"Pink gloss for everyday makeup.","price":500,"inventory":3,"categoryId":example["categoryId"],"isActive":True,"isFeatured":True,"images":[]},expected=201)
slug=created["product"]["slug"]
assert json.loads(storefront("/api/shopping?slug="+slug))["product"]["inventory"]==3
assert slug in storefront("/products?look=pink&budget=1000&stock=1")
assert slug in storefront("/products?selection="+slug)
assert slug in storefront("/sitemap.xml")
assert slug in storefront("/")
photo_page,_=request("/products?readiness=photos")
assert slug.encode() in photo_page and b"Missing photos:" in photo_page
identity_page,_=request("/products?readiness=identity")
assert slug.encode() in identity_page and b"Identity details to check:" in identity_page
print("Dynamic admin product reaches quick shop, mood/budget, shared selection, featured home, sitemap and listing checks.")
