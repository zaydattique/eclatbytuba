import {prisma,Prisma} from "./index";
export const defaultContent={announcement:"A little beauty mail, delivered across Pakistan · Rs 250 standard delivery",heroTitle:"Pretty things. Made for your bag.",heroText:"Find your next favourite lip gloss, a new makeup look or a thoughtful little gift. Beauty shopping in Pakistan, with clear prices and delivery to your door.",footerText:"Little beauty finds, clear prices and Pakistan-wide delivery.",aboutText:"Éclat by Tuba is a soft-gloss beauty store built for Pakistan. Explore lip colours, kits and everyday makeup with clear prices in PKR.",logoUrl:"",faviconUrl:"",shippingNote:"",returnsNote:"",privacyNote:"",termsNote:"",contactNote:"",shopLabel:"Shop all",collectionLabel:"Collections",guideLabel:"Beauty notes"};
export type StoreContent=typeof defaultContent;
export function validateContent(input:unknown):StoreContent{if(!input||typeof input!=="object")throw Error("Invalid content");const b=input as Record<string,unknown>;const result={...defaultContent};for(const k of Object.keys(defaultContent) as (keyof StoreContent)[]){const v=b[k]??defaultContent[k];const max=k==="heroTitle"?100:k==="announcement"?140:k.endsWith("Url")?250:k.endsWith("Label")?30:1500;if(typeof v!=="string"||v.length>max||(!k.endsWith("Url")&&!k.endsWith("Note")&&!v.trim()))throw Error("Check "+k);if(k.endsWith("Url")&&v&&!/^\/media\/uploads\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(v))throw Error("Select a local image");result[k]=v.trim()}return result}
export async function getStoreContent(){const row=await prisma.setting.findUnique({where:{key:"store-content-v1"}});return row?validateContent(row.value):defaultContent}
export async function saveStoreContent(value:unknown){const data=validateContent(value);await prisma.setting.upsert({where:{key:"store-content-v1"},create:{key:"store-content-v1",value:data},update:{value:data}});return data}

const CONTENT_KEY="store-content-v1",HISTORY_KEY="store-content-previous-v1";
export class ContentConflict extends Error{}
export async function getContentRevision(){
 const [row,previous]=await Promise.all([prisma.setting.findUnique({where:{key:CONTENT_KEY}}),prisma.setting.findUnique({where:{key:HISTORY_KEY}})]);
 return {content:row?validateContent(row.value):defaultContent,version:row?.updatedAt.toISOString()||"initial",canUndo:!!previous};
}
export async function publishContentRevision(input:unknown,version:unknown,actor:string,undo=false){
 if(typeof version!=="string")throw new ContentConflict("Reload the published content before saving.");
 return prisma.$transaction(async tx=>{
  const row=await tx.setting.findUnique({where:{key:CONTENT_KEY}});
  if((row?.updatedAt.toISOString()||"initial")!==version)throw new ContentConflict("Published content changed. Reload and review your draft.");
  const before=row?validateContent(row.value):defaultContent;
  const prior=undo?await tx.setting.findUnique({where:{key:HISTORY_KEY}}):null;
  if(undo&&!prior)throw new ContentConflict("No previous revision is available.");
  const data=validateContent(undo?prior?.value:input);
  const saved=await tx.setting.upsert({where:{key:CONTENT_KEY},create:{key:CONTENT_KEY,value:data},update:{value:data}});
  await tx.setting.upsert({where:{key:HISTORY_KEY},create:{key:HISTORY_KEY,value:before},update:{value:before}});
  await tx.adminAudit.create({data:{actor,action:undo?"CONTENT_UNDO":"CONTENT_PUBLISH",target:CONTENT_KEY,detail:{fields:Object.keys(data).filter(k=>data[k as keyof StoreContent]!==before[k as keyof StoreContent]),version:saved.updatedAt.toISOString()}}});
  return {content:data,version:saved.updatedAt.toISOString(),canUndo:true};
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
