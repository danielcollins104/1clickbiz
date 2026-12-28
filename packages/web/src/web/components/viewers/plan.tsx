import { useEffect, useState } from "react";
import { Check, ExternalLink, Lightbulb, Loader2, Lock, Pencil, RefreshCw, Rocket, Sparkles } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { ChooseButton, CopyButton, Level, List, Section, type C, type ViewerProps } from "./common";
import {
  buildThreeProvenIdeas,
  loadLocalBusinessPlan,
  saveLocalBusinessPlan,
  saveLocalIdeaWizardCards,
  type ProvenBusinessIdea,
} from "../../queries/business";
import { orpc } from "../../lib/api";

/* ---------------- 01 Idea Wizard ---------------- */

const INTEREST_CHIPS = [
  "⚡ AI & Automation",
  "☕ Coffee & Artisan Food",
  "🐾 Pets & Dog Care",
  "🏠 Home & Property Care",
  "💪 Fitness & Wellness",
  "🎨 Design & Creative",
  "🛍️ E-Commerce & Crafts",
  "📈 Local Business Marketing",
];

const POSSIBILITY_CHIPS = [
  "🏡 Run from home",
  "🔁 Monthly subscription model",
  "⏱️ Weekend side-hustle",
  "💰 Under $500 startup cost",
  "🤝 Local neighborhood service",
  "🌐 100% online digital delivery",
];

export type IdeaFacetKey =
  | "title"
  | "summary"
  | "whyYou"
  | "targetCustomer"
  | "revenueModel"
  | "firstStep";

const ALL_IDEA_FACETS: IdeaFacetKey[] = [
  "title",
  "summary",
  "whyYou",
  "targetCustomer",
  "revenueModel",
  "firstStep",
];

type IdeaWithApprovals = ProvenBusinessIdea & {
  approvedFacets?: Partial<Record<IdeaFacetKey, boolean>>;
  iterationCount?: number;
};

/** Generates a fresh variation for a specific facet (incorporating optional user tweak text). */
function generateFacetVariation(
  facet: IdeaFacetKey,
  cardIndex: number,
  step: number,
  interests: string,
  possibilities: string,
  customNote?: string
): string {
  const cleanTopic =
    interests
      .split(/[,;&/]+/)[0]
      ?.trim()
      .replace(/\.$/, "") || "Modern Specialist";
  const topicTitle =
    cleanTopic.length > 30
      ? cleanTopic.slice(0, 30).trim()
      : cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);
  const noteSuffix = customNote?.trim() ? ` — tailored for ${customNote.trim()}` : "";
  const v = (step + cardIndex) % 4;

  switch (facet) {
    case "title": {
      const titlesByCard = [
        [
          `${topicTitle} VIP Membership & Retainer Club`,
          `${topicTitle} Autopilot Monthly Studio`,
          `All-Access ${topicTitle} Subscription Co.`,
          `Premier ${topicTitle} Recurring Partner`,
        ],
        [
          `48-Hour Turnkey ${topicTitle} Express`,
          `${topicTitle} Flat-Rate Launch Box`,
          `Instant ${topicTitle} Productized Studio`,
          `Done-For-You ${topicTitle} Sprint Package`,
        ],
        [
          `Bespoke ${topicTitle} Concierge Collective`,
          `${topicTitle} White-Glove Advisory & Kits`,
          `Signature ${topicTitle} Curated Experience`,
          `Private ${topicTitle} Specialist Guild`,
        ],
      ];
      const pool = titlesByCard[cardIndex % 3]!;
      return customNote?.trim() && customNote.trim().length < 36
        ? `${topicTitle} · ${customNote.trim().replace(/^\w/, (c) => c.toUpperCase())}`
        : pool[v]!;
    }
    case "summary": {
      const summaries = [
        `A streamlined, high-retention business centered on ${interests.toLowerCase()} (${possibilities})${noteSuffix}. Clients subscribe or book online in 60 seconds with zero complicated sales calls.`,
        `A modern, low-overhead ${cleanTopic.toLowerCase()} service designed around ${possibilities.toLowerCase()}${noteSuffix}. Built to start generating cash flow in your first week with repeatable checklists.`,
        `An above-and-beyond ${cleanTopic.toLowerCase()} offering that packages your passion for ${interests.toLowerCase()} into a clear, irresistible offer${noteSuffix}.`,
        `A community-loved ${cleanTopic.toLowerCase()} brand combining effortless online booking with standout personal delivery (${possibilities})${noteSuffix}.`,
      ];
      return summaries[v]!;
    }
    case "whyYou": {
      const reasons = [
        `Turns your genuine enthusiasm for ${interests} into a simple, repeatable system${noteSuffix}—so you get paid for what you already enjoy without heavy overhead.`,
        `Built specifically around "${possibilities}"${noteSuffix}, allowing you to start lean on your own schedule and scale up as word-of-mouth grows.`,
        `Most competitors in ${cleanTopic.toLowerCase()} are slow and confusing; your clear packaging and passion for ${interests} make you the obvious first choice${noteSuffix}.`,
        `Zero gatekeeping or expensive equipment required—leverages your eye for ${cleanTopic.toLowerCase()} to create immediate value for paying customers${noteSuffix}.`,
      ];
      return reasons[v]!;
    }
    case "targetCustomer": {
      const targets = [
        `Busy local households and professionals who value quality ${cleanTopic.toLowerCase()} and gladly pay for reliable, hassle-free delivery${noteSuffix}.`,
        `Small business owners and founders looking for a trusted ${cleanTopic.toLowerCase()} partner without hiring a full-time employee${noteSuffix}.`,
        `High-intent enthusiasts and repeat buyers who want curated ${cleanTopic.toLowerCase()} results delivered fast${noteSuffix}.`,
        `Neighborhood clients and online referrals searching for a friendly, dependable ${cleanTopic.toLowerCase()} specialist${noteSuffix}.`,
      ];
      return targets[v]!;
    }
    case "revenueModel": {
      const models = [
        `$99 Starter Session + $199/mo Flagship Membership + $349/mo VIP Priority Tier (80%+ gross profit margin)${noteSuffix}.`,
        `$149 Flat-Rate Standard Package, $299 Deluxe Bundle, and $59/mo recurring care add-on${noteSuffix}.`,
        `$79 Intro Trial Offer that converts into a $249/mo recurring plan or $450 seasonal package${noteSuffix}.`,
        `3 Simple Tiers: $125 Basic, $275 Most Popular Complete Package, and $495 White-Glove VIP${noteSuffix}.`,
      ];
      return models[v]!;
    }
    case "firstStep": {
      const steps = [
        `Share your free live 1-Click website link with 10 warm contacts and offer a "Founding 5" VIP discount this week${noteSuffix}.`,
        `Post a before/after or quick demo of your ${cleanTopic.toLowerCase()} offer in 3 local groups with a direct link to your online quote calculator${noteSuffix}.`,
        `Send a friendly 2-sentence invite to 15 people you know offering a risk-free starter package in exchange for a launch testimonial${noteSuffix}.`,
        `Turn on your live hosted website today, pick your 3 pricing tiers, and book your very first paying customer within 7 days${noteSuffix}.`,
      ];
      return steps[v]!;
    }
  }
}

export function IdeaViewer({ content, bizId, choose, choosing }: ViewerProps) {
  const qc = useQueryClient();
  const rawIdeas = (content.ideas ?? []) as IdeaWithApprovals[];
  const initialChosen = typeof content.chosen === "number" ? content.chosen : 0;

  const [interests, setInterests] = useState<string>(
    (content.interests as string) || "AI automation, local services, helping small businesses"
  );
  const [possibilities, setPossibilities] = useState<string>(
    (content.possibilities as string) || "Recurring subscription or turnkey package I can run from home"
  );
  const [ideas, setIdeas] = useState<IdeaWithApprovals[]>(() =>
    rawIdeas.length >= 3 && rawIdeas[0]?.summary
      ? rawIdeas
      : buildThreeProvenIdeas(interests, possibilities)
  );
  const [chosen, setChosen] = useState<number>(initialChosen);
  const [isBuilding, setIsBuilding] = useState(false);
  const [justBuilt, setJustBuilt] = useState(false);
  const [cardNotes, setCardNotes] = useState<Record<number, string>>({});

  const persistIdeas = (nextIdeas: IdeaWithApprovals[], nextChosen = chosen) => {
    setIdeas(nextIdeas);
    saveLocalIdeaWizardCards(bizId, nextIdeas, nextChosen, interests, possibilities);
    qc.invalidateQueries({ queryKey: orpc.businesses.key() });
  };

  const handleAddInterestChip = (chip: string) => {
    const clean = chip.replace(/^[^\w]+/, "").trim();
    if (interests.toLowerCase().includes(clean.toLowerCase())) return;
    setInterests((prev) => (prev.trim() ? `${prev.trim()}, ${clean}` : clean));
  };

  const handleAddPossibilityChip = (chip: string) => {
    const clean = chip.replace(/^[^\w]+/, "").trim();
    if (possibilities.toLowerCase().includes(clean.toLowerCase())) return;
    setPossibilities((prev) => (prev.trim() ? `${prev.trim()}, ${clean}` : clean));
  };

  const handleBuildThreeCards = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsBuilding(true);
    setJustBuilt(false);
    setTimeout(() => {
      const freshCards = buildThreeProvenIdeas(interests, possibilities);
      // Preserve any facets the user already checked/approved on each card!
      const merged: IdeaWithApprovals[] = freshCards.map((fresh, idx) => {
        const existing = ideas[idx];
        const approved = existing?.approvedFacets ?? {};
        const hasAnyApproved = Object.values(approved).some(Boolean);
        if (!existing || !hasAnyApproved) {
          return { ...fresh, approvedFacets: {}, iterationCount: 1 };
        }
        return {
          ...fresh,
          title: approved.title ? existing.title : fresh.title,
          summary: approved.summary ? existing.summary : fresh.summary,
          whyYou: approved.whyYou ? existing.whyYou : fresh.whyYou,
          targetCustomer: approved.targetCustomer ? existing.targetCustomer : fresh.targetCustomer,
          revenueModel: approved.revenueModel ? existing.revenueModel : fresh.revenueModel,
          firstStep: approved.firstStep ? existing.firstStep : fresh.firstStep,
          approvedFacets: approved,
          iterationCount: (existing.iterationCount ?? 1) + 1,
        };
      });
      persistIdeas(merged, chosen);
      setIsBuilding(false);
      setJustBuilt(true);
      setTimeout(() => setJustBuilt(false), 3000);
    }, 300);
  };

  /** Toggle the checkmark approval for a single facet on a card */
  const toggleFacetApproval = (cardIdx: number, facet: IdeaFacetKey) => {
    const next = ideas.map((card, i) => {
      if (i !== cardIdx) return card;
      const prevApproved = card.approvedFacets ?? {};
      return {
        ...card,
        approvedFacets: {
          ...prevApproved,
          [facet]: !prevApproved[facet],
        },
      };
    });
    persistIdeas(next);
  };

  /** Approve or uncheck all 6 facets on a card in 1 click */
  const toggleAllFacetsOnCard = (cardIdx: number, approveAll: boolean) => {
    const next = ideas.map((card, i) => {
      if (i !== cardIdx) return card;
      const nextMap: Partial<Record<IdeaFacetKey, boolean>> = {};
      if (approveAll) {
        for (const k of ALL_IDEA_FACETS) nextMap[k] = true;
      }
      return {
        ...card,
        approvedFacets: nextMap,
      };
    });
    persistIdeas(next);
  };

  /** Iterate a single facet OR all unchecked facets on a card until it's perfect */
  const handleIterateCard = (cardIdx: number, singleFacet?: IdeaFacetKey) => {
    const customNote = cardNotes[cardIdx]?.trim();
    const next = ideas.map((card, i) => {
      if (i !== cardIdx) return card;
      const approved = card.approvedFacets ?? {};
      const nextStep = (card.iterationCount ?? 1) + 1;

      if (singleFacet) {
        return {
          ...card,
          [singleFacet]: generateFacetVariation(
            singleFacet,
            cardIdx,
            nextStep,
            interests,
            possibilities,
            customNote
          ),
          iterationCount: nextStep,
        };
      }

      // Regenerate ONLY the facets that are NOT checked/approved
      const updated = { ...card, iterationCount: nextStep };
      for (const facet of ALL_IDEA_FACETS) {
        if (!approved[facet]) {
          (updated as any)[facet] = generateFacetVariation(
            facet,
            cardIdx,
            nextStep,
            interests,
            possibilities,
            customNote
          );
        }
      }
      return updated;
    });

    persistIdeas(next);
    if (!singleFacet && customNote) {
      setCardNotes((prev) => ({ ...prev, [cardIdx]: "" }));
    }
  };

  const handleSelectCard = (index: number) => {
    setChosen(index);
    persistIdeas(ideas, index);
    if (choose) choose(index);
  };

  return (
    <div className="space-y-8">
      {/* Welcoming Intro + Interactive Interests & Possibilities Builder */}
      <section className="b3 hard bg-paper overflow-hidden">
        <div className="border-b-[3px] border-ink bg-ink p-5 md:p-6 text-paper">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 bg-sun text-ink px-2.5 py-0.5 text-xs font-black uppercase tracking-wider border border-ink">
              <Lightbulb className="h-3.5 w-3.5 fill-ink" /> Proven Business Idea Generator
            </span>
            <span className="inline-flex items-center gap-1 bg-mint text-ink px-2.5 py-0.5 text-xs font-black uppercase">
              Check ✓ What You Like · Iterate the Rest
            </span>
          </div>
          <h2 className="display text-2xl sm:text-3xl md:text-4xl text-sun leading-tight">
            The time to start a business is now! If you still haven&apos;t decided on something, use our Idea Wizard. We&apos;ll make you a business based on your interests that we know will succeed. You can always start a different one later, but how long have you been at a standstill? Run the wizard and choose the project that excites you. Do it right now. See you in the next step.
          </h2>
          <p className="mt-2.5 text-sm sm:text-base font-bold text-paper/90 max-w-3xl">
            Just enter your interests and a few possibilities below and we will build 3 complete business idea cards you can choose from.
          </p>
        </div>

        <form onSubmit={handleBuildThreeCards} className="p-5 md:p-6 space-y-6 bg-cream/60">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Field 1: Interests */}
            <div className="b3 bg-paper p-4 md:p-5">
              <label htmlFor="wizard-interests-input" className="block text-sm font-black uppercase tracking-wider text-ink">
                1. Enter Your Interests &amp; Passions
              </label>
              <p className="mt-1 text-xs font-semibold text-muted">
                What topics, hobbies, or industries do you enjoy? Type your own or click any quick tag below:
              </p>
              <textarea
                id="wizard-interests-input"
                rows={2}
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g. Coffee, dogs, fitness, AI tools, design, helping local businesses..."
                className="input mt-3 resize-none text-sm font-bold"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {INTEREST_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAddInterestChip(chip)}
                    className="text-xs font-extrabold bg-cream hover:bg-sun px-2.5 py-1 border-2 border-ink transition-colors cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Field 2: A Few Possibilities */}
            <div className="b3 bg-paper p-4 md:p-5">
              <label htmlFor="wizard-possibilities-input" className="block text-sm font-black uppercase tracking-wider text-ink">
                2. Enter a Few Possibilities (How You Want to Run It)
              </label>
              <p className="mt-1 text-xs font-semibold text-muted">
                Any possibilities in mind? (e.g. work from home, weekend side hustle, recurring subscription, local service)
              </p>
              <textarea
                id="wizard-possibilities-input"
                rows={2}
                value={possibilities}
                onChange={(e) => setPossibilities(e.target.value)}
                placeholder="e.g. Something I can run from home, low startup cost, monthly subscription or local service..."
                className="input mt-3 resize-none text-sm font-bold"
              />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {POSSIBILITY_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAddPossibilityChip(chip)}
                    className="text-xs font-extrabold bg-cream hover:bg-sun px-2.5 py-1 border-2 border-ink transition-colors cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-ink/20 pt-4">
            <p className="text-xs sm:text-sm font-extrabold text-ink">
              {justBuilt ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-800 bg-mint px-3 py-1 border-2 border-ink">
                  <Check className="h-4 w-4 stroke-[3]" /> Updated your 3 idea cards! Any parts you checked ✓ were kept locked.
                </span>
              ) : (
                "Tip: Check ✓ the parts of any card you like to lock them in, then iterate the rest until the card is perfect!"
              )}
            </p>
            <button
              type="submit"
              disabled={isBuilding}
              className="btn btn-yellow font-black text-sm sm:text-base px-6 py-3 cursor-pointer"
            >
              {isBuilding ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} />
                  Building Your 3 Business Idea Cards…
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5 fill-ink" strokeWidth={2.5} />
                  Build 3 Complete Business Idea Cards
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* 3 Complete Business Idea Cards with Individual Facet Checkmarks & Simple Iteration */}
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="display text-2xl md:text-3xl">
              Your 3 Complete Business Idea Cards
            </h3>
            <p className="text-sm font-bold text-muted">
              Click the <strong>✓ Checkmark</strong> on each part you love to lock it in, and click <strong>Iterate Unchecked ↻</strong> until the card is 100% perfect for you.
            </p>
          </div>
          <span className="chip bg-sun text-xs font-black">
            Selected Card: #{chosen + 1}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {ideas.map((idea, i) => {
            const isSelected = i === chosen;
            const summaryText = idea.summary || (idea as any).oneLiner || "";
            const firstStepText =
              idea.firstStep ||
              "Launch your free hosted website and invite your first 5 founding customers this week.";
            const scoreNum =
              typeof idea.score === "number" && !Number.isNaN(idea.score)
                ? Math.round(idea.score)
                : 95 - i * 3;
            const approved = idea.approvedFacets ?? {};
            const approvedCount = ALL_IDEA_FACETS.filter((k) => approved[k]).length;
            const allApproved = approvedCount === ALL_IDEA_FACETS.length;

            /** Helper bar rendered on every facet row for 1-click checkmark approval + 1-click single-facet spin */
            const renderFacetControls = (facet: IdeaFacetKey, label: string) => {
              const isChecked = !!approved[facet];
              return (
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-muted">
                    {label}
                  </span>
                  <div className="flex items-center gap-1">
                    {!isChecked && (
                      <button
                        type="button"
                        onClick={() => handleIterateCard(i, facet)}
                        title="Try another variation for just this part"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-black uppercase bg-paper hover:bg-sun border border-ink cursor-pointer transition-colors"
                      >
                        <RefreshCw className="h-2.5 w-2.5" strokeWidth={3} /> New
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleFacetApproval(i, facet)}
                      title={isChecked ? "Approved & locked! Click to unlock" : "Click to approve & lock this part"}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black uppercase border border-ink cursor-pointer transition-all ${
                        isChecked
                          ? "bg-mint text-ink shadow-[1px_1px_0px_#000]"
                          : "bg-white hover:bg-mint/40 text-ink/80"
                      }`}
                    >
                      <span
                        className={`grid h-3.5 w-3.5 place-items-center border border-ink ${
                          isChecked ? "bg-ink text-mint" : "bg-cream"
                        }`}
                      >
                        {isChecked && <Check className="h-2.5 w-2.5 stroke-[4]" />}
                      </span>
                      {isChecked ? "Approved" : "Approve"}
                    </button>
                  </div>
                </div>
              );
            };

            return (
              <article
                key={i}
                className={`card flex flex-col transition-all ${
                  isSelected ? "bg-sun/25 ring-2 ring-ink" : "bg-paper"
                }`}
              >
                {/* Card Header */}
                <div className="flex items-center justify-between border-b-[3px] border-ink bg-ink text-paper px-5 py-3">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-widest text-mint block">
                      {idea.modelBadge || `Proven Idea Card #${i + 1}`}
                    </span>
                    <span className="display text-lg text-sun">Business Card #{i + 1}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {isSelected && (
                      <span className="bg-mint text-ink px-2 py-0.5 text-[11px] font-black uppercase border border-ink">
                        ✓ Active
                      </span>
                    )}
                    <span className="chip bg-sun text-ink font-black">Fit {scoreNum}%</span>
                  </div>
                </div>

                {/* Simple Approval Progress Bar */}
                <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-cream px-4 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 font-black border border-ink text-[11px] ${
                        allApproved ? "bg-mint text-ink" : "bg-paper text-ink"
                      }`}
                    >
                      ✓ {approvedCount} / {ALL_IDEA_FACETS.length} Approved
                    </span>
                    {allApproved && (
                      <span className="text-[11px] font-black text-emerald-800">
                        Perfect Card!
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleAllFacetsOnCard(i, !allApproved)}
                    className="text-[11px] font-black underline hover:text-emerald-800 cursor-pointer"
                  >
                    {allApproved ? "Uncheck All" : "✓ Approve All 6"}
                  </button>
                </div>

                <div className="flex flex-1 flex-col gap-3.5 p-5">
                  {/* Facet 1: Idea Title */}
                  <div
                    className={`b3 p-3 transition-colors ${
                      approved.title ? "bg-mint/20 border-emerald-900" : "bg-paper"
                    }`}
                  >
                    {renderFacetControls("title", "1. Business Concept Name")}
                    <h4 className="display text-xl sm:text-2xl leading-tight">{idea.title}</h4>
                  </div>

                  {/* Facet 2: Pitch / Summary */}
                  <div
                    className={`b3 p-3 transition-colors ${
                      approved.summary ? "bg-mint/20 border-emerald-900" : "bg-paper"
                    }`}
                  >
                    {renderFacetControls("summary", "2. The Pitch")}
                    <p className="font-semibold text-sm leading-relaxed">{summaryText}</p>
                  </div>

                  {/* Facet 3: Why This Works For You */}
                  <div
                    className={`b3 p-3 text-sm font-semibold transition-colors ${
                      approved.whyYou ? "bg-mint/20 border-emerald-900" : "bg-cream"
                    }`}
                  >
                    {renderFacetControls("whyYou", "3. Why This Works For You")}
                    <p>{idea.whyYou}</p>
                  </div>

                  {/* Quick Stats Snapshot */}
                  <dl className="grid grid-cols-2 gap-2.5 text-sm">
                    <div className="b3 bg-paper p-2">
                      <dt className="text-[10px] font-extrabold uppercase text-muted">Market Demand</dt>
                      <dd className="mt-1"><Level v={idea.demand || "High"} /></dd>
                    </div>
                    <div className="b3 bg-paper p-2">
                      <dt className="text-[10px] font-extrabold uppercase text-muted">Startup Cost</dt>
                      <dd className="font-black text-xs text-ink mt-1">{idea.startupCost || "$250 – $1,000"}</dd>
                    </div>
                  </dl>

                  {/* Facet 4: Target Customer */}
                  <div
                    className={`b3 p-3 text-sm transition-colors ${
                      approved.targetCustomer ? "bg-mint/20 border-emerald-900" : "bg-paper"
                    }`}
                  >
                    {renderFacetControls("targetCustomer", "4. Target Customer")}
                    <p className="font-semibold">{idea.targetCustomer}</p>
                  </div>

                  {/* Facet 5: How It Makes Money */}
                  <div
                    className={`b3 p-3 text-sm transition-colors ${
                      approved.revenueModel ? "bg-mint/20 border-emerald-900" : "bg-paper"
                    }`}
                  >
                    {renderFacetControls("revenueModel", "5. How It Makes Money")}
                    <p className="font-semibold">{idea.revenueModel}</p>
                  </div>

                  {/* Facet 6: Day-1 Launch Step */}
                  <div
                    className={`b3 p-3 text-sm transition-colors ${
                      approved.firstStep ? "bg-mint/25 border-emerald-900" : "bg-mint/20"
                    }`}
                  >
                    {renderFacetControls("firstStep", "6. Day-1 Launch Step")}
                    <p className="font-semibold text-xs flex items-start gap-1.5">
                      <Rocket className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{firstStepText}</span>
                    </p>
                  </div>

                  {/* Simple Card Iteration Box: Regenerates ONLY unchecked facets */}
                  <div className="mt-auto pt-3 border-t-2 border-dashed border-ink/25 space-y-3">
                    {allApproved ? (
                      <div className="bg-mint/40 border-2 border-ink p-2.5 text-center text-xs font-black text-ink">
                        ✓ All 6 facets approved! Uncheck any box above if you want to iterate it further.
                      </div>
                    ) : (
                      <div className="bg-cream border-2 border-ink p-3 space-y-2">
                        <label className="block text-[11px] font-black uppercase text-ink">
                          Iterate {ALL_IDEA_FACETS.length - approvedCount} Unchecked Part{ALL_IDEA_FACETS.length - approvedCount === 1 ? "" : "s"} (Checked ✓ parts stay locked):
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={cardNotes[i] || ""}
                            onChange={(e) =>
                              setCardNotes((prev) => ({ ...prev, [i]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleIterateCard(i);
                              }
                            }}
                            placeholder="Optional tweak (e.g. lower price, 100% online)..."
                            className="input !py-1.5 !px-2.5 text-xs font-bold flex-1 bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleIterateCard(i)}
                            className="btn btn-sm btn-yellow !px-3 !py-1.5 text-xs font-black shrink-0 cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} /> Iterate
                          </button>
                        </div>
                      </div>
                    )}

                    <ChooseButton
                      selected={isSelected}
                      disabled={choosing}
                      onClick={() => handleSelectCard(i)}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <p className="text-xs font-bold uppercase text-muted">
        Selecting any of the 3 business idea cards above automatically feeds your chosen model into your Business Name, Plan, Brand, Logo, and Live Website.
      </p>
    </div>
  );
}

/* ---------------- 03 Name Generator ---------------- */

type Name = { name: string; tagline: string; why: string; domain: string };

export function NameViewer({ content, choose, choosing }: ViewerProps) {
  const names = (content.names ?? []) as Name[];
  const chosen = typeof content.chosen === "number" ? content.chosen : 0;
  return (
    <div className="space-y-6">
      <p className="font-bold">
        Selecting a name renames your business and its website address. The domain and trademark links open searches. Nothing has been checked or registered for you.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {names.map((n, i) => {
          const rawDomain = n.domain || (n as any).domains?.[0] || `${n.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`;
          const domain = rawDomain.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
          return (
            <article key={i} className={`card p-5 ${i === chosen ? "bg-cream" : "bg-paper"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="display text-3xl">{n.name}</h3>
                  <p className="mt-1 font-bold">{n.tagline}</p>
                </div>
                <ChooseButton selected={i === chosen} disabled={choosing} onClick={choose ? () => choose(i) : undefined} />
              </div>
              <p className="mt-3 text-sm font-semibold">{n.why || (n as any).rationale}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <a
                  className="ulink inline-flex items-center gap-1 font-extrabold"
                  href={`https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(domain)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Search {domain} <ExternalLink className="h-3.5 w-3.5" strokeWidth={3} />
                </a>
                <a
                  className="ulink inline-flex items-center gap-1 font-extrabold"
                  href={`https://tmsearch.uspto.gov/search/search-results?query=${encodeURIComponent(n.name)}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Trademark search <ExternalLink className="h-3.5 w-3.5" strokeWidth={3} />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- 02 Business Plan ---------------- */

const PLAN_TONES = ["sun", "mint", "cream"] as const;
type PlanTone = (typeof PLAN_TONES)[number];

const PLAN_HEADER: Record<PlanTone, string> = {
  sun: "bg-sun",
  mint: "bg-mint",
  cream: "bg-cream",
};

const PLAN_STEP: Record<PlanTone, string> = {
  sun: "bg-sun",
  mint: "bg-mint",
  cream: "bg-cream",
};

const PLAN_EXPLAINERS = {
  "Executive summary": "A short overview of the whole business: what you sell, who it is for, and how it makes money.",
  Problem: "The customer pain or gap this business is meant to solve.",
  Solution: "How your offer fixes that problem in a simple, practical way.",
  "Target market": "The people most likely to buy from you, and why they would care.",
  "Your edge": "What makes you different from other options a customer could choose.",
  Competitors: "Other businesses or alternatives a customer might use instead of you.",
  Pricing: "What you charge, and what the customer gets at each price.",
  Marketing: "How you plan to find customers and get them to buy.",
  Operations: "How the work gets done day to day after someone pays.",
  "Startup costs": "The money you need to spend to launch and get the business running.",
  "12-month projection": "A month-by-month estimate of sales and costs for the first year. It is a forecast, not a guarantee.",
  Milestones: "The main goals you aim to hit, and when you plan to hit them.",
  Risks: "What could go wrong while you launch or run the business.",
  Solutions: "The matching response for each risk, so a lender can see how you would handle it.",
} as const;

type PlanSectionTitle = keyof typeof PLAN_EXPLAINERS;

/** Business-plan-only section card. Shared Section stays unchanged for other tools. */
function PlanSection({
  title,
  kicker,
  children,
  tone = "sun",
  index,
  actions,
}: {
  title: PlanSectionTitle;
  kicker?: string;
  children: React.ReactNode;
  tone?: PlanTone;
  index?: number;
  actions?: React.ReactNode;
}) {
  const explainer = PLAN_EXPLAINERS[title];
  return (
    <section className="card plan-section overflow-hidden bg-paper">
      <header className={`border-b-[3px] border-ink px-4 py-3 sm:px-5 ${PLAN_HEADER[tone]}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {typeof index === "number" && (
              <span className="grid h-8 w-8 shrink-0 place-items-center border-[3px] border-ink bg-ink text-[11px] font-black tracking-wider text-sun">
                {String(index).padStart(2, "0")}
              </span>
            )}
            <h3 className="display text-xl text-ink">{title}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {kicker && (
              <span className="chip shrink-0 bg-paper text-ink">{kicker}</span>
            )}
            {actions}
          </div>
        </div>
        <aside className="plan-helper mt-2 border-2 border-dashed border-ink bg-paper px-3 py-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-ink">
            For you, not included in the final plan
          </p>
          <p className="mt-0.5 text-xs font-semibold leading-snug text-ink">{explainer}</p>
        </aside>
      </header>
      <div className="bg-paper p-5 text-ink">{children}</div>
    </section>
  );
}

function PlanEditButtons({
  editing,
  locked,
  onEdit,
  onSave,
  onCancel,
}: {
  editing: boolean;
  locked?: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  if (locked) {
    return (
      <span className="plan-edit-ui chip bg-paper text-ink">
        <Lock className="h-3.5 w-3.5" strokeWidth={3} /> Locked
      </span>
    );
  }
  if (editing) {
    return (
      <div className="plan-edit-ui flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm btn-yellow !min-h-9 !px-3 !py-1 text-xs" onClick={onSave}>
          Save
        </button>
        <button type="button" className="btn btn-sm btn-quiet !min-h-9 !px-3 !py-1 text-xs" onClick={onCancel}>
          Cancel
        </button>
      </div>
    );
  }
  return (
    <button type="button" className="plan-edit-ui btn btn-sm btn-quiet !min-h-9 !px-3 !py-1 text-xs" onClick={onEdit}>
      <Pencil className="h-3.5 w-3.5" strokeWidth={3} /> Edit
    </button>
  );
}

function parsePlanNumber(raw: string, fallback = 0) {
  const n = Number(String(raw).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : fallback;
}

function clonePlan(source: C): C {
  return JSON.parse(JSON.stringify(source ?? {})) as C;
}

function PlanMilestoneTimeline({
  items,
}: {
  items: { when?: string; month?: string; goal: string }[];
}) {
  if (!items.length) return <p className="text-sm font-semibold text-muted">None.</p>;
  return (
    <ol className="plan-timeline relative m-0 list-none p-0">
      {items.map((item, i) => {
        const tone = PLAN_TONES[i % PLAN_TONES.length]!;
        const last = i === items.length - 1;
        return (
          <li key={i} className="relative flex gap-3 pb-5 last:pb-0 sm:gap-4">
            <div className="relative flex w-10 shrink-0 flex-col items-center sm:w-12">
              {!last && (
                <span
                  aria-hidden
                  className="absolute top-10 bottom-0 w-[3px] bg-ink sm:top-12"
                />
              )}
              <span
                className={`relative z-10 grid h-10 w-10 place-items-center border-[3px] border-ink text-sm font-black shadow-[3px_3px_0_#131313] sm:h-12 sm:w-12 ${PLAN_STEP[tone]}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <article className={`min-w-0 flex-1 border-[3px] border-ink p-3 shadow-[4px_4px_0_#131313] sm:p-4 ${PLAN_STEP[tone]}`}>
              <p className="chip mb-2 bg-paper">{item.when || item.month}</p>
              <p className="font-semibold leading-snug text-ink">{item.goal}</p>
            </article>
          </li>
        );
      })}
    </ol>
  );
}

export function PlanViewer({ content, bizId, bizName, paid = false }: ViewerProps) {
  const qc = useQueryClient();
  const [plan, setPlan] = useState<C>(() => clonePlan(loadLocalBusinessPlan(bizId) ?? content));
  const [editing, setEditing] = useState<PlanSectionTitle | null>(null);
  const [draft, setDraft] = useState<C>(() => clonePlan(plan));
  const [forceOverride, setForceOverride] = useState(false);

  useEffect(() => {
    const saved = loadLocalBusinessPlan(bizId);
    const next = clonePlan(saved ?? content);
    setPlan(next);
    setDraft(clonePlan(next));
    setEditing(null);
  }, [bizId, content]);

  const c = editing ? draft : plan;
  const cur = /^[A-Z]{3}$/.test(c.currency ?? "") ? c.currency : "USD";
  const fmt = (n: number) => {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n);
    } catch {
      return `${Math.round(n)}`;
    }
  };
  const projection = (c.projection ?? []) as { month: number; revenue: number; costs: number }[];
  const costs = (c.startupCosts ?? []) as { item: string; cost: number }[];
  const pricing = (c.pricing ?? []) as { item: string; price: string; note: string }[];
  const competitors = (c.competitors ?? []) as { name: string; note: string }[];
  const milestones = (c.milestones ?? []) as { when?: string; month?: string; goal: string }[];
  const risks = (c.risks ?? []) as { risk: string; mitigation: string }[];
  const totalCost = costs.reduce((s, x) => s + (x.cost || 0), 0);
  const totRev = projection.reduce((s, x) => s + x.revenue, 0);
  const totCost = projection.reduce((s, x) => s + x.costs, 0);
  const max = Math.max(1, ...projection.flatMap((p) => [p.revenue, p.costs]));
  let running = 0;
  const breakEven = projection.find((p) => (running += p.revenue - p.costs) >= 0 && p.revenue > p.costs)?.month;
  const numbersUnlocked = forceOverride;

  const startEdit = (section: PlanSectionTitle) => {
    setDraft(clonePlan(plan));
    setEditing(section);
  };
  const cancelEdit = () => {
    setDraft(clonePlan(plan));
    setEditing(null);
  };
  const saveEdit = () => {
    const next = clonePlan(draft);
    if (!forceOverride) {
      next.pricing = ((plan.pricing ?? []) as { item: string; price: string; note: string }[]).map((item, i) => ({
        ...(((next.pricing ?? []) as { item: string; price: string; note: string }[])[i] ?? item),
        price: item.price,
      }));
      next.startupCosts = ((plan.startupCosts ?? []) as { item: string; cost: number }[]).map((item, i) => ({
        ...(((next.startupCosts ?? []) as { item: string; cost: number }[])[i] ?? item),
        cost: item.cost,
      }));
      next.projection = clonePlan({ projection: plan.projection }).projection;
    }
    setPlan(next);
    saveLocalBusinessPlan(bizId, next);
    qc.invalidateQueries({ queryKey: orpc.businesses.key() });
    setEditing(null);
  };
  const patchDraft = (partial: C) => setDraft((prev) => ({ ...prev, ...partial }));

  const asText = [
    `${bizName} — Business plan`,
    `\nExecutive summary\n${plan.executiveSummary}`,
    `\nProblem\n${plan.problem}`,
    `\nSolution\n${plan.solution}`,
    `\nTarget market\n${plan.targetMarket}`,
    `\nCompetitive advantage\n${plan.advantage || plan.uniqueValue}`,
    `\nCompetitors\n${((plan.competitors ?? []) as { name: string; note: string }[]).map((x) => `- ${x.name}: ${x.note}`).join("\n")}`,
    `\nPricing\n${((plan.pricing ?? []) as { item: string; price: string; note: string }[]).map((x) => `- ${x.item}: ${x.price} (${x.note})`).join("\n")}`,
    `\nMarketing\n${((plan.marketing ?? []) as string[]).map((x) => `- ${x}`).join("\n")}`,
    `\nOperations\n${((plan.operations ?? []) as string[]).map((x) => `- ${x}`).join("\n")}`,
    `\nStartup costs\n${((plan.startupCosts ?? []) as { item: string; cost: number }[]).map((x) => `- ${x.item}: ${fmt(x.cost)}`).join("\n")}\nTotal: ${fmt(((plan.startupCosts ?? []) as { cost: number }[]).reduce((s, x) => s + (x.cost || 0), 0))}`,
    `\n12-month projection (estimate)\n${((plan.projection ?? []) as { month: number; revenue: number; costs: number }[]).map((p) => `Month ${p.month}: revenue ${fmt(p.revenue)}, costs ${fmt(p.costs)}, net ${fmt(p.revenue - p.costs)}`).join("\n")}`,
    `\nMilestones\n${((plan.milestones ?? []) as { when?: string; month?: string; goal: string }[]).map((x) => `- ${x.when || x.month}: ${x.goal}`).join("\n")}`,
    `\nRisks\n${((plan.risks ?? []) as { risk: string; mitigation: string }[]).map((x, i) => `${i + 1}. ${x.risk}`).join("\n")}`,
    `\nSolutions\n${((plan.risks ?? []) as { risk: string; mitigation: string }[]).map((x, i) => `${i + 1}. For risk "${x.risk}": ${x.mitigation}`).join("\n")}`,
  ].join("\n");

  const editActions = (section: PlanSectionTitle, locked = false) => (
    <PlanEditButtons
      editing={editing === section}
      locked={locked}
      onEdit={() => startEdit(section)}
      onSave={saveEdit}
      onCancel={cancelEdit}
    />
  );

  if (!paid) {
    return (
      <div className="space-y-6">
        <div className="b3 hard bg-sun p-5">
          <p className="text-xs font-black uppercase tracking-wider">Free preview · plan outline</p>
          <p className="mt-2 font-bold">You can read the outline now. Buy the $49 Launch Pass to export the full plan, print a PDF, and unlock live Funding Finder grants.</p>
          <a href="/pricing" className="btn btn-sm mt-4">Unlock full export · $49 once</a>
        </div>
        <Section title="Executive summary">
          <p className="text-lg font-semibold leading-relaxed">{c.executiveSummary}</p>
        </Section>
        <div className="grid gap-6 md:grid-cols-2">
          <Section title="Problem"><p className="font-semibold">{c.problem}</p></Section>
          <Section title="Solution"><p className="font-semibold">{c.solution}</p></Section>
        </div>
      </div>
    );
  }

  return (
    <div className="plan-packet space-y-6">
      <div className="plan-packet-actions flex flex-wrap gap-3">
        <CopyButton text={asText} label="Copy whole plan" />
        <button type="button" className="btn btn-sm btn-quiet" onClick={() => window.print()}>Print / save PDF</button>
      </div>

      <div className="plan-override b3 hard bg-cream p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-ink">Financial numbers</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              Revenue, costs, startup cost amounts, projection figures, and prices stay locked so generated estimates are not changed by accident.
            </p>
            <p className="mt-1 text-xs font-semibold text-ink">
              Force override lets you replace a generated estimate with your own number. Wording edits, including milestones, do not need this.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm shrink-0 ${forceOverride ? "btn-yellow" : "btn-quiet"}`}
            aria-pressed={forceOverride}
            onClick={() => {
              setForceOverride((on) => {
                const next = !on;
                if (!next && editing === "12-month projection") {
                  setDraft(clonePlan(plan));
                  setEditing(null);
                }
                return next;
              });
            }}
          >
            {forceOverride ? "Force override on" : "Force override"}
          </button>
        </div>
        {forceOverride && (
          <p className="mt-3 border-[3px] border-ink bg-sun px-3 py-2 text-sm font-extrabold text-ink">
            Force override is on. Saving a financial figure replaces the generated estimate with your own number.
          </p>
        )}
        <p className="mt-2 text-xs font-bold text-ink">
          Saved wording and overridden numbers stay in this browser. They are not stored on a server yet.
        </p>
      </div>

      <PlanSection title="Executive summary" tone="sun" index={1} actions={editActions("Executive summary")}>
        {editing === "Executive summary" ? (
          <textarea className="input min-h-32 resize-y text-base font-semibold" value={draft.executiveSummary ?? ""} onChange={(e) => patchDraft({ executiveSummary: e.target.value })} />
        ) : (
          <p className="text-lg font-semibold leading-relaxed">{c.executiveSummary}</p>
        )}
      </PlanSection>
      <div className="grid gap-6 md:grid-cols-2">
        <PlanSection title="Problem" tone="mint" index={2} actions={editActions("Problem")}>
          {editing === "Problem" ? (
            <textarea className="input min-h-28 resize-y font-semibold" value={draft.problem ?? ""} onChange={(e) => patchDraft({ problem: e.target.value })} />
          ) : (
            <p className="font-semibold">{c.problem}</p>
          )}
        </PlanSection>
        <PlanSection title="Solution" tone="cream" index={3} actions={editActions("Solution")}>
          {editing === "Solution" ? (
            <textarea className="input min-h-28 resize-y font-semibold" value={draft.solution ?? ""} onChange={(e) => patchDraft({ solution: e.target.value })} />
          ) : (
            <p className="font-semibold">{c.solution}</p>
          )}
        </PlanSection>
        <PlanSection title="Target market" tone="sun" index={4} actions={editActions("Target market")}>
          {editing === "Target market" ? (
            <textarea className="input min-h-28 resize-y font-semibold" value={draft.targetMarket ?? ""} onChange={(e) => patchDraft({ targetMarket: e.target.value })} />
          ) : (
            <p className="font-semibold">{c.targetMarket}</p>
          )}
        </PlanSection>
        <PlanSection title="Your edge" tone="mint" index={5} actions={editActions("Your edge")}>
          {editing === "Your edge" ? (
            <textarea className="input min-h-28 resize-y font-semibold" value={draft.advantage || draft.uniqueValue || ""} onChange={(e) => patchDraft({ advantage: e.target.value })} />
          ) : (
            <p className="font-semibold">{c.advantage || c.uniqueValue}</p>
          )}
        </PlanSection>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <PlanSection title="Competitors" tone="cream" index={6} actions={editActions("Competitors")}>
          {editing === "Competitors" ? (
            <div className="space-y-3">
              {((draft.competitors ?? []) as { name: string; note: string }[]).map((x, i) => (
                <div key={i} className="space-y-2 border-[3px] border-ink bg-cream/70 p-3">
                  <input className="input font-extrabold" value={x.name} onChange={(e) => {
                    const next = clonePlan(draft);
                    next.competitors[i].name = e.target.value;
                    setDraft(next);
                  }} />
                  <textarea className="input min-h-20 resize-y text-sm font-semibold" value={x.note} onChange={(e) => {
                    const next = clonePlan(draft);
                    next.competitors[i].note = e.target.value;
                    setDraft(next);
                  }} />
                </div>
              ))}
            </div>
          ) : (
            <ul className="space-y-3">
              {competitors.map((x, i) => (
                <li key={i} className="border-l-[6px] border-ink bg-cream/70 px-3 py-2">
                  <b className="font-extrabold">{x.name}</b>
                  <p className="text-sm font-semibold">{x.note}</p>
                </li>
              ))}
            </ul>
          )}
        </PlanSection>
        <PlanSection title="Pricing" tone="sun" index={7} actions={editActions("Pricing")}>
          {editing === "Pricing" ? (
            <div className="space-y-3">
              {((draft.pricing ?? []) as { item: string; price: string; note: string }[]).map((x, i) => (
                <div key={i} className="space-y-2 border-b-[3px] border-ink pb-3 last:border-0">
                  <input className="input font-extrabold" value={x.item} onChange={(e) => {
                    const next = clonePlan(draft);
                    next.pricing[i].item = e.target.value;
                    setDraft(next);
                  }} />
                  <textarea className="input min-h-16 resize-y text-sm font-semibold" value={x.note} onChange={(e) => {
                    const next = clonePlan(draft);
                    next.pricing[i].note = e.target.value;
                    setDraft(next);
                  }} />
                  <label className="block text-xs font-black uppercase">
                    Price {numbersUnlocked ? "(force override)" : "(locked)"}
                    <input
                      className="input mt-1 font-extrabold"
                      value={x.price}
                      disabled={!numbersUnlocked}
                      onChange={(e) => {
                        if (!numbersUnlocked) return;
                        const next = clonePlan(draft);
                        next.pricing[i].price = e.target.value;
                        setDraft(next);
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          ) : (
            <ul className="space-y-3">
              {pricing.map((x, i) => (
                <li key={i} className="flex justify-between gap-4 border-b-[3px] border-ink pb-3 last:border-0 last:pb-0">
                  <span><b className="font-extrabold">{x.item}</b><span className="block text-sm font-semibold">{x.note}</span></span>
                  <span className="chip shrink-0 bg-sun display text-base normal-case tracking-normal">{x.price}</span>
                </li>
              ))}
            </ul>
          )}
        </PlanSection>
        <PlanSection title="Marketing" tone="mint" index={8} actions={editActions("Marketing")}>
          {editing === "Marketing" ? (
            <div className="space-y-2">
              {((draft.marketing ?? []) as string[]).map((item, i) => (
                <textarea key={i} className="input min-h-16 resize-y font-semibold" value={item} onChange={(e) => {
                  const next = clonePlan(draft);
                  next.marketing[i] = e.target.value;
                  setDraft(next);
                }} />
              ))}
            </div>
          ) : (
            <List items={c.marketing} />
          )}
        </PlanSection>
        <PlanSection title="Operations" tone="cream" index={9} actions={editActions("Operations")}>
          {editing === "Operations" ? (
            <div className="space-y-2">
              {((draft.operations ?? []) as string[]).map((item, i) => (
                <textarea key={i} className="input min-h-16 resize-y font-semibold" value={item} onChange={(e) => {
                  const next = clonePlan(draft);
                  next.operations[i] = e.target.value;
                  setDraft(next);
                }} />
              ))}
            </div>
          ) : (
            <List items={c.operations} />
          )}
        </PlanSection>
      </div>

      <PlanSection title="Startup costs" kicker={`Total ${fmt(totalCost)}`} tone="sun" index={10} actions={editActions("Startup costs")}>
        {editing === "Startup costs" ? (
          <div className="space-y-3">
            {((draft.startupCosts ?? []) as { item: string; cost: number }[]).map((x, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_140px]">
                <input className="input font-semibold" value={x.item} onChange={(e) => {
                  const next = clonePlan(draft);
                  next.startupCosts[i].item = e.target.value;
                  setDraft(next);
                }} />
                <label className="block text-xs font-black uppercase">
                  Amount {numbersUnlocked ? "(force override)" : "(locked)"}
                  <input
                    className="input mt-1 text-right font-extrabold"
                    value={String(x.cost ?? 0)}
                    disabled={!numbersUnlocked}
                    onChange={(e) => {
                      if (!numbersUnlocked) return;
                      const next = clonePlan(draft);
                      next.startupCosts[i].cost = parsePlanNumber(e.target.value, x.cost);
                      setDraft(next);
                    }}
                  />
                </label>
              </div>
            ))}
            <p className="text-sm font-extrabold">Total stays calculated from the amounts: {fmt(((draft.startupCosts ?? []) as { cost: number }[]).reduce((s, x) => s + (x.cost || 0), 0))}</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <tbody>
              {costs.map((x, i) => (
                <tr key={i} className="border-b-[3px] border-ink last:border-0">
                  <td className="py-2 font-semibold">{x.item}</td>
                  <td className="py-2 text-right font-extrabold">{fmt(x.cost)}</td>
                </tr>
              ))}
              <tr className="bg-sun">
                <td className="px-2 py-2 font-extrabold uppercase">Total</td>
                <td className="px-2 py-2 text-right font-extrabold">{fmt(totalCost)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </PlanSection>

      <PlanSection
        title="12-month projection"
        kicker="Estimate"
        tone="mint"
        index={11}
        actions={editActions("12-month projection", !numbersUnlocked)}
      >
        {editing === "12-month projection" && numbersUnlocked ? (
          <div className="space-y-3 overflow-x-auto">
            <p className="text-sm font-extrabold">Force override is on. Each revenue or cost you save replaces the generated estimate. Net stays calculated.</p>
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b-[3px] border-ink bg-cream">
                  <th className="px-1 py-2 text-left font-extrabold uppercase">Month</th>
                  {projection.map((p) => <th key={p.month} className="px-1 py-2 font-extrabold">{p.month}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b-[3px] border-ink">
                  <td className="py-2 text-left font-extrabold">Revenue</td>
                  {((draft.projection ?? []) as { month: number; revenue: number; costs: number }[]).map((p, i) => (
                    <td key={p.month} className="px-1">
                      <input className="input !min-h-10 !px-1 text-right text-xs font-extrabold" value={String(p.revenue)} onChange={(e) => {
                        const next = clonePlan(draft);
                        next.projection[i].revenue = parsePlanNumber(e.target.value, p.revenue);
                        setDraft(next);
                      }} />
                    </td>
                  ))}
                </tr>
                <tr className="border-b-[3px] border-ink">
                  <td className="py-2 text-left font-extrabold">Costs</td>
                  {((draft.projection ?? []) as { month: number; revenue: number; costs: number }[]).map((p, i) => (
                    <td key={p.month} className="px-1">
                      <input className="input !min-h-10 !px-1 text-right text-xs font-extrabold" value={String(p.costs)} onChange={(e) => {
                        const next = clonePlan(draft);
                        next.projection[i].costs = parsePlanNumber(e.target.value, p.costs);
                        setDraft(next);
                      }} />
                    </td>
                  ))}
                </tr>
                <tr className="bg-mint/50">
                  <td className="py-2 text-left font-extrabold">Net</td>
                  {((draft.projection ?? []) as { month: number; revenue: number; costs: number }[]).map((p) => (
                    <td key={p.month} className="px-1 text-right font-extrabold">{fmt(p.revenue - p.costs)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <>
            {!numbersUnlocked && (
              <p className="plan-edit-ui mb-4 flex items-center gap-2 text-sm font-extrabold">
                <Lock className="h-4 w-4" strokeWidth={3} /> Projection figures are locked. Turn on Force override to replace a generated estimate.
              </p>
            )}
            <div className="mb-4 flex flex-wrap gap-3 text-sm">
              <span className="chip bg-sun">Revenue {fmt(totRev)}</span>
              <span className="chip bg-paper">Costs {fmt(totCost)}</span>
              <span className={`chip ${totRev - totCost >= 0 ? "bg-mint" : "bg-ink text-sun"}`}>Net {fmt(totRev - totCost)}</span>
              {breakEven && <span className="chip bg-cream">First profitable month: {breakEven}</span>}
            </div>
            <figure className="flex h-44 items-end gap-1.5 border-b-[3px] border-ink" aria-label="Monthly revenue (yellow) and costs (white) chart">
              {projection.map((p) => (
                <div key={p.month} className="flex h-full flex-1 items-end gap-0.5" title={`Month ${p.month}: ${fmt(p.revenue)} / ${fmt(p.costs)}`}>
                  <div className="flex-1 border-[3px] border-b-0 border-ink bg-sun" style={{ height: `${(p.revenue / max) * 100}%` }} />
                  <div className="flex-1 border-[3px] border-b-0 border-ink bg-paper" style={{ height: `${(p.costs / max) * 100}%` }} />
                </div>
              ))}
            </figure>
            <div className="mt-1 flex gap-1.5 text-center text-[10px] font-extrabold">
              {projection.map((p) => <span key={p.month} className="flex-1">M{p.month}</span>)}
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-right text-sm">
                <thead>
                  <tr className="border-b-[3px] border-ink bg-cream">
                    <th className="px-1 py-2 text-left font-extrabold uppercase">Month</th>
                    {projection.map((p) => <th key={p.month} className="px-1 py-2 font-extrabold">{p.month}</th>)}
                  </tr>
                </thead>
                <tbody className="font-semibold">
                  <tr className="border-b-[3px] border-ink"><td className="py-2 text-left font-extrabold">Revenue</td>{projection.map((p) => <td key={p.month} className="px-1">{fmt(p.revenue)}</td>)}</tr>
                  <tr className="border-b-[3px] border-ink"><td className="py-2 text-left font-extrabold">Costs</td>{projection.map((p) => <td key={p.month} className="px-1">{fmt(p.costs)}</td>)}</tr>
                  <tr className="bg-mint/50"><td className="py-2 text-left font-extrabold">Net</td>{projection.map((p) => <td key={p.month} className="px-1 font-extrabold">{fmt(p.revenue - p.costs)}</td>)}</tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs font-bold uppercase text-muted">AI estimate from your answers. Not financial advice.</p>
          </>
        )}
      </PlanSection>

      <PlanSection title="Milestones" tone="cream" index={12} actions={editActions("Milestones")}>
        {editing === "Milestones" ? (
          <div className="space-y-3">
            {((draft.milestones ?? []) as { when?: string; month?: string; goal: string }[]).map((item, i) => (
              <div key={i} className="space-y-2 border-[3px] border-ink bg-cream p-3">
                <input className="input font-extrabold" value={item.when || item.month || ""} onChange={(e) => {
                  const next = clonePlan(draft);
                  next.milestones[i].when = e.target.value;
                  setDraft(next);
                }} />
                <textarea className="input min-h-16 resize-y font-semibold" value={item.goal} onChange={(e) => {
                  const next = clonePlan(draft);
                  next.milestones[i].goal = e.target.value;
                  setDraft(next);
                }} />
              </div>
            ))}
          </div>
        ) : (
          <PlanMilestoneTimeline items={milestones} />
        )}
      </PlanSection>

      <div className="grid gap-6 md:grid-cols-2">
        <PlanSection title="Risks" tone="sun" index={13} actions={editActions("Risks")}>
          {editing === "Risks" ? (
            <div className="space-y-3">
              {((draft.risks ?? []) as { risk: string; mitigation: string }[]).map((x, i) => (
                <label key={i} className="block border-[3px] border-ink bg-cream p-3">
                  <span className="text-xs font-black uppercase">Risk {i + 1}</span>
                  <textarea className="input mt-2 min-h-16 resize-y font-semibold" value={x.risk} onChange={(e) => {
                    const next = clonePlan(draft);
                    next.risks[i].risk = e.target.value;
                    setDraft(next);
                  }} />
                </label>
              ))}
            </div>
          ) : (
            <ol className="space-y-3">
              {risks.map((x, i) => (
                <li key={i} className="border-[3px] border-ink bg-cream p-3">
                  <p className="text-xs font-black uppercase">Risk {i + 1}</p>
                  <b className="font-extrabold">{x.risk}</b>
                </li>
              ))}
            </ol>
          )}
        </PlanSection>
        <PlanSection title="Solutions" tone="mint" index={14} actions={editActions("Solutions")}>
          {editing === "Solutions" ? (
            <div className="space-y-3">
              {((draft.risks ?? []) as { risk: string; mitigation: string }[]).map((x, i) => (
                <label key={i} className="block border-[3px] border-ink bg-mint/40 p-3">
                  <span className="text-xs font-black uppercase">Solution {i + 1} · Risk {i + 1}: {x.risk}</span>
                  <textarea className="input mt-2 min-h-16 resize-y font-semibold" value={x.mitigation} onChange={(e) => {
                    const next = clonePlan(draft);
                    next.risks[i].mitigation = e.target.value;
                    setDraft(next);
                  }} />
                </label>
              ))}
            </div>
          ) : (
            <ol className="space-y-3">
              {risks.map((x, i) => (
                <li key={i} className="border-[3px] border-ink bg-mint/40 p-3">
                  <p className="text-xs font-black uppercase">Solution {i + 1} · matches Risk {i + 1}</p>
                  <p className="mt-1 text-sm font-extrabold">{x.risk}</p>
                  <p className="mt-1 font-semibold">{x.mitigation}</p>
                </li>
              ))}
            </ol>
          )}
        </PlanSection>
      </div>
    </div>
  );
}

/* ---------------- 04 Brand Generator ---------------- */

type Persona = { name: string; snapshot: string; pains: string[]; goals: string[]; whereTheyHangOut: string };

export function BrandViewer({ content: c }: ViewerProps) {
  return (
    <div className="space-y-6">
      <div className="card bg-ink p-6 text-sun md:p-10">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em]">Mission</p>
        <p className="display mt-3 text-3xl leading-tight md:text-5xl">{c.mission}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Brand story"><p className="font-semibold leading-relaxed">{c.story || c.positioning}</p></Section>
        <Section title="Values">
          <div className="flex flex-wrap gap-2">
            {(c.values ?? []).map((v: string | { name: string }) => {
              const label = typeof v === "string" ? v : v.name;
              return <span key={label} className="chip bg-sun">{label}</span>;
            })}
          </div>
          <p className="mt-5 text-xs font-extrabold uppercase">Visual mood</p>
          <p className="mt-1 font-semibold">{c.visualMood || c.uvp}</p>
        </Section>
      </div>
      <Section title="Voice">
        <div className="flex flex-wrap gap-2">
          {(c.voice?.traits ?? c.voiceAttributes ?? []).map((v: string) => <span key={v} className="chip bg-cream">{v}</span>)}
        </div>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div><p className="mb-2 font-extrabold uppercase">Do</p><List items={c.voice?.do ?? c.doList} /></div>
          <div><p className="mb-2 font-extrabold uppercase">Don't</p><List items={c.voice?.dont ?? c.dontList} /></div>
        </div>
      </Section>
      <div className="grid gap-6 md:grid-cols-2">
        {((c.personas ?? []) as Persona[]).map((p) => (
          <Section key={p.name} title={p.name} kicker="Persona">
            <p className="font-semibold">{p.snapshot}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><p className="mb-2 text-sm font-extrabold uppercase">Pains</p><List items={p.pains} /></div>
              <div><p className="mb-2 text-sm font-extrabold uppercase">Goals</p><List items={p.goals} /></div>
            </div>
            <p className="mt-4 text-sm font-semibold"><b className="font-extrabold uppercase">Find them · </b>{p.whereTheyHangOut}</p>
          </Section>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Taglines">
          <ul className="space-y-3">
            {(c.taglines ?? []).map((t: string) => (
              <li key={t} className="flex items-center justify-between gap-3">
                <span className="display text-lg">{t}</span>
                <CopyButton text={t} label="" />
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Key messages"><List items={c.keyMessages} /></Section>
      </div>
    </div>
  );
}
