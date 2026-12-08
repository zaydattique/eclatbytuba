#!/usr/bin/env python3
"""Transactional SMTP transport. No passwords or customer data in output."""
import pathlib, email.policy, email.utils, json, os, re, smtplib, ssl, sys
from email.message import EmailMessage
def send(payload, env=os.environ, smtp_ssl=smtplib.SMTP_SSL, smtp_plain=smtplib.SMTP):
    stage="connect"
    server=None
    try:
        user=env["SMTP_USER"]
        password=env["SMTP_PASSWORD"]
        host=env.get("SMTP_HOST","mail.spacemail.com")
        port=int(env.get("SMTP_PORT","465"))
        # Never send credentials over unencrypted SMTP.
        if host!="mail.spacemail.com" or port not in (465,587):
            return "SMTP_REJECTED"
        sender=env["EMAIL_FROM"]
        recipient=payload["to"]
        address=lambda v: re.fullmatch(r"[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+",v) is not None
        if not address(user) or not address(recipient) or email.utils.parseaddr(sender)[1].lower()!=user.lower():
            return "SMTP_REJECTED"
        key=payload["jobId"]
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,120}",key):return "SMTP_REJECTED"
        message_id="<eclat."+key+"@"+user.split("@",1)[1].lower()+">"
        msg=EmailMessage(policy=email.policy.SMTP)
        msg["From"]=sender
        msg["To"]=recipient
        msg["Subject"]=payload["subject"]
        msg["Message-ID"]=message_id
        msg["Date"]=email.utils.formatdate(localtime=False)
        if env.get("STORE_SUPPORT_EMAIL"):msg["Reply-To"]=env["STORE_SUPPORT_EMAIL"]
        msg.set_content(payload["text"])
        msg.add_alternative(payload["html"],subtype="html")
        if "cid:eclat-brand-header" in payload["html"] and env.get("ECLAT_EMAIL_HEADER"):
            banner=pathlib.Path(env["ECLAT_EMAIL_HEADER"]).read_bytes()
            if len(banner)>500000 or not banner.startswith(b"\xff\xd8"):return "SMTP_REJECTED"
            msg.get_payload()[-1].add_related(banner,maintype="image",subtype="jpeg",cid="<eclat-brand-header>",disposition="inline")
        elif "cid:eclat-brand-header" in payload["html"]:
            # CI and non-native clients: preserve accessible brand text and public image fallback.
            msg.get_payload()[-1].set_content(payload["html"].replace("cid:eclat-brand-header","https://eclatbytuba.store/media/brand/order-header.jpg"),subtype="html")
        context=ssl.create_default_context()
        if port==465:
            server=smtp_ssl(host,port,timeout=12,context=context)
        else:
            server=smtp_plain(host,port,timeout=12)
            server.ehlo()
            server.starttls(context=context)
            server.ehlo()
        stage="auth"
        server.login(user,password)
        # Explicitly separate envelope and DATA. A disconnect during DATA is ambiguous.
        stage="envelope"
        code,_=server.mail(user)
        if code!=250:return "SMTP_RETRY" if 400<=code<500 else "SMTP_REJECTED"
        code,_=server.rcpt(recipient)
        if code not in (250,251):return "SMTP_RETRY" if 400<=code<500 else "SMTP_REJECTED"
        stage="data"
        code,_=server.data(msg.as_bytes())
        if code==250:return message_id
        return "SMTP_RETRY" if 400<=code<500 else "SMTP_REJECTED"
    except smtplib.SMTPResponseException as e:
        return "SMTP_RETRY" if 400<=e.smtp_code<500 else "SMTP_REJECTED"
    except (ssl.SSLCertVerificationError,KeyError,ValueError,TypeError,FileNotFoundError):
        return "SMTP_REJECTED"
    except (OSError,smtplib.SMTPException):
        return "SMTP_UNKNOWN" if stage=="data" else "SMTP_RETRY"
    except Exception:
        return "SMTP_UNKNOWN"
    finally:
        if server is not None:
            try:server.close()
            except Exception:pass
if __name__=="__main__":
    try:result=send(json.load(sys.stdin))
    except Exception:result="SMTP_REJECTED"
    print(result)
    sys.exit(0 if result.startswith("<eclat.") else 1)
