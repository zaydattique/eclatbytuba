import json,sys
with open(sys.argv[1],encoding="utf-8") as f:d=json.load(f)
if "error" in d:raise SystemExit("Dependency audit could not complete")
print("Production vulnerability counts:",d.get("metadata",{}).get("vulnerabilities",{}))
for a in d.get("advisories",{}).values():
    if a.get("severity") in ("high","critical"):
        print(a.get("severity"),a.get("module_name"),a.get("title"),"patched:",a.get("patched_versions"),a.get("url"))
for name,a in d.get("vulnerabilities",{}).items():
    if a.get("severity") in ("high","critical"):
        print(a.get("severity"),name,"range:",a.get("range"),"fix:",a.get("fixAvailable"))
