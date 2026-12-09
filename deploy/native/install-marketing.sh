#!/usr/bin/env bash
# Explicit install only. Does not activate live CAPI.
set -euo pipefail
[[ $EUID == 0 && $# == 0 ]] || exit 1
release=$(readlink -f /opt/eclatbytuba/current)
[[ "$release" == /opt/eclatbytuba/releases/* && -f "$release/packages/db/src/marketing-worker.ts" ]] || { echo 'Install verified release first'; exit 1; }
for f in marketing-public marketing; do [[ -f /etc/eclatbytuba/$f.env && $(stat -c '%u:%a' /etc/eclatbytuba/$f.env) == 0:600 ]] || { echo 'Missing private marketing configuration'; exit 1; }; done
grep -qx "META_CAPI_ENABLED='false'" /etc/eclatbytuba/marketing-public.env || { echo 'Disable marketing queue before installing units'; exit 1; }
if systemctl is-active --quiet eclat-marketing.timer || systemctl is-active --quiet eclat-marketing.service; then echo 'Marketing active; reconcile before replacing units'; exit 1; fi
nodebin=$(command -v node)
[[ "$nodebin" == /usr/bin/node || "$nodebin" == /usr/local/bin/node ]] || exit 1
for unit in eclat-marketing.service eclat-marketing.timer; do sed "s|@NODE@|$nodebin|g" "$release/deploy/native/$unit" > "/etc/systemd/system/$unit"; done
systemctl daemon-reload
echo 'Marketing units installed but not enabled. No web restart or provider events sent.'
