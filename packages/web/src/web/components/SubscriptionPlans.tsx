import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Check, Zap, Sparkles, ShieldCheck, ArrowRight, Crown, Loader2 } from "lucide-react";
import {
  FEATURED_ENGINE_COUNT,
  KEEP_IT_LIVE_ANNUAL_MONTHLY,
  KEEP_IT_LIVE_ANNUAL_PRICE,
  KEEP_IT_LIVE_ANNUAL_SLUG,
  KEEP_IT_LIVE_MONTHLY_PRICE,
  KEEP_IT_LIVE_SLUG,
  LAUNCH_PASS_PRICE,
  LAUNCH_PASS_SLUG,
  PRODUCTS,
} from "../../api/catalog";
import { useCart } from "../lib/cart";
import { money } from "../lib/format";
import { useAccess, useCheckout, useSession, errorMessage } from "../queries/business";
import { hasPaidAccess } from "../lib/access";

export function SubscriptionPlans({ compact = false }: { compact?: boolean }) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const launchPass = PRODUCTS.find((p) => p.slug === LAUNCH_PASS_SLUG)!;
  const keepMonthly = PRODUCTS.find((p) => p.slug === KEEP_IT_LIVE_SLUG)!;
  const keepAnnual = PRODUCTS.find((p) => p.slug === KEEP_IT_LIVE_ANNUAL_SLUG)!;

  const [subError, setSubError] = useState<string | null>(null);
  const [startingTier, setStartingTier] = useState<string | null>(null);

  const { add, clear } = useCart();
  const { data: session } = useSession();
  const { data: access } = useAccess();
  const checkout = useCheckout();
  const [, navigate] = useLocation();

  const paid = hasPaidAccess(access);
  const keepOwned = access?.plans.some(
    (p: { status: string; planId: string }) =>
      p.status === "active" &&
      (p.planId === "keep_it_live_monthly" || p.planId === "keep_it_live_annual"),
  );

  const startCheckout = (slug: string, interval: "month" | "year", tierKey: string) => {
    setSubError(null);
    const product = PRODUCTS.find((p) => p.slug === slug);
    if (!product) return;
    clear();
    add(product, { open: false });

    if (!session) {
      navigate(`/login?next=${encodeURIComponent("/subscribe")}`);
      return;
    }

    setStartingTier(tierKey);
    checkout.mutate(
      { slugs: [slug], interval },
      {
        onSuccess: (res) => {
          setStartingTier(null);
          if (res.url) {
            window.location.href = res.url;
          } else if (res.alreadyOwned) {
            navigate("/dashboard?checkout=success");
          } else {
            setSubError("Checkout couldn't start. Payment was not verified.");
          }
        },
        onError: (e) => {
          setStartingTier(null);
          setSubError(errorMessage(e, "Could not start checkout."));
        },
      },
    );
  };

  const keepPrice = billingCycle === "annual" ? KEEP_IT_LIVE_ANNUAL_MONTHLY : KEEP_IT_LIVE_MONTHLY_PRICE;
  const keepSlug = billingCycle === "annual" ? KEEP_IT_LIVE_ANNUAL_SLUG : KEEP_IT_LIVE_SLUG;

  return (
    <section
      id="subscription-plans"
      className={`${compact ? "py-10" : "border-b-[3px] border-ink bg-cream py-20"}`}
    >
      <div id="pricing" className="mx-auto max-w-[1400px] px-4 md:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="min-w-0">
            <p className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em]">
              <Sparkles className="h-4 w-4" strokeWidth={3} /> Pay once to launch · 0% revenue or ad-spend take
            </p>
            <h2 className="display text-3xl sm:text-5xl md:text-7xl">
              Preview free. <mark className="bg-mint px-2">Launch for $49.</mark>
            </h2>
            <p className="mt-3 max-w-2xl text-base font-bold text-muted md:text-lg">
              Run the 8-question launch and preview your website, brand, and business plan outline at no cost. Pay $49 once to unlock exports, live Funding Finder grants, and publishing. Keep It Live is optional after that.
            </p>
          </div>

          <div className="b3 hard inline-flex w-fit max-w-full min-w-max shrink-0 flex-nowrap items-center bg-paper p-1">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-black uppercase tracking-wider transition-all ${
                billingCycle === "monthly" ? "bg-ink text-sun" : "text-ink hover:bg-cream"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("annual")}
              className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-black uppercase tracking-wider transition-all ${
                billingCycle === "annual" ? "bg-ink text-sun" : "text-ink hover:bg-cream"
              }`}
            >
              <span>Annual $15/mo</span>
              <span className="border border-ink bg-mint px-1.5 py-0.5 text-[10px] font-black text-ink">
                $180/yr
              </span>
            </button>
          </div>
        </div>

        <div className="b3 hard mt-8 bg-ink text-paper p-4 md:p-5">
          <p className="text-xs font-black uppercase tracking-wider text-mint">Launch Pass is strictly one-time</p>
          <p className="text-xs sm:text-sm font-bold text-cream mt-0.5">
            You keep 100% of the revenue your business generates. Launch Pass never converts into a subscription on Day 31. Keep It Live is a separate opt-in plan if you want hosting to continue.
          </p>
        </div>

        {subError && (
          <div role="alert" className="b3 hard mt-6 border-[3px] border-ink bg-paper p-4 text-sm font-extrabold">
            {subError}
          </div>
        )}

        <div className="mt-12 grid gap-8 lg:grid-cols-3 lg:items-stretch">
          <div className="b3 hard flex flex-col justify-between bg-paper p-6 md:p-8">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-widest text-muted">Free Preview</span>
                <span className="border-2 border-ink bg-cream px-2.5 py-0.5 text-xs font-black uppercase">$0</span>
              </div>
              <h3 className="display mt-3 text-3xl md:text-4xl">See it before you pay</h3>
              <p className="mt-2 text-sm font-semibold text-muted">
                Answer 8 questions and preview your live website, brand, and business plan outline in about a minute.
              </p>
              <div className="mt-6 flex items-baseline gap-2 border-y-[3px] border-ink py-4">
                <span className="display text-5xl md:text-6xl">$0</span>
                <span className="font-extrabold">preview</span>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm font-bold">
                {[
                  "8-question launch",
                  "Website, brand, and plan outline preview",
                  "Upgrade only when you want exports and publishing",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center bg-mint b3">
                      <Check className="h-3 w-3" strokeWidth={4} />
                    </span>
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 pt-4 border-t-2 border-ink/20">
              <Link to="/start" className="btn btn-quiet w-full cursor-pointer font-black">
                Start free preview <ArrowRight className="h-4 w-4" strokeWidth={3} />
              </Link>
            </div>
          </div>

          <div className="b3 hard relative flex flex-col justify-between bg-ink p-5 sm:p-6 text-sun md:p-8 lg:-translate-y-3 shadow-[4px_4px_0px_#79e784] sm:shadow-[10px_10px_0px_#79e784]">
            <div className="absolute -top-4 left-3 right-3 sm:left-6 sm:right-auto flex items-center justify-center sm:justify-start gap-1.5 border-[3px] border-ink bg-mint px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-black uppercase tracking-wider text-ink shadow-[3px_3px_0px_#000]">
              <Crown className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 fill-ink" /> <span>Most Popular · Pay once</span>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <span className="text-xs font-extrabold uppercase tracking-widest text-mint">Launch Pass</span>
                <span className="border border-sun bg-sun px-2.5 py-0.5 text-xs font-black uppercase text-ink">
                  {FEATURED_ENGINE_COUNT} launch engines
                </span>
              </div>
              <h3 className="display mt-3 text-4xl md:text-5xl text-sun">Launch Pass</h3>
              <p className="mt-2 text-sm font-semibold text-cream/90">
                Pay once to launch · 0% revenue or ad-spend take. Unlocks full exports, live grants, ads, social, and 30 days of hosting.
              </p>
              <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 border-y-[3px] border-sun/40 py-4">
                <div className="flex items-baseline gap-2">
                  <span className="display text-6xl md:text-7xl text-sun">{money(LAUNCH_PASS_PRICE)}</span>
                  <span className="font-extrabold text-cream">once</span>
                </div>
                <span className="border-2 border-ink bg-mint px-2.5 py-1 text-xs font-black uppercase text-ink">
                  Does not auto-renew
                </span>
              </div>
              <ul className="mt-6 space-y-3 text-sm font-bold text-cream">
                {[
                  "Full Business Plan export",
                  "Brand and logo assets",
                  "Live Funding Finder grants",
                  "Ad and social launch pack",
                  "Website export + 30 days live hosting",
                  "If your site doesn't go live, you get your $49 back.",
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center bg-mint text-ink b3">
                      <Check className="h-3 w-3" strokeWidth={4} />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 pt-4 border-t border-sun/30 space-y-3">
              {paid ? (
                <Link to="/dashboard" className="btn btn-yellow w-full border-sun font-black text-ink">
                  <Check className="h-5 w-5" strokeWidth={3} /> Launch Pass active · Open Dashboard
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={startingTier === "launch"}
                  onClick={() => startCheckout(launchPass.slug, "month", "launch")}
                  className="btn btn-yellow w-full cursor-pointer border-sun text-base font-black text-ink shadow-[5px_5px_0px_#79e784]"
                >
                  {startingTier === "launch" ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} /> Starting checkout…
                    </>
                  ) : (
                    <>
                      <Zap className="h-5 w-5 fill-ink" strokeWidth={2.5} /> Get Launch Pass · {money(LAUNCH_PASS_PRICE)} once
                    </>
                  )}
                </button>
              )}
              <div className="flex items-center justify-center gap-4 text-xs font-bold text-cream/80">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-mint" /> If your site doesn't go live, you get your $49 back.
                </span>
              </div>
            </div>
          </div>

          <div className="b3 hard flex flex-col justify-between bg-paper p-6 md:p-8">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-widest text-muted">Optional recurring</span>
                <span className="border-2 border-ink bg-sun px-2.5 py-0.5 text-xs font-black uppercase">Opt-in</span>
              </div>
              <h3 className="display mt-3 text-3xl md:text-4xl">Keep It Live</h3>
              <p className="mt-2 text-sm font-semibold text-muted">
                Ongoing hosting, custom domain, lead inbox, and monthly ad, social, and advisor refreshes. Never attached automatically.
              </p>
              <div className="mt-6 flex items-baseline gap-2 border-y-[3px] border-ink py-4">
                <span className="display text-5xl md:text-6xl">{money(keepPrice)}</span>
                <div>
                  <span className="font-extrabold">/month</span>
                  {billingCycle === "annual" && (
                    <p className="text-xs font-bold text-muted">{money(KEEP_IT_LIVE_ANNUAL_PRICE)} billed annually</p>
                  )}
                </div>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm font-bold">
                {[
                  "Ongoing website hosting",
                  "Custom domain",
                  "Lead inbox",
                  "Monthly ad, social, and advisor refreshes",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5">
                    <span className="grid h-5 w-5 shrink-0 place-items-center bg-mint b3">
                      <Check className="h-3 w-3" strokeWidth={4} />
                    </span>
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 pt-4 border-t-2 border-ink/20">
              {keepOwned ? (
                <Link to="/account" className="btn w-full cursor-pointer font-black">
                  Keep It Live is active
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={startingTier === "keep"}
                  onClick={() => startCheckout(keepSlug, billingCycle === "annual" ? "year" : "month", "keep")}
                  className="btn w-full cursor-pointer font-black"
                >
                  {startingTier === "keep" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} /> Starting…
                    </>
                  ) : (
                    <>
                      Choose Keep It Live · {money(keepPrice)}/mo <ArrowRight className="h-4 w-4" strokeWidth={3} />
                    </>
                  )}
                </button>
              )}
              <p className="mt-3 text-xs font-semibold text-muted">
                {billingCycle === "annual"
                  ? `Annual checkout uses ${keepAnnual.name} at ${money(KEEP_IT_LIVE_ANNUAL_PRICE)}/year.`
                  : `Monthly checkout uses ${keepMonthly.name} at ${money(KEEP_IT_LIVE_MONTHLY_PRICE)}/month.`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
