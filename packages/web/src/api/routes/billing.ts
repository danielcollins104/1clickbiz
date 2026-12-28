import { billingEmail } from "../services/billing-email";
import { z } from "zod";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { autumn, getAccess, invalidateAccess, patchAccess } from "../lib/autumn";
import {
  CHECKOUT_SLUGS,
  KEEP_IT_LIVE_ANNUAL_PLAN_ID,
  KEEP_IT_LIVE_MONTHLY_PLAN_ID,
  LAUNCH_PASS_PLAN_ID,
  isPaidPlanId,
  planIdFor,
} from "../catalog";

const origin = (headers: Headers) =>
  headers.get("origin") ?? process.env.WEBSITE_URL ?? "http://localhost:4200";

const checkoutSlugs = new Set<string>(CHECKOUT_SLUGS);

export const billing = {
  /** Unlocked tools, active plans and remaining AI generations for the signed-in user. */
  access: authed.handler(async ({ context }) => getAccess(context.user)),

  /** Starts Stripe checkout for Launch Pass or Keep It Live. Returns a URL to redirect to, or null if nothing to pay. */
  checkout: authed
    .input(
      z.object({
        slugs: z.array(z.string()).min(1).max(20),
        interval: z.enum(["month", "year"]).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const slugs = [...new Set(input.slugs)].filter((s) => checkoutSlugs.has(s));
      if (!slugs.length) {
        throw new ORPCError("BAD_REQUEST", { message: "Choose Launch Pass or Keep It Live to check out." });
      }

      const interval = input.interval === "year" ? "year" : "month";
      const access = await getAccess(context.user);
      const owned = new Set(access.plans.filter((p) => p.status === "active").map((p) => p.planId));
      const wanted = slugs.includes("launch-pass") || slugs.includes("phase-1-launch")
        ? ["launch-pass"]
        : slugs;
      const planIds = wanted
        .map((slug) => planIdFor(slug, slug === "keep-it-live" ? interval : slug === "keep-it-live-annual" ? "year" : "month"))
        .filter((id) => id === LAUNCH_PASS_PLAN_ID || id === KEEP_IT_LIVE_MONTHLY_PLAN_ID || id === KEEP_IT_LIVE_ANNUAL_PLAN_ID)
        .filter((id) => !owned.has(id));
      if (!planIds.length) return { url: null, alreadyOwned: true };

      const successUrl = `${origin(context.headers)}/dashboard?checkout=success`;
      invalidateAccess(context.user.id);
      try {
        const res =
          planIds.length === 1
            ? await autumn.billing.attach({ customerId: context.user.id, planId: planIds[0]!, successUrl })
            : await autumn.billing.multiAttach({
                customerId: context.user.id,
                plans: planIds.map((planId) => ({ planId })),
                successUrl,
              });
        return { url: res.paymentUrl, alreadyOwned: false };
      } catch (e) {
        console.error("[billing] checkout failed", e);
        throw new ORPCError("BAD_GATEWAY", {
          message: e instanceof Error ? e.message : "Checkout couldn't start. Try again.",
        });
      }
    }),

  /** Stripe customer portal for managing / cancelling subscriptions. */
  portal: authed.handler(async ({ context }) => {
    const res = await autumn.billing.openCustomerPortal({
      customerId: context.user.id,
      returnUrl: `${origin(context.headers)}/account`,
    });
    return { url: res.url };
  }),

  /** Legacy single-tool plans can be stopped once a paid launch plan is active. */
  dropSingles: authed.handler(async ({ context }) => {
    const access = await getAccess(context.user);
    const active = access.plans.filter((p) => p.status === "active");
    if (!active.some((p) => isPaidPlanId(p.planId) && !p.planId.startsWith("tool_"))) {
      throw new ORPCError("BAD_REQUEST", { message: "Your Launch Pass or Keep It Live plan isn't active yet." });
    }
    const singles = active.filter((p) => p.planId.startsWith("tool_") && !p.canceling);
    for (const p of singles) {
      await autumn.billing.update({ customerId: context.user.id, planId: p.planId, cancelAction: "cancel_end_of_cycle" });
    }
    const stopped = new Set(singles.map((p) => p.planId));
    patchAccess(context.user.id, (a) => ({
      ...a,
      plans: a.plans.map((p) => (stopped.has(p.planId) ? { ...p, canceling: true } : p)),
    }));
    return { stopped: singles.length };
  }),

  refresh: authed.handler(async ({ context }) => {
    invalidateAccess(context.user.id);
    const access = await getAccess(context.user);
    await billingEmail(context.user);
    return access;
  }),
};
