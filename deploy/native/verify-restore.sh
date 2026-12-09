#!/usr/bin/env bash
# Restore to a randomly named, isolated temporary DB. Never restore into production.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 1 ]] || { echo 'Usage: root bash verify-restore.sh /var/backups/eclatbytuba/BACKUP'; exit 1; }
dir=$(realpath -e "$1")
[[ "$dir" == /var/backups/eclatbytuba/* && -d "$dir" && $(stat -c %u "$dir") == 0 && ! -L "$1" ]] || exit 1
for f in database.dump database.contents media.tar.gz release.txt created-utc.txt SHA256SUMS; do [[ -f "$dir/$f" && ! -L "$dir/$f" ]] || exit 1; done
(cd "$dir"; sha256sum -c SHA256SUMS)
db="eclat_restore_test_$(date +%s)_$$_$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')"
[[ "$db" =~ ^eclat_restore_test_[0-9]+_[0-9]+_[a-f0-9]{8}$ ]] || exit 1
created=0
scratch=$(mktemp -d /var/tmp/eclat-restore.XXXXXX)
cleanup(){ if ((created)); then runuser -u postgres -- dropdb --if-exists "$db"; fi; rm -rf -- "$scratch"; }
trap cleanup EXIT
runuser -u postgres -- createdb --template=template0 "$db"
created=1
runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -d "$db" -c "REVOKE CONNECT ON DATABASE \"$db\" FROM PUBLIC" >/dev/null
runuser -u postgres -- pg_restore --exit-on-error --single-transaction --no-owner --no-privileges -d "$db" < "$dir/database.dump"
runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 -d "$db" -c 'SELECT (SELECT count(*) FROM products) AS products,(SELECT count(*) FROM orders) AS orders,(SELECT count(*) FROM order_items) AS order_items,(SELECT count(*) FROM email_jobs) AS email_jobs;'
python3 - "$dir/media.tar.gz" "$scratch" <<'PY'
import sys, tarfile
with tarfile.open(sys.argv[1],"r:gz") as t:
    members=t.getmembers()
    if any(not (m.isfile() or m.isdir()) for m in members):
        raise SystemExit("Unexpected media archive member")
    t.extractall(sys.argv[2],filter="data")
    print("Restored media files:",sum(m.isfile() for m in members))
PY
echo 'Isolated restore drill passed. Temporary database and extracted media will be removed. Production unchanged.'
