import { and, eq } from "drizzle-orm";
import { db } from "./__client";
import { assets, businesses, user } from "./schema";
import {
  collectWebsiteContext,
  generateCreativeWebsite,
  siteNeedsUpgrade,
  type CreativeSiteData,
} from "../../web/lib/ai-website-engine";

export const DEMO_SITE_SLUG = "mouth-off";
export const DEMO_USER_ID = "demo-1click-launch-studio";
export const DEMO_SITE_SLUGS = [DEMO_SITE_SLUG] as const;
const DEMO_EMAIL = "demo@1clickbiz.local";

/** System-owned demos only. A matching slug is not enough on its own. */
export function isSystemOwnedDemoSite(site: { slug: string; userId: string }): boolean {
  return site.userId === DEMO_USER_ID && (DEMO_SITE_SLUGS as readonly string[]).includes(site.slug);
}

export function isDemoSiteSlug(slug: string): boolean {
  return (DEMO_SITE_SLUGS as readonly string[]).includes(slug);
}

const DEMO_INTAKE = {
  idea: "AI-powered business launch & automation studio helping local founders go live in one day",
  skills: "Product strategy, automation, digital marketing, customer operations",
  interests: "Entrepreneurship, AI tools, small business growth",
  budget: "$500–$2,000",
  hours: "20–40",
  location: "Austin, Texas, USA",
  customer: "Founders and small business owners launching a new venture",
  tone: "Bold",
};

const DEMO_COLORS = {
  colors: [
    { role: "Primary", name: "Ink Black", hex: "#131313", usage: "Headlines, borders, primary CTAs", onColor: "#FFFFFF" },
    { role: "Secondary", name: "Sun Yellow", hex: "#FDE047", usage: "Highlights, badges, hero accents", onColor: "#131313" },
    { role: "Accent", name: "Mint Fresh", hex: "#6EE7B7", usage: "Success states, conversion callouts", onColor: "#131313" },
    { role: "Background", name: "Warm Paper", hex: "#FAF7F0", usage: "Page canvas and cards", onColor: "#131313" },
    { role: "Text", name: "Deep Charcoal", hex: "#1F1F1F", usage: "Body copy and UI labels", onColor: "#FFFFFF" },
  ],
  headingFont: "Space Grotesk",
  bodyFont: "Plus Jakarta Sans",
};

function demoAssets(site: Record<string, unknown>) {
  return {
    "idea-wizard": {
      chosen: 0,
      interests: DEMO_INTAKE.interests,
      possibilities: DEMO_INTAKE.idea,
      ideas: [
        {
          title: "1 Click Launch Studio",
          summary: DEMO_INTAKE.idea,
          targetCustomer: DEMO_INTAKE.customer,
        },
      ],
    },
    "name-generator": {
      chosen: 0,
      names: [{ name: "1 Click Launch Studio", tagline: "Go live in one day", why: "Working demo name", domain: "mouth-off.com" }],
    },
    "business-plan": {
      executiveSummary: `${DEMO_INTAKE.idea}.`,
      problem: "Founders wait weeks for a site, brand, and a way to collect leads.",
      solution: DEMO_INTAKE.idea,
      targetMarket: DEMO_INTAKE.customer,
      advantage: "A live site, interactive estimate, and lead form in one hosted page.",
      pricing: [
        { item: "Discovery Sprint", price: "$450" },
        { item: "Monthly Partnership", price: "$1,200/mo" },
        { item: "Full Launch", price: "$2,400" },
      ],
    },
    "brand-generator": {
      mission: "Help local founders go live with a clear offer and a site that collects leads.",
      story: "1 Click Launch Studio started in Austin to help founders publish a real customer-facing site without a long build.",
      visualMood: "Obsidian AI Glass",
      taglines: ["1 Click Launch Studio in Austin, Texas, USA"],
      keyMessages: [DEMO_INTAKE.idea],
    },
    "color-font-system": DEMO_COLORS,
    "website-generator": site,
  } as Record<string, Record<string, unknown>>;
}

/** Insert the public homepage demo site if the slug is not already published. */
export async function ensureDemoSite() {
  const existing = await db.query.businesses.findFirst({ where: eq(businesses.slug, DEMO_SITE_SLUG) });
  if (existing && !isSystemOwnedDemoSite(existing)) return existing;
  if (existing) {
    const siteRow = await db.query.assets.findFirst({
      where: and(eq(assets.businessId, existing.id), eq(assets.tool, "website-generator")),
    });
    if (siteRow?.content && !siteNeedsUpgrade(siteRow.content as Partial<CreativeSiteData>)) return existing;
  }

  const existingUser = await db.query.user.findFirst({ where: eq(user.id, DEMO_USER_ID) });
  if (!existingUser) {
    await db.insert(user).values({
      id: DEMO_USER_ID,
      name: "1 Click Launch Studio",
      email: DEMO_EMAIL,
      emailVerified: true,
    });
  }

  const context = collectWebsiteContext({
    name: "1 Click Launch Studio",
    intake: DEMO_INTAKE,
    assets: Object.fromEntries(
      Object.entries(demoAssets({})).map(([tool, content]) => [tool, { content }]),
    ),
  });
  const site = generateCreativeWebsite({
    businessName: "1 Click Launch Studio",
    location: DEMO_INTAKE.location,
    customer: DEMO_INTAKE.customer,
    prompt: DEMO_INTAKE.idea,
    context,
    autoSelect: true,
  }) as unknown as Record<string, unknown>;

  let businessId = existing?.id;
  if (!businessId) {
    const [created] = await db
      .insert(businesses)
      .values({
        userId: DEMO_USER_ID,
        slug: DEMO_SITE_SLUG,
        name: "1 Click Launch Studio",
        intake: DEMO_INTAKE,
      })
      .returning();
    businessId = created!.id;
  }

  const contents = demoAssets(site);
  for (const [tool, content] of Object.entries(contents)) {
    const row = await db.query.assets.findFirst({
      where: and(eq(assets.businessId, businessId!), eq(assets.tool, tool)),
    });
    if (row) {
      await db.update(assets).set({ content, status: "done", version: (row.version ?? 0) + 1, updatedAt: new Date() }).where(eq(assets.id, row.id));
    } else {
      await db.insert(assets).values({
        businessId: businessId!,
        tool,
        status: "done",
        content,
        version: 1,
      });
    }
  }

  return db.query.businesses.findFirst({ where: eq(businesses.slug, DEMO_SITE_SLUG) });
}
