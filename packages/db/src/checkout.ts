import { randomUUID, createHash } from "node:crypto";
export class CheckoutError extends Error {
  constructor(message: string, public status = 400) { super(message); this.name = "CheckoutError"; }
}
export function validateEmail(v: unknown) {
  if(typeof v!=="string"||v.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()))throw new CheckoutError("Enter a valid email.");
  return v.trim().toLowerCase();
}
export function normalizeIdempotencyKey(v: unknown) {
  if(typeof v!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v))throw new CheckoutError("Invalid checkout request.");
  return v.toLowerCase();
}
export function normalizeCheckoutItems(v: unknown) {
  if(!Array.isArray(v)||!v.length||v.length>50)throw new CheckoutError("Invalid shopping bag.");
  const lines=new Map<string,{productId:string;variantId:string|null;quantity:number}>();
  for(const i of v){
    if(!i||typeof i.productId!=="string"||!/^[\w-]{1,180}$/.test(i.productId)||(i.variantId!=null&&(typeof i.variantId!=="string"||!/^[\w-]{1,180}$/.test(i.variantId)))||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>20)throw new CheckoutError("Invalid product or quantity.");
    const variantId=i.variantId??null,key=JSON.stringify([i.productId,variantId]),quantity=(lines.get(key)?.quantity||0)+i.quantity;
    if(quantity>20)throw new CheckoutError("Quantity limit exceeded.");
    lines.set(key,{productId:i.productId,variantId,quantity});
  }
  return [...lines.values()].sort((a,b)=>JSON.stringify([a.productId,a.variantId]).localeCompare(JSON.stringify([b.productId,b.variantId])));
}
export function computeLineTotal(unitMinor:number,quantity:number){
  const total=unitMinor*quantity;
  if(!Number.isSafeInteger(unitMinor)||unitMinor<=0||!Number.isInteger(quantity)||quantity<1||quantity>20||!Number.isSafeInteger(total)||total>9999999999)throw new CheckoutError("Invalid line total.");
  return total;
}
export function assertFinancialInvariants(subtotal:number,shipping:number,total:number){
  if(![subtotal,shipping,total].every(Number.isSafeInteger)||subtotal<=0||shipping<0||total!==subtotal+shipping||total>9999999999)throw new CheckoutError("Invalid order total.");
}
export function computeOrderTotals(lines:number[],shippingCost=25000){
  const subtotal=lines.reduce((s,n)=>s+n,0),total=subtotal+shippingCost;
  assertFinancialInvariants(subtotal,shippingCost,total);
  return {subtotal,shippingCost,total};
}
export function generateOrderNumber(){return "EBT-"+randomUUID().replace(/-/g,"").toUpperCase();}
function field(v:unknown,label:string,min:number,max:number){
  if(typeof v!=="string"||v.trim().length<min||v.trim().length>max||/[\x00-\x1f\x7f]/.test(v))throw new CheckoutError("Invalid "+label+".");
  return v.trim();
}
function optional(v:unknown,label:string,max:number){return v==null||v===""?"":field(v,label,1,max);}
export function normalizePhone(v:unknown){
  const n=field(v,"mobile number",10,22).replace(/[\s()-]/g,"");
  if(!/^(?:\+92|0092|92|0)3\d{9}$/.test(n))throw new CheckoutError("Enter a valid Pakistani mobile number.");
  return "+92"+n.slice(-10);
}
export function normalizeAddress(v:unknown){
  if(!v||typeof v!=="object")throw new CheckoutError("Delivery address is required.");
  const a=v as Record<string,unknown>;
  if(a.country!=="PK"||a.shippingMethod!=="standard")throw new CheckoutError("Only standard delivery within Pakistan is available.");
  const province=field(a.province,"province",2,40);
  if(!["Punjab","Sindh","Khyber Pakhtunkhwa","Balochistan","Islamabad Capital Territory","Gilgit-Baltistan","Azad Jammu and Kashmir"].includes(province))throw new CheckoutError("Select a valid province or territory.");
  const postalCode=optional(a.postalCode,"postcode",5);
  if(postalCode&&!/^\d{5}$/.test(postalCode))throw new CheckoutError("Enter a five-digit postcode.");
  const separate=a.houseNumber!==undefined||a.street!==undefined;const houseNumber=separate?field(a.houseNumber,"house / flat number",1,80):undefined,street=separate?field(a.street,"street / road",2,160):undefined;const line1=separate?houseNumber+", "+street:field(a.line1,"street address",5,250);
  return {fullName:field(a.fullName,"full name",2,100),line1,...(separate?{houseNumber,street}:{}),city:field(a.city,"city",2,80),area:field(a.area,"area",2,100),province,postalCode,country:"PK",shippingMethod:"standard",alternatePhone:a.alternatePhone?normalizePhone(a.alternatePhone):"",landmark:optional(a.landmark,"landmark",150),instructions:optional(a.instructions,"delivery instructions",300)};
}
export function checkoutFingerprint(v:unknown){return createHash("sha256").update(JSON.stringify(v)).digest("hex");}
