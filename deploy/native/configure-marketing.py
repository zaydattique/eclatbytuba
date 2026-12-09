#!/usr/bin/env python3
"""Private Meta settings. No provider request, restart or enablement is performed."""
import getpass, os, pathlib, re, tempfile
root=pathlib.Path("/etc/eclatbytuba")
def write(name, items):
    fd,p=tempfile.mkstemp(prefix=".marketing-",dir=root)
    try:
        with os.fdopen(fd,"w",encoding="utf-8") as f:
            for k,v in items.items():
                if any(ch in v for ch in ("'","\n","\r","\x00")):raise ValueError("Invalid setting")
                f.write(k+"='"+v+"'\n")
            f.flush();os.fsync(f.fileno())
        os.replace(p,root/name)
    finally:
        if os.path.exists(p):os.unlink(p)
def main():
    if os.geteuid()!=0 or not root.is_dir() or root.is_symlink() or root.stat().st_uid!=0:raise SystemExit("Root-only existing Eclat configuration required")
    dataset=input("Meta Pixel / Dataset ID (must match CMS): ").strip()
    version=input("Supported Graph API version (e.g. v25.0): ").strip()
    token=getpass.getpass("Meta CAPI access token: ").strip()
    test=input("Meta Test Events code (optional): ").strip()
    if not re.fullmatch(r"[0-9]{5,30}",dataset) or not re.fullmatch(r"v[0-9]+\.[0-9]+",version) or not re.fullmatch(r"[A-Za-z0-9._-]{20,4096}",token) or test and not re.fullmatch(r"[A-Za-z0-9_-]{1,80}",test):raise SystemExit("Invalid Meta configuration")
    if input("Replace existing Eclat marketing configuration, if any? Type YES: ")!="YES":raise SystemExit("No changes")
    write("marketing.env",{"META_CAPI_ACCESS_TOKEN":token,"META_GRAPH_VERSION":version,"META_TEST_EVENT_CODE":test})
    write("marketing-public.env",{"META_CAPI_ENABLED":"false","META_CAPI_DATASET_ID":dataset})
    print("Saved root-only files. Queue remains disabled. Confirm CMS ID and provider test before explicit activation.")
if __name__=="__main__":main()
