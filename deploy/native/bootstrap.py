#!/usr/bin/env python3
"""Root-only, one-time configuration for an isolated native deployment.
Does not touch existing databases, Nginx, PM2 or DNS."""
import getpass, hashlib, os, pathlib, re, secrets, subprocess
if os.geteuid()!=0:raise SystemExit("Run as root")
root=pathlib.Path("/etc/eclatbytuba")
if root.exists():raise SystemExit("Existing configuration will not be overwritten")
def email(prompt,default=""):
    v=(input(prompt).strip() or default).lower()
    if not re.fullmatch(r"[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",v):raise SystemExit("Invalid email")
    return v
def write(path,items):
    fd=os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    with os.fdopen(fd,"w",encoding="utf-8") as out:
        for k,v in items.items():
            if any(ch in v for ch in ("'","\n","\r","\x00")):raise ValueError("Invalid config value")
            out.write(k+"='"+v+"'\n")
def pg(sql,db="postgres"):
    return subprocess.run(["runuser","-u","postgres","--","psql","-X","-q","-v","ON_ERROR_STOP=1","-d",db],input=sql,text=True,check=True)
def main():
    if subprocess.run(["id","eclat"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:raise SystemExit("Existing eclat user; inspect manually")
    p=subprocess.run(["runuser","-u","postgres","--","psql","-XAt","-d","postgres","-c","SELECT 1 FROM pg_roles WHERE rolname='eclat_app' UNION ALL SELECT 1 FROM pg_database WHERE datname='eclatbytuba';"],capture_output=True,text=True,check=True)
    if p.stdout.strip():raise SystemExit("Existing database or role; inspect manually")
    admin=email("Admin login [admin@eclatbytuba.store]: ","admin@eclatbytuba.store")
    password=getpass.getpass("New owner password (16-128 characters): ")
    if not 16<=len(password)<=128 or password!=getpass.getpass("Repeat password: "):raise SystemExit("Password mismatch or length invalid")
    merchant=email("Merchant notification inbox: ")
    support=email("Customer support / reply-to inbox: ")
    sender=email("Verified Resend sender [orders@eclatbytuba.store]: ","orders@eclatbytuba.store")
    key=getpass.getpass("Resend sending API key (blank for staging): ").strip()
    if key and not re.fullmatch(r"re_[A-Za-z0-9_-]+",key):raise SystemExit("Invalid API key")
    salt=secrets.token_bytes(16); hashed="pbkdf2-sha256$600000$"+salt.hex()+"$"+hashlib.pbkdf2_hmac("sha256",password.encode(),salt,600000).hex()
    pgpass=secrets.token_hex(32)
    url="postgresql://eclat_app:"+pgpass+"@127.0.0.1:5432/eclatbytuba?schema=public"
    common={"DATABASE_URL":url,"NODE_ENV":"production","NEXT_TELEMETRY_DISABLED":"1"}
    root.mkdir(mode=0o700)
    write(root/"web.env",{**common,"COD_CHECKOUT_ENABLED":"false","STORE_SUPPORT_EMAIL":support})
    write(root/"admin.env",{**common,"AUTH_SECRET":secrets.token_hex(48),"ADMIN_EMAIL":admin,"ADMIN_PASSWORD_HASH":hashed,"ECLAT_MEDIA_DIR":"/srv/eclatbytuba/media/public"})
    write(root/"email.env",{**common,"RESEND_API_KEY":key,"EMAIL_FROM":"Éclat by Tuba <"+sender+">","MERCHANT_ORDER_EMAIL":merchant,"STORE_SUPPORT_EMAIL":support})
    pg("CREATE ROLE eclat_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD '"+pgpass+"';\nCREATE DATABASE eclatbytuba OWNER eclat_app;\nREVOKE CONNECT ON DATABASE eclatbytuba FROM PUBLIC;\n")
    subprocess.run(["useradd","--system","--user-group","--home-dir","/srv/eclatbytuba","--shell","/usr/sbin/nologin","eclat"],check=True)
    for d in ["/opt/eclatbytuba/releases","/srv/eclatbytuba/media/public/catalog","/srv/eclatbytuba/media/public/uploads"]:
        pathlib.Path(d).mkdir(parents=True,exist_ok=True,mode=0o755)
    subprocess.run(["chown","eclat:eclat","/srv/eclatbytuba/media/public/uploads"],check=True)
    pathlib.Path("/srv/eclatbytuba/media/private").mkdir(mode=0o700,exist_ok=True)
    print("Isolated database, account and root-only configuration created. Checkout remains disabled. No secrets printed.")
if __name__=="__main__":main()
