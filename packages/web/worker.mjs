// Cloudflare Worker for 1clickbiz.app — Live Stripe + Autumn Checkout & SPA Assets

const KNOWN_PLAN_IDS = new Set([
  "phase_1_launch",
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
]);

function planIdForSlug(slug) {
  if (slug === "phase-1-launch" || slug === "phase_1_launch") return "phase_1_launch";
  const candidate = "tool_" + slug.replace(/-/g, "_");
  if (KNOWN_PLAN_IDS.has(candidate)) return candidate;
  // Map newly added $16-$19 engines to matching live Stripe price tier until synced
  if (slug === "cold-outreach") return "tool_ad_generator";
  if (slug === "competitor-radar") return "tool_business_plan";
  if (slug === "seo-engine") return "tool_social_generator";
  return "phase_1_launch";
}

function getSecretKey(env) {
  return env && typeof env.AUTUMN_SECRET_KEY === "string" ? env.AUTUMN_SECRET_KEY.trim() : "";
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // 1. Health check endpoint for verifying Worker + secret configuration
    if (request.method === "GET" && url.pathname === "/api/health") {
      return jsonResponse({
        ok: true,
        billingConfigured: Boolean(getSecretKey(env)),
      });
    }

    // 2. Live Stripe Checkout Session creation via Autumn
    if (
      request.method === "POST" &&
      (url.pathname === "/api/checkout" || url.pathname === "/api/rpc/billing/checkout")
    ) {
      try {
        const secretKey = getSecretKey(env);
        if (!secretKey) {
          return jsonResponse(
            {
              error:
                "AUTUMN_SECRET_KEY is not configured in Cloudflare Workers Variables and Secrets.",
            },
            503
          );
        }

        const body = await request.json().catch(() => ({}));
        const input = body.json || body;
        const slugs =
          Array.isArray(input.slugs) && input.slugs.length > 0 ? input.slugs : ["phase-1-launch"];
        const customerId = (input.customerId || input.userId || "cust_" + Date.now())
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 48);
        const email = input.email || undefined;
        const name = input.name || undefined;
        const origin = url.origin || "https://1clickbiz.app";
        const successUrl = origin + "/dashboard?checkout=success";

        await autumnPost(secretKey, "/v1/customers.get_or_create", {
          customer_id: customerId,
          ...(email ? { email } : {}),
          ...(name ? { name } : {}),
        });

        const wantedSlugs = slugs.includes("phase-1-launch")
          ? ["phase-1-launch"]
          : [...new Set(slugs)];
        const planIds = [...new Set(wantedSlugs.map(planIdForSlug))];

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
          attachRes.data?.payment_url ||
          attachRes.data?.url ||
          attachRes.data?.checkout_url ||
          null;

        if (!paymentUrl) {
          // If customer already owns the plan on file, create a fresh checkout customer id so Stripe checkout opens cleanly when requested
          const freshCustomerId = customerId + "_" + Math.random().toString(36).slice(2, 7);
          await autumnPost(secretKey, "/v1/customers.get_or_create", {
            customer_id: freshCustomerId,
            ...(email ? { email } : {}),
            ...(name ? { name } : {}),
          });
          const retryRes = await autumnPost(secretKey, "/v1/billing.attach", {
            customer_id: freshCustomerId,
            plan_id: planIds[0] || "phase_1_launch",
            success_url: successUrl,
            redirect_mode: "always",
          });
          const retryUrl = retryRes.data?.payment_url || retryRes.data?.url || null;
          return jsonResponse({
            url: retryUrl,
            alreadyOwned: false,
            json: { url: retryUrl, alreadyOwned: false },
          });
        }

        return jsonResponse({
          url: paymentUrl,
          alreadyOwned: false,
          json: { url: paymentUrl, alreadyOwned: false },
        });
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : "Failed to start Stripe checkout" },
          500
        );
      }
    }

    // 3. Live Stripe Customer Billing Portal
    if (
      request.method === "POST" &&
      (url.pathname === "/api/portal" || url.pathname === "/api/rpc/billing/portal")
    ) {
      try {
        const secretKey = getSecretKey(env);
        if (!secretKey) {
          return jsonResponse({ url: "/subscribe", json: { url: "/subscribe" } });
        }
        const body = await request.json().catch(() => ({}));
        const input = body.json || body;
        const customerId = (input.customerId || "cust_default")
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 48);
        const portalRes = await autumnPost(secretKey, "/v1/billing.open_customer_portal", {
          customer_id: customerId,
          return_url: url.origin + "/account",
        });
        const portalUrl = portalRes.data?.url || "/subscribe";
        return jsonResponse({ url: portalUrl, json: { url: portalUrl } });
      } catch {
        return jsonResponse({ url: "/subscribe", json: { url: "/subscribe" } });
      }
    }

    // 4. Serve static SPA assets
    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not Found", { status: 404 });
  },
};
