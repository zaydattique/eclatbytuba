"""Synthetic isolated container workflow verification."""
import json, os, sys, urllib.request, urllib.error
assert os.environ.get("CI") == "true"
base="http://127.0.0.1:3301"
owner=sys.argv[1]
def request(path, method="GET", data=None, cookie=owner, expected=200):
    headers={"Origin":"https://admin.example.test","Content-Type":"application/json"}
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
