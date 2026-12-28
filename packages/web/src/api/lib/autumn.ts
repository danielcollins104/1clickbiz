import { Autumn } from "autumn-js";
import { ORPCError } from "@orpc/server";
import {
  BUNDLE_SLUG,
  FREE_PREVIEW_SLUGS,
  GENERATIONS,
  HIDDEN_ENGINE_SLUGS,
  PRODUCTS,
  featureIdFor,
  isFreePreviewTool,
  isHiddenEngine,
  isPaidPlanId,
  planIdFor,
} from "../catalog";
import { isAdmin } from "../middleware/admin";

export const autumn = new Autumn({ failOpen: false });

const TOOL_SLUGS = PRODUCTS.filter((p) => p.slug !== BUNDLE_SLUG && p.category !== "Bundle").map((p) => p.slug);
const VISIBLE_TOOL_SLUGS = TOOL_SLUGS.filter((s) => !isHiddenEngine(s));

export interface Access {
  tools: string[];
  plans: { planId: string; status: string; canceling: boolean; periodEnd: number | null; monthly: number }[];
  generations: { remaining: number; granted: number } | null;
}

const cache = new Map<string, { at: number; access: Access }>();

export function invalidateAccess(userId: string) {
  cache.delete(userId);
}

/** Autumn's customer read can lag a write by a few seconds; apply a known change to the cached copy instead. */
export function patchAccess(userId: string, fn: (a: Access) => Access) {
  const hit = cache.get(userId);
  if (hit) cache.set(userId, { at: Date.now(), access: fn(hit.access) });
}

function withFreePreview(tools: string[]) {
  return [...new Set([...FREE_PREVIEW_SLUGS, ...tools])];
}

function paidToolsFromFlags(flags: Record<string, unknown>, activePlanIds: Set<string>) {
  const paidActive = [...activePlanIds].some((id) => isPaidPlanId(id) && !id.startsWith("tool_"));
  if (paidActive) return [...VISIBLE_TOOL_SLUGS];
  return VISIBLE_TOOL_SLUGS.filter((s) => featureIdFor(s) in flags || activePlanIds.has(planIdFor(s)));
}

/** Which tools this user has unlocked, from their Autumn customer flags. Cached for 20s. */
export async function getAccess(user: { id: string; name?: string | null; email?: string | null }): Promise<Access> {
  const hit = cache.get(user.id);
  if (hit && Date.now() - hit.at < 20_000) return hit.access;

  const founderAdmin = isAdmin({ email: user.email, emailVerified: true });

  try {
    const customer = await autumn.customers.getOrCreate({
      customerId: user.id,
      name: user.name ?? undefined,
      email: user.email ?? undefined,
      expand: ["subscriptions.plan"],
    });
    const flags = customer.flags ?? {};
    const plans = (customer.subscriptions ?? []).map((s) => ({
      planId: s.planId,
      status: String(s.status),
      canceling: s.canceledAt != null,
      periodEnd: s.currentPeriodEnd ?? null,
      monthly: s.plan?.price?.amount ?? 0,
    }));
    const activePlanIds = new Set(plans.filter((p) => p.status === "active").map((p) => p.planId));
    const paidOnlyFlags = VISIBLE_TOOL_SLUGS.filter((s) => !isFreePreviewTool(s) && featureIdFor(s) in flags);
    if (paidOnlyFlags.length) activePlanIds.add(planIdFor(BUNDLE_SLUG));
    let tools = withFreePreview(paidToolsFromFlags(flags, activePlanIds));
    const bal = customer.balances?.[GENERATIONS];
    let generations = bal
      ? { remaining: Math.max(0, Number(bal.remaining ?? 0)), granted: Number(bal.granted ?? 0) }
      : null;

    if (founderAdmin && tools.length < TOOL_SLUGS.length) {
      tools = [...TOOL_SLUGS];
      if (!plans.some((p) => isPaidPlanId(p.planId))) {
        plans.unshift({
          planId: planIdFor(BUNDLE_SLUG),
          status: "active",
          canceling: false,
          periodEnd: null,
          monthly: 0,
        });
      }
      if (!generations || generations.remaining < 100) {
        generations = { remaining: 500, granted: 500 };
      }
    }

    const access: Access = { tools, plans, generations };
    cache.set(user.id, { at: Date.now(), access });
    return access;
  } catch (err) {
    console.warn("[autumn] getAccess fallback:", err instanceof Error ? err.message : err);
    const fallbackAccess: Access = founderAdmin
      ? {
          tools: [...TOOL_SLUGS],
          plans: [
            {
              planId: planIdFor(BUNDLE_SLUG),
              status: "active",
              canceling: false,
              periodEnd: null,
              monthly: 0,
            },
          ],
          generations: { remaining: 500, granted: 500 },
        }
      : { tools: [...FREE_PREVIEW_SLUGS], plans: [], generations: null };
    cache.set(user.id, { at: Date.now(), access: fallbackAccess });
    return fallbackAccess;
  }
}

/** Throws FORBIDDEN unless the user owns the tool and has a generation left. */
export async function requireTool(user: { id: string; name?: string | null; email?: string | null }, slug: string) {
  if (isHiddenEngine(slug) && !isAdmin({ email: user.email, emailVerified: true })) {
    throw new ORPCError("FORBIDDEN", { message: "This tool isn't available yet." });
  }
  const access = await getAccess(user);
  const preview = isFreePreviewTool(slug);
  if (!preview && !access.tools.includes(slug)) {
    throw new ORPCError("FORBIDDEN", { message: "Buy the $49 Launch Pass to unlock this tool." });
  }
  if (isAdmin({ email: user.email, emailVerified: true })) {
    return;
  }
  if (preview && !access.plans.some((p) => p.status === "active" && isPaidPlanId(p.planId))) {
    return;
  }
  try {
    const { allowed } = await autumn.check({ customerId: user.id, featureId: GENERATIONS });
    if (!allowed) {
      throw new ORPCError("FORBIDDEN", { message: "You've used this month's AI generations." });
    }
  } catch (e) {
    if (e instanceof ORPCError) throw e;
    if (access.generations && access.generations.remaining <= 0) {
      throw new ORPCError("FORBIDDEN", { message: "You've used this month's AI generations." });
    }
  }
}

export async function trackGeneration(userId: string, value = 1) {
  try {
    await autumn.track({ customerId: userId, featureId: GENERATIONS, value });
    invalidateAccess(userId);
  } catch (e) {
    console.error("[autumn] track failed", e);
  }
}

export { HIDDEN_ENGINE_SLUGS };
