#!/usr/bin/env bash
# Only manages the Eclat vhost and its own ACME webroot/certificate.
set -euo pipefail
[[ $EUID == 0 ]] || { echo 'Run as root'; exit 1; }
[[ $# == 1 && ( $1 == --public-indexing || $1 == --staging-noindex ) ]] || { echo 'Specify --public-indexing or --staging-noindex'; exit 1; }
indexing=$1
domain=eclatbytuba.store
ip=104.207.92.140
conf=/etc/nginx/sites-available/eclatbytuba
link=/etc/nginx/sites-enabled/eclatbytuba
webroot=/var/lib/eclat-acme
for host in "$domain" "www.$domain" "admin.$domain"; do
  resolved=$(getent ahostsv4 "$host" | awk '{print $1}' | sort -u)
  [[ "$resolved" == "$ip" ]] || { echo "DNS not ready: $host ($resolved)"; exit 1; }
done
curl -fsS --max-time 10 http://127.0.0.1:3300/api/health >/dev/null
curl -fsS --max-time 10 http://127.0.0.1:3301/login >/dev/null
nginx -t
if [[ -e "$conf" || -L "$conf" || -e "$link" || -L "$link" ]]; then
  [[ -f "$conf" && ! -L "$conf" && -L "$link" && "$(readlink -f "$link")" == "$conf" ]] && grep -qx '# Managed by Eclat native HTTPS installer' "$conf" || { echo 'Existing Eclat vhost not managed by this script; inspect manually.'; exit 1; }
  if grep -q 'listen 443 ssl;' "$conf"; then echo 'Eclat HTTPS config already installed; no changes.'; exit 0; fi
else
  if nginx -T 2>/dev/null | awk '/^[[:space:]]*server_name[[:space:]]/ {gsub(/;/,""); for(i=2;i<=NF;i++) if($i=="eclatbytuba.store"||$i=="www.eclatbytuba.store"||$i=="admin.eclatbytuba.store") found=1} END{exit !found}'; then
    echo 'Existing server_name collision; no changes.'; exit 1
  fi
fi
install -d -m 0755 "$webroot/.well-known/acme-challenge"
temp=$(mktemp)
backup=$(mktemp)
trap 'rm -f -- "$temp" "$backup"' EXIT
cat >"$temp" <<'NGINX'
# Managed by Eclat native HTTPS installer
server {
    listen 80;
    server_name eclatbytuba.store www.eclatbytuba.store admin.eclatbytuba.store;
    location ^~ /.well-known/acme-challenge/ { root /var/lib/eclat-acme; try_files $uri =404; }
    location / { return 503; }
}
NGINX
apply_config(){
    local existed=0
    if [[ -f "$conf" ]]; then cp -p "$conf" "$backup"; existed=1; fi
    install -m 0644 "$temp" "$conf"
    [[ -L "$link" ]] || ln -s "$conf" "$link"
    if ! nginx -t || ! systemctl reload nginx; then
        if ((existed)); then cp -p "$backup" "$conf"; else rm -f -- "$link" "$conf"; fi
        nginx -t && systemctl reload nginx || true
        echo 'Eclat config rolled back'; exit 1
    fi
}
apply_config
certbot certonly --webroot -w "$webroot" --cert-name "$domain" --keep-until-expiring --non-interactive --agree-tos -m eclatbytuba@gmail.com -d "$domain" -d "www.$domain" -d "admin.$domain"
cat >"$temp" <<'NGINX'
# Managed by Eclat native HTTPS installer
limit_req_zone $binary_remote_addr zone=eclat_native_login:1m rate=5r/m;
limit_req_zone $binary_remote_addr zone=eclat_native_checkout:1m rate=10r/m;
server {
    listen 80;
    server_name eclatbytuba.store www.eclatbytuba.store admin.eclatbytuba.store;
    location ^~ /.well-known/acme-challenge/ { root /var/lib/eclat-acme; try_files $uri =404; }
    location / { return 308 https://$host$request_uri; }
}
server {
    listen 443 ssl;
    server_name www.eclatbytuba.store;
    ssl_certificate /etc/letsencrypt/live/eclatbytuba.store/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/eclatbytuba.store/privkey.pem;
    return 308 https://eclatbytuba.store$request_uri;
}
server {
    listen 443 ssl;
    server_name eclatbytuba.store;
    ssl_certificate /etc/letsencrypt/live/eclatbytuba.store/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/eclatbytuba.store/privkey.pem;
    client_max_body_size 1m;
    # ECLAT_PUBLIC_INDEXING_GATE
    add_header X-Content-Type-Options nosniff always;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    location ^~ /media/ {
        alias /srv/eclatbytuba/media/public/;
        autoindex off;
        add_header X-Content-Type-Options nosniff always;
        add_header Cache-Control "public, max-age=3600";
    }
    location = /api/orders {
        limit_req zone=eclat_native_checkout burst=5 nodelay;
        limit_req_status 429;
        proxy_pass http://127.0.0.1:3300;
    }
    location / { proxy_pass http://127.0.0.1:3300; }
}
server {
    listen 443 ssl;
    server_name admin.eclatbytuba.store;
    ssl_certificate /etc/letsencrypt/live/eclatbytuba.store/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/eclatbytuba.store/privkey.pem;
    client_max_body_size 12m;
    add_header X-Robots-Tag "noindex, nofollow" always;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    location = /api/auth/login {
        limit_req zone=eclat_native_login burst=5 nodelay;
        limit_req_status 429;
        proxy_pass http://127.0.0.1:3301;
    }
    location / { proxy_pass http://127.0.0.1:3301; }
}
NGINX
if [[ "$indexing" == --staging-noindex ]]; then sed -i 's/# ECLAT_PUBLIC_INDEXING_GATE/add_header X-Robots-Tag "noindex, nofollow" always;/' "$temp"; fi
apply_config
curl -fsS --max-time 15 "https://$domain/api/health"
echo
curl -fsS --max-time 15 -o /dev/null -w 'Admin HTTPS: %{http_code}\n' "https://admin.$domain/login"
echo "Eclat HTTPS configured; public indexing mode: $indexing. Checkout and email timer unchanged."
