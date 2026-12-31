import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowUpRight, Check, Compass, ExternalLink, Globe, Layers, LayoutGrid, Loader2, Lock, MessageSquare, Pencil, Plus, RefreshCw, Sparkles, X, Zap } from "lucide-react";
import { Onboarding } from "../components/onboarding";
import { useUpdateOnboarding } from "../queries/launch";
import { PageLoader } from "../components/protected-route";
import { ProductIcon } from "../components/product-art";
import { STATUS, TOOLS, type Img } from "../lib/tools";
import { canUseTool } from "../lib/access";
import { useCart } from "../lib/cart";
import {
  errorMessage,
  useAccess,
  useBusiness,
  useBusinesses,
  useRebuild,
  useRefreshAccess,
  useSession,
  useUpdateSlug,
} from "../queries/business";

type Asset = { status: string; content: Record<string, unknown> | null; error: string | null };

const TOOL_ACTION_GUIDE: Record<string, { action: string; cta: string }> = {
  "idea-wizard": {
    action: "Review 3 tailored business concepts and lock in your winning model.",
    cta: "1. Pick Idea",
  },
  "name-generator": {
    action: "Choose your official business name, tagline, and domain ideas.",
    cta: "2. Pick Name",
  },
  "business-plan": {
    action: "Read or customize your executive summary, pricing tiers, and 90-day milestones.",
    cta: "3. Review Plan",
  },
  "brand-generator": {
    action: "Get your mission statement, elevator pitch, and brand voice rules.",
    cta: "4. View Brand Voice",
  },
  "color-font-system": {
    action: "Inspect your 5-color brand palette and Google Font pairing.",
    cta: "5. View Colors & Fonts",
  },
  "logo-generation": {
    action: "Select your primary brand mark that appears on your live website.",
    cta: "6. Pick Logo",
  },
  "website-generator": {
    action: "Edit your live website copy, pricing packages, FAQ, and lead form.",
    cta: "7. Customize Website",
  },
  "ad-generator": {
    action: "Copy ready-to-run Facebook, Instagram, and Google Search ads.",
    cta: "8. Copy Ad Campaigns",
  },
  "social-generator": {
    action: "Grab 30 days of launch posts, hooks, and hashtags to attract customers.",
    cta: "9. Copy Social Posts",
  },
  "launch-checklist": {
    action: "Check off your LLC registration, free IRS EIN, bank account, and permits.",
    cta: "10. Complete Legal Steps",
  },
  "funding-finder": {
    action: "Explore matched small-business grants, SBA microloans, and pitch angles.",
    cta: "11. View Funding Leads",
  },
  "customer-crm": {
    action: "Track leads from your live website contact form and log follow-ups.",
    cta: "12. Manage Customers",
  },
  "ai-advisor": {
    action: "Chat 24/7 with your AI Co-Founder for pricing, marketing, and next steps.",
    cta: "13. Ask AI Co-Founder",
  },
};

const LAUNCH_PHASES = [
  {
    step: "PHASE 1",
    title: "Validate Your Idea, Name & Business Plan",
    subtitle: "Start here: approve your idea card facets, pick your company name, and review your pricing roadmap. Then head to Phase 2 ↓",
    nextHint: "Leads to Phase 2: Build Your Brand Identity & Logo ↓",
    bg: "bg-sun",
    slugs: ["idea-wizard", "name-generator", "business-plan"],
  },
  {
    step: "PHASE 2",
    title: "Build Your Brand Identity, Colors & Logo",
    subtitle: "Establish how your business looks and sounds—these choices automatically style your live website. Then move to Phase 3 ↓",
    nextHint: "Leads to Phase 3: Preview your website, then publish with Launch Pass ↓",
    bg: "bg-mint",
    slugs: ["brand-generator", "color-font-system", "logo-generation"],
  },
  {
    step: "PHASE 3",
    title: "Preview Your Website & Launch Marketing",
    subtitle: "Open the website builder to create, iterate until satisfied, and preview free. Launch Pass includes 30 days of hosting—then copy your ads and social posts to bring in paying customers! Next: Phase 4 ↓",
    nextHint: "Leads to Phase 4: Collect Leads, Get Funded & Scale Your Income ↓",
    bg: "bg-cream",
    slugs: ["website-generator", "ad-generator", "social-generator"],
  },
  {
    step: "PHASE 4",
    title: "Make It Legal, Get Funded & Earn Real Income!",
    subtitle: "Check off your legal setup, apply for grants, review incoming customer inquiries, and ask Solomon™ how to grow your income daily.",
    nextHint: "🎉 Goal Reached: Your Business Is Live & Built for Financial Independence!",
    bg: "bg-paper",
    slugs: ["launch-checklist", "funding-finder", "ai-advisor"],
  },
];

/** A one-line preview of each tool's output for the dashboard card. */
function Preview({ tool, a, leads = 0 }: { tool: string; a: Asset; leads?: number }) {
  const c = a.content as Record<string, any> | null;
  if (!c) return null;
  const pick = <T,>(arr: T[] | undefined, i: unknown) => arr?.[typeof i === "number" ? i : 0];
  switch (tool) {
    case "idea-wizard":
      return <p className="line-clamp-2 text-sm font-bold">{pick(c.ideas as { title: string }[], c.chosen)?.title}</p>;
    case "name-generator":
      return <p className="display text-xl">{pick(c.names as { name: string }[], c.chosen)?.name}</p>;
    case "business-plan":
      return <p className="line-clamp-2 text-sm font-semibold">{c.executiveSummary}</p>;
    case "brand-generator":
      return <p className="line-clamp-2 text-sm font-semibold">"{c.mission}"</p>;
    case "color-font-system":
      return (
        <div className="flex">
          {(c.colors ?? []).map((x: { hex: string }) => (
            <span key={x.hex} className="h-7 flex-1 border-[3px] border-ink [&:not(:first-child)]:border-l-0" style={{ background: x.hex }} />
          ))}
        </div>
      );
    case "logo-generation": {
      const img = pick(c.concepts as { image: Img }[] | undefined, c.chosen)?.image;
      return img?.url ? <img src={img.url} alt="Chosen logo" className="b3 h-16 w-16 bg-paper object-contain" /> : null;
    }
    case "website-generator":
      return <p className="line-clamp-2 text-sm font-bold">{c.hero?.headline}</p>;
    case "ad-generator":
      return <p className="text-sm font-bold">{(c.ads ?? []).length} ads · {(c.images ?? []).length} images</p>;
    case "social-generator":
      return <p className="text-sm font-bold">{(c.posts ?? []).length} posts planned</p>;
    case "launch-checklist": {
      const items = (c.items ?? []) as { done: boolean }[];
      return <p className="text-sm font-bold">{items.filter((i) => i.done).length} of {items.length} legal tasks done</p>;
    }
    case "funding-finder":
      return <p className="text-sm font-bold">{(c.results ?? []).length} funding leads found</p>;
    case "customer-crm":
      return <p className="text-sm font-bold">{leads === 1 ? "1 contact" : `${leads} contacts`}</p>;
    case "ai-advisor":
      return <p className="line-clamp-2 text-sm font-semibold">{c.headline}</p>;
    case "cold-outreach":
      return <p className="line-clamp-2 text-sm font-bold">{(c.sequence ?? []).length}-step sequence · {c.icp?.targetTitle ?? "B2B Outreach"}</p>;
    case "competitor-radar":
      return <p className="line-clamp-2 text-sm font-semibold">{(c.competitors ?? []).length} competitors audited · {c.defensiveMoat?.unfairAdvantage ?? ""}</p>;
    case "seo-engine":
      return <p className="line-clamp-2 text-sm font-bold">{(c.commercialKeywords ?? []).length} keywords · {(c.pillarArticles ?? []).length} pillar briefs</p>;
    default:
      return null;
  }
}

export default function DashboardPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const [, navigate] = useLocation();
  const { data: session } = useSession();
  const { data: access, isLoading: accessLoading } = useAccess();
  const { data: list, isLoading: listLoading } = useBusinesses();
  const refresh = useRefreshAccess();
  const rebuild = useRebuild();
  const onboarding = useUpdateOnboarding();
  const { add } = useCart();
  const updateSlug = useUpdateSlug();
  const [rebuildError, setRebuildError] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState(false);
  const [customSlugInput, setCustomSlugInput] = useState("");
  const [slugError, setSlugError] = useState<string | null>(null);
  const [slugSuccess, setSlugSuccess] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"phases" | "grid">("phases");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedDm, setCopiedDm] = useState(false);
  const justPaid = params.get("checkout") === "success";
  const tried = useRef(0);
  const [confirmFailed, setConfirmFailed] = useState(false);

  const bizId = Number(params.get("b")) || list?.[0]?.id;
  const { data, isLoading: bizLoading } = useBusiness(bizId);

  useEffect(() => {
    if (!justPaid || refresh.isPending) return;
    if ((access?.tools.length ?? 0) > 0) {
      setConfirmFailed(false);
      return;
    }
    if (tried.current >= 4) {
      setConfirmFailed(true);
      return;
    }
    const t = setTimeout(() => {
      tried.current += 1;
      refresh.mutate({});
    }, tried.current === 0 ? 0 : 2500);
    return () => clearTimeout(t);
  }, [justPaid, access, refresh]);

  if (accessLoading || listLoading) return <PageLoader label="Loading your dashboard" />;

  const owned = new Set(TOOLS.filter((t) => canUseTool(t.slug, access)).map((t) => t.slug));
  const gens = access?.generations;
  const firstName = session?.user.name?.split(" ")[0];

  const assets = (data?.assets ?? {}) as Record<string, Asset>;
  const ownedTools = TOOLS.filter((t) => owned.has(t.slug));
  const doneCount = ownedTools.filter((t) => assets[t.slug]?.status === "done").length;
  const building = data?.running || ownedTools.some((t) => assets[t.slug]?.status === "running");
  const siteReady = assets["website-generator"]?.status === "done";
  const activePlans = (access?.plans ?? []).filter((p: { status: string }) => p.status === "active");
  const redundantSingles =
    activePlans.some((p: { planId: string }) => p.planId === "phase_1_launch" || p.planId === "launch_pass") &&
    activePlans.some((p: { planId: string; canceling?: boolean }) => p.planId.startsWith("tool_") && !p.canceling);

  const renderToolCard = (t: (typeof TOOLS)[number]) => {
    const locked = !owned.has(t.slug);
    const a = assets[t.slug];
    const status = locked ? "locked" : a?.status ?? "idle";
    const st = STATUS[status] ?? STATUS.idle!;
    const guide = TOOL_ACTION_GUIDE[t.slug];

    const body = (
      <>
        <div className="flex items-center justify-between border-b-[3px] border-ink px-4 py-3">
          <span className="flex items-center gap-2">
            <span className={`grid h-9 w-9 place-items-center b3 ${locked ? "bg-cream" : "bg-sun"}`}>
              <ProductIcon name={t.icon} className="h-5 w-5" />
            </span>
            <span className="display text-lg">#{t.num}</span>
          </span>
          <span className={`chip ${st.cls}`}>
            {status === "running" && <Loader2 className="h-3 w-3 animate-spin" strokeWidth={3} />}
            {status === "locked" && <Lock className="h-3 w-3" strokeWidth={3} />}
            {st.label}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="display text-xl leading-tight">{t.name}</h3>
          {guide && (
            <p className="mt-1.5 text-xs font-bold text-ink/75 bg-cream/70 border border-ink/20 px-2.5 py-1.5">
              <strong className="uppercase text-[10px] tracking-wider text-ink block">What to do here:</strong>
              {guide.action}
            </p>
          )}
          <div className="mt-3 flex-1">
            {locked ? (
              <p className="text-sm font-semibold text-muted">{t.tagline}</p>
            ) : status === "running" ? (
              <div className="space-y-2">
                <div className="h-3 w-5/6 animate-pulse bg-cream" />
                <div className="h-3 w-2/3 animate-pulse bg-cream" />
              </div>
            ) : status === "error" ? (
              <p className="line-clamp-2 text-sm font-bold">{a?.error ?? "Generation failed."}</p>
            ) : a ? (
              <div className="border-l-[3px] border-ink pl-2.5 py-0.5">
                <p className="text-[10px] font-black uppercase text-muted mb-0.5">Generated Output Preview:</p>
                <Preview tool={t.slug} a={a} leads={data?.leadCount ?? 0} />
              </div>
            ) : (
              <p className="text-sm font-semibold text-muted">Click to generate output.</p>
            )}
          </div>
          <div className="mt-4 pt-3 border-t-2 border-dashed border-ink/20 flex items-center justify-between text-xs font-black uppercase">
            {locked ? (
              <>
                <span>Launch Pass · $49</span>
                <span className="flex items-center gap-1">Unlock <ArrowUpRight className="h-4 w-4" strokeWidth={3} /></span>
              </>
            ) : (
              <span className="ml-auto inline-flex items-center gap-1 bg-sun px-2.5 py-1 border border-ink shadow-[2px_2px_0px_#000]">
                {guide?.cta ?? "Open Tool"} <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            )}
          </div>
        </div>
      </>
    );
    const cls = `card card-lift flex flex-col no-underline ${locked ? "bg-paper opacity-80" : "bg-paper"}`;
    return locked ? (
      <Link key={t.slug} to={`/product/${t.slug}`} className={cls} onClick={() => add(t, { open: false })}>
        {body}
      </Link>
    ) : (
      <Link key={t.slug} to={`/dashboard/${t.slug}?b=${bizId}`} className={cls}>
        {body}
      </Link>
    );
  };

  return (
    <div>
      {/* banner */}
      <section className="relative border-b-[3px] border-ink bg-ink">
        <img src="/images/dashboard-banner.webp" alt="Three founders in black and yellow" className="h-56 w-full object-cover object-[center_20%] opacity-90 md:h-72" />
        <div className="absolute inset-0 mx-auto flex max-w-[1400px] items-end justify-between gap-4 px-4 pb-6 md:px-8">
          <div className="b3 hard max-w-2xl bg-paper p-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em]">
              {data ? `Your Active Business Workspace${firstName ? ` · ${firstName}` : ""}` : `Welcome${firstName ? `, ${firstName}` : ""}`}
            </p>
            <h1 className="display mt-1 text-3xl sm:text-4xl md:text-6xl">{data?.business.name ?? "Dashboard"}</h1>
            {data && (
              <p className="mt-2 text-xs sm:text-sm font-extrabold uppercase">
                {building ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} /> Building · {doneCount}/{ownedTools.length} AI tools ready</span>
                ) : (
                  <span className="text-emerald-800">✓ {doneCount}/{ownedTools.length} AI tools built &amp; ready to use below</span>
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8">
        {justPaid && (
          <div className="b3 hard mb-8 flex flex-wrap items-center justify-between gap-4 bg-mint p-4">
            <p className="flex items-center gap-2 font-extrabold">
              {owned.size ? (
                <Check className="h-5 w-5" strokeWidth={4} />
              ) : refresh.isError || confirmFailed ? (
                <Lock className="h-5 w-5" strokeWidth={3} />
              ) : (
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} />
              )}
              {owned.size
                ? `Payment received. ${owned.size} tool${owned.size === 1 ? "" : "s"} unlocked.`
                : refresh.isError || confirmFailed
                  ? "Payment could not be verified. Paid tools stay locked."
                  : "Confirming your payment…"}
            </p>
            {owned.size > 0 && !list?.length && (
              <Link to="/start" className="btn btn-sm">Start the intake <ArrowUpRight className="h-4 w-4" strokeWidth={3} /></Link>
            )}
          </div>
        )}

        {redundantSingles && (
          <div className="b3 hard mb-8 flex flex-wrap items-center justify-between gap-4 bg-cream p-4">
            <p className="font-extrabold">Your bundle covers your single-tool plans, and they're still billing.</p>
            <Link to="/account" className="btn btn-sm">Stop them <ArrowUpRight className="h-4 w-4" strokeWidth={3} /></Link>
          </div>
        )}

        {/* Quick Action Command Bar: Clear 4-Button Workflow for the User */}
        {data && (
          <div className="b3 hard mb-8 bg-cream p-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 bg-ink text-sun px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider">
                  <Compass className="h-3.5 w-3.5 text-mint" /> Quick Action Bar · How to Get Your Business Going
                </span>
                <h2 className="display mt-2 text-2xl md:text-3xl">
                  What would you like to do with <span className="underline decoration-sun decoration-4">{data.business.name}</span> right now?
                </h2>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link to={`/dashboard/idea-wizard?b=${bizId}`} className="btn btn-sm bg-paper text-ink text-xs font-black">
                  1. Review Idea &amp; Plan (#01–#03)
                </Link>
                <Link to={`/dashboard/logo-generation?b=${bizId}`} className="btn btn-sm bg-paper text-ink text-xs font-black">
                  2. Pick Name &amp; Logo (#04–#06)
                </Link>
                {siteReady && (
                  <a
                    href={`/sites/${data.business.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onboarding.mutate({ openedSite: true })}
                    className="btn btn-sm btn-yellow text-xs font-black"
                  >
                    <Globe className="h-4 w-4" /> 3. View Live Website ↗
                  </a>
                )}
                <Link to={`/dashboard/ai-advisor?b=${bizId}`} className="btn btn-sm bg-mint text-ink text-xs font-black">
                  <MessageSquare className="h-4 w-4" /> 4. Ask AI Co-Founder
                </Link>
              </div>
            </div>
          </div>
        )}

        <Onboarding tools={owned.size} bizId={bizId} slug={data?.business.slug} building={!!building} complete={!!data && ownedTools.length > 0 && doneCount === ownedTools.length} siteReady={siteReady} leadCount={data?.leadCount ?? 0} />

        {/* top bar */}
        <div className="flex flex-col gap-4 border-b-[3px] border-ink pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {list && list.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase">Active Business:</span>
                <select
                  aria-label="Switch business"
                  className="input !w-auto !py-2 text-sm font-bold"
                  value={bizId}
                  onChange={(e) => navigate(`/dashboard?b=${e.target.value}`)}
                >
                  {list.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <span className="chip bg-paper">{owned.size} of {TOOLS.length} tools unlocked</span>
            {gens && (
              <span className="chip bg-cream">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={3} /> {gens.remaining} / {gens.granted} AI generations left
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {siteReady && data && (
              <a href={`/sites/${data.business.slug}`} onClick={() => onboarding.mutate({ openedSite: true })} target="_blank" rel="noreferrer" className="btn btn-sm btn-yellow">
                <ExternalLink className="h-4 w-4" strokeWidth={3} /> Open Your Live Website
              </a>
            )}
            {data && (
              <>
                <Link to={`/start?edit=${data.business.id}`} className="btn btn-sm btn-quiet">
                  <Pencil className="h-4 w-4" strokeWidth={3} /> Edit 8 Answers
                </Link>
                <button
                  type="button"
                  className="btn btn-sm btn-quiet"
                  disabled={building || rebuild.isPending}
                  onClick={() => {
                    if (!confirm("Rebuild every tool from scratch? Your current outputs will be replaced.")) return;
                    setRebuildError(null);
                    rebuild.mutate({ id: data.business.id }, { onError: (e) => setRebuildError(errorMessage(e)) });
                  }}
                >
                  <RefreshCw className={`h-4 w-4 ${rebuild.isPending ? "animate-spin" : ""}`} strokeWidth={3} /> Regenerate all
                </button>
              </>
            )}
            {owned.size > 0 && (
              <Link to="/start" className="btn btn-sm">
                <Plus className="h-4 w-4" strokeWidth={3} /> Create Another Business
              </Link>
            )}
          </div>
        </div>
        {rebuildError && <p role="alert" className="b3 mt-4 bg-paper p-3 font-extrabold">{rebuildError}</p>}

        {/* Free Live Website URL Bar & Custom URL Slug Selector */}
        {data && (
          <div className="b3 hard mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-paper p-4 border-[2.5px] border-ink shadow-[3px_3px_0px_#000]">
            <div className="flex items-start sm:items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center bg-sun text-ink border-2 border-ink shadow-[2px_2px_0px_#000]">
                <Globe className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-black uppercase tracking-wider text-muted">Your Public Customer Website Link</p>
                  <span className="chip bg-mint text-ink text-[10px] font-black px-1.5 py-0.2">PREVIEW</span>
                </div>
                <p className="font-mono text-sm font-black text-ink break-all mt-0.5">
                  {typeof window !== "undefined" ? window.location.origin : ""}/sites/<span className="text-blue-700 bg-sun/40 px-1 border border-ink/40 font-bold">{data.business.slug}</span>
                </p>
                <p className="text-xs font-semibold text-muted mt-0.5">
                  Share this link on social media or with clients—every contact form inquiry lands in your lead inbox.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/sites/${data.business.slug}`);
                    setCopiedUrl(true);
                    onboarding.mutate({ sharedSite: true });
                    setTimeout(() => setCopiedUrl(false), 2500);
                  } catch {
                    // ignore
                  }
                }}
                className="btn btn-sm btn-quiet flex items-center gap-1.5 text-xs font-black border-2 border-ink cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{copiedUrl ? "Copied Link!" : "Copy Website Link"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomSlugInput(data.business.slug);
                  setSlugError(null);
                  setSlugSuccess(null);
                  setEditingSlug(true);
                }}
                className="btn btn-sm btn-quiet flex items-center gap-1.5 text-xs font-black border-2 border-ink cursor-pointer"
                title="Choose your own URL name"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Change URL Name</span>
              </button>
              {siteReady && (
                <a
                  href={`/sites/${data.business.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => onboarding.mutate({ openedSite: true })}
                  className="btn btn-sm btn-yellow flex items-center gap-1.5 text-xs font-black border-2 border-ink shadow-[2px_2px_0px_#000]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Site ↗</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* First $1,000 Income Quick-Win Playbook */}
        {data && (
          <div className="b3 hard mt-6 bg-sun/35 p-5 border-[2.5px] border-ink shadow-[4px_4px_0px_#000]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b-2 border-ink pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 bg-ink text-sun px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider">
                  <Sparkles className="h-3 w-3 text-mint" /> Your First $1,000 Income Playbook · 3 Connected Steps
                </span>
                <h3 className="display mt-1.5 text-2xl md:text-3xl">
                  Turn <span className="underline decoration-ink decoration-2">{data.business.name}</span> Into Real Income This Week
                </h3>
                <p className="text-xs sm:text-sm font-bold text-ink/80 mt-0.5">
                  Follow <strong>Action 1 ➔ Action 2 ➔ Action 3</strong> below to land your first paying customer and kick off your financial independence!
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : "https://1clickbiz.run.place"}/sites/${data.business.slug}`;
                  const dmText = `Hey! I just launched ${data.business.name} and opened a few Founding Client spots this week. You can check out our interactive quote calculator and book directly here: ${shareUrl}`;
                  try {
                    await navigator.clipboard.writeText(dmText);
                    setCopiedDm(true);
                    onboarding.mutate({ sharedSite: true });
                    setTimeout(() => setCopiedDm(false), 3000);
                  } catch {
                    // ignore
                  }
                }}
                className="btn btn-sm bg-ink text-sun font-black text-xs cursor-pointer shrink-0 shadow-[3px_3px_0px_#79e784]"
              >
                <Check className="h-3.5 w-3.5 text-mint" />
                <span>{copiedDm ? "✓ Copied Launch Text + Link!" : "Copy Ready-to-Send Customer DM"}</span>
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="bg-paper border-2 border-ink p-3.5 flex flex-col justify-between">
                <div>
                  <span className="inline-block bg-sun px-2 py-0.5 border border-ink text-[10px] font-black uppercase">
                    Action 1 ➔ Leads to Action 2
                  </span>
                  <p className="font-black text-sm mt-1.5">
                    1. Customize &amp; Preview Your Site
                  </p>
                  <p className="text-xs font-semibold text-ink/80 mt-1">
                    Open your website studio, iterate until it looks 100% right, preview free, then publish with Launch Pass (30 days of hosting).
                  </p>
                </div>
                <a
                  href={`/studio/${data.business.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 text-xs font-black underline text-ink inline-flex items-center gap-1"
                >
                  Open Live Website Builder ↗
                </a>
              </div>

              <div className="bg-paper border-2 border-ink p-3.5 flex flex-col justify-between">
                <div>
                  <span className="inline-block bg-mint px-2 py-0.5 border border-ink text-[10px] font-black uppercase">
                    Action 2 ➔ Leads to Action 3
                  </span>
                  <p className="font-black text-sm mt-1.5">
                    2. Send 5 Founding-Offer Messages
                  </p>
                  <p className="text-xs font-semibold text-ink/80 mt-1">
                    Click <strong>"Copy Ready-to-Send Customer DM"</strong> above or grab your ad/social hooks from Tools #08 &amp; #09 and share with 5 people today.
                  </p>
                </div>
                <Link
                  to={`/dashboard/social-generator?b=${bizId}`}
                  className="mt-3 text-xs font-black underline text-ink inline-flex items-center gap-1"
                >
                  Grab 30-Day Social Posts →
                </Link>
              </div>

              <div className="bg-paper border-2 border-ink p-3.5 flex flex-col justify-between">
                <div>
                  <span className="inline-block bg-ink text-sun px-2 py-0.5 border border-ink text-[10px] font-black uppercase">
                    Action 3 ➔ Collect Income!
                  </span>
                  <p className="font-black text-sm mt-1.5">
                    3. Close Leads with Solomon™ &amp; Notebook
                  </p>
                  <p className="text-xs font-semibold text-ink/80 mt-1">
                    Ask <strong>Solomon™ Advisor</strong> for a custom closing script, then click any paragraph to save it into your slide-out <strong>Founder Notebook</strong>!
                  </p>
                </div>
                <Link
                  to={`/dashboard/ai-advisor?b=${bizId}`}
                  className="mt-3 text-xs font-black underline text-emerald-900 inline-flex items-center gap-1"
                >
                  Ask Solomon™ Advisor →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Custom URL Selection Modal */}
        {editingSlug && data && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Close"
              className="fixed inset-0 bg-ink/70 backdrop-blur-xs cursor-default"
              onClick={() => !updateSlug.isPending && setEditingSlug(false)}
            />
            <div className="relative w-full max-w-lg bg-paper border-[3px] border-ink shadow-[6px_6px_0px_#000] p-6 z-10 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b-2 border-ink pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Globe className="h-5 w-5 text-ink" />
                  <h3 className="display text-2xl">Choose Your Free URL Name</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingSlug(false)}
                  disabled={updateSlug.isPending}
                  className="btn btn-sm btn-quiet !p-1.5 border border-ink"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-xs font-bold text-ink/80 mb-4">
                Choose any custom name for your live business website. Only lowercase letters, numbers, and hyphens are allowed.
              </p>

              {slugError && (
                <div className="bg-rose-50 border-2 border-rose-600 p-2.5 text-rose-800 text-xs font-bold mb-3">
                  {slugError}
                </div>
              )}
              {slugSuccess && (
                <div className="bg-mint/30 border-2 border-ink p-2.5 text-ink text-xs font-bold mb-3">
                  {slugSuccess}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSlugError(null);
                  const clean = customSlugInput.toLowerCase().trim().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
                  if (!clean || clean.length < 2) {
                    setSlugError("Please enter at least 2 characters.");
                    return;
                  }
                  updateSlug.mutate(
                    { id: data.business.id, slug: clean },
                    {
                      onSuccess: (res) => {
                        setSlugSuccess(`URL updated! New link: /sites/${res.slug}`);
                        setTimeout(() => {
                          setEditingSlug(false);
                        }, 1000);
                      },
                      onError: (err) => {
                        setSlugError(errorMessage(err));
                      },
                    }
                  );
                }}
                className="space-y-4"
              >
                <div>
                  <label htmlFor="custom-slug-field" className="block text-xs font-black uppercase tracking-wider mb-1">
                    Your Web Address Slug:
                  </label>
                  <div className="flex items-center border-[2.5px] border-ink bg-white shadow-[2px_2px_0px_#000]">
                    <span className="bg-cream px-3 py-2 text-xs font-bold text-muted border-r-2 border-ink select-none hidden sm:inline">
                      /sites/
                    </span>
                    <input
                      id="custom-slug-field"
                      type="text"
                      aria-label="Custom website URL slug"
                      value={customSlugInput}
                      onChange={(e) => setCustomSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                      placeholder="my-awesome-business"
                      className="w-full px-3 py-2 text-sm font-bold outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-muted font-bold mt-1.5">
                    Live preview: {typeof window !== "undefined" ? window.location.origin : ""}/sites/{customSlugInput || "your-name"}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlug(false)}
                    disabled={updateSlug.isPending}
                    className="btn btn-sm btn-quiet border border-ink text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateSlug.isPending || !customSlugInput.trim()}
                    className="btn btn-sm btn-yellow border-2 border-ink font-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5 cursor-pointer"
                  >
                    {updateSlug.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>Save Free URL</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* empty states */}
        {!list?.length && (
          <div className="b3 hard mt-10 grid items-center gap-8 bg-paper p-6 md:grid-cols-[280px_1fr] md:p-8">
            <img src="/images/stage-1.webp" alt="Clipboard with an empty checklist" className="b3 aspect-square w-full object-cover" />
            {owned.size ? (
              <div>
                <h2 className="display text-4xl md:text-5xl">Answer 8 questions. Watch it build.</h2>
                <p className="mt-3 max-w-xl font-bold">Your {owned.size} unlocked tool{owned.size === 1 ? "" : "s"} run in order, and each one feeds the next.</p>
                <Link to="/start" className="btn mt-6"><Zap className="h-5 w-5" strokeWidth={3} /> Start the intake</Link>
              </div>
            ) : (
              <div>
                <h2 className="display text-4xl md:text-5xl">Start with a free preview.</h2>
                <p className="mt-3 max-w-xl font-bold">Answer 8 questions to preview your website, brand, and business plan outline. Pay $49 once when you want exports, live grants, and publishing.</p>
                <div className="mt-6 flex flex-wrap gap-4">
                  <Link to="/start" className="btn"><Zap className="h-5 w-5" strokeWidth={3} /> Start free preview</Link>
                  <Link to="/pricing" className="btn btn-quiet">See Launch Pass · $49</Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* View Toggle + Guided Phase Sections or Full Grid */}
        {(list?.length ?? 0) > 0 && (
          <div id="phase-tools" className="mt-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-muted">Your launch engines</p>
                <h2 className="display text-3xl md:text-4xl">Click any tool in order to review &amp; customize</h2>
              </div>
              <div className="inline-flex border-[2.5px] border-ink bg-cream p-1 self-start">
                <button
                  type="button"
                  onClick={() => setViewMode("phases")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase cursor-pointer ${
                    viewMode === "phases" ? "bg-ink text-sun" : "text-ink hover:bg-paper"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" /> Guided 4-Phase View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase cursor-pointer ${
                    viewMode === "grid" ? "bg-ink text-sun" : "text-ink hover:bg-paper"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> All tools grid
                </button>
              </div>
            </div>

            {viewMode === "phases" ? (
              <div className="space-y-10">
                {LAUNCH_PHASES.map((phase) => {
                  const phaseTools = phase.slugs
                    .map((s) => TOOLS.find((t) => t.slug === s))
                    .filter((t): t is (typeof TOOLS)[number] => !!t);
                  return (
                    <div key={phase.step} className="space-y-3">
                      {phase.step === "PHASE 3" && (
                        <div className="b3 hard bg-mint p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start sm:items-center gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center bg-ink text-sun border-2 border-ink font-black">
                              <Sparkles className="h-4 w-4 text-sun" />
                            </span>
                            <div>
                              <p className="text-xs font-black uppercase tracking-wider text-emerald-950">
                                🌟 The Beginning of Your Financial Independence
                              </p>
                              <p className="text-xs sm:text-sm font-black text-ink mt-0.5 leading-snug">
                                🔥 KEEP GOING — YOUR OWN INCOME STREAM IS RIGHT IN FRONT OF YOU! You finished the foundation in Phases 1 &amp; 2. Complete Phase 3 below and you’ll have a real, live business ready to bring paying customers and real income into your life!
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      <section className="b3 hard bg-paper/50 p-5 md:p-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b-[3px] border-ink pb-4 mb-6">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`px-2.5 py-0.5 text-xs font-black uppercase border-2 border-ink ${phase.bg}`}>
                                {phase.step}
                              </span>
                              <h3 className="display text-2xl md:text-3xl">{phase.title}</h3>
                            </div>
                            <p className="mt-1 text-xs sm:text-sm font-bold text-ink/75">{phase.subtitle}</p>
                          </div>
                          <span className="bg-cream border-2 border-ink px-3 py-1 text-xs font-black text-emerald-900 shrink-0 self-start md:self-center">
                            {phase.nextHint}
                          </span>
                        </div>
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {phaseTools.map(renderToolCard)}
                        </div>
                      </section>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {TOOLS.map(renderToolCard)}
              </div>
            )}
          </div>
        )}

        {bizLoading && (list?.length ?? 0) > 0 && !data && (
          <p className="mt-6 flex items-center gap-2 font-extrabold"><Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} /> Loading tools…</p>
        )}
      </div>
    </div>
  );
}
