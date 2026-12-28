import { ArrowUpRight, Building2, Globe, Landmark } from "lucide-react";
import { PARTNERS, PARTNER_DISCLOSURE, type PartnerId } from "../lib/partners";

const ICONS: Record<PartnerId, typeof Building2> = {
  llc: Building2,
  domain: Globe,
  banking: Landmark,
};

export function PartnerNextSteps() {
  return (
    <section className="b3 hard bg-cream p-5 md:p-6">
      <p className="text-xs font-black uppercase tracking-[0.2em]">Make it official</p>
      <h2 className="display mt-2 text-3xl md:text-4xl">Next Steps to Make It Official</h2>
      <p className="mt-2 max-w-2xl text-sm font-semibold text-ink/80">
        Your plan and funding shortlist are ready. These are the usual next steps to register, claim a domain, and open banking.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {PARTNERS.map((partner) => {
          const Icon = ICONS[partner.id];
          return (
            <a
              key={partner.id}
              href={partner.url}
              target="_blank"
              rel="noreferrer sponsored"
              className="b3 flex flex-col justify-between bg-paper p-4 no-underline hover:bg-sun"
            >
              <div>
                <span className="grid h-10 w-10 place-items-center bg-ink text-sun b3">
                  <Icon className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <h3 className="display mt-3 text-2xl">{partner.title}</h3>
                <p className="mt-2 text-sm font-semibold text-ink/80">{partner.blurb}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-black uppercase">
                {partner.cta} <ArrowUpRight className="h-4 w-4" strokeWidth={3} />
              </span>
            </a>
          );
        })}
      </div>
      <p className="mt-4 text-xs font-semibold text-muted">{PARTNER_DISCLOSURE}</p>
    </section>
  );
}
