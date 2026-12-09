#!/usr/bin/env bash
# Install official Node.js 22 LTS into Eclat-only root-owned runtime. No global PATH or services changed.
set -Eeuo pipefail
[[ $EUID == 0 && $# == 1 && $1 =~ ^v22\.[0-9]+\.[0-9]+$ ]] || { echo 'Usage: root bash install-node-runtime.sh v22.X.Y (current patched official LTS release)'; exit 1; }
version=$1
case "$(uname -m)" in x86_64) arch=x64;; aarch64) arch=arm64;; *) echo 'Unsupported architecture'; exit 1;; esac
base=/opt/eclatbytuba/runtime
install -d -m 0755 "$base"
name="node-$version-linux-$arch"
dir="$base/$name"
if [[ ! -e "$dir" ]]; then
  tmp=$(mktemp -d "$base/.node.XXXXXX")
  trap 'rm -rf -- "$tmp"' EXIT
  curl -fS --retry 3 --proto '=https' --tlsv1.2 "https://nodejs.org/dist/$version/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  curl -fS --retry 3 --proto '=https' --tlsv1.2 "https://nodejs.org/dist/$version/$name.tar.xz" -o "$tmp/$name.tar.xz"
  (cd "$tmp"; awk -v file="$name.tar.xz" '$2==file{print}' SHASUMS256.txt > checksum; test "$(wc -l < checksum)" = 1; sha256sum -c checksum)
  tar -xJf "$tmp/$name.tar.xz" -C "$tmp" --no-same-owner
  test "$("$tmp/$name/bin/node" -v)" = "$version"
  chown -R root:root "$tmp/$name"
  chmod -R go-w "$tmp/$name"
  mv "$tmp/$name" "$dir"
fi
[[ -x "$dir/bin/node" && $(stat -c %u "$dir") == 0 && "$("$dir/bin/node" -v)" == "$version" ]] || exit 1
echo "$dir/bin/node"
echo 'Use this exact Eclat-only runtime when switching a verified release.'
