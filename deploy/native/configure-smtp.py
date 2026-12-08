#!/usr/bin/env python3
"""Update only the dedicated Eclat mail configuration; never print secrets."""
import getpass, os, pathlib, re, shlex, tempfile
if os.geteuid()!=0:raise SystemExit("Run as root")
p=pathlib.Path("/etc/eclatbytuba/email.env")
if not p.is_file() or p.is_symlink() or p.stat().st_uid!=0 or p.stat().st_mode&0o077:raise SystemExit("Unsafe or missing email.env")
cfg={}
for line in p.read_text().splitlines():
    if not line.strip() or line.startswith("#"):continue
    k,v=line.split("=",1)
    parsed=shlex.split(v)
    if len(parsed)!=1:raise SystemExit("Unexpected config format")
    cfg[k]=parsed[0]
user=input("SpaceMail mailbox [zayd@threezero.agency]: ").strip() or "zayd@threezero.agency"
if not re.fullmatch(r"[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",user):raise SystemExit("Invalid mailbox")
password=getpass.getpass("SpaceMail mailbox password: ")
if not password or any(c in password for c in ("\n","\r","\x00")):raise SystemExit("Invalid password")
port=input("TLS port [465] (587 for STARTTLS): ").strip() or "465"
if port not in ("465","587"):raise SystemExit("Invalid port")
cfg.pop("RESEND_API_KEY",None)
cfg.update(SMTP_HOST="mail.spacemail.com",SMTP_PORT=port,SMTP_USER=user,SMTP_PASSWORD=password,EMAIL_FROM="Éclat by Tuba <"+user+">")
# systemd EnvironmentFile double quote syntax; dollars are literal, not shell-expanded.
def quote(v):return '"'+v.replace("\\","\\\\").replace('"','\\"')+'"'
fd,tmp=tempfile.mkstemp(dir=p.parent,prefix=".email-")
try:
    with os.fdopen(fd,"w",encoding="utf-8") as out:
        for k,v in cfg.items():out.write(k+"="+quote(v)+"\n")
    os.chmod(tmp,0o600)
    os.replace(tmp,p)
finally:
    if os.path.exists(tmp):os.unlink(tmp)
print("SpaceMail SMTP configured privately. No messages sent; run the smoke test before enabling the timer.")
