import {redirectLegacy} from "@/lib/editorial";
export const dynamic="force-dynamic";
export default async function LegacyPage({params}:{params:Promise<{slug:string}>}){
 return redirectLegacy("/pages/"+(await params).slug);
}
