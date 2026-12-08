#!/usr/bin/env python3
"""Create isolated deployment configuration. No remote access, no DNS changes."""
import getpass, os, pathlib, re, secrets
from owner_password import password_hash
ROOT=pathlib.Path(__file__).resolve().parents[1]
def email(prompt):
    v=input(prompt).strip().lower()
    if not re.fullmatch(r"[^\s@'\x00-\x1f]+@[^\s@'\x00-\x1f]+\.[^\s@'\x00-\x1f]+",v):raise SystemExit("Invalid email")
    return v
def safe(v):
    if any(x in v for x in ("'","\n","\r","\x00")):raise SystemExit("Unsupported configuration characters")
    return "'"+v+"'"
target=ROOT/".env.vps.local"
if target.exists():raise SystemExit("Existing config will not be overwritten")
admin=email("Owner login email: ")
p=getpass.getpass("New admin password (16+ characters): ")
if p!=getpass.getpass("Repeat admin password: "):raise SystemExit("Passwords do not match")
merchant=email("Merchant order notification email: ")
support=email("Customer support email: ")
sender=email("Resend verified From email: ")
resend=getpass.getpass("Resend sending API key (leave blank for staging): ").strip()
if resend and not re.fullmatch(r"re_[A-Za-z0-9_-]+",resend):raise SystemExit("Invalid Resend key format")
domain=input("Store domain [eclatbytuba.store]: ").strip() or "eclatbytuba.store"
if not re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}",domain):raise SystemExit("Invalid domain")
admin_domain=input("Admin hostname [admin."+domain+"]: ").strip() or "admin."+domain
if not re.fullmatch(r"[a-z0-9.-]+\\.[a-z]{2,}",admin_domain):raise SystemExit("Invalid admin hostname")
pg=secrets.token_hex(32)
config={"POSTGRES_PASSWORD":pg,"DATABASE_URL":"postgresql://eclat:"+pg+"@db:5432/eclat?schema=public","AUTH_SECRET":secrets.token_hex(48),"ADMIN_EMAIL":admin,"ADMIN_PASSWORD_HASH":password_hash(p),"NEXT_PUBLIC_APP_URL":"https://"+domain,"NEXT_PUBLIC_ADMIN_URL":"https://"+admin_domain,"EMAIL_FROM":"Éclat by Tuba <"+sender+">","MERCHANT_ORDER_EMAIL":merchant,"STORE_SUPPORT_EMAIL":support,"RESEND_API_KEY":resend,"COD_CHECKOUT_ENABLED":"false","WEB_PORT":"3300","ADMIN_PORT":"3301"}
fd=os.open(target,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
with os.fdopen(fd,"w",encoding="utf-8") as f:
    for k,v in config.items():f.write(k+"="+safe(v)+"\n")
print("Created .env.vps.local (mode 0600). Checkout remains closed. No credentials printed.")
