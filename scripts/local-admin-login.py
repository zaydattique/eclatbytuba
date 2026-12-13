"""Obtain a disposable local admin session for tests only; never contact production."""
import json,os,urllib.request
assert os.environ.get("CI")=="true"
from urllib.parse import urlsplit
db=urlsplit(os.environ["DATABASE_URL"])
assert db.hostname=="127.0.0.1" and db.path=="/eclat_test"
base="http://127.0.0.1:3301"
origin=os.environ["NEXT_PUBLIC_ADMIN_URL"]
payload=json.dumps({"email":"owner@example.test","password":"isolated-ci-password-long"}).encode()
req=urllib.request.Request(base+"/api/auth/login",data=payload,headers={"Content-Type":"application/json","Origin":origin},method="POST")
with urllib.request.urlopen(req,timeout=30) as r:
    assert r.status==200
    cookie=next(x for x in r.headers.get_all("Set-Cookie",[]) if x.startswith("eclat_session="))
    assert "httponly" in cookie.lower() and "secure" in cookie.lower()
    print(cookie.split(";",1)[0])
