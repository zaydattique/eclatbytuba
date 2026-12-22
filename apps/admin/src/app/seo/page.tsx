import {requirePage} from "@/lib/access";
import {SeoEditor} from "./SeoEditor";
export const dynamic="force-dynamic";
export default async function SeoPage(){await requirePage("/seo");return <SeoEditor/>}
