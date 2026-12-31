import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Check, Loader2, Lock, ShieldCheck, Zap } from "lucide-react";
import { useCart } from "../lib/cart";
import { money } from "../lib/format";
import {
  KEEP_IT_LIVE_ANNUAL_SLUG,
  KEEP_IT_LIVE_SLUG,
  LAUNCH_PASS_SLUG,
  PRODUCTS,
} from "../../api/catalog";
import { errorMessage, useAccess, useBusinesses, useCheckout, useSession } from "../queries/business";
import { SubscriptionPlans } from "../components/SubscriptionPlans";
import { hasPaidAccess } from "../lib/access";

export default function CartPage() {
  const { lines, clear } = useCart();
  const { data: session } = useSession();
  const { data: access } = useAccess();
  const { data: businesses } = useBusinesses();
  const checkout = useCheckout();
  const [, navigate] = useLocation();
  const [error, setError] = useState<string | null>(null);

  const selected = lines[0];
  const product = PRODUCTS.find((p) => p.slug === selected?.slug) ?? PRODUCTS.find((p) => p.slug === LAUNCH_PASS_SLUG)!;
  const interval = product.slug === KEEP_IT_LIVE_ANNUAL_SLUG ? "year" : "month";
  const paid = hasPaidAccess(access);
  const alreadyOwned =
    product.slug === LAUNCH_PASS_SLUG
      ? paid
      : access?.plans.some(
          (p: { status: string; planId: string }) =>
            p.status === "active" &&
            (p.planId === "keep_it_live_monthly" || p.planId === "keep_it_live_annual"),
        );
  const hasExistingBusiness = (businesses?.length ?? 0) > 0;
  const priceLabel =
    product.billing === "one_time"
      ? `${money(product.price)} once`
      : product.billing === "year"
        ? `${money(product.price)}/year`
        : `${money(product.price)}/mo`;

  const subscribe = () => {
    setError(null);
    if (!session) {
      navigate(`/login?next=${encodeURIComponent("/subscribe")}`);
      return;
    }
    checkout.mutate(
      { slugs: [product.slug], interval },
      {
        onSuccess: (res) => {
          if (res.url) {
            window.location.href = res.url;
          } else if (res.alreadyOwned) {
            clear();
            navigate(hasExistingBusiness ? "/dashboard?checkout=success" : "/start");
          } else {
            setError("Checkout couldn't start. Payment was not verified.");
          }
        },
        onError: (e) => setError(errorMessage(e, "Checkout couldn't start. Try again.")),
      },
    );
  };

  if (!selected) {
    return (
      <div>
        <div className="mx-auto max-w-[1400px] px-4 pt-12 md:px-8">
          <div className="b3 hard bg-paper p-6 md:p-8">
            <span className="chip bg-mint text-ink text-xs font-black">Launch Pass checkout</span>
            <h1 className="display mt-2 text-4xl md:text-6xl">Choose how you want to launch</h1>
            <p className="mt-2 text-base font-bold text-muted max-w-2xl">
              Preview free, pay $49 once for Launch Pass, or opt into Keep It Live later. Launch Pass never auto-renews.
            </p>
          </div>
        </div>
        <SubscriptionPlans compact />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.2em]">Checkout</p>
      <h1 className="display mt-1 text-5xl md:text-7xl">{product.name}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_420px]">
        <div className="b3 hard bg-paper p-6">
          <p className="font-bold">{product.description}</p>
          <ul className="mt-6 space-y-2 text-sm font-bold">
            {product.features.map((feat) => (
              <li key={feat} className="flex items-center gap-2">
                <Check className="h-4 w-4" strokeWidth={3} /> {feat}
              </li>
            ))}
          </ul>
          {alreadyOwned && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/start" className="btn btn-yellow">Continue building</Link>
              <Link to="/dashboard" className="btn btn-quiet">Open dashboard</Link>
            </div>
          )}
        </div>
        <aside id="checkout" className="lg:sticky lg:top-24 lg:self-start">
          <div className="b3 hard bg-cream">
            <div className="border-b-[3px] border-ink bg-ink px-5 py-3 text-sm font-extrabold uppercase text-sun">Order summary</div>
            <div className="space-y-3 p-5">
              <div className="flex justify-between gap-4 text-sm font-bold">
                <span>{product.name}</span>
                <span>{priceLabel}</span>
              </div>
              <p className="text-xs font-semibold">
                Pay once to launch · 0% revenue or ad-spend take. By checking out you agree to our{" "}
                <Link to="/terms" className="ulink">Terms</Link> and <Link to="/refunds" className="ulink">Refund policy</Link>.
              </p>
              {error && <p role="alert" className="b3 bg-paper p-3 text-sm font-extrabold">{error}</p>}
              <button
                type="button"
                className="btn btn-yellow w-full text-base font-black"
                onClick={subscribe}
                disabled={checkout.isPending}
              >
                {checkout.isPending ? (
                  <><Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} /> Starting checkout…</>
                ) : session ? (
                  <><Zap className="h-5 w-5 fill-ink" strokeWidth={2.5} /> Checkout · {priceLabel}</>
                ) : (
                  <><Lock className="h-5 w-5" strokeWidth={3} /> Sign in and checkout</>
                )}
              </button>
              <ul className="space-y-1.5 pt-2 text-sm font-bold">
                <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" strokeWidth={3} /> If your site doesn't go live, you get your $49 back.</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4" strokeWidth={3} /> Paid tools unlock only after payment is verified</li>
                {product.slug === KEEP_IT_LIVE_SLUG || product.slug === KEEP_IT_LIVE_ANNUAL_SLUG ? (
                  <li className="flex items-center gap-2"><Check className="h-4 w-4" strokeWidth={3} /> Keep It Live is optional and cancellable</li>
                ) : (
                  <li className="flex items-center gap-2"><Check className="h-4 w-4" strokeWidth={3} /> Launch Pass does not auto-renew</li>
                )}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
