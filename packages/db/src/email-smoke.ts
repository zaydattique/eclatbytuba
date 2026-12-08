import {randomUUID} from "node:crypto";
import {sendQueuedOrderEmail} from "@eclat/emails";
async function main(){
  const to=process.env.MERCHANT_ORDER_EMAIL;
  if(!to)throw Error("Merchant notification recipient required");
  const id=randomUUID();
  const order={orderNumber:"TEST-"+id.slice(0,8),email:to,phone:null,shippingAddress:{fullName:"Test only",line1:"Synthetic test - do not dispatch",city:"Lahore",country:"PK"},items:[{name:"Test beauty parcel - not a real order",sku:"TEST",quantity:1,price:100,total:100}],subtotal:100,shippingCost:250,total:350,discount:0};
  for(const kind of ["CUSTOMER_CONFIRMATION","MERCHANT_NOTIFICATION"]){
    const providerId=await sendQueuedOrderEmail(order,kind,id+"-"+kind);
    console.log(kind+" accepted by provider: "+providerId);
  }
  console.log("Check both messages in the merchant inbox; SMTP acceptance is not inbox delivery confirmation.");
}
main().catch(()=>{console.error("Email test failed. Check SMTP mailbox credentials, TLS connectivity and merchant recipient.");process.exitCode=1});
