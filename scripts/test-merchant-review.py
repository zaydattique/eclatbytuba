import copy
import runpy
import unittest
from pathlib import Path

review = runpy.run_path(str(Path(__file__).with_name("merchant-review.py")))
validate = review["validated"]
photo = review["photo"]


class MerchantReviewTests(unittest.TestCase):
    def setUp(self):
        self.row = {"snapshot":{"id":"p1","slug":"test","name":"Test",
            "images":["/media/catalog/test.jpg"],"barcode":None,
            "metadata":{"customProductDescription":"keep"},"variants":[]},
            "review":{"approved":True,"brand":"Actual brand","new_condition":True,
            "identity_and_photos_verified":True,"evidence":"Checked supplier packaging",
            "offers":{"p1":{"gtin":"4006381333931","mpn":"","no_identifiers":False}}}}

    def test_explicit_review_and_preserve_metadata(self):
        result=validate([self.row])[0]["metadata"]
        self.assertTrue(result["discoveryApproved"])
        self.assertEqual(result["customProductDescription"],"keep")
        self.assertEqual(result["merchant"]["gtin"],"4006381333931")
        self.assertTrue(result["merchant"]["approved"])

    def test_unapproved_is_noop(self):
        self.row["review"]["approved"]=False
        self.assertEqual(validate([self.row]),[])

    def test_evidence_and_photo_required(self):
        for field,value in [("evidence",""),("identity_and_photos_verified",False),
                            ("new_condition",False),("brand","")]:
            row=copy.deepcopy(self.row)
            row["review"][field]=value
            with self.assertRaises(ValueError):
                validate([row])
        self.row["snapshot"]["images"]=["https://unknown.example/photo.jpg"]
        with self.assertRaises(ValueError):
            validate([self.row])

    def test_identifiers_not_inferred(self):
        for gtin,mpn,absent in [("","","" ),("","",""),("1234567890123","",False),
                                ("4006381333931","",True),("","",False)]:
            self.row["review"]["offers"]["p1"]={"gtin":gtin,"mpn":mpn,"no_identifiers":absent}
            with self.assertRaises(ValueError):
                validate([self.row])
        self.row["review"]["offers"]["p1"]={"gtin":"","mpn":"","no_identifiers":True}
        self.assertTrue(validate([self.row])[0]["metadata"]["merchant"]["noIdentifiers"])

    def test_all_active_shades_required(self):
        self.row["snapshot"]["variants"]=[
            {"id":"s1","active":True,"image":"/media/catalog/red.jpg"},
            {"id":"s2","active":True,"image":"/media/catalog/pink.jpg"}]
        with self.assertRaises(ValueError):
            validate([self.row])
        self.row["review"]["offers"]={s:{"gtin":"","mpn":"sku-"+s,"no_identifiers":False}
                                     for s in ("s1","s2")}
        self.assertEqual(set(validate([self.row])[0]["metadata"]["merchant"]["variants"]),{"s1","s2"})

    def test_cdn_allowlist(self):
        self.assertTrue(photo("https://cdn.shopify.com/s/files/1/0765/0679/1981/files/item.jpg?v=123"))
        self.assertFalse(photo("https://cdn.shopify.com/s/files/1/0000/0000/0000/files/item.jpg"))
        self.assertFalse(photo("https://eclatbytuba.store@evil.example/media/catalog/a.jpg"))


if __name__=="__main__":
    unittest.main()
