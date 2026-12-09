#!/usr/bin/env python3
"""Stage a verified successful main-branch artifact directly on the VPS; never activates it."""
import argparse, hashlib, json, os, pathlib, re, shutil, stat, subprocess, sys, tempfile, urllib.error, urllib.parse, urllib.request, zipfile

REPO="zaydattique/eclatbytuba"
API="https://api.github.com/repos/"+REPO
ROOT=pathlib.Path("/root/eclat-deploy")
TOKEN_FILE=ROOT/".github-actions-token"
def read_actions_token():
    try:
        fd=os.open(TOKEN_FILE,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    except FileNotFoundError:return ""
    with os.fdopen(fd,"r") as f:
        info=os.fstat(f.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_uid!=0 or stat.S_IMODE(info.st_mode)!=0o600 or info.st_size>4096:
            raise SystemExit("Actions token must be a root-owned regular file with mode 0600")
        token=f.read().strip()
        if not token or any(c.isspace() for c in token):raise SystemExit("Invalid Actions token file")
        return token
FILES={"eclat-native.tar.gz","COMMIT","SHA256SUMS","UNPACKED_BYTES","bootstrap.py","configure-smtp.py","install-release.sh","upgrade-release.sh","install-node-runtime.sh","README.md"}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
def digest(path):
    with path.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def request(path,token,redirect=False):
    req=urllib.request.Request(API+path,headers={"Accept":"application/vnd.github+json","User-Agent":"EclatReleaseStage/1.0",**({"Authorization":"Bearer "+token} if token else {})})
    try:
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=30) as res:return json.load(res)
    except urllib.error.HTTPError as exc:
        if redirect and exc.code==302:
            url=exc.headers.get("Location","")
            if urllib.parse.urlsplit(url).scheme=="https":return url
        raise
def validate(path,sha):
    assert (path/"COMMIT").read_text().strip()==sha,"Wrong commit"
    assert {x.name for x in path.iterdir()}==FILES,"Unexpected package contents"
    assert all(x.is_file() and not x.is_symlink() for x in path.iterdir()),"Unsafe package"
    expected={}
    for line in (path/"SHA256SUMS").read_text().splitlines():
        m=re.fullmatch(r"([a-f0-9]{64}) [ *]([A-Za-z0-9._-]+)",line)
        assert m and m[2] in FILES-{"SHA256SUMS"} and m[2] not in expected,"Invalid manifest"
        expected[m[2]]=m[1]
    assert set(expected)==FILES-{"SHA256SUMS"},"Incomplete manifest"
    for name,value in expected.items():assert digest(path/name)==value,"Checksum mismatch: "+name
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("sha");ap.add_argument("--source",type=pathlib.Path,default=ROOT/"smtp-source")
    a=ap.parse_args()
    if os.geteuid()!=0 or not re.fullmatch("[a-f0-9]{40}",a.sha):raise SystemExit("Run as root with exact full SHA")
    os.umask(0o077)
    origin=subprocess.check_output(["git","-C",str(a.source),"remote","get-url","origin"],text=True).strip()
    parsed=urllib.parse.urlsplit(origin)
    if parsed.scheme!="https" or parsed.hostname!="github.com" or parsed.path.rstrip("/").removesuffix(".git")!="/"+REPO:raise SystemExit("Expected the dedicated HTTPS repository remote")
    subprocess.run(["git","-C",str(a.source),"fetch","origin","main"],check=True)
    actual=subprocess.check_output(["git","-C",str(a.source),"rev-parse","origin/main"],text=True).strip()
    if actual!=a.sha:raise SystemExit("Expected SHA no longer matches origin/main")
    token=read_actions_token()
    if not token:
        result=subprocess.run(["git","-C",str(a.source),"credential","fill"],input="url="+origin+"\n\n",text=True,capture_output=True,env={**os.environ,"GIT_TERMINAL_PROMPT":"0"})
        token=next((line.split("=",1)[1] for line in result.stdout.splitlines() if line.startswith("password=")),"")
    print("Checking successful main verification...",flush=True)
    runs=request("/actions/runs?branch=main&event=push&head_sha="+a.sha+"&per_page=30",token).get("workflow_runs",[])
    run=next((r for r in runs if r.get("name")=="P0 isolated verification" and r.get("head_sha")==a.sha and r.get("head_branch")=="main" and r.get("conclusion")=="success"),None)
    if not run:raise SystemExit("No successful matching main verification. No files changed.")
    artifacts=request("/actions/runs/"+str(run["id"])+"/artifacts?per_page=100",token).get("artifacts",[])
    artifact=next((x for x in artifacts if x["name"]=="eclat-native-release" and not x["expired"] and re.fullmatch("sha256:[a-f0-9]{64}",x.get("digest",""))),None)
    if not artifact:raise SystemExit("No unexpired verified native release artifact")
    base=ROOT/"artifacts";base.mkdir(mode=0o700,parents=True,exist_ok=True)
    dest=base/a.sha
    if dest.exists():
        validate(dest,a.sha);print("VERIFIED",dest);return
    if shutil.disk_usage(base).free<artifact["size_in_bytes"]*2+2147483648:raise SystemExit("Insufficient disk headroom")
    with tempfile.TemporaryDirectory(prefix=".stage-",dir=base) as d:
        tmp=pathlib.Path(d);archive=tmp/"release.zip";out=tmp/"package";out.mkdir()
        print("Downloading verified release artifact...",flush=True)
        signed=request("/actions/artifacts/"+str(artifact["id"])+"/zip",token,redirect=True)
        if not isinstance(signed,str):raise SystemExit("No signed download URL")
        with urllib.request.urlopen(signed,timeout=120) as response,archive.open("wb") as target:
            if urllib.parse.urlsplit(response.geturl()).scheme!="https":raise SystemExit("Invalid download transport")
            downloaded=0; last=-1
            while chunk:=response.read(1024*1024):
                target.write(chunk); downloaded+=len(chunk)
                percent=min(100,downloaded*100//artifact["size_in_bytes"])
                if percent//10!=last:
                    last=percent//10;print(f"Download: {percent}%",flush=True)
        print("Checking artifact digest and extracting...",flush=True)
        if archive.stat().st_size!=artifact["size_in_bytes"] or digest(archive)!=artifact["digest"].split(":",1)[1]:raise SystemExit("GitHub artifact checksum mismatch")
        with zipfile.ZipFile(archive) as z:
            if set(z.namelist())!=FILES or len(z.infolist())!=len(FILES):raise SystemExit("Unexpected ZIP members")
            if sum(x.file_size for x in z.infolist())>shutil.disk_usage(base).free-2147483648:raise SystemExit("Insufficient extraction space")
            for info in z.infolist():
                if info.is_dir() or ((info.external_attr>>16)&0o170000) not in (0,0o100000):raise SystemExit("Unsafe ZIP member")
                with z.open(info) as src,(out/info.filename).open("xb") as dst:shutil.copyfileobj(src,dst)
        validate(out,a.sha);archive.unlink();out.rename(dest)
    print("VERIFIED",dest,"run",run["id"])
if __name__=="__main__":
    try:main()
    except urllib.error.HTTPError as exc:raise SystemExit("GitHub access or download failed: HTTP "+str(exc.code)+". For authentication errors, verify the root-only Actions read token.")
