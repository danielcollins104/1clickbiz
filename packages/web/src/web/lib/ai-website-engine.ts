export type WebsiteVibeId =
  | "neo-brutalist"
  | "cyber-glass"
  | "bento-minimal"
  | "editorial-luxury"
  | "kinetic-pop";

export type InteractiveAppType =
  | "quote-calculator"
  | "booking-scheduler"
  | "product-configurator"
  | "roi-simulator"
  | "ai-concierge-quiz";

export type BusinessCategory =
  | "home-service"
  | "food"
  | "pets"
  | "fitness"
  | "beauty"
  | "professional"
  | "product"
  | "education"
  | "general";

export interface InteractiveAppConfig {
  type: InteractiveAppType;
  title: string;
  subtitle: string;
  sliderLabel: string;
  sliderMin: number;
  sliderMax: number;
  sliderDefault: number;
  unitLabel: string;
  baseRate: number;
  options: { label: string; multiplier: number; badge?: string }[];
  resultLabel: string;
  ctaText: string;
}

export interface SiteTestimonial {
  quote: string;
  author: string;
  role: string;
  metric: string;
}

export interface SiteTheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
  headingFont: string;
  bodyFont: string;
}

export interface WebsitePlanContext {
  executiveSummary?: string;
  problem?: string;
  solution?: string;
  targetMarket?: string;
  advantage?: string;
  pricing?: { item: string; price: string; note?: string }[];
  operations?: string[];
}

export interface WebsiteBrandContext {
  mission?: string;
  story?: string;
  positioning?: string;
  taglines?: string[];
  keyMessages?: string[];
  visualMood?: string;
  voiceTraits?: string[];
}

export interface WebsiteIdeaContext {
  title?: string;
  summary?: string;
  targetCustomer?: string;
  revenueModel?: string;
}

export interface WebsiteBusinessContext {
  businessName: string;
  location?: string;
  customer?: string;
  idea?: string;
  industry?: string;
  tone?: string;
  hours?: string;
  plan?: WebsitePlanContext;
  brand?: WebsiteBrandContext;
  ideaCard?: WebsiteIdeaContext;
  theme?: Partial<SiteTheme> & {
    colors?: { role: string; hex: string; name?: string }[];
  };
  logoUrl?: string;
}

export interface SiteVersionSnapshot {
  version: number;
  timestamp: string;
  promptUsed: string;
  vibe: WebsiteVibeId;
  siteData: CreativeSiteData;
  /** Aliases used by older studio UIs */
  prompt?: string;
  data?: CreativeSiteData;
}

export interface CreativeSiteData {
  vibe: WebsiteVibeId;
  vibeId?: WebsiteVibeId;
  customDomain?: string;
  seo: { title: string; description: string };
  announcement?: string;
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    cta: string;
    secondaryCta?: string;
    stats: { value: string; label: string }[];
  };
  interactiveApp: InteractiveAppConfig;
  bentoFeatures: {
    badge: string;
    title: string;
    description: string;
    highlight: string;
  }[];
  about: { title: string; body: string };
  services: {
    title: string;
    description: string;
    price: string;
    badge?: string;
    features?: string[];
  }[];
  steps: { title: string; body: string }[];
  benefits: string[];
  testimonials: SiteTestimonial[];
  trustSignals?: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  contact: { title: string; body: string; button: string };
  hours?: string;
  heroImage?: { key: string; url: string };
  logoUrl?: string;
  theme?: SiteTheme;
  businessContext?: WebsiteBusinessContext;
  category?: BusinessCategory;
  iterationHistory?: SiteVersionSnapshot[];
}

export const WEBSITE_VIBES: {
  id: WebsiteVibeId;
  name: string;
  badge: string;
  description: string;
  previewColors: { bg: string; card: string; text: string; accent: string; primary: string };
}[] = [
  {
    id: "neo-brutalist",
    name: "Neo-Brutalist Studio",
    badge: "High-Conversion",
    description: "Bold ink borders, offset hard shadows, punchy headlines, and unmistakable startup energy.",
    previewColors: { bg: "#FAF7F0", card: "#FFFFFF", text: "#131313", primary: "#FDE047", accent: "#6EE7B7" },
  },
  {
    id: "cyber-glass",
    name: "Obsidian AI Glass",
    badge: "Cutting-Edge Tech",
    description: "Deep space canvas, glowing neon gradients, frosted glass panels, and futuristic precision.",
    previewColors: { bg: "#090D16", card: "#111827", text: "#F8FAFC", primary: "#38BDF8", accent: "#A855F7" },
  },
  {
    id: "bento-minimal",
    name: "Swiss Bento Minimal",
    badge: "Apple / Linear Vibe",
    description: "Ultra-clean architectural Bento grid, subtle elevation, and effortless modern clarity.",
    previewColors: { bg: "#F8FAFC", card: "#FFFFFF", text: "#0F172A", primary: "#4F46E5", accent: "#10B981" },
  },
  {
    id: "editorial-luxury",
    name: "Editorial Luxury Atelier",
    badge: "Premium / Bespoke",
    description: "Warm alabaster canvas, refined serif typography, emerald & gold accents for high-ticket brands.",
    previewColors: { bg: "#F9F6F0", card: "#FFFFFF", text: "#14281D", primary: "#D4AF37", accent: "#064E3B" },
  },
  {
    id: "kinetic-pop",
    name: "Kinetic Creator Pop",
    badge: "Vibrant & Social",
    description: "Playful rounded geometry, high-energy coral and electric amber highlights built for viral sharing.",
    previewColors: { bg: "#FFFDF9", card: "#FFFFFF", text: "#18181B", primary: "#FF3366", accent: "#F59E0B" },
  },
];

export const INTERACTIVE_APP_TEMPLATES: {
  id: InteractiveAppType;
  label: string;
  emoji: string;
  badge: string;
  description: string;
}[] = [
  {
    id: "quote-calculator",
    label: "Interactive Instant Quote & Price Calculator",
    emoji: "🧮",
    badge: "Quote",
    description: "Visitors slide quantity/scope and toggle tiers to calculate an instant custom price quote.",
  },
  {
    id: "booking-scheduler",
    label: "Live Service Configurator & Slot Booker",
    emoji: "📅",
    badge: "Book",
    description: "Visitors customize their service package, pick a turnaround speed, and lock in a booking.",
  },
  {
    id: "roi-simulator",
    label: "Customer ROI & Time-Saved Simulator",
    emoji: "📈",
    badge: "ROI",
    description: "Visitors calculate how much money and hours per month your business saves them.",
  },
  {
    id: "product-configurator",
    label: "Custom Bundle / Order Builder App",
    emoji: "🛍️",
    badge: "Bundle",
    description: "Visitors mix-and-match options, frequency, and add-ons with live total calculation.",
  },
  {
    id: "ai-concierge-quiz",
    label: "Interactive Plan Recommender Quiz",
    emoji: "✨",
    badge: "Match",
    description: "Visitors answer 2 quick toggles and get an instant tailored package recommendation.",
  },
];

export const QUICK_ITERATION_PROMPTS: { label: string; prompt: string; instruction: string }[] = [
  {
    label: "Make the tone warmer and more personal",
    prompt: "Make the tone warmer, more personal, and less corporate while keeping our real services and pricing.",
    instruction: "Make the tone warmer, more personal, and less corporate while keeping our real services and pricing.",
  },
  {
    label: "Make headlines clearer and more confident",
    prompt: "Rewrite the hero headline and subheadline so the value is obvious in one glance, without fake urgency or invented reviews.",
    instruction: "Rewrite the hero headline and subheadline so the value is obvious in one glance, without fake urgency or invented reviews.",
  },
  {
    label: "Add weekend hours to the FAQ",
    prompt: "Add weekend hours and update the FAQ and contact section so customers know when we are available.",
    instruction: "Add weekend hours and update the FAQ and contact section so customers know when we are available.",
  },
  {
    label: "Switch to a clean minimal look",
    prompt: "Switch the visual vibe to a clean, minimal bento layout.",
    instruction: "Switch the visual vibe to a clean, minimal bento layout.",
  },
  {
    label: "Use a booking planner instead",
    prompt: "Change the interactive customer tool to a booking planner with turnaround options.",
    instruction: "Change the interactive customer tool to a booking planner with turnaround options.",
  },
  {
    label: "Keep pricing, tighten the packages",
    prompt: "Keep our real prices, but make each package description clearer about what is included.",
    instruction: "Keep our real prices, but make each package description clearer about what is included.",
  },
];

type AssetMap = Record<string, { content?: Record<string, unknown> | null } | Record<string, unknown> | null | undefined>;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function assetContent(assets: AssetMap | undefined, tool: string): Record<string, unknown> | null {
  const raw = assets?.[tool];
  const rec = asRecord(raw);
  if (!rec) return null;
  if ("content" in rec) return asRecord(rec.content);
  return rec;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const text = str(value);
    if (text) return text;
  }
  return "";
}

function fullText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function siteCopyHasEllipsis(site: Partial<CreativeSiteData>): boolean {
  const values: string[] = [
    site.announcement || "",
    site.seo?.title || "",
    site.seo?.description || "",
    site.hero?.eyebrow || "",
    site.hero?.headline || "",
    site.hero?.subheadline || "",
    ...(site.hero?.stats ?? []).flatMap((stat) => [stat.value || "", stat.label || ""]),
    ...(site.services ?? []).flatMap((service) => [
      service.title || "",
      service.description || "",
      service.badge || "",
      ...(service.features ?? []),
    ]),
    ...(site.bentoFeatures ?? []).flatMap((feature) => [feature.title || "", feature.description || "", feature.highlight || ""]),
    ...(site.benefits ?? []),
    ...(site.trustSignals ?? []).flatMap((signal) => [signal.title || "", signal.body || ""]),
    ...(site.faq ?? []).flatMap((item) => [item.q || "", item.a || ""]),
    site.about?.body || "",
  ];
  return values.some((value) => value.includes("…"));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseMoney(price: string | undefined): number | null {
  if (!price) return null;
  const match = price.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) ? n : null;
}

function formatMoney(amount: number, original?: string): string {
  const rounded = Math.max(1, Math.round(amount));
  const suffix = original && /\/\s*mo|per month|monthly/i.test(original) ? "/mo" : "";
  return `$${rounded.toLocaleString("en-US")}${suffix}`;
}

function haystack(ctx: WebsiteBusinessContext, extra = ""): string {
  return [
    ctx.businessName,
    ctx.idea,
    ctx.industry,
    ctx.customer,
    ctx.ideaCard?.title,
    ctx.ideaCard?.summary,
    ctx.ideaCard?.revenueModel,
    ctx.plan?.executiveSummary,
    ctx.plan?.solution,
    ctx.brand?.mission,
    extra,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function detectBusinessCategory(ctx: WebsiteBusinessContext, extra = ""): BusinessCategory {
  const text = haystack(ctx, extra);
  if (/coffee|bake|bread|sourdough|pastry|cafe|restaurant|meal|cater|food|kitchen|bakery/.test(text)) return "food";
  if (/dog|pet|groom|puppy|cat sit|dog walk/.test(text)) return "pets";
  if (/fitness|yoga|gym|pilates|nutrition|personal train|wellness coach/.test(text)) return "fitness";
  if (/salon|hair|nail|spa|beauty|barber|lash|makeup/.test(text)) return "beauty";
  if (/clean|lawn|plumb|roof|hvac|repair|organiz|maid|detail|landscap|handyman|pressure wash|home care/.test(text))
    return "home-service";
  if (/tutor|course|class|lesson|teach|education|academy/.test(text)) return "education";
  if (/shop|store|box|craft|ecommerce|e-commerce|candle|soap|apparel|product|subscription box/.test(text)) return "product";
  if (/agency|consult|saas|software|marketing|account|legal|bookkeep|automation|b2b|studio/.test(text)) return "professional";
  return "general";
}

export function autoSelectVibe(ctx: WebsiteBusinessContext, extra = ""): WebsiteVibeId {
  const text = `${haystack(ctx, extra)} ${ctx.brand?.visualMood ?? ""} ${ctx.tone ?? ""}`.toLowerCase();
  if (/\b(luxury|premium|bespoke|atelier|high-ticket|elegant|serif)\b/.test(text)) return "editorial-luxury";
  if (/\b(saas|software|cyber|automation|futuristic|artificial intelligence)\b/.test(text) || /\bai\b/.test(text))
    return "cyber-glass";
  if (/\b(playful|fun|creator|colorful|kids?|bakery|coffee|friendly)\b/.test(text)) return "kinetic-pop";
  if (/\b(minimal|clean|professional|calm|modern|swiss)\b/.test(text)) return "bento-minimal";
  const category = detectBusinessCategory(ctx, extra);
  if (category === "professional") return "bento-minimal";
  if (category === "food" || category === "pets") return "kinetic-pop";
  if (category === "beauty") return "editorial-luxury";
  return "neo-brutalist";
}

export function autoSelectAppType(ctx: WebsiteBusinessContext, extra = ""): InteractiveAppType {
  const category = detectBusinessCategory(ctx, extra);
  if (category === "home-service" || category === "pets" || category === "beauty" || category === "fitness")
    return "booking-scheduler";
  if (category === "food" || category === "product") return "product-configurator";
  if (category === "professional") return "roi-simulator";
  if (category === "education") return "ai-concierge-quiz";
  return "quote-calculator";
}

export function collectWebsiteContext(input: {
  name?: string;
  intake?: {
    idea?: string;
    location?: string;
    customer?: string;
    tone?: string;
    interests?: string;
    skills?: string;
  } | null;
  assets?: AssetMap;
  logoUrl?: string;
}): WebsiteBusinessContext {
  const assets = input.assets;
  const idea = assetContent(assets, "idea-wizard");
  const ideas = Array.isArray(idea?.ideas) ? (idea!.ideas as Record<string, unknown>[]) : [];
  const chosenIdx = typeof idea?.chosen === "number" ? idea.chosen : 0;
  const chosenIdea = ideas[chosenIdx] ?? ideas[0];
  const plan = assetContent(assets, "business-plan");
  const brand = assetContent(assets, "brand-generator");
  const colors = assetContent(assets, "color-font-system");
  const logos = assetContent(assets, "logo-generation");
  const names = assetContent(assets, "name-generator");
  const nameList = Array.isArray(names?.names) ? (names!.names as Record<string, unknown>[]) : [];
  const chosenName = nameList[typeof names?.chosen === "number" ? names.chosen : 0];
  const colorList = Array.isArray(colors?.colors) ? (colors!.colors as { role: string; hex: string; name?: string }[]) : [];
  const hex = (role: string, fallback: string) =>
    colorList.find((c) => c.role?.toLowerCase() === role.toLowerCase())?.hex || fallback;
  const logoConcepts = Array.isArray(logos?.concepts) ? (logos!.concepts as Record<string, unknown>[]) : [];
  const logoIdx = typeof logos?.chosen === "number" ? logos.chosen : 0;
  const logo = asRecord(logoConcepts[logoIdx] ?? logoConcepts[0]);
  const logoImage = asRecord(logo?.image);
  const logoUrl =
    input.logoUrl ||
    str(logo?.svgDataUrl) ||
    str(logoImage?.url) ||
    undefined;

  const voice = asRecord(brand?.voice);
  const pricing = Array.isArray(plan?.pricing)
    ? (plan!.pricing as { item?: string; price?: string; note?: string }[])
        .filter((p) => p?.item && p?.price)
        .map((p) => ({ item: String(p.item), price: String(p.price), note: p.note ? String(p.note) : undefined }))
    : undefined;

  return {
    businessName: firstText(input.name, chosenName?.name, "My Business"),
    location: firstText(input.intake?.location),
    customer: firstText(input.intake?.customer, chosenIdea?.targetCustomer, plan?.targetMarket),
    idea: firstText(input.intake?.idea, chosenIdea?.summary, chosenIdea?.title),
    industry: firstText(input.intake?.interests, input.intake?.skills, chosenIdea?.title),
    tone: firstText(input.intake?.tone, Array.isArray(voice?.traits) ? (voice!.traits as string[]).join(", ") : ""),
    plan: plan
      ? {
          executiveSummary: str(plan.executiveSummary),
          problem: str(plan.problem),
          solution: str(plan.solution),
          targetMarket: str(plan.targetMarket),
          advantage: firstText(plan.advantage, plan.uniqueValue),
          pricing,
          operations: Array.isArray(plan.operations) ? (plan.operations as string[]) : undefined,
        }
      : undefined,
    brand: brand
      ? {
          mission: str(brand.mission),
          story: firstText(brand.story, brand.positioning),
          positioning: firstText(brand.positioning, brand.uvp),
          taglines: Array.isArray(brand.taglines) ? (brand.taglines as string[]) : undefined,
          keyMessages: Array.isArray(brand.keyMessages) ? (brand.keyMessages as string[]) : undefined,
          visualMood: firstText(brand.visualMood, brand.uvp),
          voiceTraits: Array.isArray(voice?.traits)
            ? (voice!.traits as string[])
            : Array.isArray(brand.voiceAttributes)
              ? (brand.voiceAttributes as string[])
              : undefined,
        }
      : undefined,
    ideaCard: chosenIdea
      ? {
          title: str(chosenIdea.title),
          summary: str(chosenIdea.summary),
          targetCustomer: str(chosenIdea.targetCustomer),
          revenueModel: str(chosenIdea.revenueModel),
        }
      : undefined,
    theme: {
      colors: colorList,
      primary: hex("Primary", "#131313"),
      secondary: hex("Secondary", "#FDE047"),
      accent: hex("Accent", "#6EE7B7"),
      background: hex("Background", "#FAF7F0"),
      text: hex("Text", "#131313"),
      headingFont: firstText(colors?.headingFont, "Space Grotesk"),
      bodyFont: firstText(colors?.bodyFont, "Plus Jakarta Sans"),
    },
    logoUrl,
  };
}

function resolveTheme(ctx: WebsiteBusinessContext, vibe: WebsiteVibeId): SiteTheme {
  const vibeColors = (WEBSITE_VIBES.find((v) => v.id === vibe) ?? WEBSITE_VIBES[0]!).previewColors;
  const theme = ctx.theme ?? {};
  return {
    primary: theme.primary || vibeColors.primary,
    secondary: theme.secondary || vibeColors.accent,
    accent: theme.accent || vibeColors.accent,
    background: theme.background || vibeColors.bg,
    text: theme.text || vibeColors.text,
    headingFont: theme.headingFont || "Space Grotesk",
    bodyFont: theme.bodyFont || "Plus Jakarta Sans",
  };
}

function locationLabel(ctx: WebsiteBusinessContext): string {
  return ctx.location?.trim() || "your local area and online";
}

function customerLabel(ctx: WebsiteBusinessContext): string {
  return ctx.customer?.trim() || ctx.plan?.targetMarket?.trim() || ctx.ideaCard?.targetCustomer?.trim() || "local customers";
}

function offerLabel(ctx: WebsiteBusinessContext, prompt?: string): string {
  const candidates = [prompt, ctx.idea, ctx.ideaCard?.summary, ctx.plan?.solution, ctx.plan?.executiveSummary];
  for (const candidate of candidates) {
    const text = candidate?.trim();
    if (text && !looksGenericCopy(text)) return text;
  }
  return `${ctx.businessName} services`;
}

export function defaultPricingForContext(ctx: WebsiteBusinessContext): { item: string; price: string; note: string }[] {
  const category = detectBusinessCategory(ctx);
  return industryServices(category, ctx.businessName, locationLabel(ctx), customerLabel(ctx)).map((svc) => ({
    item: svc.title,
    price: svc.price,
    note: svc.description,
  }));
}

function looksGenericCopy(text: string | undefined): boolean {
  if (!text) return true;
  return /built for results|priced for clarity|speed, clarity, and results|book online in under 2 minutes|streamlined, high-margin|effortless, high-craft|transparent flat pricing|lists package prices on the site|launch consult|monthly launch partner|full launch sprint|starter launch pack|growth membership/i.test(
    text,
  );
}

function industryServices(category: BusinessCategory, name: string, location: string, customer: string) {
  switch (category) {
    case "home-service":
      return [
        {
          title: "Essential Home Visit",
          badge: "Fastest start",
          description: `A focused visit for ${customer} in ${location} who want the core job done well, with a clear flat rate.`,
          price: "$129",
          features: ["On-site assessment", "Core service completed in one visit", "Photo recap when the job is finished"],
        },
        {
          title: "Signature Whole-Home Service",
          badge: "Most booked",
          description: `The complete ${name} visit sized for a typical home, with supplies and a tidy finish included.`,
          price: "$219",
          features: ["Full-scope service", "Priority scheduling window", "Satisfaction check before we leave"],
        },
        {
          title: "Recurring Care Plan",
          badge: "Best value",
          description: "Keep the home on a steady schedule with the same crew, the same standard, and a locked-in rate.",
          price: "$159/visit",
          features: ["Biweekly or monthly cadence", "Same trusted checklist every visit", "Pause or reschedule with notice"],
        },
      ];
    case "food":
      return [
        {
          title: "Weekend Pickup Box",
          badge: "Try us first",
          description: `A small-batch assortment from ${name}, packed fresh for pickup or local delivery in ${location}.`,
          price: "$24",
          features: ["Fresh bake or roast that week", "Clear ingredient list", "Pickup window that fits your Saturday"],
        },
        {
          title: "Weekly Neighborhood Club",
          badge: "Most popular",
          description: `A standing weekly order for ${customer} who want ${name} on the table without reordering every time.`,
          price: "$42/week",
          features: ["Reserved weekly batch", "Member pickup or delivery window", "Skip a week when you need to"],
        },
        {
          title: "Celebration & Hosting Order",
          badge: "For gatherings",
          description: "A larger custom order for birthdays, office mornings, and weekend hosting.",
          price: "$68",
          features: ["Custom quantity", "48-hour order window", "Ready-to-serve packaging"],
        },
      ];
    case "pets":
      return [
        {
          title: "Bath & Tidy Visit",
          badge: "Easy start",
          description: `A gentle refresh for pets in ${location}, with a calm pace and a clear price before we begin.`,
          price: "$55",
          features: ["Bath, dry, and brush-out", "Nail tidy", "Notes on coat and comfort"],
        },
        {
          title: "Full Groom & Style",
          badge: "Most booked",
          description: `The complete ${name} groom, shaped to the coat and the routine your pet already knows.`,
          price: "$85",
          features: ["Full groom", "Breed-appropriate finish", "Pickup update when they are ready"],
        },
        {
          title: "Monthly Care Club",
          badge: "Steady routine",
          description: "A reserved monthly visit so grooming stays on schedule and your pet sees a familiar face.",
          price: "$72/mo",
          features: ["Priority monthly slot", "Member rate on add-ons", "Easy reschedule"],
        },
      ];
    case "fitness":
      return [
        {
          title: "Intro Session",
          badge: "Start here",
          description: `A first session to learn goals, movement, and whether ${name} is the right fit for ${customer}.`,
          price: "$39",
          features: ["Goal and schedule consult", "Foundational session", "Simple plan for the next two weeks"],
        },
        {
          title: "8-Session Training Pack",
          badge: "Most popular",
          description: "A focused block of coached sessions with progress notes after each visit.",
          price: "$249",
          features: ["Eight coached sessions", "Form and progress notes", "Flexible booking windows"],
        },
        {
          title: "Monthly Coaching",
          badge: "Ongoing",
          description: "Weekly accountability, programming, and check-ins for people who want a steady routine.",
          price: "$149/mo",
          features: ["Weekly coached session", "Check-in between sessions", "Cancel with notice"],
        },
      ];
    case "beauty":
      return [
        {
          title: "Signature Service",
          badge: "Most booked",
          description: `The core ${name} appointment, timed properly and priced up front for clients in ${location}.`,
          price: "$75",
          features: ["Consultation before we start", "Full signature service", "Aftercare notes"],
        },
        {
          title: "Restyle & Finish",
          badge: "More time",
          description: "A longer appointment for a fuller restyle, treatment, or event-ready finish.",
          price: "$120",
          features: ["Extended appointment", "Custom finish", "Priority rebooking"],
        },
        {
          title: "Monthly Maintenance",
          badge: "Keep the look",
          description: "A standing monthly visit so the result lasts without starting from scratch each time.",
          price: "$89/mo",
          features: ["Reserved monthly slot", "Member pricing on add-ons", "Easy reschedule"],
        },
      ];
    case "professional":
      return [
        {
          title: "Discovery Sprint",
          badge: "Start here",
          description: `A focused working session that maps the problem, the scope, and the first result ${name} will deliver.`,
          price: "$450",
          features: ["Working session", "Written scope and next steps", "Clear recommendation"],
        },
        {
          title: "Monthly Partnership",
          badge: "Most popular",
          description: `Ongoing delivery for ${customer} who want a reliable specialist without hiring in-house.`,
          price: "$1,200/mo",
          features: ["Agreed monthly scope", "Direct working channel", "Monthly progress review"],
        },
        {
          title: "Full Implementation",
          badge: "Done with you",
          description: "A complete project engagement with milestones, delivery, and a clean handoff.",
          price: "$3,500",
          features: ["Project plan and milestones", "Implementation support", "Handoff documentation"],
        },
      ];
    case "product":
      return [
        {
          title: "Starter Order",
          badge: "Try it",
          description: `A first order from ${name}, packed with care for customers in ${location} and beyond.`,
          price: "$28",
          features: ["Core product or small set", "Clear shipping or pickup details", "Easy reorder"],
        },
        {
          title: "Monthly Delivery",
          badge: "Most popular",
          description: "A standing monthly order so the product shows up without another checkout.",
          price: "$36/mo",
          features: ["Reserved monthly batch", "Member rate", "Skip or pause anytime"],
        },
        {
          title: "Gift & Hosting Set",
          badge: "Share it",
          description: "A larger set for gifting, events, or stocking up.",
          price: "$64",
          features: ["Gift-ready packing", "Custom note", "Tracked fulfillment"],
        },
      ];
    case "education":
      return [
        {
          title: "Single Lesson",
          badge: "Start here",
          description: `A focused lesson with ${name} so ${customer} can see the teaching style before committing.`,
          price: "$45",
          features: ["Goal check-in", "One full lesson", "Practice notes"],
        },
        {
          title: "4-Lesson Pack",
          badge: "Most popular",
          description: "A short series that builds skill week by week, with notes after every session.",
          price: "$160",
          features: ["Four lessons", "Progress notes", "Flexible scheduling"],
        },
        {
          title: "Monthly Coaching",
          badge: "Keep going",
          description: "Weekly lessons plus light support between sessions.",
          price: "$149/mo",
          features: ["Weekly lesson", "Between-session questions", "Cancel with notice"],
        },
      ];
    default:
      return [
        {
          title: `${name} Starter`,
          badge: "Start here",
          description: `A clear first offer for ${customer} who want to try ${name} without a long commitment.`,
          price: "$79",
          features: ["Kickoff conversation", "Core deliverable", "Follow-up notes"],
        },
        {
          title: `${name} Signature`,
          badge: "Most popular",
          description: `The complete offer most customers book, with scope and price agreed before work begins.`,
          price: "$149",
          features: ["Full signature scope", "Priority scheduling", "Direct updates"],
        },
        {
          title: `${name} Ongoing`,
          badge: "Stay supported",
          description: "A monthly plan for customers who want the work handled on a steady cadence.",
          price: "$129/mo",
          features: ["Monthly delivery", "Check-in included", "Pause with notice"],
        },
      ];
  }
}

function servicesFromContext(ctx: WebsiteBusinessContext, category: BusinessCategory, prompt?: string) {
  const location = locationLabel(ctx);
  const customer = customerLabel(ctx);
  const planPricing = (ctx.plan?.pricing?.filter((p) => p.item && p.price) ?? []).filter(
    (p) => !looksGenericCopy(`${p.item} ${p.note ?? ""}`),
  );
  if (planPricing.length) {
    return planPricing.slice(0, 6).map((tier, idx) => ({
      title: tier.item,
      badge: idx === 1 ? "Most popular" : idx === 0 ? "Start here" : "Complete",
      description:
        tier.note?.trim() ||
        `${tier.item} from ${ctx.businessName}, scoped for ${customer} in ${location}.`,
      price: tier.price,
      features: [
        `Listed price: ${tier.price}`,
        `For ${fullText(customer.split(",")[0] || customer)}`,
        `Order or ask a question from this page`,
      ],
    }));
  }

  const derived = industryServices(category, ctx.businessName, location, customer);
  const revenue = ctx.ideaCard?.revenueModel || "";
  const amounts = [...revenue.matchAll(/\$\s?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*\/\s*mo)?/gi)].map((m) => m[0].replace(/\s+/g, ""));
  if (amounts.length) {
    return derived.map((svc, idx) => ({
      ...svc,
      price: amounts[idx] || svc.price,
    }));
  }
  if (prompt && /\$\d+/.test(prompt)) {
    const promptAmounts = [...prompt.matchAll(/\$\s?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*\/\s*mo)?/gi)].map((m) =>
      m[0].replace(/\s+/g, ""),
    );
    if (promptAmounts.length) {
      return derived.map((svc, idx) => ({ ...svc, price: promptAmounts[idx] || svc.price }));
    }
  }
  return derived;
}

function stepsFor(category: BusinessCategory, name: string) {
  if (category === "food" || category === "product") {
    return [
      { title: "Choose your order", body: `Use the builder on this page to pick quantity, cadence, and the ${name} option that fits.` },
      { title: "Send your details", body: "Share pickup, delivery, or shipping notes in the form. We confirm the order and timing." },
      { title: "Enjoy the delivery", body: "Your order is packed to the agreed window, with a simple way to reorder or adjust next time." },
    ];
  }
  if (category === "professional") {
    return [
      { title: "Share the goal", body: "Tell us what you need, the timeline, and any constraints. The estimator gives a starting scope." },
      { title: "Confirm the plan", body: `${name} replies with a clear scope, price, and first milestone before work begins.` },
      { title: "Get the result", body: "We deliver against that plan and keep you updated until the handoff is complete." },
    ];
  }
  return [
    { title: "Pick the service", body: "Use the planner on this page to choose scope, timing, and the package that fits." },
    { title: "Lock in a time", body: `Send your preferred window. ${name} confirms the visit, session, or appointment.` },
    { title: "We take it from there", body: "The work is done to the agreed scope, and you know the price before we start." },
  ];
}

function faqsFor(ctx: WebsiteBusinessContext, category: BusinessCategory, services: CreativeSiteData["services"]) {
  const location = locationLabel(ctx);
  const priceLine = services.map((s) => `${s.title} is ${s.price}`).join(". ");
  const hours = ctx.hours?.trim();
  const faqs = [
    {
      q: `What does ${ctx.businessName} actually offer?`,
      a: offerLabel(ctx),
    },
    {
      q: "How does pricing work?",
      a: `${priceLine}. The estimator on this page uses those same rates so you can see a starting total before you reach out.`,
    },
    {
      q: `Where do you serve?`,
      a: `${ctx.businessName} works with ${customerLabel(ctx)} in ${location}. If you are just outside that area, send a note and we will confirm whether we can help.`,
    },
    {
      q: "How soon can we start?",
      a:
        category === "food" || category === "product"
          ? "Most orders are confirmed the same day. Pickup, delivery, or shipping timing is shared when we reply."
          : "Send the form below with your preferred window. We reply with the next available time and confirm the price before anything is booked.",
    },
    {
      q: "Can I change or cancel?",
      a: "Yes. Tell us as soon as your plans change and we will reschedule or adjust the order whenever the calendar still allows it.",
    },
  ];
  if (hours) {
    faqs.splice(3, 0, { q: "What are your hours?", a: hours });
  }
  return faqs;
}

function trustSignalsFor(ctx: WebsiteBusinessContext, category: BusinessCategory) {
  const location = locationLabel(ctx);
  const turnaround =
    category === "food" || category === "product"
      ? "Order windows are confirmed before we pack, so you know when to expect it."
      : category === "professional"
        ? "Scope, price, and the first milestone are agreed before work starts."
        : "You get a confirmed time window and a flat starting price before the visit.";
  return [
    {
      title: "Transparent pricing",
      body: "Packages and starting rates are listed on this page. The estimator uses those same numbers.",
    },
    {
      title: `Serving ${fullText(location)}`,
      body: `${ctx.businessName} is set up for ${customerLabel(ctx)} in ${location}.`,
    },
    {
      title: "Clear turnaround",
      body: turnaround,
    },
    {
      title: "A straightforward guarantee",
      body: "If the delivered work does not match the agreed scope, we make it right or refund the unused portion.",
    },
  ];
}

export function buildInteractiveAppConfig(
  appType: InteractiveAppType,
  businessName: string,
  ideaPrompt: string,
  extras?: { category?: BusinessCategory; baseRate?: number; location?: string },
): InteractiveAppConfig {
  const category = extras?.category ?? detectBusinessCategory({ businessName, idea: ideaPrompt });
  const rate = extras?.baseRate && extras.baseRate > 0 ? extras.baseRate : undefined;
  const location = extras?.location || "your area";

  switch (appType) {
    case "roi-simulator":
      return {
        type: "roi-simulator",
        title: `${businessName} time-and-cost estimator`,
        subtitle: `Slide to estimate how much time ${businessName} can take off your plate each month.`,
        sliderLabel: "Hours spent each week on this work today",
        sliderMin: 2,
        sliderMax: 30,
        sliderDefault: 8,
        unitLabel: "hrs / week",
        baseRate: rate ?? 85,
        options: [
          { label: "Light support", multiplier: 1, badge: "Start" },
          { label: "Core monthly help", multiplier: 1.35, badge: "Typical" },
          { label: "Full handoff", multiplier: 1.8, badge: "Hands-off" },
        ],
        resultLabel: "Estimated monthly value of the time saved",
        ctaText: "Send this estimate →",
      };
    case "booking-scheduler":
      return {
        type: "booking-scheduler",
        title: `Plan a ${businessName} booking`,
        subtitle: `Choose scope and timing for ${location}. The total updates as you go.`,
        sliderLabel:
          category === "home-service" ? "Home size / rooms to cover" : category === "pets" ? "Pets to book" : "Sessions or visits",
        sliderMin: 1,
        sliderMax: 8,
        sliderDefault: category === "pets" ? 1 : 3,
        unitLabel: category === "home-service" ? "rooms" : category === "pets" ? "pets" : "visits",
        baseRate: rate ?? (category === "pets" ? 55 : category === "beauty" ? 75 : 65),
        options: [
          { label: "Flexible window", multiplier: 0.95, badge: "Save a little" },
          { label: "Standard booking", multiplier: 1, badge: "Most booked" },
          { label: "Priority window", multiplier: 1.25, badge: "Sooner" },
        ],
        resultLabel: "Estimated booking total",
        ctaText: "Request this booking →",
      };
    case "product-configurator":
      return {
        type: "product-configurator",
        title: `Build your ${businessName} order`,
        subtitle: "Choose quantity and cadence. The total updates before you send the order.",
        sliderLabel: category === "food" ? "Items in this order" : "Items or units",
        sliderMin: 1,
        sliderMax: 12,
        sliderDefault: 4,
        unitLabel: "items",
        baseRate: rate ?? 12,
        options: [
          { label: "One-time order", multiplier: 1.1 },
          { label: "Weekly / monthly club", multiplier: 1, badge: "Most popular" },
          { label: "Larger hosting order", multiplier: 1.2, badge: "Share it" },
        ],
        resultLabel: "Estimated order total",
        ctaText: "Send this order →",
      };
    case "ai-concierge-quiz":
      return {
        type: "ai-concierge-quiz",
        title: `Find the right ${businessName} plan`,
        subtitle: "Tell us the pace you want. We will recommend a starting package from the prices on this page.",
        sliderLabel: "How much support do you want? (1 = light, 10 = full)",
        sliderMin: 1,
        sliderMax: 10,
        sliderDefault: 5,
        unitLabel: "support level",
        baseRate: rate ?? 39,
        options: [
          { label: "Light / self-paced", multiplier: 0.85, badge: "Lean" },
          { label: "Guided plan", multiplier: 1, badge: "Best fit" },
          { label: "Hands-on support", multiplier: 1.45, badge: "More help" },
        ],
        resultLabel: "Recommended starting investment",
        ctaText: "Ask about this plan →",
      };
    case "quote-calculator":
    default:
      return {
        type: "quote-calculator",
        title: `${businessName} instant quote`,
        subtitle: "Set the scope and package. You will see a starting estimate before you send a message.",
        sliderLabel: category === "home-service" ? "Scope of the job" : "Project size",
        sliderMin: 1,
        sliderMax: 10,
        sliderDefault: 3,
        unitLabel: "units",
        baseRate: rate ?? 49,
        options: [
          { label: "Essential", multiplier: 1, badge: "Core" },
          { label: "Signature", multiplier: 1.35, badge: "Most popular" },
          { label: "Complete", multiplier: 1.75, badge: "Full scope" },
        ],
        resultLabel: "Estimated starting quote",
        ctaText: "Send this quote request →",
      };
  }
}

function mergeContext(
  base: WebsiteBusinessContext | undefined,
  opts: {
    businessName: string;
    location?: string;
    customer?: string;
    prompt?: string;
  },
): WebsiteBusinessContext {
  return {
    businessName: (opts.businessName || base?.businessName || "My Business").trim(),
    location: firstText(opts.location, base?.location),
    customer: firstText(opts.customer, base?.customer),
    idea: firstText(opts.prompt, base?.idea),
    industry: base?.industry,
    tone: base?.tone,
    hours: base?.hours,
    plan: base?.plan,
    brand: base?.brand,
    ideaCard: base?.ideaCard,
    theme: base?.theme,
    logoUrl: base?.logoUrl,
  };
}

function snapshotSite(site: CreativeSiteData): CreativeSiteData {
  const clone = JSON.parse(JSON.stringify(site)) as CreativeSiteData;
  delete clone.iterationHistory;
  return clone;
}

export function generateCreativeWebsite(opts: {
  businessName: string;
  location?: string;
  customer?: string;
  prompt?: string;
  creativePrompt?: string;
  vibe?: WebsiteVibeId;
  vibeId?: WebsiteVibeId;
  appType?: InteractiveAppType;
  customDomain?: string;
  existingSite?: Partial<CreativeSiteData>;
  existingHistory?: SiteVersionSnapshot[];
  context?: WebsiteBusinessContext;
  autoSelect?: boolean;
}): CreativeSiteData {
  const prompt = firstText(opts.prompt, opts.creativePrompt);
  const ctx = mergeContext(opts.context ?? opts.existingSite?.businessContext, {
    businessName: opts.businessName,
    location: opts.location,
    customer: opts.customer,
    prompt,
  });
  const category = detectBusinessCategory(ctx, prompt);
  const auto = opts.autoSelect !== false;
  const vibe =
    opts.vibe ||
    opts.vibeId ||
    (auto ? autoSelectVibe(ctx, prompt) : opts.existingSite?.vibe) ||
    "neo-brutalist";
  const appType =
    opts.appType || (auto ? autoSelectAppType(ctx, prompt) : opts.existingSite?.interactiveApp?.type) || "quote-calculator";
  const name = ctx.businessName;
  const location = locationLabel(ctx);
  const customer = customerLabel(ctx);
  const offer = offerLabel(ctx, prompt);
  const services = servicesFromContext(ctx, category, prompt);
  const firstPrice = parseMoney(services[0]?.price) ?? 49;
  const interactiveApp = buildInteractiveAppConfig(appType, name, offer, {
    category,
    baseRate: Math.max(8, Math.round(firstPrice / (appType === "product-configurator" ? 3 : 2))),
    location,
  });
  const theme = resolveTheme(ctx, vibe);
  const tagline = ctx.brand?.taglines?.find((t) => t && !looksGenericCopy(t));
  const specificMessage = ctx.brand?.keyMessages?.find((m) => m && !looksGenericCopy(m));
  const specificAdvantage = !looksGenericCopy(ctx.plan?.advantage) ? ctx.plan?.advantage : "";
  const specificSolution = !looksGenericCopy(ctx.plan?.solution) ? ctx.plan?.solution : "";
  const valueProp =
    specificMessage ||
    specificAdvantage ||
    specificSolution ||
    `${name} helps ${customer} in ${location} with ${fullText(offer)}.`;
  const headline =
    tagline && tagline.length < 80 && !tagline.toLowerCase().startsWith(`${name.toLowerCase()}:`)
      ? tagline
      : `${name} in ${fullText(location)}`;
  const prevHistory = opts.existingHistory ?? opts.existingSite?.iterationHistory ?? [];
  const nextVersionNum = prevHistory.length + 1;

  const built: CreativeSiteData = {
    vibe,
    vibeId: vibe,
    customDomain: opts.customDomain ?? opts.existingSite?.customDomain ?? "",
    seo: {
      title: `${name} · ${fullText(offer)}`,
      description: `${name} serves ${customer} in ${location}. ${fullText(valueProp)}`,
    },
    announcement: `${name} · Serving ${location} · Transparent pricing on this page`,
    hero: {
      eyebrow: `${location} · For ${fullText(customer.split(",")[0] || customer)}`,
      headline,
      subheadline: `${/[.!?]$/.test(offer) ? fullText(offer) : `${fullText(offer)}.`} See packages and a starting estimate below, then send a note when you are ready.`,
      cta: appType === "booking-scheduler" ? "Plan a booking" : appType === "product-configurator" ? "Build an order" : "See a starting quote",
      secondaryCta: "View packages",
      stats: [
        { value: fullText(location), label: "Service area" },
        { value: services[0]?.price || "Listed", label: "Starting price" },
        { value: "Clear scope", label: "Agreed before we start" },
      ],
    },
    interactiveApp,
    bentoFeatures: [
      {
        badge: "01 · The offer",
        title: (ctx.plan?.solution || offer).replace(/\s+/g, " ").trim(),
        description: (ctx.plan?.executiveSummary || offer).replace(/\s+/g, " ").trim(),
        highlight: "Built around the real offer",
      },
      {
        badge: "02 · Who it is for",
        title: customer.replace(/\s+/g, " ").trim(),
        description: (ctx.plan?.targetMarket || ctx.ideaCard?.targetCustomer || `Designed for ${customer} in ${location}.`).replace(/\s+/g, " ").trim(),
        highlight: "Specific audience",
      },
      {
        badge: "03 · Why this business",
        title: (ctx.plan?.advantage || ctx.brand?.mission || "Clear pricing and a simple next step").replace(/\s+/g, " ").trim(),
        description: (
          ctx.brand?.story ||
            ctx.plan?.problem ||
            `${name} keeps the process simple: see the offer, check a starting price, and reach out when you are ready.`
        ).replace(/\s+/g, " ").trim(),
        highlight: "Honest and specific",
      },
    ],
    about: {
      title: `About ${name}`,
      body:
        ctx.brand?.story ||
        ctx.brand?.mission ||
        ctx.plan?.executiveSummary ||
        `${name} serves ${customer} in ${location}. ${offer}`,
    },
    services,
    steps: stepsFor(category, name),
    benefits: [
      ctx.plan?.advantage || `A clear offer for ${fullText(customer)}`,
      `Serving ${location}`,
      "Package prices listed on this page",
      ctx.brand?.mission || "A simple way to ask a question or book",
    ].filter(Boolean),
    testimonials: [],
    trustSignals: trustSignalsFor(ctx, category),
    faq: faqsFor(ctx, category, services),
    contact: {
      title: `Talk with ${name}`,
      body: `Share your timing, questions, and any estimate from the tool above. ${name} will reply with the next step for customers in ${location}.`,
      button: "Send my request →",
    },
    hours: ctx.hours,
    heroImage:
      opts.existingSite?.heroImage?.url && !opts.existingSite.heroImage.url.includes("hero-cutout.svg")
        ? opts.existingSite.heroImage
        : { key: "hero", url: "/images/hero.webp" },
    logoUrl: ctx.logoUrl || opts.existingSite?.logoUrl,
    theme,
    businessContext: ctx,
    category,
  };

  const snapshot: SiteVersionSnapshot = {
    version: nextVersionNum,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    promptUsed: prompt || offer,
    prompt: prompt || offer,
    vibe,
    siteData: snapshotSite(built),
    data: snapshotSite(built),
  };

  built.iterationHistory = [...prevHistory.slice(-9), snapshot];
  return built;
}

function rewriteHeroTone(site: CreativeSiteData, instruction: string, name: string) {
  const lower = instruction.toLowerCase();
  const ctx = site.businessContext;
  const customer = (ctx ? customerLabel(ctx) : "customers").split(",")[0]!.trim();
  const location = ctx ? locationLabel(ctx) : "";
  if (/warm|personal|friendly|kind|human/.test(lower)) {
    site.hero.headline = `${name}, made personal for ${customer}`;
    site.hero.subheadline = `A warmer welcome from ${name}${location ? ` in ${location}` : ""}. See the packages, check a starting price, and reach out when it feels right.`;
    site.hero.cta = "Say hello";
  } else if (/professional|formal|corporate|serious/.test(lower)) {
    site.hero.headline = `${name}: a clear offer, a clear price, a clear next step`;
    site.hero.subheadline = `${name} works with ${customer}${location ? ` in ${location}` : ""}. Review the scope, confirm the details, and we will follow up promptly.`;
    site.hero.cta = "Request details";
  } else if (/bold|confident|clear|punch|headline/.test(lower)) {
    site.hero.headline = `${name} — ${fullText(site.about.body)}`;
    site.hero.subheadline = `Know the offer, the starting price, and how to book. ${name} keeps the next step simple.`;
    site.hero.cta = "See packages";
  } else if (/luxury|premium|elevat/.test(lower)) {
    site.hero.headline = `${name}, considered service for ${fullText(customer)}`;
    site.hero.subheadline = `A more refined presentation of the same ${name} offer, with packages and pricing kept transparent.`;
  }
}

function applyPricingInstruction(site: CreativeSiteData, instruction: string) {
  const lower = instruction.toLowerCase();
  const amounts = [...instruction.matchAll(/\$\s?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*\/\s*mo)?/gi)].map((m) => m[0].replace(/\s+/g, ""));
  if (amounts.length) {
    site.services = site.services.map((svc, idx) => ({
      ...svc,
      price: amounts[idx] || amounts[amounts.length - 1] || svc.price,
    }));
    const first = parseMoney(site.services[0]?.price);
    if (first) site.interactiveApp.baseRate = Math.max(8, Math.round(first / 2));
    return;
  }
  let factor = 1;
  if (/raise pric|higher pric|increase pric|more premium|luxury pric/.test(lower)) factor = 1.25;
  if (/lower pric|affordable|budget|cheaper|less expensive/.test(lower)) factor = 0.8;
  if (factor !== 1) {
    site.services = site.services.map((svc) => {
      const n = parseMoney(svc.price);
      return n ? { ...svc, price: formatMoney(n * factor, svc.price) } : svc;
    });
    site.interactiveApp.baseRate = Math.max(8, Math.round(site.interactiveApp.baseRate * factor));
  }
  if (/clearer|tighten|what is included|what's included/.test(lower)) {
    site.services = site.services.map((svc) => ({
      ...svc,
      description: `${svc.description} Includes ${svc.features?.[0] || "the agreed scope"} and a confirmed price of ${svc.price}.`,
    }));
  }
}

function applyHoursInstruction(site: CreativeSiteData, instruction: string) {
  const hoursMatch = instruction.match(
    /(?:hours?|open|available)[:\s]+(.{6,80})|((?:mon|tue|wed|thu|fri|sat|sun|weekday|weekend)[^.]{0,70})/i,
  );
  const rawHours =
    hoursMatch?.[1]?.trim() ||
    hoursMatch?.[2]?.trim() ||
    (/saturday|sunday|weekend/.test(instruction.toLowerCase())
      ? instruction.replace(/^.*?(saturday|sunday|weekend)/i, "$1").trim()
      : "");
  const hours = rawHours.replace(/\bhours?\b/gi, "").replace(/\s+/g, " ").trim();
  if (!hours) return;
  site.hours = hours;
  if (site.businessContext) site.businessContext.hours = hours;
  const existing = site.faq.findIndex((f) => /hour/i.test(f.q));
  const entry = { q: "What are your hours?", a: hours };
  if (existing >= 0) site.faq[existing] = entry;
  else site.faq.splice(Math.min(3, site.faq.length), 0, entry);
  site.contact.body = `${site.contact.body} Hours: ${hours}`;
}

function applyAddSection(site: CreativeSiteData, instruction: string) {
  const match = instruction.match(/add (?:a |an )?(?:section|block|area)(?: about| for| on)?\s+(.+)/i);
  if (!match?.[1]) return;
  const topic = match[1].replace(/\.$/, "").trim();
  site.bentoFeatures = [
    ...site.bentoFeatures.slice(0, 2),
    {
      badge: "Added section",
      title: fullText(topic),
      description: `${site.businessContext?.businessName || "This business"} now includes a dedicated note about ${topic}, written for the same customers and offer as the rest of the site.`,
      highlight: "Added from your note",
    },
  ];
  site.faq.push({
    q: `Can you tell me more about ${fullText(topic)}?`,
    a: `Yes. ${topic} is part of how ${site.businessContext?.businessName || "we"} works with customers. Send a note in the form and we will confirm the details.`,
  });
}

/**
 * Applies a plain-English instruction to an existing site while preserving
 * the business's real context, services, and brand.
 */
export function iterateCreativeWebsite(
  current: CreativeSiteData,
  businessNameOrInstruction: string,
  instructionMaybe?: string,
  context?: WebsiteBusinessContext,
): CreativeSiteData {
  const instruction = (instructionMaybe ?? businessNameOrInstruction).trim();
  const businessName = instructionMaybe ? businessNameOrInstruction : current.businessContext?.businessName || "this business";
  const lower = instruction.toLowerCase();
  const next: CreativeSiteData = JSON.parse(JSON.stringify(current));
  next.businessContext = context ?? next.businessContext;
  if (next.businessContext) next.businessContext.businessName = businessName || next.businessContext.businessName;
  next.testimonials = [];

  if (/dark|cyber|neon|glass|futur|obsidian/.test(lower)) next.vibe = "cyber-glass";
  else if (/luxury|gold|emerald|serif|bespoke|high-ticket|affluent|premium look/.test(lower)) next.vibe = "editorial-luxury";
  else if (/minimal|clean|apple|linear|bento|swiss/.test(lower)) next.vibe = "bento-minimal";
  else if (/pop|playful|colorful|vibrant|creator|fun/.test(lower)) next.vibe = "kinetic-pop";
  else if (/brutal|bold look|yellow|poster/.test(lower)) next.vibe = "neo-brutalist";
  next.vibeId = next.vibe;

  const ctx = next.businessContext ?? { businessName };
  const category = next.category ?? detectBusinessCategory(ctx, instruction);
  next.category = category;

  if (/roi|saving|time-saved|simulator/.test(lower)) {
    next.interactiveApp = buildInteractiveAppConfig("roi-simulator", businessName, instruction, { category });
  } else if (/book|schedule|calendar|slot|appointment/.test(lower)) {
    next.interactiveApp = buildInteractiveAppConfig("booking-scheduler", businessName, instruction, { category });
  } else if (/bundle|shop|product|box|order|cart/.test(lower)) {
    next.interactiveApp = buildInteractiveAppConfig("product-configurator", businessName, instruction, { category });
  } else if (/quiz|recommend|match/.test(lower)) {
    next.interactiveApp = buildInteractiveAppConfig("ai-concierge-quiz", businessName, instruction, { category });
  } else if (/calculator|quote|estimate/.test(lower)) {
    next.interactiveApp = buildInteractiveAppConfig("quote-calculator", businessName, instruction, { category });
  }

  applyPricingInstruction(next, instruction);
  applyHoursInstruction(next, instruction);
  applyAddSection(next, instruction);
  rewriteHeroTone(next, instruction, businessName);

  if (/faq/.test(lower) && !/hour/.test(lower)) {
    next.faq.push({
      q: fullText(instruction.replace(/\.$/, "")),
      a: `Thanks for asking. ${businessName} can cover this as part of the offer on this page. Send the details in the contact form and we will confirm.`,
    });
  }

  next.announcement = `${businessName} · Updated from your latest note`;
  if (next.businessContext) next.theme = resolveTheme(next.businessContext, next.vibe);

  const prevHistory = current.iterationHistory ?? [];
  const nextVersionNum = prevHistory.length + 1;
  const snapData = snapshotSite(next);
  const snapshot: SiteVersionSnapshot = {
    version: nextVersionNum,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    promptUsed: instruction,
    prompt: instruction,
    vibe: next.vibe,
    siteData: snapData,
    data: snapData,
  };
  next.iterationHistory = [...prevHistory.slice(-9), snapshot];
  return next;
}

function themeForExport(site: CreativeSiteData) {
  const vibeObj = WEBSITE_VIBES.find((v) => v.id === site.vibe) ?? WEBSITE_VIBES[0]!;
  return {
    bg: site.theme?.background || vibeObj.previewColors.bg,
    card: vibeObj.previewColors.card,
    text: site.theme?.text || vibeObj.previewColors.text,
    primary: site.theme?.primary || vibeObj.previewColors.primary,
    accent: site.theme?.accent || vibeObj.previewColors.accent,
    heading: site.theme?.headingFont || "Space Grotesk",
    body: site.theme?.bodyFont || "Plus Jakarta Sans",
  };
}

/**
 * Exports the generated website as a standalone HTML file with the same
 * sections as the live preview and hosted view.
 */
export function downloadStandaloneSiteHtml(
  businessNameOrSite: string | CreativeSiteData,
  slugOrName?: string,
  siteOrSlug?: CreativeSiteData | string,
) {
  let businessName = "My Business";
  let slug = "my-business";
  let site: CreativeSiteData;

  if (typeof businessNameOrSite === "string" && siteOrSlug && typeof siteOrSlug === "object") {
    businessName = businessNameOrSite;
    slug = slugOrName || "my-business";
    site = siteOrSlug;
  } else if (typeof businessNameOrSite === "object" && businessNameOrSite) {
    site = businessNameOrSite;
    businessName = slugOrName || site.businessContext?.businessName || "My Business";
    slug = typeof siteOrSlug === "string" ? siteOrSlug : "my-business";
  } else {
    return;
  }

  const t = themeForExport(site);
  const app = site.interactiveApp ?? buildInteractiveAppConfig("quote-calculator", businessName, "");
  const logo = site.logoUrl
    ? `<img src="${escapeHtml(site.logoUrl)}" alt="${escapeHtml(businessName)} logo" style="height:48px;width:48px;object-fit:contain;background:#fff;border:2px solid #111;border-radius:12px;padding:2px" />`
    : "";
  const services = (site.services ?? [])
    .map(
      (svc) => `<article style="background:${t.card};border:2px solid #111;padding:20px">
        <p style="font-size:12px;font-weight:800;text-transform:uppercase">${escapeHtml(svc.badge || "")}</p>
        <h3>${escapeHtml(svc.title)}</h3>
        <p style="font-size:28px;font-weight:900">${escapeHtml(svc.price)}</p>
        <p>${escapeHtml(svc.description)}</p>
      </article>`,
    )
    .join("");
  const steps = (site.steps ?? [])
    .map((step, i) => `<li><strong>${i + 1}. ${escapeHtml(step.title)}</strong><p>${escapeHtml(step.body)}</p></li>`)
    .join("");
  const faqs = (site.faq ?? [])
    .map((f) => `<details style="border-bottom:1px solid #ccc;padding:12px 0"><summary style="font-weight:800;cursor:pointer">${escapeHtml(f.q)}</summary><p>${escapeHtml(f.a)}</p></details>`)
    .join("");
  const trust = (site.trustSignals ?? [])
    .map((item) => `<div style="background:${t.card};border:2px solid #111;padding:16px"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.body)}</p></div>`)
    .join("");
  const options = (app.options ?? [])
    .map((opt, idx) => `<option value="${opt.multiplier}" ${idx === 1 ? "selected" : ""}>${escapeHtml(opt.label)}</option>`)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(site.seo?.title || businessName)}</title>
  <meta name="description" content="${escapeHtml(site.seo?.description || "")}" />
  <link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(t.heading).replace(/%20/g, "+")}:wght@700;800&family=${encodeURIComponent(t.body).replace(/%20/g, "+")}:wght@500;700&display=swap" rel="stylesheet">
  <style>
    body { margin:0; font-family: '${t.body}', sans-serif; background:${t.bg}; color:${t.text}; }
    h1,h2,h3 { font-family: '${t.heading}', sans-serif; }
    a { color: inherit; }
    .wrap { max-width: 1080px; margin: 0 auto; padding: 0 20px; }
    .grid { display:grid; gap:20px; }
    @media (min-width: 800px) { .hero { grid-template-columns: 1fr 1fr; } .three { grid-template-columns: repeat(3, 1fr); } }
    .btn { display:inline-block; padding:12px 18px; background:${t.primary}; color:#131313; font-weight:800; text-decoration:none; border:2px solid #111; }
  </style>
</head>
<body>
  <div style="background:#131313;color:${t.primary};text-align:center;padding:10px;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase">
    ${escapeHtml(site.announcement || businessName)}
  </div>
  <header class="wrap" style="display:flex;justify-content:space-between;align-items:center;padding-top:20px;padding-bottom:20px;gap:16px">
    <div style="display:flex;align-items:center;gap:12px">${logo}<strong style="font-size:22px">${escapeHtml(businessName)}</strong></div>
    <a class="btn" href="#contact">${escapeHtml(site.hero?.cta || "Contact")}</a>
  </header>
  <main>
    <section class="wrap grid hero" style="padding:40px 20px;align-items:center">
      <div>
        <p style="font-weight:800;text-transform:uppercase;font-size:12px">${escapeHtml(site.hero?.eyebrow || "")}</p>
        <h1 style="font-size:48px;line-height:1.05;margin:8px 0">${escapeHtml(site.hero?.headline || businessName)}</h1>
        <p style="font-size:18px;line-height:1.5">${escapeHtml(site.hero?.subheadline || "")}</p>
        <p><a class="btn" href="#interactive-app">${escapeHtml(site.hero?.cta || "Get started")}</a>
        <a href="#services" style="margin-left:12px;font-weight:800">${escapeHtml(site.hero?.secondaryCta || "View packages")}</a></p>
      </div>
      <div id="interactive-app" style="background:${t.card};border:3px solid #111;padding:24px">
        <h2>${escapeHtml(app.title)}</h2>
        <p>${escapeHtml(app.subtitle)}</p>
        <label>${escapeHtml(app.sliderLabel)}: <span id="slider-val">${app.sliderDefault}</span> ${escapeHtml(app.unitLabel)}</label>
        <input id="calc-slider" type="range" min="${app.sliderMin}" max="${app.sliderMax}" value="${app.sliderDefault}" style="width:100%" oninput="updateCalc()" />
        <select id="calc-option" onchange="updateCalc()" style="width:100%;margin-top:12px;padding:8px">${options}</select>
        <p style="margin-top:16px;font-weight:800">${escapeHtml(app.resultLabel)}</p>
        <p id="calc-total" style="font-size:40px;font-weight:900;margin:0">$${Math.round(app.sliderDefault * app.baseRate)}</p>
        <a class="btn" href="#contact">${escapeHtml(app.ctaText)}</a>
      </div>
    </section>
    <section class="wrap" style="padding:32px 20px">
      <h2>Why customers choose ${escapeHtml(businessName)}</h2>
      <div class="grid three">${trust}</div>
    </section>
    <section class="wrap" style="padding:32px 20px">
      <h2>How it works</h2>
      <ol>${steps}</ol>
    </section>
    <section id="services" class="wrap" style="padding:32px 20px">
      <h2>Services and pricing</h2>
      <div class="grid three">${services}</div>
    </section>
    <section class="wrap" style="padding:32px 20px">
      <h2>${escapeHtml(site.about?.title || `About ${businessName}`)}</h2>
      <p>${escapeHtml(site.about?.body || "")}</p>
    </section>
    <section class="wrap" style="padding:32px 20px">
      <h2>Questions</h2>
      ${faqs}
    </section>
    <section id="contact" class="wrap" style="padding:40px 20px 64px">
      <h2>${escapeHtml(site.contact?.title || `Contact ${businessName}`)}</h2>
      <p>${escapeHtml(site.contact?.body || "")}</p>
      ${site.hours ? `<p><strong>Hours:</strong> ${escapeHtml(site.hours)}</p>` : ""}
      <form onsubmit="event.preventDefault(); alert('Thanks — this exported page cannot send messages by itself. Host it with your form handler or use the live 1 Click Business site.');">
        <p><input required placeholder="Name" style="width:100%;padding:10px" /></p>
        <p><input required type="email" placeholder="Email" style="width:100%;padding:10px" /></p>
        <p><textarea placeholder="How can we help?" style="width:100%;padding:10px" rows="4"></textarea></p>
        <button class="btn" type="submit">${escapeHtml(site.contact?.button || "Send")}</button>
      </form>
    </section>
  </main>
  <script>
    function updateCalc() {
      var v = Number(document.getElementById('calc-slider').value || 1);
      var m = Number(document.getElementById('calc-option').value || 1);
      document.getElementById('slider-val').textContent = v;
      document.getElementById('calc-total').textContent = '$' + Math.round(v * ${app.baseRate} * m);
    }
    updateCalc();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug || "my-business"}-webapp.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function siteNeedsUpgrade(site: Partial<CreativeSiteData> | null | undefined): boolean {
  if (!site?.interactiveApp || !site.bentoFeatures) return true;
  if (siteCopyHasEllipsis(site)) return true;
  if (site.testimonials?.some((t) => /jordan m|taylor r|alex k|verified customer/i.test(`${t.author} ${t.role}`))) return true;
  if (site.hero?.stats?.some((s) => /★|rating|4\.9/i.test(`${s.value} ${s.label}`))) return true;
  if (site.services?.some((s) => /starter launch pack|growth membership/i.test(s.title))) return true;
  if (/smarter, faster way to get real results/i.test(site.hero?.headline || "")) return true;
  if (/austin, tx & online/i.test(`${site.hero?.eyebrow || ""} ${site.announcement || ""}`)) return true;
  if (site.heroImage?.url?.includes("hero-cutout.svg")) return true;
  if (site.services?.some((s) => s.features?.some((f) => f === s.description))) return true;
  return false;
}
