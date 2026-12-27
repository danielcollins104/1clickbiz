import { Link } from "wouter";
import { Check, FileText, Globe, Landmark, Palette, Sparkles } from "lucide-react";

const PREVIEWS = [
  {
    title: "Business plan outline",
    detail: "Executive summary, offer, and first-month priorities generated from your 8 answers.",
    icon: FileText,
  },
  {
    title: "Brand and logo preview",
    detail: "Name, voice, colours, and logo concepts you can review before you pay.",
    icon: Palette,
  },
  {
    title: "Live website preview",
    detail: "See the generated site from your intake, then unlock export and publishing with Launch Pass.",
    icon: Globe,
  },
  {
    title: "Funding Finder after upgrade",
    detail: "Launch Pass unlocks live grant and loan matches with source links you can check yourself.",
    icon: Landmark,
  },
];

export function SocialProof() {
  return (
    <section className="border-b-[3px] border-ink bg-paper py-20 px-4 md:px-8 overflow-hidden">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-col items-start justify-between gap-6 border-b-[3px] border-ink pb-8 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 border-[2px] border-ink bg-sun px-3 py-1 text-xs font-black uppercase tracking-wider text-ink shadow-[2px_2px_0px_#000]">
              <Sparkles className="h-3.5 w-3.5 fill-ink" />
              <span>What the free preview actually builds</span>
            </div>
            <h2 className="display mt-3 text-3xl sm:text-5xl md:text-7xl">
              See the launch before you pay.
            </h2>
            <p className="mt-2 text-base font-bold text-muted md:text-lg max-w-2xl">
              Answer eight questions, preview the website, brand, and plan outline, then pay $49 once if you want the full export, live grants, and publishing.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PREVIEWS.map((item) => (
            <article key={item.title} className="b3 hard bg-cream p-6">
              <span className="grid h-11 w-11 place-items-center bg-ink text-sun b3">
                <item.icon className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <h3 className="display mt-4 text-3xl">{item.title}</h3>
              <p className="mt-2 font-semibold text-ink/80">{item.detail}</p>
              <p className="mt-4 flex items-center gap-2 text-xs font-black uppercase">
                <Check className="h-4 w-4" strokeWidth={3} /> Included in the free preview or Launch Pass
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/start" className="btn btn-yellow font-black">Start free preview</Link>
          <Link to="/pricing" className="btn btn-quiet font-black">Launch Pass · $49 once</Link>
        </div>
      </div>
    </section>
  );
}
