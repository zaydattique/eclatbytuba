import assert from "node:assert/strict";
import * as m from "../packages/config/src/merchant";
const base=process.env.NEXT_PUBLIC_APP_URL||"https://eclatbytuba.store";
const pack="/media/catalog/pack.jpg",a="/media/catalog/a.jpg",b="/media/catalog/b.jpg";
const cases=[
 ()=>assert.equal(m.merchantPhotoUrl(pack),base+pack),
 ()=>assert.equal(m.merchantPhotoUrl("https://evil.test"+pack),null),
 ()=>assert.equal(m.merchantPhotoUrl("http://eclatbytuba.store"+pack),null),
 ()=>assert.equal(m.merchantPhotoUrl(pack+"?x=1"),null),
 ()=>assert.ok(m.merchantPhotoUrl("https://cdn.shopify.com/s/files/1/0765/0679/1981/files/pack.webp?v=1")),
 ()=>assert.equal(m.merchantDistinctPhotos(pack,[a,b]),true),
 ()=>assert.equal(m.merchantDistinctPhotos(pack,[a,base+a]),false),
 ()=>assert.equal(m.merchantDistinctPhotos(pack,[null]),false),
 ()=>assert.equal(m.merchantDistinctPhotos(pack,[pack]),false),
 ()=>assert.equal(m.validMerchantGtin("4006381333931"),true),
 ()=>assert.equal(m.validMerchantGtin("4006381333932"),false),
 ()=>assert.equal(m.validMerchantGtin("00000000"),false),
 ()=>assert.equal(m.merchantIdentity({mpn:"ABC"},""),null),
 ()=>assert.deepEqual(m.merchantIdentity({mpn:"ABC"},"Brand"),{gtin:"",mpn:"ABC",noIdentifiers:false}),
 ()=>assert.equal(m.merchantIdentity({gtin:"4006381333932",mpn:"ABC"},"Brand"),null),
 ()=>assert.equal(m.merchantIdentity({mpn:"ABC",noIdentifiers:true},"Brand"),null),
 ()=>assert.deepEqual(m.merchantIdentity({noIdentifiers:true},""),{gtin:"",mpn:"",noIdentifiers:true}),
 ()=>assert.equal(m.merchantIdentity({},"Brand"),null),
 ()=>assert.equal(m.merchantBrand({brand:"",unbranded:true}),""),
 ()=>assert.equal(m.merchantBrand({brand:"Brand",unbranded:true}),null),
 ()=>assert.equal(m.merchantBrand({brand:"  Brand  "}),"Brand"),
 ()=>assert.equal(m.merchantBrand({brand:""}),null),
 ()=>assert.match(m.merchantOfferDescription("Gloss","01 Clear"),/selected shade only/),
 ()=>assert.equal(m.merchantOfferDescription("x".repeat(6000),null).length,5000),
];
cases.push(()=>assert.equal(m.merchantPublicTitle("4-rhode-lip-peptide","Deal of 4 Rhode Lip Peptide (100% Original) Imported"),"Rhode Lip Peptide Set of 4"),()=>assert.equal(m.merchantPublicTitle("beauty-kit","Pink Beauty Kit"),"Pink Makeup Deal"));
cases.forEach(f=>f());
console.log(cases.length+"/"+cases.length+" Merchant rule assertions passed.");
