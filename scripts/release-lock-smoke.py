#!/usr/bin/env python3
"""Exercise the actual upgrade lock/snapshot prefix in a disposable directory.
No root, service, database, production path or network operations.
"""
import pathlib, subprocess, tempfile, os

source=(pathlib.Path(__file__).resolve().parents[1]/"deploy/native/upgrade-release.sh").read_text()
lock='exec 8>/run/lock/eclat-native-upgrade.lock'
snapshot='old=$(readlink -f "$base/current" || true)'
assert source.count(lock)==1 and source.count(snapshot)==1
start=source.index(lock)
end=source.index(snapshot)+len(snapshot)
assert start<source.index('flock -n 8')<source.index(snapshot)<source.index('diff -qr')
prefix=source[start:end].replace('/run/lock/eclat-native-upgrade.lock','"$base/native.lock"')
with tempfile.TemporaryDirectory(prefix="eclat-lock-test-") as tmp:
    root=pathlib.Path(tmp)
    for name in ("a","b"): (root/name).mkdir()
    (root/"current").symlink_to(root/"a")
    env={**os.environ,"base":tmp}
    harness='set -Eeuo pipefail\n'+prefix+'\nprintf "%s\\n" "$old"\n'
    first=subprocess.Popen(["bash","-c",harness+'read -r go\nln -s "$base/b" "$base/.next"\nmv -Tf "$base/.next" "$base/current"\n'],env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        assert first.stdout is not None and first.stdout.readline().strip()==str(root/"a")
        second=subprocess.run(["bash","-c",harness],env=env,capture_output=True,text=True,timeout=5)
        assert second.returncode!=0 and str(root/"a") not in second.stdout and "Another Eclat upgrade" in second.stdout
        first.communicate("go\n",timeout=5)
        assert first.returncode==0
        third=subprocess.run(["bash","-c",harness],env=env,capture_output=True,text=True,check=True,timeout=5)
        assert third.stdout.strip()==str(root/"b")
    finally:
        if first.poll() is None:
            first.kill()
            first.communicate()
print("PASS: competing release cannot snapshot stale current; retry reads immediately preceding release.")
