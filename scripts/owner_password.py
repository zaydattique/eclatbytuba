#!/usr/bin/env python3
"""Generate a production owner hash without putting the password in shell history."""
import getpass, hashlib, secrets
def password_hash(password):
    if not 16 <= len(password) <= 128:
        raise ValueError("Use a password between 16 and 128 characters")
    salt=secrets.token_bytes(16)
    digest=hashlib.pbkdf2_hmac("sha256",password.encode(),salt,600000)
    return "pbkdf2-sha256$600000$"+salt.hex()+"$"+digest.hex()
if __name__=="__main__":
    password=getpass.getpass("New owner password: ")
    if password!=getpass.getpass("Repeat owner password: "):
        raise SystemExit("Passwords do not match")
    print(password_hash(password))
