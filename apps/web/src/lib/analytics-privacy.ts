type StorageLike={getItem(key:string):string|null;setItem(key:string,value:string):void};
const id=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,180}$/.test(v);
export function hasMarketingConsent(storage?:Pick<StorageLike,"getItem">){
 try{return storage?.getItem("eclat_marketing_consent")==="yes"}catch{return false}
}
export function safeMarketingPath(value:string){
 return /^\/[A-Za-z0-9/_-]{0,200}$/.test(value)&&!value.startsWith("/api/")&&!value.startsWith("/track/")?value:"/";
}
export function safeMarketingProps(type:string,input:Record<string,unknown>={}){
 const ids=(Array.isArray(input.contentIds)?input.contentIds:[input.variantId||input.productId]).filter(id).slice(0,50);
 const value=typeof input.value==="number"&&Number.isFinite(input.value)&&input.value>=0&&input.value<=99999999?input.value:undefined;
 const quantity=typeof input.quantity==="number"&&Number.isInteger(input.quantity)&&input.quantity>=1&&input.quantity<=1000?input.quantity:undefined;
 return {...(ids.length?{contentIds:ids}:{}),...(value!==undefined?{value,currency:"PKR"}:{}),...(quantity!==undefined?{quantity}:{}),...(type==="purchase"&&id(input.orderId)?{orderId:input.orderId}:{}),...(type==="purchase"?{paymentMethod:"cod"}:{})};
}
export function claimPurchase(orderId:string,memory:Set<string>,storage?:StorageLike){
 if(!id(orderId)||memory.has(orderId))return false;
 const key="eclat_purchase_"+orderId;
 try{if(storage?.getItem(key)){memory.add(orderId);return false}}catch{}
 memory.add(orderId);
 try{storage?.setItem(key,"1")}catch{}
 return true;
}
