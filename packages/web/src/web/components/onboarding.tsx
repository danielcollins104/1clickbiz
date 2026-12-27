import { Link } from "wouter";
import { Check, ArrowUpRight, X, Sparkles, ArrowRight, ChevronRight } from "lucide-react";
import { useOnboarding, useUpdateOnboarding } from "../queries/launch";
import { useState, type ReactNode } from "react";

function Kw({ children }: { children: ReactNode }) {
  return (
    <mark className="bg-mint px-1 py-0.5 font-black text-ink not-italic [box-decoration-break:clone]">
      {children}
    </mark>
  );
}

function PayoffPhrase({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block bg-sun border-[2.5px] border-ink px-2 py-0.5 font-black uppercase tracking-wide text-ink shadow-[3px_3px_0px_#131313] ${className}`}
    >
      live cash flowing business
    </span>
  );
}

function StepGlyph({
  n,
  done,
  current,
  size = "md",
}: {
  n: number;
  done?: boolean;
  current?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg" ? "h-11 w-11 text-lg" : size === "sm" ? "h-7 w-7 text-xs" : "h-9 w-9 text-sm";
  const tone = done
    ? "bg-mint text-ink"
    : current
      ? "bg-ink text-sun"
      : "bg-cream text-ink";

  return (
    <span
      className={`display inline-flex shrink-0 items-center justify-center border-[2.5px] border-ink shadow-[2px_2px_0px_#131313] ${dim} ${tone}`}
      aria-label={done ? `Step ${n} complete` : `Step ${n}`}
    >
      {done ? <Check className={size === "sm" ? "h-4 w-4 stroke-[3]" : "h-5 w-5 stroke-[3]"} /> : n}
    </span>
  );
}

function FlowArrow({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-ink text-sun ${
        compact ? "h-5 w-5" : "h-6 w-6"
      }`}
      aria-hidden
    >
      <ChevronRight className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} strokeWidth={3} />
    </span>
  );
}

function StepFlowRail({
  steps,
}: {
  steps: boolean[];
}) {
  return (
    <ol
      className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2"
      aria-label="Steps 1 through 6, each leading into the next, then a live cash flowing business"
    >
      {steps.map((done, i) => {
        const current = !done && steps.slice(0, i).every(Boolean);
        return (
          <li key={i} className="flex items-center gap-1.5 sm:gap-2">
            <span className="sr-only">
              Step {i + 1}
              {done ? ", complete" : current ? ", do this now" : ""}
            </span>
            <StepGlyph n={i + 1} done={done} current={current} size="sm" />
            {i < steps.length - 1 && <FlowArrow compact />}
          </li>
        );
      })}
      <li className="flex items-center gap-1.5 sm:gap-2">
        <FlowArrow compact />
        <PayoffPhrase className="text-[10px] sm:text-xs" />
      </li>
    </ol>
  );
}

export function Onboarding({
  tools,
  bizId,
  slug,
  building,
  complete,
  siteReady,
  leadCount,
}: {
  tools: number;
  bizId?: number;
  slug?: string;
  building: boolean;
  complete: boolean;
  siteReady: boolean;
  leadCount: number;
}) {
  const { data: state, isLoading } = useOnboarding();
  const update = useUpdateOnboarding();
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  const steps = [
    true,
    tools > 0,
    !!bizId,
    complete && !building,
    !!state?.openedSite,
    !!state?.sharedSite || leadCount > 0,
  ];
  const done = steps.filter(Boolean).length;
  if (isLoading || state?.dismissed) return null;

  const stepDetails: {
    title: ReactNode;
    desc: ReactNode;
    nextHint: ReactNode;
  }[] = [
    {
      title: (
        <>
          Create your <Kw>founder account</Kw>
        </>
      ),
      desc: (
        <>
          You officially claimed your <Kw>workspace</Kw>. Continue into the next box.
        </>
      ),
      nextHint: (
        <>
          Unlock your <Kw>13 AI income engines</Kw>
        </>
      ),
    },
    {
      title: (
        <>
          Unlock your <Kw>13 AI engines</Kw>
        </>
      ),
      desc: (
        <>
          Activate all 13 AI builders so your plan, brand, website, and ads build{" "}
          <Kw>automatically</Kw>. Then move into the next box.
        </>
      ),
      nextHint: (
        <>
          Tell the AI about your <Kw>dream business</Kw>
        </>
      ),
    },
    {
      title: (
        <>
          Answer <Kw>8 quick questions</Kw>
        </>
      ),
      desc: (
        <>
          Share your skills, budget, and location in <Kw>60 seconds</Kw>. Once you click submit, head
          straight into the next box.
        </>
      ),
      nextHint: (
        <>
          Watch your <Kw>13 business assets</Kw> come alive
        </>
      ),
    },
    {
      title: (
        <>
          Approve your <Kw>idea, name &amp; logo</Kw>
        </>
      ),
      desc: (
        <>
          Check off your favorite idea card facets, pick your <Kw>business name</Kw>, and lock in your{" "}
          <Kw>logo</Kw>. Then go into the next box.
        </>
      ),
      nextHint: (
        <>
          Launch your <Kw>free live website</Kw> &amp; web app
        </>
      ),
    },
    {
      title: (
        <>
          Open your <Kw>free live website</Kw> today
        </>
      ),
      desc: (
        <>
          Use the Generative AI Builder to create, iterate until you love it, and{" "}
          <Kw>publish free</Kw>! Then finish at the last box.
        </>
      ),
      nextHint: (
        <>
          Share your link &amp; start earning <Kw>income</Kw>
        </>
      ),
    },
    {
      title: (
        <>
          Share your link &amp; make your <Kw>first income</Kw>!
        </>
      ),
      desc: (
        <>
          Send your live link to customers or post it online—every inquiry lands in Tool #12 (CRM) so
          you can close sales and <Kw>get paid</Kw>!
        </>
      ),
      nextHint: (
        <>
          Goal reached: you own a <PayoffPhrase className="text-[10px] align-middle" />
        </>
      ),
    },
  ];

  return (
    <section className="b3 hard mb-8 bg-paper">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-[3px] border-ink bg-sun/40 p-5">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 bg-ink px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-sun">
              <Sparkles className="h-3 w-3 text-mint" /> Day 1 of Your Financial Independence
            </span>
            <span className="bg-mint border border-ink px-2 py-0.5 text-xs font-black uppercase tracking-wider text-ink">
              {done} of 6 steps complete
            </span>
          </div>
          <h2 className="display mt-2 text-2xl md:text-4xl">
            Your Step-by-Step Path to Real Income &amp; Freedom.
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm font-bold text-ink/85 leading-relaxed">
            Each box below leads directly into the next! Don’t overthink it—follow the numbered path.
            Once you complete Step 6, you own a <PayoffPhrase className="mx-0.5 text-[11px] sm:text-xs align-middle" />{" "}
            built to bring real income into your life!
          </p>
          <StepFlowRail steps={steps} />
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block w-36 h-4 border-2 border-ink bg-white">
            <div
              className="h-full bg-mint transition-all"
              style={{ width: `${Math.round((done / steps.length) * 100)}%` }}
            />
          </div>
          <button
            className="btn btn-sm btn-quiet !p-2"
            aria-label="Dismiss getting-started checklist"
            title="Hide launch guide"
            disabled={update.isPending}
            onClick={() => update.mutate({ dismissed: true })}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Full-width Financial Independence Momentum Banner right above the steps */}
      <div className="border-b-[3px] border-ink bg-ink text-paper px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black">
        <span className="flex items-center gap-2 text-sun">
          <span>🔥</span>
          <span>
            KEEP GOING! This is the beginning of your financial independence — every step below brings you closer to your own income stream!
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-mint uppercase tracking-wider text-[11px]">
          <StepGlyph n={1} size="sm" />
          <FlowArrow compact />
          <StepGlyph n={2} size="sm" />
          <FlowArrow compact />
          <StepGlyph n={3} size="sm" />
          <FlowArrow compact />
          <span className="text-sun">Live Income!</span>
        </span>
      </div>

      <div className="grid md:grid-cols-3">
        {stepDetails.map((item, i) => {
          const isCurrent = !steps[i] && steps.slice(0, i).every(Boolean);
          const nextStep = i < 5 ? i + 2 : null;
          return (
            <div
              className={`border-b-[3px] border-ink p-5 md:[&:not(:nth-child(3n))]:border-r-[3px] flex flex-col justify-between ${
                isCurrent ? "bg-sun/25" : steps[i] ? "bg-paper" : "bg-paper/60"
              }`}
              key={i}
            >
              <div>
                {i === 2 && (
                  <div className="mb-3 border-2 border-ink bg-mint px-3 py-2 text-[11px] font-black text-ink shadow-[2px_2px_0px_#000] leading-snug">
                    💰 KEEP GOING — YOUR NEW INCOME STARTS HERE! Most people only dream of financial freedom. Answering these 8 quick questions turns your dream into a real, money-making business!
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <p className="flex items-center gap-2.5 font-extrabold text-sm">
                    <StepGlyph n={i + 1} done={steps[i]} current={isCurrent} size="lg" />
                    <span className="leading-snug">{item.title}</span>
                  </p>
                  {isCurrent && (
                    <span className="bg-ink text-sun px-2 py-0.5 text-[10px] font-black uppercase shrink-0">
                      Do This Now
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold text-ink/80 leading-relaxed">
                  {item.desc}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-black text-ink bg-cream/80 border border-ink/20 px-2 py-1.5">
                  <StepGlyph n={i + 1} done={steps[i]} current={isCurrent} size="sm" />
                  <FlowArrow compact />
                  {nextStep ? (
                    <>
                      <StepGlyph n={nextStep} size="sm" />
                      <span className="min-w-0 leading-snug">{item.nextHint}</span>
                    </>
                  ) : (
                    <span className="min-w-0 leading-snug">{item.nextHint}</span>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-2">
                {steps[i] ? (
                  <span className="inline-flex items-center gap-1 text-xs font-black uppercase text-emerald-700">
                    <Check className="h-3.5 w-3.5 stroke-[3]" /> Completed
                  </span>
                ) : i === 1 ? (
                  <Link to="/pricing" className="btn btn-sm btn-yellow text-xs font-black">
                    Choose subscription plan <ArrowUpRight className="inline h-4 w-4" />
                  </Link>
                ) : i === 2 ? (
                  <Link to="/start" className="btn btn-sm btn-yellow text-xs font-black">
                    Start 8-Question Intake <ArrowRight className="inline h-4 w-4" />
                  </Link>
                ) : i === 3 ? (
                  <a href="#phase-tools" className="ulink text-xs font-black uppercase">
                    {building ? "Building now…" : "Review your 13 tools below ↓"}
                  </a>
                ) : i === 4 ? (
                  siteReady && slug ? (
                    <a
                      href={`/sites/${slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm btn-yellow text-xs font-black"
                      onClick={() => update.mutate({ openedSite: true })}
                    >
                      Open Free Live Website &amp; AI Builder ↗
                    </a>
                  ) : (
                    <Link
                      to={`/dashboard/website-generator${bizId ? `?b=${bizId}` : ""}`}
                      className="btn btn-sm btn-yellow text-xs font-black"
                    >
                      Open Free Live Website Builder →
                    </Link>
                  )
                ) : i === 5 ? (
                  siteReady && slug ? (
                    <button
                      className="btn btn-sm btn-quiet text-xs font-black cursor-pointer"
                      type="button"
                      disabled={update.isPending}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            `${window.location.origin}/sites/${slug}`,
                          );
                          setCopied(true);
                          update.mutate({ sharedSite: true });
                          setTimeout(() => setCopied(false), 2500);
                        } catch {
                          setErr(
                            "Copy the site URL from your browser, then share it with a customer.",
                          );
                        }
                      }}
                    >
                      {copied ? "✓ Link Copied!" : "Copy Your Website Link to Share"}
                    </button>
                  ) : (
                    <p className="text-xs font-bold text-muted">Complete Step 5 first to share your link.</p>
                  )
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t-[3px] border-ink bg-mint/40 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-black text-ink leading-relaxed">
          Finish step 6 and you own a{" "}
          <PayoffPhrase className="mx-0.5 text-[11px] sm:text-sm align-middle" />.
        </p>
        <span className="flex items-center gap-1.5">
          <StepGlyph n={6} done={steps[5]} current={!steps[5] && steps.slice(0, 5).every(Boolean)} size="sm" />
          <FlowArrow compact />
          <span className="bg-ink text-sun px-2 py-1 text-[10px] font-black uppercase tracking-wider">
            You own it
          </span>
        </span>
      </div>

      {(err || update.error) && (
        <p role="alert" className="p-4 font-bold">
          {err || "Could not save progress. Try again."}
        </p>
      )}
    </section>
  );
}
