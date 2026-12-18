import {requirePage} from "@/lib/access";
import {GuideEditor} from "./GuideEditor";
export default async function GuidesPage(){await requirePage("/guides");return <GuideEditor/>}
