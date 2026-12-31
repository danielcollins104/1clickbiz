import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient, type Client } from "@libsql/client";

const tmpDir = mkdtempSync(join(tmpdir(), "1clickbiz-site-upgrade-"));
const dbPath = join(tmpDir, "site-upgrade.db");

process.env.DATABASE_URL = `file:${dbPath}`;
process.env.NODE_ENV = "test";
process.env.BETTER_AUTH_SECRET = "test_better_auth_secret_32_chars_min";

const DEMO_SITE_SLUG = "mouth-off";
const DEMO_USER_ID = "demo-1click-launch-studio";

const CLIPPED_AUDIENCE = "For Founders and small business owners…";
const CUSTOMER_SLUG = "customer-ellipsis-site";
const CUSTOMER_USER_ID = "customer-owner-1";

type SitePayload = {
  json?: {
    site?: {
      hero?: { eyebrow?: string };
      services?: { features?: string[] }[];
    };
  };
};

function clippedSite(label: string) {
  return {
    vibe: "neo-brutalist",
    seo: { title: label, description: label },
    announcement: label,
    hero: {
      eyebrow: `Austin, Texas, USA · ${CLIPPED_AUDIENCE}`,
      headline: label,
      subheadline: label,
      cta: "See a starting quote",
      stats: [{ value: "Austin, Texas, USA", label: "Service area" }],
    },
    interactiveApp: { type: "quote-calculator", title: label },
    bentoFeatures: [{ badge: "01", title: label, description: label, highlight: label }],
    about: { title: "About", body: label },
    services: [
      {
        title: "Discovery Sprint",
        description: label,
        price: "$450",
        features: ["Listed price: $450", CLIPPED_AUDIENCE],
      },
    ],
    steps: [],
    benefits: [label],
    testimonials: [],
    faq: [],
    contact: { title: "Contact", body: label, button: "Send" },
  };
}

describe("stored site upgrade on read", () => {
  let app: { fetch: (request: Request) => Response | Promise<Response> };
  let client: Client;

  beforeAll(async () => {
    app = (await import("./index")).default;
    client = createClient({ url: `file:${dbPath}` });
  });

  afterAll(() => {
    client.close();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  async function getSite(slug: string) {
    const res = await app.fetch(
      new Request("http://localhost/api/rpc/sites/get", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: { slug } }),
      }),
    );
    expect(res.status).toBe(200);
    return (await res.json()) as SitePayload;
  }

  async function readStoredSite(slug: string) {
    const row = await client.execute({
      sql: `SELECT a.content AS content, a.version AS version
            FROM assets a
            JOIN businesses b ON b.id = a.business_id
            WHERE b.slug = ? AND a.tool = 'website-generator'`,
      args: [slug],
    });
    const content = row.rows[0]?.content;
    return {
      version: Number(row.rows[0]?.version ?? 0),
      site: typeof content === "string" ? JSON.parse(content) : content,
    };
  }

  test("demo identity requires the system owner, not the slug alone", async () => {
    const { isSystemOwnedDemoSite } = await import("./database/seed-demo-site");
    expect(isSystemOwnedDemoSite({ slug: DEMO_SITE_SLUG, userId: DEMO_USER_ID })).toBe(true);
    expect(isSystemOwnedDemoSite({ slug: DEMO_SITE_SLUG, userId: CUSTOMER_USER_ID })).toBe(false);
    expect(isSystemOwnedDemoSite({ slug: CUSTOMER_SLUG, userId: DEMO_USER_ID })).toBe(false);
  });

  test("a customer site containing an ellipsis is left untouched on read", async () => {
    const stored = clippedSite("Customer headline stays put");
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    await client.execute({
      sql: "INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)",
      args: [CUSTOMER_USER_ID, "Customer Owner", "customer-owner@example.com", nowMs, nowMs],
    });
    await client.execute({
      sql: "INSERT INTO businesses (user_id, slug, name, intake, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      args: [
        CUSTOMER_USER_ID,
        CUSTOMER_SLUG,
        "Customer Studio",
        JSON.stringify({
          idea: "A customer business",
          skills: "Design",
          interests: "Local services",
          budget: "$500",
          hours: "20",
          location: "Austin, Texas, USA",
          customer: "Founders and small business owners launching a new venture",
          tone: "Bold",
        }),
        nowSec,
        nowSec,
      ],
    });
    const biz = await client.execute({
      sql: "SELECT id FROM businesses WHERE slug = ?",
      args: [CUSTOMER_SLUG],
    });
    await client.execute({
      sql: "INSERT INTO assets (business_id, tool, status, content, version, updated_at) VALUES (?, 'website-generator', 'done', ?, 3, ?)",
      args: [Number(biz.rows[0]?.id), JSON.stringify(stored), nowSec],
    });

    const payload = await getSite(CUSTOMER_SLUG);
    const after = await readStoredSite(CUSTOMER_SLUG);

    expect(payload.json?.site?.hero?.eyebrow).toBe(`Austin, Texas, USA · ${CLIPPED_AUDIENCE}`);
    expect(payload.json?.site?.services?.[0]?.features).toContain(CLIPPED_AUDIENCE);
    expect(after.site.hero.eyebrow).toBe(`Austin, Texas, USA · ${CLIPPED_AUDIENCE}`);
    expect(after.site.services[0].features).toContain(CLIPPED_AUDIENCE);
    expect(after.version).toBe(3);
  });

  test("the seeded demo site with an ellipsis is upgraded on read", async () => {
    await getSite(DEMO_SITE_SLUG);
    const before = await readStoredSite(DEMO_SITE_SLUG);
    const clipped = {
      ...before.site,
      hero: {
        ...before.site.hero,
        eyebrow: `Austin, Texas, USA · ${CLIPPED_AUDIENCE}`,
      },
      services: (before.site.services ?? []).map((service: { features?: string[] }) => ({
        ...service,
        features: [...(service.features ?? []).slice(0, 1), CLIPPED_AUDIENCE],
      })),
    };
    await client.execute({
      sql: `UPDATE assets
            SET content = ?, version = version + 1
            WHERE tool = 'website-generator'
              AND business_id = (SELECT id FROM businesses WHERE slug = ? AND user_id = ?)`,
      args: [JSON.stringify(clipped), DEMO_SITE_SLUG, DEMO_USER_ID],
    });

    const payload = await getSite(DEMO_SITE_SLUG);
    const after = await readStoredSite(DEMO_SITE_SLUG);
    const eyebrow = payload.json?.site?.hero?.eyebrow ?? "";
    const features = (payload.json?.site?.services ?? []).flatMap((service) => service.features ?? []);

    expect(eyebrow).toContain("Founders and small business owners launching a new venture");
    expect(eyebrow.includes("…")).toBe(false);
    expect(features.some((feature) => feature.includes("…"))).toBe(false);
    expect(JSON.stringify(after.site).includes("…")).toBe(false);
  });
});
