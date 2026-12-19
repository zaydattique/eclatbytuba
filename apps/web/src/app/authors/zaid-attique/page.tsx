import Link from "next/link";
import {notFound} from "next/navigation";
import {publicGuides} from "@eclat/db";
import {guideContributor,guidePerson,resolveGuideAuthor,siteConfig} from "@eclat/config";
import type {Metadata} from "next";

export const dynamic = "force-dynamic";
const canonical = siteConfig.url + guideContributor.path;
export const metadata: Metadata = {
  title: "Zaid Attique (Zayd A.) | Éclat by Tuba Editorial Contributor",
  description: guideContributor.bio,
  alternates: {canonical},
};
export default async function AuthorPage() {
  const guides=(await publicGuides()).filter(g=>resolveGuideAuthor(g)==="zaid-attique");
  if(!guides.length)notFound();
  const person=guidePerson(siteConfig.url);
  const schema={"@context":"https://schema.org","@graph":[{"@type":"ProfilePage","@id":canonical+"#profile",url:canonical,mainEntity:{"@id":person["@id"]}},person]};
  return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <nav className="mb-4 text-sm"><Link className="underline" href="/guides">Beauty notes</Link> / Author</nav>
    <section className="rounded-3xl border border-[#EAD2DA] bg-[#FFFDF9] p-5 sm:p-8">
      <h1 className="text-3xl font-semibold text-[#402635]">{guideContributor.name}</h1>
      <p className="mt-2 text-sm text-[#65535B]">{guideContributor.byline} · Editorial contributor</p>
      <p className="mt-4 leading-relaxed text-[#402635]">{guideContributor.bio}</p>
      <a className="mt-4 inline-block font-semibold text-[#792845] underline" href={guideContributor.professionalProfile}>Professional profile</a>
    </section>
    <h2 className="mt-6 text-xl font-semibold text-[#402635]">Buying guides by {guideContributor.byline}</h2>
    <ul className="mt-3 grid gap-3 sm:grid-cols-2">{guides.map(g=><li key={g.slug} className="rounded-2xl border border-[#EAD2DA] bg-white p-4"><Link href={g.href} className="font-semibold text-[#792845] underline">{g.heading||g.title}</Link><p className="mt-2 text-sm text-[#65535B]">{g.desc}</p></li>)}</ul>
  </main>;
}
