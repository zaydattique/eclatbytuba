#!/usr/bin/env python3
"""Prepare immutable upstream OFL font files; no Google Fonts CSS fetch at build/runtime."""
import hashlib,pathlib,time,urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE="https://raw.githubusercontent.com/google/fonts/8b11abe44fd77de37dc0b451d782c2b21335d684/ofl/plusjakartasans/"
def digest(data):return hashlib.sha1(("blob "+str(len(data))+"\0").encode()+data).hexdigest()
for source,target,expected in [
 ("PlusJakartaSans%5Bwght%5D.ttf","PlusJakartaSans.ttf","0cb13a998ed525ba226d911b10d6c4c4f923a961"),
 ("OFL.txt","OFL.txt","ea69b0ca12a02556c436680ea0a159efb7a748fa")
]:
    data=None
    for app in ("web","admin"):
        p=ROOT/"apps"/app/"src/app/fonts"/target
        if p.is_file() and digest(p.read_bytes())==expected:
            data=p.read_bytes();break
    if data is None:
        for attempt in range(4):
            try:
                with urllib.request.urlopen(BASE+source,timeout=20) as r:data=r.read(1024*1024)
                if digest(data)!=expected:raise ValueError("Pinned font blob mismatch")
                break
            except Exception:
                if attempt==3:raise
                time.sleep(2**attempt)
    for app in ("web","admin"):
        p=ROOT/"apps"/app/"src/app/fonts"/target
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_bytes(data)
print("Pinned Plus Jakarta Sans and OFL license verified")
