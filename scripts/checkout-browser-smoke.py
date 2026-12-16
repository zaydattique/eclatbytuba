#!/usr/bin/env python3
"""Optional independent Chromium QA: isolated candidate only, never production.
Requires Python Playwright and its Chromium on the QA workstation, not the VPS.
Run after merchant-batch-smoke.py creates the approved local synthetic fixtures,
while the disposable COD-enabled web process is listening on 127.0.0.1:13300.
"""
import os, re, urllib.parse, urllib.request, json
from playwright.sync_api import sync_playwright, expect

base="http://127.0.0.1:13300"
db=urllib.parse.urlsplit(os.environ.get("DATABASE_URL",""))
if os.environ.get("CI")!="true" or db.hostname!="127.0.0.1" or db.path!="/eclat_test":
    raise SystemExit("Disposable loopback CI database required.")
with urllib.request.urlopen(base+"/catalogue.json",timeout=15) as res:
    catalogue=json.load(res)
fixture=next(p for p in catalogue["products"] if urllib.parse.urlsplit(p["url"]).path=="/products/ci-merchant-batch")
assert fixture["availability"]=="in_stock" and fixture["price"]==500 and fixture["currency"]=="PKR"
assert catalogue["payment_methods"]==["cod"]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width, height, interrupted in [(390,844,True),(1280,900,False)]:
        context=browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce",service_workers="block")
        # Refuse any external network requests, even if a production URL is linked.
        context.route("**/*",lambda route:route.continue_() if urllib.parse.urlsplit(route.request.url).netloc=="127.0.0.1:13300" else route.abort())
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(base+"/products?q=CI%20Merchant%20sample")
        page.get_by_role("link",name="Quick shop CI Merchant sample",exact=True).click()
        drawer=page.get_by_role("dialog")
        expect(drawer.get_by_role("button",name="Add to bag",exact=True)).to_be_enabled()
        drawer.get_by_role("button",name="Add to bag",exact=True).click()
        expect(drawer.get_by_role("link",name="CI Merchant sample",exact=True).first).to_be_visible()
        drawer.get_by_role("button",name="Close panel").click()
        expect(drawer).not_to_be_visible()
        page.goto(base+"/cart")
        expect(page.get_by_role("heading",name="Your shopping bag")).to_be_visible()
        page.get_by_role("link",name=re.compile("Continue to delivery")).click()
        expect(page.get_by_role("heading",name="Where shall we send your parcel?")).to_be_visible()
        email=f"ci-browser-{width}@example.test"
        phone="03001234567"
        def fill():
            for label,value in [("Full name","CI Browser"),("Email",email),("Pakistani mobile number",phone),("House / flat number","10"),("Street / road","Street 5"),("Area / neighbourhood","Gulberg"),("City","Lahore")]:
                page.get_by_label(re.compile("^"+re.escape(label))).fill(value)
            page.get_by_label(re.compile("^Province / territory")).select_option("Punjab")
        fill()
        submit=page.get_by_role("button",name="Place my COD order")
        expect(submit).to_be_enabled(timeout=15000)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        committed=[]
        if interrupted:
            def lose_response(route):
                if route.request.method!="POST":
                    route.continue_()
                    return
                response=route.fetch(max_redirects=0)
                assert response.status==201
                committed.append(response.json()["order"]["orderNumber"])
                route.abort("failed")
            page.route(base+"/api/orders",lose_response)
            submit.click()
            expect(page.get_by_role("alert")).to_contain_text("connection was interrupted")
            assert len(committed)==1
            page.unroute(base+"/api/orders",lose_response)
            # A refresh must retain the original attempt; recover without creating a second purchase.
            page.reload()
            fill()
            page.get_by_role("button",name="Check existing order").click()
        else:
            submit.click()
        expect(page.get_by_role("heading",name="A little beauty mail is coming!")).to_be_visible(timeout=15000)
        receipt=page.locator("main").get_by_text(re.compile(r"EBT-[A-F0-9]{32}")).first.inner_text()
        number=re.search(r"EBT-[A-F0-9]{32}",receipt).group()
        if interrupted: assert number==committed[0]
        expect(page.get_by_text("Cash on delivery: PKR 750",exact=True)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("link",name="Track your parcel").click()
        expect(page.get_by_label(re.compile("^Order number"))).to_have_value(number)
        page.get_by_label(re.compile("^Email")).fill(email)
        page.get_by_label(re.compile("^Mobile number")).fill(phone)
        page.get_by_role("button",name="Find my parcel").click()
        expect(page.get_by_role("status").filter(has_text="Status: pending")).to_be_visible()
        page.goto(base+"/cart")
        expect(page.get_by_role("heading",name="Your little beauty bag")).to_be_visible()
        assert not errors, errors
        context.close()
        print(f"PASS: {width}px Quick Shop, bag, COD receipt, tracking and empty cart; interrupted={interrupted}")
    browser.close()
