#!/usr/bin/env python3
"""Read-only HTTPS public/admin indexing gate; never writes production data."""
from html.parser import HTMLParser
from urllib.request import urlopen, Request

class Robots(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag.lower() == "meta" and a.get("name", "").lower() in ("robots", "googlebot"):
            self.values.append(a.get("content", "").lower())

def inspect(url, private):
    with urlopen(Request(url, headers={"User-Agent": "Eclat-Release-Check/1.0"}), timeout=15) as res:
        assert res.status == 200, f"Unexpected status for {url}"
        assert res.url.startswith(url.split("/login")[0]), f"Unexpected redirect for {url}"
        values = [v.lower() for v in res.headers.get_all("X-Robots-Tag", [])]
        parser = Robots()
        parser.feed(res.read(2_000_000).decode("utf-8", errors="replace"))
        values += parser.values
        noindex = any("noindex" in v or "none" in v.split(",") for v in values)
        assert noindex == private, f"Indexing mismatch for {url}"
        print(f"Indexing gate passed: {url}")

if __name__ == "__main__":
    inspect("https://eclatbytuba.store/", False)
    inspect("https://admin.eclatbytuba.store/login", True)
