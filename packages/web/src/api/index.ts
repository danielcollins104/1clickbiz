import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { products } from "./routes/products";
import { billing } from "./routes/billing";
import { businesses } from "./routes/businesses";
import { crm, sites } from "./routes/sites";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "./database";
import { user, session } from "./database/schema";
import { auth } from "./auth";
import { launch } from "./routes/launch";
import { admin } from "./routes/admin";
import { autumnWebhook } from "./webhooks/autumn";
import { advisorHandler } from "./agent/advisor";
import {
  generateChatMessage,
  generateWithSearchGrounding,
  generateWithMapsGrounding,
} from "./services/gemini";
import { genImage } from "./agent/generators";
import { signedUrl } from "./lib/s3";
import type { Intake } from "./database/schema";
import {
  emailFromVerifiedIdentity,
  verifyFirebaseIdToken,
} from "./lib/firebase-token";

export const router = {
  admin,
  launch,
  products,
  billing,
  businesses,
  sites,
  crm,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);

async function requireUserSession(headers: Headers) {
  return auth.api.getSession({ headers });
}

// Google Auth session synchronizer (bridges Google / Firebase Auth directly to backend session)
app.post("/api/auth/google-sync", async (c) => {
  try {
    const body = await c.req.json().catch(() => null);
    const idToken = typeof body?.idToken === "string" ? body.idToken.trim() : "";
    if (!idToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    let identity;
    try {
      identity = await verifyFirebaseIdToken(idToken);
    } catch {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const email = emailFromVerifiedIdentity(identity);
    if (!email) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const name = (identity.name || "").trim() || email.split("@")[0] || "Founder";
    const image = identity.picture || null;
    const uid = identity.uid;

    // Check if user exists in SQLite DB
    const existingUsers = await db.select().from(user).where(eq(user.email, email)).limit(1);
    let targetUser = existingUsers[0];

    if (!targetUser) {
      const newUserId = uid || crypto.randomBytes(16).toString("hex");
      const [created] = await db.insert(user).values({
        id: newUserId,
        name,
        email,
        emailVerified: identity.emailVerified,
        image,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning();
      targetUser = created;
    } else {
      await db.update(user).set({
        name: targetUser.name || name,
        image: targetUser.image || image,
        emailVerified: identity.emailVerified || targetUser.emailVerified,
        updatedAt: new Date(),
      }).where(eq(user.id, targetUser.id));
    }

    // Generate fresh session token
    const token = crypto.randomBytes(24).toString("hex");
    const sessionId = `sess_${Date.now()}_${crypto.randomBytes(6).toString("hex")}`;
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await db.insert(session).values({
      id: sessionId,
      userId: targetUser.id,
      token,
      expiresAt,
      ipAddress: c.req.header("x-forwarded-for") || null,
      userAgent: c.req.header("user-agent") || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    c.header("set-auth-token", token);
    return c.json({
      success: true,
      token,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        image: targetUser.image,
      },
    });
  } catch (err) {
    console.error("[google-sync-error]", err);
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to sync Google user session" },
      500
    );
  }
});

app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.post("/api/webhooks/autumn", (c) => autumnWebhook(c.req.raw));
app.post("/api/agent/messages", (c) => advisorHandler(c.req.raw));

// Gemini Multi-turn Chatbot endpoint
app.post("/api/gemini/chat", async (c) => {
  const session = await requireUserSession(c.req.raw.headers);
  if (!session) return c.json({ error: "Unauthorized" }, 401);
  try {
    const body = await c.req.json();
    const result = await generateChatMessage({
      messages: body.messages || [],
      role: body.role,
      systemInstruction: body.systemInstruction,
      grounding: body.grounding,
      location: body.location,
    });
    return c.json(result);
  } catch (err) {
    console.error("[gemini-chat-error]", err);
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to generate chat response" },
      500
    );
  }
});

// Gemini Google Search Grounding endpoint
app.post("/api/gemini/search-grounding", async (c) => {
  const session = await requireUserSession(c.req.raw.headers);
  if (!session) return c.json({ error: "Unauthorized" }, 401);
  try {
    const body = await c.req.json();
    const result = await generateWithSearchGrounding(
      body.prompt || "",
      body.systemInstruction
    );
    return c.json(result);
  } catch (err) {
    console.error("[gemini-search-error]", err);
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to run search grounding" },
      500
    );
  }
});

// Adjust one chosen logo with a text prompt, using the existing image model when hosted.
app.post("/api/logo/tweak", async (c) => {
  try {
    if (!process.env.AI_GATEWAY_API_KEY || !process.env.S3_BUCKET) {
      return c.json({ error: "Hosted logo image generation is not configured." }, 503);
    }
    const body = await c.req.json();
    const businessName = String(body.businessName || "Brand");
    const adjustment = String(body.adjustment || "").trim();
    if (!adjustment) return c.json({ error: "Describe the change to make." }, 400);
    const promptUsed = String(body.promptUsed || body.styleLabel || "brand logo");
    const palette = body.palette || {};
    const slug = businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
    const img = await genImage(
      [
        `Revise this existing logo for "${businessName}".`,
        `Keep the same brand identity.`,
        `Original direction: ${promptUsed}.`,
        `Requested change: ${adjustment}.`,
        `Style: ${body.styleLabel || "logo"}.`,
        `Colors: ${palette.primary || ""}, ${palette.secondary || ""}, ${palette.accent || ""}.`,
        "Square brand mark, clean background.",
      ].join(" "),
      {
        businessId: 0,
        slug,
        name: businessName,
        intake: {} as Intake,
        assets: {},
      },
      "logo-tweak",
    );
    const imageUrl = await signedUrl(img.key);
    return c.json({ key: img.key, imageUrl });
  } catch (err) {
    console.error("[logo-tweak-error]", err);
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to adjust that logo" },
      500,
    );
  }
});

// Variations of one chosen logo. Hosted image-model versions need gateway + S3.
app.post("/api/logo/variations", async (c) => {
  try {
    if (!process.env.AI_GATEWAY_API_KEY || !process.env.S3_BUCKET) {
      return c.json({ error: "Hosted logo variations are not configured." }, 503);
    }
    const body = await c.req.json();
    const businessName = String(body.businessName || "Brand");
    const promptUsed = String(body.promptUsed || body.styleLabel || "brand logo");
    const palette = body.palette || {};
    const slug = businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand";
    const recipes = [
      "the original chosen logo",
      "the same logo with bolder lines",
      "the same logo with inverted colors",
      "the same logo as a compact lockup",
      "the same logo on a dark background",
      "the same logo with the accent color leading",
    ];
    const variations = [];
    for (const [idx, recipe] of recipes.entries()) {
      const img = await genImage(
        [
          `Create a variation of this exact existing logo for "${businessName}".`,
          `Keep the same mark, name, and brand identity.`,
          `Original direction: ${promptUsed}.`,
          `Make ${recipe}.`,
          `Colors: ${palette.primary || ""}, ${palette.secondary || ""}, ${palette.accent || ""}.`,
          "Square brand mark.",
        ].join(" "),
        {
          businessId: 0,
          slug,
          name: businessName,
          intake: {} as Intake,
          assets: {},
        },
        `logo-variation-${idx}`,
      );
      variations.push({
        variationId: `hosted-${idx}`,
        imageUrl: await signedUrl(img.key),
        key: img.key,
      });
    }
    return c.json({ variations });
  } catch (err) {
    console.error("[logo-variations-error]", err);
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to make logo variations" },
      500,
    );
  }
});

// Gemini Google Maps Grounding endpoint
app.post("/api/gemini/maps-grounding", async (c) => {
  const session = await requireUserSession(c.req.raw.headers);
  if (!session) return c.json({ error: "Unauthorized" }, 401);
  try {
    const body = await c.req.json();
    const result = await generateWithMapsGrounding(body.prompt || "", body.location);
    return c.json(result);
  } catch (err) {
    console.error("[gemini-maps-error]", err);
    return c.json(
      { error: err instanceof Error ? err.message : "Failed to run maps grounding" },
      500
    );
  }
});

export default app;
