#!/usr/bin/env python3
"""Recover only archived Shopify product image URLs. Never alter the catalogue source."""
import argparse, concurrent.futures, hashlib, io, json, pathlib, re, time, urllib.parse, urllib.request
from PIL import Image, ImageOps
Image.MAX_IMAGE_PIXELS = 40_000_000
ROOT=pathlib.Path(__file__).resolve().parents[1]
MAX_BYTES=25*1024*1024
def read_catalog():
    products=[]
    for p in sorted((ROOT/"packages/db/src").glob("catalog-chunk-*.ts")):
        text=p.read_text(encoding="utf-8")
        start=text.index("["); data,_=json.JSONDecoder().raw_decode(text[start:]);products.extend(data)
    if len(products)!=68 or len({p["slug"] for p in products})!=68:raise RuntimeError("Unexpected catalogue; review before recovery")
    return products
def recover(url,output):
    key=hashlib.sha256(url.encode()).hexdigest()[:32]
    for attempt in range(3):
        try:
            src=urllib.parse.urlsplit(url)
            if src.scheme!="https" or src.hostname!="cdn.shopify.com":raise ValueError("Unapproved image source")
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"EclatCatalogRecovery/1.0"}),timeout=20) as res:
                final=urllib.parse.urlsplit(res.geturl())
                if final.scheme!="https" or final.hostname!="cdn.shopify.com":raise ValueError("Unexpected redirect")
                raw=res.read(MAX_BYTES+1)
            if len(raw)>MAX_BYTES:raise ValueError("Image too large")
            with Image.open(io.BytesIO(raw)) as check:check.verify()
            with Image.open(io.BytesIO(raw)) as image:
                formats={"PNG":"png","JPEG":"jpg","WEBP":"webp","GIF":"gif"}
                if image.format not in formats:raise ValueError("Unsupported image format")
                ext=formats[image.format]; width,height=image.size
                if width<64 or height<64:raise ValueError("Invalid product image dimensions")
                original=output/"originals"/(key+"."+ext); original.write_bytes(raw)
                image=ImageOps.exif_transpose(image);image.thumbnail((1600,1600))
                image=image.convert("RGBA" if "A" in image.getbands() else "RGB")
                webp=output/"webp"/(key+".webp");image.save(webp,"WEBP",quality=86,method=6)
                return {"status":"recovered","original":str(original.relative_to(output)),"webp":str(webp.relative_to(output)),"width":width,"height":height,"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"mediaUrl":"/media/catalog/"+key+".webp"}
        except Exception as e:
            last=str(e)[:220]
            time.sleep(attempt)
    return {"status":"missing","error":last}
def main():
    ap=argparse.ArgumentParser();ap.add_argument("--output",type=pathlib.Path,required=True);a=ap.parse_args()
    for d in ("originals","webp"): (a.output/d).mkdir(parents=True,exist_ok=True)
    products=read_catalog();urls=sorted({u for p in products for u in p.get("images",[])})
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results=dict(zip(urls,pool.map(lambda u:recover(u,a.output),urls)))
    report={"products":len(products),"sourceUrls":len(urls),"recovered":sum(v["status"]=="recovered" for v in results.values()),"images":results,"productsWithoutImages":[p["slug"] for p in products if not p.get("images")],"productsWithMissingImages":[p["slug"] for p in products if any(results[u]["status"]!="recovered" for u in p.get("images",[]))]}
    (a.output/"recovery.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="images"},indent=2))
if __name__=="__main__":main()
