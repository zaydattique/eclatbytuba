#!/usr/bin/env bash
# Root-only private backup. Does not change production database or other services.
set -Eeuo pipefail
umask 077
[[ $EUID == 0 && $# == 0 ]] || { echo 'Run as root, without arguments'; exit 1; }
root=/var/backups/eclatbytuba
media=/srv/eclatbytuba/media
[[ -d "$media/public" && -L /opt/eclatbytuba/current ]] || { echo 'Eclat installation not found'; exit 1; }
install -d -m 0700 "$root"
[[ ! -L "$root" && $(stat -c %u "$root") == 0 ]] || exit 1
exec 9>/run/lock/eclat-backup.lock
flock -n 9 || { echo 'Backup already running'; exit 1; }
dbbytes=$(runuser -u postgres -- psql -XAt -d eclatbytuba -c "SELECT pg_database_size(current_database())")
mediabytes=$(du -sb "$media" | cut -f1)
avail=$(df --output=avail -B1 "$root" | tail -1)
((avail > dbbytes + mediabytes + 256 * 1024 * 1024)) || { echo 'Insufficient space for estimated backup data and emergency filesystem reserve'; exit 1; }
tmp=$(mktemp -d "$root/.partial.XXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
runuser -u postgres -- pg_dump --format=custom --no-owner --no-privileges eclatbytuba > "$tmp/database.dump"
pg_restore --list "$tmp/database.dump" > "$tmp/database.contents"
test -s "$tmp/database.contents"
tar -czf "$tmp/media.tar.gz" -C "$media" .
tar -tzf "$tmp/media.tar.gz" >/dev/null
readlink -f /opt/eclatbytuba/current > "$tmp/release.txt"
date -u +%FT%TZ > "$tmp/created-utc.txt"
(cd "$tmp"; sha256sum database.dump database.contents media.tar.gz release.txt created-utc.txt > SHA256SUMS; sha256sum -c SHA256SUMS)
dest="$root/$(date -u +%Y%m%dT%H%M%SZ)-$$"
mv "$tmp" "$dest"
trap - EXIT
echo "Private backup: $dest"
echo 'Database snapshot and media archive verified readable; live media may change during backup. Restore drill required. Keep encrypted offsite copy and root-only configuration separately.'
