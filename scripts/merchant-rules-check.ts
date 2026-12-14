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
const item=(name:string,quantity:number,main=false)=>({name,quantity,size:"",shade:"",main});
const manifest=(kind:string,items:unknown[],shadeMode="fixed")=>({kind,items,shadeMode});
const multi=m.merchantPack(manifest("retailer_multipack",[item("Gloss",3)]));
const manufacturer=m.merchantPack(manifest("manufacturer_set",[item("Gloss",3)]));
const bundle=m.merchantPack(manifest("retailer_bundle",[item("Gloss",1,true),item("Liner",1)]));
const assortment=m.merchantPack(manifest("retailer_set",[item("Gloss",1),item("Liner",1)],"assorted"));
cases.push(
 ()=>assert.deepEqual(m.merchantPackAttributes(multi),{multipack:3}),
 ()=>assert.deepEqual(m.merchantPackAttributes(manufacturer),{}),
 ()=>assert.deepEqual(m.merchantPackAttributes(bundle),{is_bundle:true}),
 ()=>assert.deepEqual(m.merchantPackAttributes(assortment),{}),
 ()=>assert.equal(m.merchantPack(manifest("retailer_multipack",[item("Gloss",1)])),null),
 ()=>assert.equal(m.merchantPack(manifest("retailer_multipack",[item("Gloss",1),item("Liner",1)])),null),
 ()=>assert.equal(m.merchantPack(manifest("retailer_multipack",[item("Gloss",3)],"assorted")),null),
 ()=>assert.equal(m.merchantPack(manifest("retailer_bundle",[item("Gloss",1),item("Liner",1)])),null),
 ()=>assert.equal(m.merchantPack(manifest("retailer_bundle",[item("Gloss",1,true),item("Liner",1,true)])),null),
 ()=>assert.equal(m.merchantPack(manifest("retailer_bundle",[item("Gloss",2,true),item("Liner",1)])),null),
 ()=>assert.equal(m.merchantPack(manifest("manufacturer_set",[item("Gloss",101)])),null),
 ()=>assert.equal(m.merchantPack(manifest("single",[item("Gloss",2)])),null),
 ()=>assert.equal(m.merchantPack(manifest("retailer_set",[item("<bad>",2)])),null),
 ()=>assert.equal(m.merchantPack({...manifest("single",[item("Gloss",1)]),kind:["single"]}),null),
 ()=>assert.equal(m.merchantPack({...manifest("single",[item("Gloss",1)]),shadeMode:["fixed"]}),null),
 ()=>assert.equal(m.merchantPackRequired({name:"Everyday Glam Kit",slug:"kit"}),true),
 ()=>assert.equal(m.merchantPackRequired({name:"Gloss",slug:"gloss"}),false),
 ()=>assert.match(m.merchantListingDescription("Actual product description",null,assortment),/Shades are assorted/),
 ()=>assert.match(m.merchantListingDescription("Gloss", "01 Clear", multi),/selected shade only/),
 ()=>assert.equal(m.merchantPackDescription(null),""),
);
cases.forEach(f=>f());
console.log(cases.length+"/"+cases.length+" Merchant rule assertions passed.");
