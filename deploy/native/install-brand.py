#!/usr/bin/env python3
"""Install only allowlisted brand assets from the owner-provided ZIP into Eclat media."""
import os,pathlib,sys,zipfile,tempfile
if os.geteuid()!=0 or len(sys.argv)!=2:raise SystemExit("Usage: root python3 install-brand.py brand.zip")
dest=pathlib.Path("/srv/eclatbytuba/media/public/brand")
dest.mkdir(mode=0o755,parents=True,exist_ok=True)
files={"04-website/logo.webp":"logo.webp","04-website/hero-desktop.webp":"hero-desktop.webp","04-website/hero-small.webp":"hero-small.webp","04-website/hero-mobile.webp":"hero-mobile.webp","04-website/og.jpg":"og.jpg","02-icons/favicon.ico":"favicon.ico","02-icons/icon-32.png":"icon-32.png","02-icons/icon-180.png":"icon-180.png","02-icons/icon-192.png":"icon-192.png","02-icons/icon-512.png":"icon-512.png","05-email/order-header.jpg":"order-header.jpg"}
with zipfile.ZipFile(sys.argv[1]) as z:
    assets={}
    for source,target in files.items():
        info=z.getinfo(source)
        if info.file_size>500000:raise SystemExit("Oversized asset: "+source)
        assets[target]=z.read(info)
    for target,content in assets.items():
        fd,tmp=tempfile.mkstemp(dir=dest)
        with os.fdopen(fd,"wb") as out:out.write(content)
        os.chmod(tmp,0o644)
        os.replace(tmp,dest/target)
print("Installed "+str(len(assets))+" brand assets in isolated Eclat media.")
