/** Resize only archived Shopify CDN images; no new server-side proxy or external fetch. */
export function responsiveImage(src:string,width:number):string{
  try {const url=new URL(src);if(url.protocol!=="https:"||url.hostname!=="cdn.shopify.com")return src;url.searchParams.set("width",String(width));return url.href}catch{return src}
}
