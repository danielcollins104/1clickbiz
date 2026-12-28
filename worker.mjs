// Cloudflare Worker for 1clickbiz.app — API routes + SPA assets.
// /api/* must never fall through to the SPA shell. Billing is verified with Autumn.

const FREE_PREVIEW_SLUGS = [
  "idea-wizard",
  "name-generator",
  "business-plan",
  "brand-generator",
  "color-font-system",
  "logo-generation",
  "website-generator",
];

const TOOL_SLUGS = [
  "idea-wizard",
  "ai-advisor",
  "logo-generation",
  "funding-finder",
  "business-plan",
  "ad-generator",
  "name-generator",
  "brand-generator",
  "color-font-system",
  "website-generator",
  "social-generator",
  "launch-checklist",
  "cold-outreach",
];

const HIDDEN_ENGINE_SLUGS = ["customer-crm", "competitor-radar", "seo-engine"];

const PAID_PLAN_IDS = new Set([
  "launch_pass",
  "keep_it_live_monthly",
  "keep_it_live_annual",
  "phase_1_launch",
]);

const KNOWN_PLAN_IDS = new Set([
  ...PAID_PLAN_IDS,
  "tool_launch_checklist",
  "tool_name_generator",
  "tool_color_font_system",
  "tool_idea_wizard",
  "tool_social_generator",
  "tool_logo_generation",
  "tool_funding_finder",
  "tool_customer_crm",
  "tool_business_plan",
  "tool_brand_generator",
  "tool_ad_generator",
  "tool_ai_advisor",
  "tool_website_generator",
  "tool_cold_outreach",
  "tool_competitor_radar",
  "tool_seo_engine",
]);

const LOCKED_ACCESS = {
  tools: [],
  plans: [],
  generations: null,
};

function featureIdFor(slug) {
  return slug.replace(/-/g, "_");
}

function planIdForSlug(slug, interval) {
  if (slug === "launch-pass" || slug === "launch_pass" || slug === "phase-1-launch" || slug === "phase_1_launch") {
    return "launch_pass";
  }
  if (slug === "keep-it-live-annual" || slug === "keep_it_live_annual") return "keep_it_live_annual";
  if (slug === "keep-it-live" || slug === "keep_it_live_monthly") {
    return interval === "year" ? "keep_it_live_annual" : "keep_it_live_monthly";
  }
  return null;
}

function getSecretKey(env) {
  return env && typeof env.AUTUMN_SECRET_KEY === "string" ? env.AUTUMN_SECRET_KEY.trim() : "";
}

function getApiOrigin(env) {
  return env && typeof env.API_ORIGIN === "string" ? env.API_ORIGIN.trim().replace(/\/$/, "") : "";
}

function sanitizeCustomerId(value) {
  if (typeof value !== "string") return "";
  return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

async function autumnPost(secretKey, path, payload) {
  const res = await fetch("https://api.useautumn.com" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-api-version": "2.3.0",
      Authorization: "Bearer " + secretKey,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function readPlanId(plan) {
  return plan?.planId || plan?.plan_id || "";
}

function readPlanStatus(plan) {
  return String(plan?.status || "");
}

function accessFromCustomer(customer) {
  const flags = customer?.flags && typeof customer.flags === "object" ? customer.flags : {};
  const subscriptions = Array.isArray(customer?.subscriptions) ? customer.subscriptions : [];
  const plans = subscriptions.map((s) => ({
    planId: readPlanId(s),
    status: readPlanStatus(s),
    canceling: s?.canceledAt != null || s?.canceled_at != null,
    currentPeriodEnd: s?.currentPeriodEnd ?? s?.current_period_end ?? null,
    periodEnd: s?.currentPeriodEnd ?? s?.current_period_end ?? null,
    monthly: s?.plan?.price?.amount ?? 0,
  }));
  const activePlanIds = new Set(
    plans.filter((p) => p.status === "active" && p.planId).map((p) => p.planId)
  );
  const paidActive = [...activePlanIds].some((id) => PAID_PLAN_IDS.has(id));
  const paidTools = paidActive
    ? [...TOOL_SLUGS]
    : TOOL_SLUGS.filter((slug) => featureIdFor(slug) in flags);
  const tools = [...new Set([...FREE_PREVIEW_SLUGS, ...paidTools])].filter(
    (slug) => !HIDDEN_ENGINE_SLUGS.includes(slug),
  );
  const balances = customer?.balances && typeof customer.balances === "object" ? customer.balances : {};
  const gen = balances.generations;
  const generations = gen
    ? {
        remaining: Math.max(0, Number(gen.remaining ?? 0)),
        granted: Number(gen.granted ?? 0),
        used: Math.max(0, Number(gen.granted ?? 0) - Number(gen.remaining ?? 0)),
      }
    : null;
  return { tools, plans, generations };
}

async function readCustomerAccess(secretKey, customerId) {
  const result = await autumnPost(secretKey, "/v1/customers.get", {
    customer_id: customerId,
    expand: ["subscriptions.plan"],
  });
  if (!result.ok) {
    return { ok: false, status: result.status, access: LOCKED_ACCESS };
  }
  return { ok: true, status: 200, access: accessFromCustomer(result.data) };
}

async function parseBody(request) {
  const body = await request.json().catch(() => ({}));
  return body && typeof body === "object" ? body.json || body : {};
}

async function proxyToApiOrigin(request, env) {
  const origin = getApiOrigin(env);
  if (!origin) {
    return jsonResponse(
      {
        error:
          "This API route is not available on the static host. Deploy the Worker with API_ORIGIN pointing at the full backend, or host the Hono API on this domain.",
      },
      503
    );
  }
  const url = new URL(request.url);
  const target = origin + url.pathname + url.search;
  const headers = new Headers(request.headers);
  headers.delete("host");
  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }
  return fetch(target, init);
}

async function handleCheckout(request, env, url) {
  const secretKey = getSecretKey(env);
  if (!secretKey) {
    return jsonResponse(
      {
        error: "AUTUMN_SECRET_KEY is not configured in Cloudflare Workers Variables and Secrets.",
      },
      503
    );
  }

  const input = await parseBody(request);
  const slugs =
    Array.isArray(input.slugs) && input.slugs.length > 0 ? input.slugs : ["launch-pass"];
  const interval = input.interval === "year" ? "year" : "month";
  const customerId = sanitizeCustomerId(input.customerId || input.userId || "");
  if (!customerId) {
    return jsonResponse({ error: "Sign in before starting checkout." }, 401);
  }
  const wantedPreview =
    slugs.includes("launch-pass") || slugs.includes("phase-1-launch") ? ["launch-pass"] : [...new Set(slugs)];
  if (!wantedPreview.length || wantedPreview.some((slug) => !planIdForSlug(slug, interval))) {
    return jsonResponse({ error: "Choose Launch Pass or Keep It Live to check out." }, 400);
  }
  const email = input.email || undefined;
  const name = input.name || undefined;
  const origin = url.origin || "https://1clickbiz.app";
  const successUrl = origin + "/dashboard?checkout=success";

  await autumnPost(secretKey, "/v1/customers.get_or_create", {
    customer_id: customerId,
    ...(email ? { email } : {}),
    ...(name ? { name } : {}),
  });

  const existing = await readCustomerAccess(secretKey, customerId);
  const owned = new Set(
    (existing.access.plans || [])
      .filter((p) => p.status === "active")
      .map((p) => p.planId)
  );
  const wantedSlugs =
    slugs.includes("launch-pass") || slugs.includes("phase-1-launch") ? ["launch-pass"] : [...new Set(slugs)];
  const planIds = [...new Set(wantedSlugs.map((slug) => planIdForSlug(slug, interval)).filter(Boolean))].filter(
    (id) => !owned.has(id),
  );
  if (!planIds.length && wantedSlugs.some((slug) => !planIdForSlug(slug, interval))) {
    return jsonResponse({ error: "Choose Launch Pass or Keep It Live to check out." }, 400);
  }
  if (!planIds.length) {
    return jsonResponse({
      url: null,
      alreadyOwned: true,
      json: { url: null, alreadyOwned: true },
    });
  }

  let attachRes;
  if (planIds.length === 1) {
    attachRes = await autumnPost(secretKey, "/v1/billing.attach", {
      customer_id: customerId,
      plan_id: planIds[0],
      success_url: successUrl,
      redirect_mode: "always",
    });
  } else {
    attachRes = await autumnPost(secretKey, "/v1/billing.multi_attach", {
      customer_id: customerId,
      plans: planIds.map((id) => ({ plan_id: id })),
      success_url: successUrl,
      redirect_mode: "always",
    });
  }

  const paymentUrl =
    attachRes.data?.payment_url || attachRes.data?.url || attachRes.data?.checkout_url || null;

  if (!paymentUrl) {
    return jsonResponse(
      {
        error:
          attachRes.data?.message ||
          attachRes.data?.error ||
          "Checkout couldn't start. Payment was not verified.",
      },
      attachRes.ok ? 502 : attachRes.status || 502
    );
  }

  return jsonResponse({
    url: paymentUrl,
    alreadyOwned: false,
    json: { url: paymentUrl, alreadyOwned: false },
  });
}

async function handlePortal(request, env, url) {
  const secretKey = getSecretKey(env);
  if (!secretKey) {
    return jsonResponse({ error: "Billing portal is not configured." }, 503);
  }
  const input = await parseBody(request);
  const customerId = sanitizeCustomerId(input.customerId || "");
  if (!customerId) {
    return jsonResponse({ error: "Sign in before opening the billing portal." }, 401);
  }
  const portalRes = await autumnPost(secretKey, "/v1/billing.open_customer_portal", {
    customer_id: customerId,
    return_url: url.origin + "/account",
  });
  const portalUrl = portalRes.data?.url || null;
  if (!portalUrl) {
    return jsonResponse({ error: "Could not open the billing portal." }, 502);
  }
  return jsonResponse({ url: portalUrl, json: { url: portalUrl } });
}

async function handleAccess(request, env) {
  const secretKey = getSecretKey(env);
  if (!secretKey) {
    return jsonResponse(
      {
        error: "AUTUMN_SECRET_KEY is not configured in Cloudflare Workers Variables and Secrets.",
        ...LOCKED_ACCESS,
      },
      503
    );
  }
  const url = new URL(request.url);
  const input = request.method === "GET" ? {} : await parseBody(request);
  const customerId = sanitizeCustomerId(
    input.customerId || input.userId || url.searchParams.get("customerId") || ""
  );
  if (!customerId) {
    return jsonResponse(LOCKED_ACCESS);
  }
  const result = await readCustomerAccess(secretKey, customerId);
  if (!result.ok) {
    return jsonResponse(LOCKED_ACCESS);
  }
  return jsonResponse(result.access);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      if (request.method === "GET" && url.pathname === "/api/health") {
        return jsonResponse({
          ok: true,
          billingConfigured: Boolean(getSecretKey(env)),
          apiOriginConfigured: Boolean(getApiOrigin(env)),
        });
      }

      if (
        request.method === "POST" &&
        (url.pathname === "/api/checkout" || url.pathname === "/api/rpc/billing/checkout")
      ) {
        try {
          return await handleCheckout(request, env, url);
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : "Failed to start Stripe checkout" },
            500
          );
        }
      }

      if (
        request.method === "POST" &&
        (url.pathname === "/api/portal" || url.pathname === "/api/rpc/billing/portal")
      ) {
        try {
          return await handlePortal(request, env, url);
        } catch {
          return jsonResponse({ error: "Could not open the billing portal." }, 500);
        }
      }

      if (
        (request.method === "GET" || request.method === "POST") &&
        (url.pathname === "/api/access" ||
          url.pathname === "/api/billing/access" ||
          url.pathname === "/api/rpc/billing/access" ||
          url.pathname === "/api/rpc/billing/refresh")
      ) {
        try {
          return await handleAccess(request, env);
        } catch (err) {
          return jsonResponse(
            {
              error: err instanceof Error ? err.message : "Could not verify subscription access",
              ...LOCKED_ACCESS,
            },
            500
          );
        }
      }

      try {
        return await proxyToApiOrigin(request, env);
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : "API proxy failed" },
          502
        );
      }
    }

    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not Found", { status: 404 });
  },
};
