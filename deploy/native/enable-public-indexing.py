#!/usr/bin/env python3
"""Owner-approved, narrowly scoped Nginx indexing switch. Read-only unless --apply.
Never edits shared includes, other vhosts, upstream application or DNS.
"""
import argparse, os, pathlib, re, shutil, stat, subprocess, tempfile, time

HOST="eclatbytuba.store"
ADMIN="admin.eclatbytuba.store"
HEADER=re.compile(r'^([ \t]*)add_header[ \t]+X-Robots-Tag[ \t]+["\']noindex\s*,\s*nofollow["\'][ \t]*(?:always[ \t]*)?;[ \t]*(?:#.*)?$',re.I|re.M)
def run(*args):
    return subprocess.run(args,check=True,capture_output=True,text=True).stdout
def headers(host,path="/"):
    raw=run("curl","-fsS","--max-time","15","-D","-","-o","/dev/null","https://"+host+path)
    return [v.strip().lower() for v in re.findall(r"(?im)^x-robots-tag:\s*([^\r\n]+)",raw)]
def noindex(values):
    return any(re.search(r"\bnoindex\b",v) for v in values)
def candidate_files():
    result=subprocess.run(["nginx","-T"],check=True,capture_output=True,text=True)
    paths=set(re.findall(r"(?m)^# configuration file (/[^:\n]+):$",result.stdout))
    candidates=[]
    for p in sorted(paths):
        path=pathlib.Path(p).resolve()
        if not path.is_file() or not path.is_relative_to("/etc/nginx"):continue
        s=path.read_text()
        # Conservative: only dedicated storefront config files, not shared admin or other sites.
        groups=re.findall(r"(?m)^\s*server_name\s+([^;]+);",s)
        if len(groups)!=len(re.findall(r"(?m)^\s*server\s*\{",s)):continue
        names=[n for group in groups for n in group.split()]
        if HOST not in names or any(n not in {HOST,"www."+HOST} for n in names):continue
        matches=list(HEADER.finditer(s))
        if len(matches)!=1:continue
        match=matches[0]
        # Refuse directives nested in a location, map or other block.
        prefix=s[:match.start()]
        cleaned=re.sub(r'#[^\n]*|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'',"",prefix)
        if cleaned.count("{")-cleaned.count("}")!=1:continue
        candidates.append((path,s,match))
    # Enabled symlink and source file can resolve to the same path.
    return list({str(c[0]):c for c in candidates}.values())
def replace(path,data,mode,uid,gid):
    fd,tmp=tempfile.mkstemp(prefix=".eclat-index-",dir=path.parent)
    try:
        with os.fdopen(fd,"w") as f:f.write(data);f.flush();os.fsync(f.fileno())
        os.chmod(tmp,mode);os.chown(tmp,uid,gid);os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)
def main():
    ap=argparse.ArgumentParser();ap.add_argument("--apply",action="store_true");a=ap.parse_args()
    if os.geteuid()!=0:raise SystemExit("Run as root")
    public=headers(HOST);admin=headers(ADMIN,"/login")
    print("Public X-Robots-Tag:",public,"Admin:",admin,flush=True)
    if not noindex(admin):raise SystemExit("Admin noindex not verified; refusing changes.")
    if not noindex(public):print("Storefront has no noindex HTTP header; no changes.");return
    found=candidate_files()
    if len(found)!=1:raise SystemExit("Could not isolate one dedicated storefront server-level directive. No changes. Review nginx -T manually.")
    path,source,match=found[0]
    print("Dedicated storefront config:",path,flush=True)
    if not a.apply:print("Dry run only. Use --apply after reviewing path.");return
    # Preserve app's own noindex headers on private routes; remove only the staging override.
    revised=source[:match.start()]+match.group(1)+"# Eclat public storefront indexing enabled"+source[match.end():]
    info=path.stat();backup=pathlib.Path(tempfile.mkdtemp(prefix="eclat-index-",dir="/root"))/"nginx.conf"
    shutil.copy2(path,backup);os.chmod(backup,0o600)
    if path.read_text()!=source:raise SystemExit("Config changed during review; retry.")
    try:
        replace(path,revised,stat.S_IMODE(info.st_mode),info.st_uid,info.st_gid)
        run("nginx","-t");run("systemctl","reload","nginx")
        for _ in range(5):
            if not noindex(headers(HOST)) and headers(ADMIN,"/login")==admin:break
            time.sleep(2)
        else:raise RuntimeError("Public indexing/admin protection verification failed")
        for private in ("/cart","/wishlist","/checkout","/track"):
            if not noindex(headers(HOST,private)):raise RuntimeError("Private page noindex missing: "+private)
        # Check storefront health without submitting an order or touching data.
        run("curl","-fsS","--max-time","10","https://"+HOST+"/api/health")
    except BaseException:
        replace(path,source,stat.S_IMODE(info.st_mode),info.st_uid,info.st_gid)
        run("nginx","-t");run("systemctl","reload","nginx")
        raise
    print("Public indexing HTTP header enabled; admin header unchanged. Private backup:",backup)
    print("Check robots.txt and HTML robots; submit sitemap separately. No ranking or indexing guarantee.")
if __name__=="__main__":main()
