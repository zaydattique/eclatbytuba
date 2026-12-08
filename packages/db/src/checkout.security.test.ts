import test from "node:test";
import assert from "node:assert/strict";
import {computeLineTotal,computeOrderTotals,normalizeCheckoutItems,normalizePhone,normalizeAddress,normalizeIdempotencyKey,validateEmail,generateOrderNumber} from "./checkout";
test("client amounts and names are discarded; duplicate lines aggregate",()=>{
  assert.deepEqual(normalizeCheckoutItems([{productId:"p1",quantity:1,price:1,name:"fake"},{productId:"p1",quantity:2,shippingCost:0}]),[{productId:"p1",variantId:null,quantity:3}]);
});
test("reject malformed, negative, fractional or excessive quantities",()=>{
  for(const quantity of [0,-1,1.5,21,"1",NaN])assert.throws(()=>normalizeCheckoutItems([{productId:"p1",quantity}]));
  assert.throws(()=>normalizeCheckoutItems([{productId:"p1",quantity:20},{productId:"p1",quantity:1}]));
});
test("variant IDs retained separately",()=>assert.equal(normalizeCheckoutItems([{productId:"p1",variantId:"a",quantity:1},{productId:"p1",variantId:"b",quantity:1}]).length,2));
test("minor-unit COD arithmetic",()=>assert.deepEqual(computeOrderTotals([computeLineTotal(149900,2)]),{subtotal:299800,shippingCost:25000,total:324800}));
test("validate Pakistani contact",()=>{assert.equal(normalizePhone("03001234567"),"+923001234567");assert.throws(()=>normalizePhone("123456"));assert.equal(validateEmail(" A@EXAMPLE.COM "),"a@example.com");});
test("address restrictions",()=>{const a={country:"PK",shippingMethod:"standard",province:"Punjab",city:"Lahore",area:"Gulberg",line1:"House 10 Street 5",fullName:"Test Customer"};assert.equal(normalizeAddress(a).province,"Punjab");assert.throws(()=>normalizeAddress({...a,shippingMethod:"express"}));assert.throws(()=>normalizeAddress({...a,area:""}));});
test("order and idempotency identifiers",()=>{assert.notEqual(generateOrderNumber(),generateOrderNumber());assert.throws(()=>normalizeIdempotencyKey("invalid"));});
