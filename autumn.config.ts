import { feature, item, plan } from "atmn";
import {
  FEATURED_ENGINE_SLUGS,
  FREE_PREVIEW_SLUGS,
  GENERATIONS,
  HIDDEN_ENGINE_SLUGS,
  KEEP_IT_LIVE_ANNUAL_PLAN_ID,
  KEEP_IT_LIVE_ANNUAL_PRICE,
  KEEP_IT_LIVE_GENERATIONS,
  KEEP_IT_LIVE_MONTHLY_PLAN_ID,
  KEEP_IT_LIVE_MONTHLY_PRICE,
  LAUNCH_PASS_GENERATIONS,
  LAUNCH_PASS_PLAN_ID,
  LAUNCH_PASS_PRICE,
  PRODUCTS,
  featureIdFor,
} from "./packages/web/src/api/catalog";

const paidToolSlugs = PRODUCTS.filter(
  (p) =>
    p.category !== "Bundle" &&
    !(HIDDEN_ENGINE_SLUGS as readonly string[]).includes(p.slug),
).map((p) => p.slug);

export const generations = feature({
  id: GENERATIONS,
  name: "AI generations",
  type: "metered",
  consumable: true,
});

const toolFeatures = [...new Set([...paidToolSlugs, ...FREE_PREVIEW_SLUGS, ...FEATURED_ENGINE_SLUGS])].map((slug) =>
  feature({ id: featureIdFor(slug), name: PRODUCTS.find((p) => p.slug === slug)?.name ?? slug, type: "boolean" }),
);

const paidItems = [
  ...toolFeatures.map((f) => item({ featureId: f.id })),
];

export const launchPass = plan({
  id: LAUNCH_PASS_PLAN_ID,
  name: "Launch Pass",
  description: "Pay once to launch. Full exports, Funding Finder, ads, social, website export, and 30 days of hosting. Does not auto-renew.",
  // Autumn takes whole currency units: amount 49 => $49.00 one-time in Stripe.
  price: { amount: LAUNCH_PASS_PRICE, interval: "one_off" },
  items: [
    ...paidItems,
    item({ featureId: generations.id, included: LAUNCH_PASS_GENERATIONS }),
  ],
});

export const keepItLiveMonthly = plan({
  id: KEEP_IT_LIVE_MONTHLY_PLAN_ID,
  name: "Keep It Live",
  description: "Optional monthly hosting, custom domain, lead inbox, and monthly ad/social/advisor refreshes.",
  price: { amount: KEEP_IT_LIVE_MONTHLY_PRICE, interval: "month" },
  items: [
    ...paidItems,
    item({ featureId: generations.id, included: KEEP_IT_LIVE_GENERATIONS, reset: { interval: "month" } }),
  ],
});

export const keepItLiveAnnual = plan({
  id: KEEP_IT_LIVE_ANNUAL_PLAN_ID,
  name: "Keep It Live · Annual",
  description: "Keep It Live billed annually at $180 ($15/month).",
  price: { amount: KEEP_IT_LIVE_ANNUAL_PRICE, interval: "year" },
  items: [
    ...paidItems,
    item({ featureId: generations.id, included: KEEP_IT_LIVE_GENERATIONS * 12, reset: { interval: "year" } }),
  ],
});

export default {
  features: [generations, ...toolFeatures],
  plans: [launchPass, keepItLiveMonthly, keepItLiveAnnual],
};
