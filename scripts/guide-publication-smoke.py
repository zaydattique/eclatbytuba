"""Synthetic local-only guide publication and discovery workflow."""
import os,json,urllib.request,urllib.error,urllib.parse,pathlib
from PIL import Image
db=urllib.parse.urlsplit(os.environ["DATABASE_URL"])
assert os.environ.get("CI")=="true" and db.hostname=="127.0.0.1" and db.path=="/eclat_test"
web="http://127.0.0.1:"+str(int(os.environ.get("ECLAT_GUIDE_WEB_PORT","13300")));admin="http://127.0.0.1:"+str(int(os.environ.get("ECLAT_GUIDE_ADMIN_PORT","13301")))
def call(base,path,method="GET",data=None,cookie=None,status=200):
    h={"Origin":os.environ["NEXT_PUBLIC_ADMIN_URL"],"Content-Type":"application/json","X-Real-IP":"192.0.2.112"}
    if cookie:h["Cookie"]=cookie
    req=urllib.request.Request(base+path,headers=h,data=json.dumps(data).encode() if data is not None else None,method=method)
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            assert r.status==status,(path,r.status,status)
            return r.read().decode(),r.headers
    except urllib.error.HTTPError as e:
        assert e.code==status,(path,e.code,status,e.read())
        return "",e.headers
_,headers=call(admin,"/api/auth/login","POST",{"email":"owner@example.test","password":"isolated-ci-password-long"})
cookie=headers["Set-Cookie"].split(";",1)[0]
call(admin,"/api/guides",status=401)
rows=json.loads(call(admin,"/api/guides",cookie=cookie)[0])["guides"]
assert len(rows)==28
slug="ci-guide-publication";path="/guides/"+slug
content={"slug":slug,"title":"CI guide publication","desc":"Synthetic guide content","kind":"lip-sets","products":["rhode-lip-tint"],"sections":[["Choose a lip shade","Synthetic text only"]],"links":[],"image":"/media/catalog/ci-fixture.webp"}
def mutate(action,version=None,status=200):
    return json.loads(call(admin,"/api/guides","POST",{"slug":slug,"action":action,"version":version,"content":content},cookie,status)[0] or "{}")
def discovered(published):
    call(web,path,status=200 if published else 404)
    for index in ["/guides","/site-map","/sitemap.xml","/sitemap-images.xml"]:
        assert (path in call(web,index)[0])==published,(index,published)
r=mutate("create",status=201);discovered(False)
mutate("publish",r["version"],400)
media=pathlib.Path(os.environ["ECLAT_MEDIA_DIR"])
assert media.is_absolute() and not str(media).startswith("/srv/")
(media/"catalog").mkdir(parents=True,exist_ok=True)
Image.new("RGB",(16,16),(220,180,190)).save(media/"catalog"/"ci-fixture.webp")
r=mutate("publish",r["version"]);discovered(True)
assert "CI guide publication" in call(web,path)[0]
assert "/authors/zaid-attique" not in call(web,path)[0], "Unassigned guides must not gain a personal byline"
assert "/authors/zaid-attique" in call(web,"/sitemap.xml")[0]
profile=call(web,"/authors/zaid-attique")[0]
assert "ProfilePage" in profile and "Zaid Attique" in profile and path not in profile
assert "/authors/zaid-attique" in call(web,"/guides/rhode-lip-peptide-pakistan")[0]
content["author"]="zaid-attique"
r=mutate("publish",r["version"])
assert path in call(web,"/authors/zaid-attique")[0]
assert "Zayd A." in call(web,path)[0]
content["author"]="store"
r=mutate("publish",r["version"])
assert path not in call(web,"/authors/zaid-attique")[0]

old=r["version"];content["title"]="CI unpublished revision"
r=mutate("save",old);assert "CI unpublished revision" not in call(web,path)[0]
mutate("publish",old,409)
r=mutate("unpublish",r["version"]);discovered(False)
r=mutate("archive",r["version"]);discovered(False)
r=mutate("restore",r["version"]);discovered(False)
print("Guide publication: authenticated draft, publish, sitemap inclusion, draft isolation, conflict, unpublish, archive and restore passed.")

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
try:
    urllib.request.build_opener(NoRedirect()).open(web+"/collections/all",timeout=30)
    raise AssertionError("Expected permanent legacy redirect")
except urllib.error.HTTPError as e:
    assert e.code==301 and urllib.parse.urlsplit(e.headers["Location"]).path=="/products"
# Verify pre-existing guide links disappear from actual storefront surfaces, not only the directory.
existing=next(x for x in rows if x["slug"]=="rhode-lip-peptide-pakistan")
def existing_action(action,version):
    return json.loads(call(admin,"/api/guides","POST",{"slug":existing["slug"],"action":action,"version":version,"content":existing["draft"]},cookie)[0])
unpublished=existing_action("unpublish",existing["version"])
try:
    call(web,"/guides/"+existing["slug"],status=404)
    for surface in ["/","/guides","/site-map","/delivery/lahore","/guides/rhode-vs-kiko","/sitemap.xml"]:
        assert "/guides/"+existing["slug"] not in call(web,surface)[0],surface
finally:
    existing_action("publish",unpublished["version"])
print("Real legacy alias and existing-guide discovery exclusion passed.")
