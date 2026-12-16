import test from "node:test";
import assert from "node:assert/strict";
import {computeLineTotal,computeOrderTotals,normalizeCheckoutItems,normalizePhone,normalizeAddress,normalizeIdempotencyKey,validateEmail,generateOrderNumber,checkoutQuote,resolveCheckoutLine,CheckoutError,retryCheckoutTransaction} from "./checkout";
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

test("quote token binds variant, price, quantity and discount",()=>{
 const line={productId:"p",variantId:"a",quantity:1,unitMinor:10000};
 const q=checkoutQuote([line],0,null);
 assert.equal(q.total,350);assert.equal(q.shippingCost,250);
 for(const patch of [{variantId:"b"},{unitMinor:11000},{quantity:2}])assert.notEqual(checkoutQuote([{...line,...patch}],0,null).quoteToken,q.quoteToken);
 assert.notEqual(checkoutQuote([line],100,"SAVE").quoteToken,q.quoteToken);
 assert.equal(checkoutQuote([line],0,null).quoteToken,q.quoteToken);
});
test("shared line resolver rejects invalid shade, legacy parent, stock and inactive products",()=>{
 const money=(n:number)=>({mul:(m:number)=>({toFixed:(d:number)=>(n*m).toFixed(d)})});
 const p={id:"p",isActive:true,trackInventory:true,inventory:5,metadata:null,price:money(100),variants:[{id:"a",isActive:true,inventory:1,price:money(200)},{id:"b",isActive:false,inventory:8,price:money(99)}]};
 const line={productId:"p",variantId:"a",quantity:1};
 assert.equal(resolveCheckoutLine(p,line).unitMinor,20000);
 for(const variantId of [null,"b","missing"])assert.throws(()=>resolveCheckoutLine(p,{...line,variantId}));
 assert.throws(()=>resolveCheckoutLine(p,{...line,quantity:2}));
 assert.throws(()=>resolveCheckoutLine({...p,isActive:false},line));
 assert.throws(()=>resolveCheckoutLine({...p,variants:[],metadata:{variants:[{}]}},{...line,variantId:null}));
 assert.throws(()=>resolveCheckoutLine(undefined,line));
});
test("known city/province mismatch is rejected",()=>{
 const a={country:"PK",shippingMethod:"standard",province:"Sindh",city:"Lahore",area:"Gulberg",line1:"House 10 Street 5",fullName:"Test Customer"};assert.throws(()=>normalizeAddress(a));
});

test("transient retry exhaustion returns safe 503, checks original receipt each time",async()=>{
 const conflict=new Error("serialization conflict");
 let runs=0,replays=0;const waits:number[]=[];
 await assert.rejects(()=>retryCheckoutTransaction(async()=>{runs++;throw conflict;},async()=>{replays++;return null;},e=>e===conflict,async n=>{waits.push(n);}),e=>e instanceof CheckoutError&&e.status===503);
 assert.equal(runs,4);assert.equal(replays,4);assert.deepEqual(waits,[0,1,2]);
});
test("transient or domain conflict recovers exactly the committed receipt",async()=>{
 for(const error of [new Error("serialization conflict"),new CheckoutError("Insufficient stock",409)]){
  let runs=0;const receipt={id:"committed-order"};
  const recovered=await retryCheckoutTransaction(async()=>{runs++;throw error;},async()=>receipt,e=>!(e instanceof CheckoutError),async()=>{throw Error("unexpected retry");});
  assert.equal(recovered,receipt);assert.equal(runs,1);
 }
});
test("nonretryable failure is not retried; invalid same-key replay is not hidden",async()=>{
 const failure=new Error("database failure");let runs=0,replays=0;
 await assert.rejects(()=>retryCheckoutTransaction(async()=>{runs++;throw failure;},async()=>{replays++;return null;},()=>false),e=>e===failure);
 assert.equal(runs,1);assert.equal(replays,0);
 const mismatch=new CheckoutError("Checkout request already used.",409);
 await assert.rejects(()=>retryCheckoutTransaction(async()=>{throw new Error("conflict");},async()=>{throw mismatch;},()=>true),e=>e===mismatch);
});
test("retry succeeds on a subsequent transaction without extra replay",async()=>{
 let runs=0,replays=0;const result=await retryCheckoutTransaction(async()=>{if(++runs===1)throw Error("conflict");return "success";},async()=>{replays++;return null;},()=>true,async()=>{});
 assert.equal(result,"success");assert.equal(runs,2);assert.equal(replays,1);
});
