import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { authClient, useLocalSession } from "../lib/auth";
import { useFirebase } from "../context/FirebaseContext";
import { TOOLS } from "../lib/tools";
import { FREE_PREVIEW_SLUGS } from "../../api/catalog";
import {
  CURATED_LOGO_PALETTES,
  LOGO_STYLE_DIRECTIONS,
  buildCuttingEdgeVectorSvg,
  buildDiffusionLogoUrl,
  generateCuttingEdgeLogoSuite,
  type GeneratedLogoConcept,
} from "../lib/ai-logo-engine";
import {
  collectWebsiteContext,
  defaultPricingForContext,
  generateCreativeWebsite,
  iterateCreativeWebsite,
  type CreativeSiteData,
} from "../lib/ai-website-engine";
import type { Intake } from "../../api/database/schema";

const LOCAL_BIZ_KEY = "1cb_local_businesses";
const LOCAL_LEADS_KEY = "1cb_local_leads";

const LOCKED_ACCESS = {
  tools: [...FREE_PREVIEW_SLUGS] as string[],
  plans: [] as {
    planId: string;
    status: string;
    canceling: boolean;
    currentPeriodEnd?: number | null;
    periodEnd?: number | null;
    monthly?: number;
  }[],
  generations: null as { granted: number; remaining: number; used?: number } | null,
};

async function readJsonResponse(res: Response) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error("The billing API returned a non-JSON response.");
  }
  return res.json();
}

async function fetchVerifiedAccess(customerId: string | undefined) {
  if (!customerId) return null;
  const res = await fetch("/api/access", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customerId }),
  });
  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !contentType.includes("application/json")) return null;
  const data = await res.json();
  if (!data || !Array.isArray(data.tools) || !Array.isArray(data.plans)) return null;
  return data;
}

export interface ProvenBusinessIdea {
  title: string;
  summary: string;
  whyYou: string;
  targetCustomer: string;
  revenueModel: string;
  demand: string;
  competition: string;
  startupCost: string;
  timeToFirstSale: string;
  firstStep?: string;
  modelBadge?: string;
  score: number;
}

interface StoredLocalBusiness {
  id: number;
  name: string;
  slug: string;
  intake: Intake;
  createdAt: string;
  updatedAt: string;
  assets: Record<string, { tool: string; status: string; error: string | null; version: number; updatedAt: string; content: Record<string, any> | null }>;
}

interface StoredLocalLead {
  id: number;
  businessId: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  notes: string;
  source: string;
  createdAt: string;
}

export function buildThreeProvenIdeas(
  interestsInput: string,
  possibilitiesInput: string,
  intake?: Partial<Intake>
): ProvenBusinessIdea[] {
  const interests = (interestsInput || intake?.interests || intake?.skills || "Entrepreneurship, modern digital services, helping customers").trim();
  const possibilities = (possibilitiesInput || intake?.idea || "Low-overhead recurring business that can launch fast").trim();
  const location = intake?.location || "Your local area & online";
  const budget = intake?.budget || "$500–$2,000";

  const cleanTopic = interests
    .split(/[,;&/]+/)[0]
    ?.trim()
    .replace(/\.$/, "") || "Modern Specialist";
  const topicTitle =
    cleanTopic.length > 32
      ? cleanTopic.slice(0, 32).trim()
      : cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);

  return [
    {
      title: `${topicTitle} Subscription & Retainer Studio`,
      modelBadge: "Proven Model #1 · Recurring Retainer",
      summary: `A high-margin, recurring subscription and membership business built around ${interests.toLowerCase()} (${possibilities}). Customers pay a predictable monthly fee for ongoing delivery, priority turnarounds, and VIP support.`,
      whyYou: `Directly combines your interest in ${interests} with a proven recurring revenue model so every customer you win compounds your monthly income.`,
      targetCustomer: `Busy customers and local businesses in ${location} looking for reliable, done-for-you ${cleanTopic.toLowerCase()} without hiring full-time.`,
      revenueModel: "$149–$499/mo recurring membership tiers + $99 starter onboarding package (80%+ gross margin).",
      demand: "High",
      competition: "Low",
      startupCost: budget === "Under $500" ? "$150 – $450" : "$350 – $1,200",
      timeToFirstSale: "5 – 10 days",
      firstStep: "Launch your hosted 1-Click website and offer a Founding Member rate to your first 5 customers.",
      score: 96,
    },
    {
      title: `Turnkey ${topicTitle} Productized Package`,
      modelBadge: "Proven Model #2 · Fixed-Scope Package",
      summary: `Instead of custom quotes or hourly billing, offer a crystal-clear, fixed-price ${cleanTopic.toLowerCase()} package (${possibilities}) delivered in 48–72 hours with transparent flat pricing and instant online checkout.`,
      whyYou: `Easy to explain, zero scope creep, and tailored to your strengths in ${interests}. Customers love knowing the exact price and deliverable up front.`,
      targetCustomer: `High-intent buyers in ${location} who want fast, guaranteed results around ${cleanTopic.toLowerCase()} without slow back-and-forth quotes.`,
      revenueModel: "$199 Standard Package, $399 Pro Bundle, and $79/mo optional maintenance add-on.",
      demand: "High",
      competition: "Medium",
      startupCost: "$200 – $800",
      timeToFirstSale: "3 – 7 days",
      firstStep: "Publish your 3-tier pricing on your live website and share the link in 3 local or niche communities.",
      score: 92,
    },
    {
      title: `Boutique ${topicTitle} Concierge & Guided Hub`,
      modelBadge: "Proven Model #3 · Premium Concierge",
      summary: `A premium white-glove concierge and specialty curations brand focused on ${interests.toLowerCase()} (${possibilities}). Combines high-ticket personalized service with digital guides, kits, or curated drops.`,
      whyYou: `Positions you as the go-to specialist in ${cleanTopic.toLowerCase()} from day one, letting you earn higher profit per customer with minimal overhead.`,
      targetCustomer: `Quality-focused clients and enthusiasts in ${location} willing to pay a premium for expert curation and personal care.`,
      revenueModel: "$299–$750 flagship concierge package + $49 digital starter kit / trial experience.",
      demand: "High",
      competition: "Low",
      startupCost: "$250 – $1,000",
      timeToFirstSale: "7 – 14 days",
      firstStep: "Reach out to 15 warm contacts or local partners with your Founding Client VIP invite.",
      score: 89,
    },
  ];
}

function buildInitialLogoConcepts(name: string, idea: string): GeneratedLogoConcept[] {
  const pal = CURATED_LOGO_PALETTES[0]!;
  return LOGO_STYLE_DIRECTIONS.map((st, idx) => {
    const svgCode = buildCuttingEdgeVectorSvg({
      businessName: name,
      tagline: "EST. 2026 · OFFICIAL",
      prompt: idea,
      styleId: st.id,
      palette: pal,
      seed: 100 + idx,
    });
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;
    const diffusionUrl = buildDiffusionLogoUrl({
      businessName: name,
      prompt: idea,
      styleLabel: st.label,
      palette: pal,
      seed: 700 + idx * 113,
    });
    return {
      id: `logo-${st.id}-${idx}`,
      name: `${name} — ${st.label}`,
      styleId: st.id,
      styleLabel: st.label,
      engineBadge: "GenAI Neural Vector SVG",
      rationale: st.description,
      promptUsed: idea,
      svgCode,
      svgDataUrl,
      diffusionUrl,
      activeMode: "vector" as const,
      image: {
        key: `genai-logo-${st.id}-${idx}`,
        url: svgDataUrl,
      },
    };
  });
}

function buildDefaultAssets(name: string, slug: string, intake: Intake) {
  const now = new Date().toISOString();
  const location = intake.location || "Austin, Texas, USA";
  const customer = intake.customer || "High-intent local and online customers";
  const idea = intake.idea || `${name} — Modern AI-Powered Business`;
  const initialIdeas = buildThreeProvenIdeas(intake.interests || intake.skills || name, idea, intake);
  const pricing = defaultPricingForContext({
    businessName: name,
    idea,
    industry: intake.interests || intake.skills,
    customer,
    location,
  });
  const offerLine = idea.replace(/\.$/, "");

  const contents: Record<string, Record<string, any>> = {
    "idea-wizard": {
      chosen: 0,
      interests: intake.interests || intake.skills || "AI automation, local services, digital products",
      possibilities: intake.idea || "Recurring subscription or turnkey service I can run from home",
      ideas: initialIdeas,
    },
    "name-generator": {
      chosen: 0,
      names: [
        { name, tagline: `${name} for ${customer.split(",")[0] || "local customers"}`, why: "Uses the working business name customers will see on the site.", domain: `${slug}.com` },
        { name: `${name} Studio`, tagline: `${offerLine.slice(0, 48)}`, why: "Keeps the offer visible in the name.", domain: `${slug}studio.com` },
        { name: `${name} Co.`, tagline: `Made for ${location}`, why: "Ties the brand to the local market.", domain: `get${slug}.com` },
      ],
    },
    "business-plan": {
      executiveSummary: `${name} serves ${customer} in ${location}. ${offerLine}.`,
      problem: `${customer} in ${location} need a clearer, more reliable way to get ${offerLine.toLowerCase()}.`,
      solution: `${name} offers ${offerLine.toLowerCase()} with listed prices and a simple way to order or book.`,
      targetMarket: customer,
      advantage: `${name} is built around ${offerLine.toLowerCase()} for ${customer} in ${location}.`,
      competitors: [
        { name: "Traditional Local Providers", note: "Slow quotes, outdated websites, and unpredictable pricing." },
        { name: "Generic DIY Platforms", note: "Overwhelming for busy customers who want a done-for-you result." },
      ],
      pricing,
      marketing: [
        `Share your live /sites/${slug} landing page in local community groups and social bios`,
        "Offer a Founding Member bonus to your first 10 customers",
        "Run targeted local Meta & Google Search ads using Tool #06",
      ],
      operations: [
        "Capture all customer inquiries automatically through your hosted website CRM",
        "Deliver standardized packages using repeatable checklists",
        "Follow up with leads within 15 minutes for 3x higher conversion",
      ],
      startupCosts: [
        { item: "1-Click Website, Brand & CRM Suite", cost: 99 },
        { item: "Initial supplies & launch toolkit", cost: 250 },
        { item: "First-month local launch promotion", cost: 150 },
      ],
      projection: [
        { month: 1, revenue: 1200, costs: 500 },
        { month: 2, revenue: 2400, costs: 600 },
        { month: 3, revenue: 3800, costs: 750 },
        { month: 4, revenue: 5200, costs: 900 },
        { month: 5, revenue: 6500, costs: 1050 },
        { month: 6, revenue: 7800, costs: 1200 },
        { month: 7, revenue: 9100, costs: 1350 },
        { month: 8, revenue: 10400, costs: 1500 },
        { month: 9, revenue: 11800, costs: 1650 },
        { month: 10, revenue: 13200, costs: 1800 },
        { month: 11, revenue: 14600, costs: 1950 },
        { month: 12, revenue: 16200, costs: 2100 },
      ],
      milestones: [
        { when: "Month 1", goal: `Launch live site at /sites/${slug} and close first 5 paying customers.` },
        { when: "Month 2", goal: "Reach $2,500+/mo revenue through referral loops and targeted local outreach." },
        { when: "Month 3", goal: "Automate onboarding and scale to $5,000+/mo recurring revenue." },
      ],
      risks: [{ risk: "Slow initial awareness", mitigation: "Direct outreach to 25 warm leads and local community partnerships." }],
    },
    "brand-generator": {
      mission: `To make ${offerLine.toLowerCase()} straightforward for ${customer} in ${location}.`,
      story: `${name} started in ${location} to give ${customer} a clearer way to get ${offerLine.toLowerCase()}. The work is specific, the prices are listed, and the next step is easy to take.`,
      values: ["Clarity", "Speed", "Craftsmanship", "Reliability"],
      visualMood: "Bold Neo-Brutalist clarity with warm, approachable confidence.",
      voice: {
        traits: ["Confident", "Warm", "Direct", "Jargon-Free"],
        do: ["Lead with concrete customer outcomes", "Show transparent pricing and clear next steps"],
        dont: ["Never hide pricing behind a long sales call", "Avoid vague corporate buzzwords"],
      },
      personas: [
        {
          name: "The Busy Action-Taker",
          snapshot: `A customer in ${location} who values speed, quality, and transparent pricing.`,
          pains: ["Tired of waiting days for quotes", "Frustrated by inconsistent quality"],
          goals: ["Get a reliable solution this week", "Work with a responsive specialist"],
          whereTheyHangOut: "Instagram, local community groups, Google Search, and word-of-mouth referrals",
        },
      ],
      taglines: [
        `${name}: ${offerLine.slice(0, 52)}`,
        `${offerLine.slice(0, 42)} in ${location}`,
        `Made for ${customer.split(",")[0] || "local customers"}`,
      ],
      keyMessages: [
        `${offerLine}.`,
        `${name} serves ${customer} in ${location}.`,
      ],
    },
    "color-font-system": {
      colors: [
        { role: "Primary", name: "Ink Black", hex: "#131313", usage: "Headlines, borders, primary CTAs", onColor: "#FFFFFF" },
        { role: "Secondary", name: "Sun Yellow", hex: "#FDE047", usage: "Highlights, badges, hero accents", onColor: "#131313" },
        { role: "Accent", name: "Mint Fresh", hex: "#6EE7B7", usage: "Success states, conversion callouts", onColor: "#131313" },
        { role: "Background", name: "Warm Paper", hex: "#FAF7F0", usage: "Page canvas and cards", onColor: "#131313" },
        { role: "Text", name: "Deep Charcoal", hex: "#1F1F1F", usage: "Body copy and UI labels", onColor: "#FFFFFF" },
      ],
      headingFont: "Space Grotesk",
      bodyFont: "Plus Jakarta Sans",
      fontPairingWhy: "Geometric display headlines paired with crisp, approachable body copy.",
    },
    "logo-generation": {
      chosen: 0,
      concepts: buildInitialLogoConcepts(name, idea),
    },
    "website-generator": {},
    "ad-generator": {
      ads: [
        { platform: "Instagram / Facebook", angle: "Problem → Solution", headline: `Tired of the old way? Meet ${name}.`, primaryText: idea, cta: "Learn More", audience: customer },
        { platform: "Google Search", angle: "High Intent", headline: `${name} in ${location}`, primaryText: "Transparent pricing & fast results. Book online today.", cta: "Get Quote", audience: customer },
      ],
      images: [],
    },
    "social-generator": {
      pillars: ["Behind the Scenes", "Customer Wins", "Quick Tips"],
      posts: [
        { day: 1, platform: "Instagram", pillar: "Launch", hook: `We're officially live! Say hello to ${name}.`, caption: idea, hashtags: ["#launch", "#smallbusiness"] },
        { day: 2, platform: "LinkedIn", pillar: "Story", hook: `Why we built ${name} for ${customer}.`, caption: "Here is how we are simplifying the process from day one.", hashtags: ["#founder", "#startup"] },
      ],
    },
    "launch-checklist": {
      items: [
        { id: "llc", category: "Legal", title: "Register business entity (LLC / DBA)", description: `File in ${location}.`, done: true },
        { id: "ein", category: "Tax", title: "Get free IRS EIN online", description: "Takes 5 minutes at irs.gov.", done: true },
        { id: "bank", category: "Finance", title: "Open dedicated business checking account", description: "Keep business and personal expenses separate.", done: false },
        { id: "site", category: "Marketing", title: "Publish live website & lead form", description: `Live at /sites/${slug}`, done: true },
      ],
    },
    "funding-finder": {
      results: [
        { name: "Amber / Founder Micro-Grant", type: "Grant", amount: "$10,000", eligibility: "Early-stage small businesses", whyFit: "Non-dilutive startup capital.", nextStep: "Submit 3-question monthly application." },
        { name: "SBA Microloan Program", type: "Loan", amount: "Up to $50,000", eligibility: `Small businesses in ${location}`, whyFit: "Low-interest working capital for equipment and launch.", nextStep: "Contact local SBA intermediary lender." },
      ],
    },
    "customer-crm": {
      pipelineStages: ["New", "Contacted", "Qualified", "Won"],
      outreachTemplates: [
        { name: "Instant Lead Follow-up", subject: `Thanks for reaching out to ${name}!`, body: "Hi {{name}}, thanks for your note! When works best for a quick 10-minute chat today?" },
      ],
    },
    "ai-advisor": {
      headline: `Your 30-day launch focus for ${name}`,
      priorities: [
        "Share your live /sites/" + slug + " link with 15 warm contacts today.",
        "Follow up with every new CRM inquiry within 15 minutes.",
        "Anchor new customers on your recurring membership tier.",
      ],
    },
  };

  contents["website-generator"] = generateCreativeWebsite({
    businessName: name,
    location,
    customer,
    prompt: idea,
    autoSelect: true,
    context: collectWebsiteContext({
      name,
      intake,
      assets: Object.fromEntries(Object.entries(contents).map(([tool, content]) => [tool, { content }])),
    }),
  }) as any;

  return Object.fromEntries(
    TOOLS.map((t) => [
      t.slug,
      {
        tool: t.slug,
        status: "done",
        error: null,
        version: 1,
        updatedAt: now,
        content: contents[t.slug] ?? { headline: `${t.name} Ready` },
      },
    ])
  );
}

export function readLocalLogoContent(businessId: number) {
  const b = getLocalBusinesses().find((x) => x.id === businessId) || getLocalBusinesses()[0];
  return (b?.assets?.["logo-generation"]?.content ?? null) as Record<string, unknown> | null;
}

function getLocalBusinesses(): StoredLocalBusiness[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_BIZ_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredLocalBusiness[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        let mutated = false;
        for (const b of parsed) {
          const ideaContent = b.assets?.["idea-wizard"]?.content;
          const existingIdeas = ideaContent?.ideas as ProvenBusinessIdea[] | undefined;
          if (!existingIdeas || existingIdeas.length < 3 || typeof existingIdeas[0]?.score !== "number" || !existingIdeas[0]?.summary) {
            const upgraded = buildThreeProvenIdeas(
              ideaContent?.interests || b.intake?.interests || b.intake?.skills || b.name,
              ideaContent?.possibilities || b.intake?.idea || "",
              b.intake
            );
            if (!b.assets) b.assets = {};
            b.assets["idea-wizard"] = {
              tool: "idea-wizard",
              status: "done",
              error: null,
              version: (b.assets["idea-wizard"]?.version ?? 1) + 1,
              updatedAt: new Date().toISOString(),
              content: {
                chosen: typeof ideaContent?.chosen === "number" ? ideaContent.chosen : 0,
                interests: ideaContent?.interests || b.intake?.interests || b.intake?.skills || "AI automation, digital services, local business",
                possibilities: ideaContent?.possibilities || b.intake?.idea || "Low-overhead recurring business I can run from home",
                ideas: upgraded,
              },
            };
            mutated = true;
          }

          const siteContent = b.assets?.["website-generator"]?.content as Partial<CreativeSiteData> | undefined;
          // Keep stored customer copy on read. Full-length text arrives the next time the owner regenerates.
          if (!siteContent) {
            const context = collectWebsiteContext({
              name: b.name,
              intake: b.intake,
              assets: b.assets,
            });
            const upgradedSite = generateCreativeWebsite({
              businessName: b.name,
              location: b.intake?.location,
              customer: b.intake?.customer,
              prompt: b.intake?.idea || `${b.name} interactive web app`,
              context,
              existingSite: siteContent,
              autoSelect: true,
            });
            if (!b.assets) b.assets = {};
            b.assets["website-generator"] = {
              tool: "website-generator",
              status: "done",
              error: null,
              version: (b.assets["website-generator"]?.version ?? 1) + 1,
              updatedAt: new Date().toISOString(),
              content: upgradedSite as any,
            };
            mutated = true;
          }

          const logoContent = b.assets?.["logo-generation"]?.content as
            | { chosen?: number; concepts?: GeneratedLogoConcept[] }
            | undefined;
          const existingLogos = logoContent?.concepts;
          if (
            !existingLogos ||
            existingLogos.length < 4 ||
            existingLogos.some((c) => !c.svgDataUrl || c.image?.url?.includes("pollinations.ai"))
          ) {
            const upgradedLogos = buildInitialLogoConcepts(
              b.name,
              b.intake?.idea || `${b.name} — Modern AI-Powered Business`
            );
            if (!b.assets) b.assets = {};
            b.assets["logo-generation"] = {
              tool: "logo-generation",
              status: "done",
              error: null,
              version: (b.assets["logo-generation"]?.version ?? 1) + 1,
              updatedAt: new Date().toISOString(),
              content: {
                chosen: typeof logoContent?.chosen === "number" ? logoContent.chosen : 0,
                concepts: upgradedLogos,
              },
            };
            mutated = true;
          }
        }
        if (mutated) {
          try {
            localStorage.setItem(LOCAL_BIZ_KEY, JSON.stringify(parsed));
          } catch {
            // ignore
          }
        }
        return parsed;
      }
    }
  } catch {
    // Ignore
  }
  const defaultIntake: Intake = {
    idea: "AI-powered business launch & automation studio helping local founders go live in one day",
    skills: "Product strategy, automation, digital marketing, customer operations",
    interests: "Entrepreneurship, AI tools, small business growth",
    budget: "$500–$2,000",
    hours: "20–40",
    location: "Austin, Texas, USA",
    customer: "Founders and small business owners launching a new venture",
    tone: "Bold",
  };
  const now = new Date().toISOString();
  const initial: StoredLocalBusiness = {
    id: 1,
    name: "1 Click Launch Studio",
    slug: "mouth-off",
    intake: defaultIntake,
    createdAt: now,
    updatedAt: now,
    assets: buildDefaultAssets("1 Click Launch Studio", "mouth-off", defaultIntake),
  };
  try {
    localStorage.setItem(LOCAL_BIZ_KEY, JSON.stringify([initial]));
  } catch {
    // Ignore
  }
  return [initial];
}

function saveLocalBusinesses(list: StoredLocalBusiness[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_BIZ_KEY, JSON.stringify(list));
}

export function saveLocalWebsiteData(
  businessIdOrSlug: number | string,
  siteData: CreativeSiteData,
  newSlug?: string,
  newName?: string
) {
  const list = getLocalBusinesses();
  const b =
    typeof businessIdOrSlug === "number"
      ? list.find((x) => x.id === businessIdOrSlug) || list[0]
      : list.find((x) => x.slug === businessIdOrSlug) || list[0];
  if (!b) return null;
  if (newName && newName.trim()) {
    b.name = newName.trim();
  }
  if (newSlug && newSlug.trim()) {
    const clean = newSlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (clean.length >= 2) {
      b.slug = clean;
    }
  }
  b.assets["website-generator"] = {
    tool: "website-generator",
    status: "done",
    error: null,
    version: (b.assets["website-generator"]?.version ?? 1) + 1,
    updatedAt: new Date().toISOString(),
    content: siteData as any,
  };
  b.updatedAt = new Date().toISOString();
  saveLocalBusinesses(list);
  return b;
}

export function saveLocalIdeaWizardCards(
  businessId: number,
  ideas: ProvenBusinessIdea[],
  chosen: number,
  interests: string,
  possibilities: string
) {
  const list = getLocalBusinesses();
  const b = list.find((x) => x.id === businessId) || list[0];
  if (!b) return;
  b.assets["idea-wizard"] = {
    tool: "idea-wizard",
    status: "done",
    error: null,
    version: (b.assets["idea-wizard"]?.version ?? 1) + 1,
    updatedAt: new Date().toISOString(),
    content: {
      chosen,
      interests,
      possibilities,
      ideas,
    },
  };
  if (interests.trim()) b.intake.interests = interests.trim();
  const chosenCard = ideas[chosen] || ideas[0];
  if (chosenCard) {
    b.intake.idea = `${chosenCard.title}: ${chosenCard.summary}`;
  }
  b.updatedAt = new Date().toISOString();
  saveLocalBusinesses(list);
}

const PLAN_EDITS_KEY = (businessId: number) => `1cb_plan_edits_${businessId}`;

export function loadLocalBusinessPlan(businessId: number): Record<string, any> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PLAN_EDITS_KEY(businessId));
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, any>;
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {
    // Ignore a corrupt local plan and fall through to the business record.
  }
  const list = getLocalBusinesses();
  const b = list.find((x) => x.id === businessId) || list[0];
  const content = b?.assets?.["business-plan"]?.content;
  return content && content._userEdited ? content : null;
}

export function saveLocalBusinessPlan(businessId: number, content: Record<string, any>) {
  if (typeof window === "undefined") return;
  const payload = { ...content, _userEdited: true, _editedAt: new Date().toISOString() };
  localStorage.setItem(PLAN_EDITS_KEY(businessId), JSON.stringify(payload));
  const list = getLocalBusinesses();
  const b = list.find((x) => x.id === businessId) || list[0];
  if (!b) return;
  b.assets["business-plan"] = {
    tool: "business-plan",
    status: "done",
    error: null,
    version: (b.assets["business-plan"]?.version ?? 1) + 1,
    updatedAt: new Date().toISOString(),
    content: payload,
  };
  b.updatedAt = new Date().toISOString();
  saveLocalBusinesses(list);
}

export function saveLocalLogoConcepts(
  businessId: number,
  concepts: GeneratedLogoConcept[],
  chosen: number,
  extra?: { variations?: unknown[]; chosenVariation?: number; variationSourceId?: string },
) {
  const list = getLocalBusinesses();
  const b = list.find((x) => x.id === businessId) || list[0];
  if (!b) return;
  const prev = (b.assets["logo-generation"]?.content ?? {}) as Record<string, unknown>;
  b.assets["logo-generation"] = {
    tool: "logo-generation",
    status: "done",
    error: null,
    version: (b.assets["logo-generation"]?.version ?? 1) + 1,
    updatedAt: new Date().toISOString(),
    content: {
      chosen,
      concepts,
      variations: extra?.variations ?? prev.variations,
      chosenVariation: extra?.chosenVariation ?? prev.chosenVariation,
      variationSourceId: extra?.variationSourceId ?? prev.variationSourceId,
    },
  };
  b.updatedAt = new Date().toISOString();
  saveLocalBusinesses(list);
}

function getLocalLeads(businessId?: number): StoredLocalLead[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_LEADS_KEY);
    const all = raw ? (JSON.parse(raw) as StoredLocalLead[]) : [];
    return businessId ? all.filter((l) => l.businessId === businessId) : all;
  } catch {
    return [];
  }
}

function saveLocalLeads(all: StoredLocalLead[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_LEADS_KEY, JSON.stringify(all));
}

export function useSession() {
  const remote = authClient.useSession();
  const local = useLocalSession();
  const { user: firebaseUser, loading: firebaseLoading } = useFirebase();

  if (remote.data?.user) {
    return remote;
  }
  if (local?.user) {
    return {
      data: {
        user: local.user,
        session: { id: "local-session", userId: local.user.id },
      },
      isPending: false,
      error: null,
    };
  }
  if (firebaseUser) {
    return {
      data: {
        user: {
          id: firebaseUser.uid,
          email: firebaseUser.email || "founder@1clickbiz.run.place",
          name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Founder",
          image: firebaseUser.photoURL,
          onboarding: {},
        },
        session: { id: "firebase-session", userId: firebaseUser.uid },
      },
      isPending: false,
      error: null,
    };
  }

  return {
    data: null,
    isPending: remote.isPending && firebaseLoading,
    error: remote.error,
  };
}

/** Unlocked tools, plans and remaining generations. Only runs when signed in. */
export function useAccess() {
  const { data: session } = useSession();
  const opts = orpc.billing.access.queryOptions({ enabled: !!session, staleTime: 15_000 });
  return useQuery({
    ...opts,
    enabled: !!session,
    queryFn: async (ctx) => {
      try {
        const verified = await fetchVerifiedAccess(session?.user?.id);
        if (verified) return verified;
      } catch (err) {
        console.warn("[useAccess] worker access check failed:", err);
      }
      try {
        const res = await opts.queryFn(ctx);
        if (res && Array.isArray(res.tools) && Array.isArray(res.plans)) return res;
      } catch (err) {
        console.warn("[useAccess] remote fetch failed, keeping paid tools locked:", err);
      }
      return LOCKED_ACCESS;
    },
  });
}

export function useBusinesses() {
  const { data: session } = useSession();
  const opts = orpc.businesses.list.queryOptions({ enabled: !!session });
  return useQuery({
    ...opts,
    enabled: !!session,
    queryFn: async (ctx) => {
      try {
        const res = await opts.queryFn(ctx);
        if (Array.isArray(res) && res.length > 0) return res;
      } catch (err) {
        console.warn("[useBusinesses] remote fetch failed, using local storage:", err);
      }
      return getLocalBusinesses().map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        updatedAt: new Date(b.updatedAt),
      }));
    },
  });
}

export function useBusiness(id: number | undefined) {
  const opts = orpc.businesses.get.queryOptions({
    input: { id: id ?? 0 },
    enabled: !!id,
    refetchInterval: (q) => {
      const d = q.state.data;
      if (!d) return false;
      const busy = d.running || Object.values(d.assets).some((a) => a.status === "running");
      return busy ? 2500 : false;
    },
  });
  return useQuery({
    ...opts,
    enabled: !!id,
    queryFn: async (ctx) => {
      try {
        const res = await opts.queryFn(ctx);
        if (res && res.business) return res;
      } catch (err) {
        console.warn(`[useBusiness] remote fetch failed for ${id}, using local storage:`, err);
      }
      const list = getLocalBusinesses();
      const found = list.find((b) => b.id === id) || list[0];
      if (!found) return null;
      return {
        business: {
          id: found.id,
          name: found.name,
          slug: found.slug,
          intake: found.intake,
          createdAt: new Date(found.createdAt),
        },
        assets: found.assets as any,
        running: false,
        leadCount: getLocalLeads(found.id).length,
      };
    },
  });
}

function useInvalidateBusiness() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.businesses.key() });
    qc.invalidateQueries({ queryKey: orpc.sites.key() });
    qc.invalidateQueries({ queryKey: orpc.billing.access.key() });
  };
}

function deriveBusinessName(idea: string | undefined, nextId: number): string {
  const clean = (idea || "")
    .replace(/[—–]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return `Venture #${nextId}`;
  const stop = new Set(["with", "for", "and", "the", "a", "an", "to", "of", "in"]);
  const words = clean.split(" ").filter(Boolean);
  const picked: string[] = [];
  for (const word of words) {
    if (picked.length >= 4) break;
    if (picked.length > 0 && stop.has(word.toLowerCase())) break;
    picked.push(word);
  }
  return picked.join(" ").slice(0, 42) || `Venture #${nextId}`;
}

export function useCreateBusiness() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.create.mutationOptions({ onSuccess: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: Intake, ctx) => {
      try {
        if (baseOpts.mutationFn) {
          return await baseOpts.mutationFn(input, ctx);
        }
      } catch {
        // Fallback to local business creation on static hosting
      }
      const list = getLocalBusinesses();
      const nextId = list.reduce((max, b) => Math.max(max, b.id), 0) + 1;
      const rawName = deriveBusinessName(input.idea, nextId);
      const slug =
        rawName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 32) || `biz-${nextId}`;
      const now = new Date().toISOString();
      const created: StoredLocalBusiness = {
        id: nextId,
        name: rawName,
        slug,
        intake: input,
        createdAt: now,
        updatedAt: now,
        assets: buildDefaultAssets(rawName, slug, input),
      };
      saveLocalBusinesses([created, ...list]);
      done();
      return { id: nextId };
    },
  });
}

export function useRegenerate() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.regenerate.mutationOptions({ onSettled: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; tool: string; instruction?: string }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input as any, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses();
      const b = list.find((x) => x.id === input.id) || list[0];
      if (b) {
        if (input.tool === "idea-wizard") {
          const curContent = b.assets["idea-wizard"]?.content;
          const interests = input.instruction || curContent?.interests || b.intake.interests || b.intake.skills;
          const possibilities = curContent?.possibilities || b.intake.idea;
          const nextIdeas = buildThreeProvenIdeas(interests, possibilities, b.intake);
          saveLocalIdeaWizardCards(b.id, nextIdeas, 0, interests, possibilities);
        } else if (input.tool === "logo-generation") {
          const nextConcepts = await generateCuttingEdgeLogoSuite({
            businessName: b.name,
            tagline: "OFFICIAL BRAND",
            prompt: input.instruction || b.intake.idea,
            palette: CURATED_LOGO_PALETTES[Math.floor(Math.random() * CURATED_LOGO_PALETTES.length)]!,
            renderMode: "hybrid",
          });
          saveLocalLogoConcepts(b.id, nextConcepts, 0);
        } else if (input.tool === "website-generator") {
          const curSite = (b.assets["website-generator"]?.content ?? {}) as CreativeSiteData;
          const context = collectWebsiteContext({ name: b.name, intake: b.intake, assets: b.assets });
          const nextSite = input.instruction
            ? iterateCreativeWebsite(curSite, b.name, input.instruction, context)
            : generateCreativeWebsite({
                businessName: b.name,
                location: b.intake.location,
                customer: b.intake.customer,
                prompt: b.intake.idea,
                context,
                existingSite: curSite,
                autoSelect: true,
              });
          saveLocalWebsiteData(b.id, nextSite);
        }
      }
      done();
      return { ok: true };
    },
  });
}

export function useRebuild() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.rebuild.mutationOptions({ onSettled: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; fromTool?: string }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses();
      const idx = list.findIndex((b) => b.id === input.id);
      if (idx >= 0) {
        const b = list[idx]!;
        b.assets = buildDefaultAssets(b.name, b.slug, b.intake);
        b.updatedAt = new Date().toISOString();
        saveLocalBusinesses(list);
      }
      done();
      return { ok: true };
    },
  });
}

export function useChoose() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.choose.mutationOptions({ onSettled: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; tool: "idea-wizard" | "name-generator" | "logo-generation"; index: number }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses();
      const b = list.find((x) => x.id === input.id) || list[0];
      if (b && b.assets[input.tool]?.content) {
        b.assets[input.tool]!.content!.chosen = input.index;
        if (input.tool === "idea-wizard") {
          const pickedIdea = b.assets["idea-wizard"]!.content!.ideas?.[input.index];
          if (pickedIdea) {
            b.intake.idea = `${pickedIdea.title}: ${pickedIdea.summary}`;
          }
        } else if (input.tool === "name-generator") {
          const picked = b.assets[input.tool]!.content!.names?.[input.index]?.name;
          if (picked) b.name = picked;
        }
        saveLocalBusinesses(list);
      }
      done();
      return { ok: true };
    },
  });
}

export function useToggleTask() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.toggleTask.mutationOptions({ onSettled: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; itemId: string; done: boolean }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses();
      const b = list.find((x) => x.id === input.id);
      const items = b?.assets["launch-checklist"]?.content?.items as { id: string; done: boolean }[] | undefined;
      if (items) {
        const item = items.find((i) => i.id === input.itemId);
        if (item) item.done = input.done;
        saveLocalBusinesses(list);
      }
      done();
      return { ok: true };
    },
  });
}

export function useUpdateIntake() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.updateIntake.mutationOptions({ onSuccess: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; intake: Intake }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses();
      const b = list.find((x) => x.id === input.id);
      if (b) {
        b.intake = input.intake;
        b.updatedAt = new Date().toISOString();
        saveLocalBusinesses(list);
      }
      done();
      return { ok: true };
    },
  });
}

export function useUpdateSlug() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.updateSlug.mutationOptions({ onSuccess: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; slug: string }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const cleanSlug = input.slug.toLowerCase().trim();
      const list = getLocalBusinesses();
      const b = list.find((x) => x.id === input.id);
      if (b) {
        b.slug = cleanSlug;
        b.updatedAt = new Date().toISOString();
        saveLocalBusinesses(list);
      }
      done();
      return { ok: true, slug: cleanSlug };
    },
  });
}

export function useRemoveBusiness() {
  const done = useInvalidateBusiness();
  const baseOpts = orpc.businesses.remove.mutationOptions({ onSuccess: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses().filter((b) => b.id !== input.id);
      saveLocalBusinesses(list);
      done();
      return { ok: true };
    },
  });
}

/* CRM */
export function useLeads(businessId: number | undefined) {
  const opts = orpc.crm.list.queryOptions({ input: { businessId: businessId ?? 0 }, enabled: !!businessId });
  return useQuery({
    ...opts,
    enabled: !!businessId,
    queryFn: async (ctx) => {
      try {
        const res = await opts.queryFn(ctx);
        if (Array.isArray(res)) return res;
      } catch (err) {
        console.warn(`[useLeads] fetch failed for ${businessId}:`, err);
      }
      return getLocalLeads(businessId).map((l) => ({ ...l, createdAt: new Date(l.createdAt) }));
    },
  });
}

function useInvalidateLeads() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.crm.key() });
    qc.invalidateQueries({ queryKey: orpc.businesses.key() });
  };
}

export function useAddLead() {
  const done = useInvalidateLeads();
  const baseOpts = orpc.crm.add.mutationOptions({ onSuccess: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { businessId: number; name: string; email: string; phone?: string; notes?: string }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const all = getLocalLeads();
      const nextId = all.reduce((m, l) => Math.max(m, l.id), 0) + 1;
      all.unshift({
        id: nextId,
        businessId: input.businessId,
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        status: "New",
        notes: input.notes || "",
        source: "manual",
        createdAt: new Date().toISOString(),
      });
      saveLocalLeads(all);
      done();
      return { id: nextId };
    },
  });
}

export function useUpdateLead() {
  const done = useInvalidateLeads();
  const baseOpts = orpc.crm.update.mutationOptions({ onSettled: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number; status?: "New" | "Contacted" | "Qualified" | "Won" | "Lost"; notes?: string }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const all = getLocalLeads();
      const item = all.find((l) => l.id === input.id);
      if (item) {
        if (input.status) item.status = input.status;
        if (input.notes !== undefined) item.notes = input.notes;
        saveLocalLeads(all);
      }
      done();
      return { ok: true };
    },
  });
}

export function useRemoveLead() {
  const done = useInvalidateLeads();
  const baseOpts = orpc.crm.remove.mutationOptions({ onSettled: done });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { id: number }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      saveLocalLeads(getLocalLeads().filter((l) => l.id !== input.id));
      done();
      return { ok: true };
    },
  });
}

/* Billing */
export function useCheckout() {
  const { data: session } = useSession();
  const baseOpts = orpc.billing.checkout.mutationOptions();
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { slugs: string[]; interval?: "month" | "year" }, ctx) => {
      if (!session?.user?.id) {
        throw new Error("Sign in before starting checkout.");
      }

      try {
        const workerRes = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slugs: input.slugs,
            interval: input.interval ?? "month",
            customerId: session.user.id,
            email: session.user.email,
            name: session.user.name,
          }),
        });
        const data = await readJsonResponse(workerRes);
        if (workerRes.ok && data?.url) {
          return { url: data.url as string, alreadyOwned: false };
        }
        if (workerRes.ok && data?.alreadyOwned) {
          return { url: null, alreadyOwned: true };
        }
      } catch (workerErr) {
        console.warn("[useCheckout] /api/checkout worker call failed:", workerErr);
      }

      try {
        if (baseOpts.mutationFn) {
          const remote = await baseOpts.mutationFn(input, ctx);
          if (remote?.url) return { url: remote.url, alreadyOwned: false };
          if (remote?.alreadyOwned) return { url: null, alreadyOwned: true };
        }
      } catch (err) {
        console.warn("[useCheckout] remote checkout unavailable:", err);
      }

      throw new Error("Checkout couldn't start. Payment was not verified.");
    },
  });
}

export function usePortal() {
  const { data: session } = useSession();
  const baseOpts = orpc.billing.portal.mutationOptions();
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: Record<string, never>, ctx) => {
      try {
        const workerRes = await fetch("/api/portal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerId: session?.user?.id }),
        });
        if (workerRes.ok) {
          const data = await readJsonResponse(workerRes);
          if (data?.url) return { url: data.url as string };
        }
      } catch {
        // Try the oRPC billing portal next
      }
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch (err) {
        throw new Error(errorMessage(err, "Could not open the billing portal."));
      }
      throw new Error("Could not open the billing portal.");
    },
  });
}

export function useDropSingles() {
  const qc = useQueryClient();
  const baseOpts = orpc.billing.dropSingles.mutationOptions({
    onSuccess: () =>
      qc.setQueryData(orpc.billing.access.queryKey(), (a) =>
        a ? { ...a, plans: a.plans.map((p) => (p.planId.startsWith("tool_") ? { ...p, canceling: true } : p)) } : a,
      ),
  });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: Record<string, never>, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Fallback on static host
      }
      qc.setQueryData(orpc.billing.access.queryKey(), (a) =>
        a ? { ...a, plans: a.plans.map((p) => (p.planId.startsWith("tool_") ? { ...p, canceling: true } : p)) } : a,
      );
      return { stopped: 1 };
    },
  });
}

export function useRefreshAccess() {
  const qc = useQueryClient();
  const { data: session } = useSession();
  const baseOpts = orpc.billing.refresh.mutationOptions({
    onSuccess: (data) => qc.setQueryData(orpc.billing.access.queryKey(), data),
  });
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: Record<string, never>, ctx) => {
      try {
        const verified = await fetchVerifiedAccess(session?.user?.id);
        if (verified) {
          qc.setQueryData(orpc.billing.access.queryKey(), verified);
          return verified;
        }
      } catch (err) {
        console.warn("[useRefreshAccess] worker access check failed:", err);
      }
      try {
        if (baseOpts.mutationFn) {
          const remote = await baseOpts.mutationFn(input, ctx);
          if (remote && Array.isArray(remote.tools)) return remote;
        }
      } catch (err) {
        throw new Error(errorMessage(err, "Payment could not be verified. Paid tools stay locked."));
      }
      throw new Error("Payment could not be verified. Paid tools stay locked.");
    },
  });
}

/* Public site */
export function useSite(slug: string) {
  const opts = orpc.sites.get.queryOptions({ input: { slug }, retry: false });
  return useQuery({
    ...opts,
    queryFn: async (ctx) => {
      try {
        const res = await opts.queryFn(ctx);
        if (res !== undefined && res !== null) return res;
      } catch (err) {
        console.warn(`[useSite] fetch failed for ${slug}, checking local businesses:`, err);
      }
      const list = getLocalBusinesses();
      const found = list.find((b) => b.slug === slug);
      if (!found) return null;
      const colors = (found.assets["color-font-system"]?.content?.colors ?? []) as { role: string; hex: string }[];
      const getHex = (role: string, fallback: string) => colors.find((c) => c.role.toLowerCase() === role.toLowerCase())?.hex || fallback;
      const logoContent = found.assets["logo-generation"]?.content;
      const chosenIdx = typeof logoContent?.chosen === "number" ? logoContent.chosen : 0;
      const chosenLogo = logoContent?.concepts?.[chosenIdx]?.image ?? logoContent?.concepts?.[0]?.image ?? null;
      return {
        id: found.id,
        name: found.name,
        slug: found.slug,
        tagline: "",
        location: found.intake?.location,
        customer: found.intake?.customer,
        idea: found.intake?.idea,
        intake: found.intake,
        assets: found.assets,
        site: found.assets["website-generator"]?.content ?? {},
        logo: chosenLogo,
        theme: {
          primary: getHex("Primary", "#131313"),
          secondary: getHex("Secondary", "#FDE047"),
          accent: getHex("Accent", "#6EE7B7"),
          background: getHex("Background", "#FAF7F0"),
          text: getHex("Text", "#131313"),
          headingFont: found.assets["color-font-system"]?.content?.headingFont || "Space Grotesk",
          bodyFont: found.assets["color-font-system"]?.content?.bodyFont || "Plus Jakarta Sans",
        },
        owned: false,
      };
    },
  });
}

export function useSubmitLead() {
  const baseOpts = orpc.sites.submitLead.mutationOptions();
  return useMutation({
    ...baseOpts,
    mutationFn: async (input: { slug: string; name: string; email: string; phone?: string; message?: string; company?: string }, ctx) => {
      try {
        if (baseOpts.mutationFn) return await baseOpts.mutationFn(input, ctx);
      } catch {
        // Local fallback
      }
      const list = getLocalBusinesses();
      const found = list.find((b) => b.slug === input.slug);
      if (found) {
        const all = getLocalLeads();
        const nextId = all.reduce((m, l) => Math.max(m, l.id), 0) + 1;
        all.unshift({
          id: nextId,
          businessId: found.id,
          name: input.name,
          email: input.email,
          phone: input.phone || null,
          status: "New",
          notes: input.message || "",
          source: "website",
          createdAt: new Date().toISOString(),
        });
        saveLocalLeads(all);
      }
      return { ok: true };
    },
  });
}

/** Human message from an oRPC / fetch error. */
export function errorMessage(e: unknown, fallback = "Something went wrong. Try again.") {
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") {
    const m = (e as { message: string }).message;
    return m && m !== "Internal server error" ? m : fallback;
  }
  return fallback;
}
