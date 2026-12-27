import { PRODUCTS, isHiddenEngine, type Product } from "../../api/catalog";

/** Visible launch tools in catalogue order. Hidden engines stay in PRODUCTS but off the main directory. */
export const TOOLS: Product[] = PRODUCTS.filter((p) => p.category !== "Bundle" && !isHiddenEngine(p.slug)).sort((a, b) =>
  a.num.localeCompare(b.num),
);
export const toolBySlug = (slug: string) =>
  PRODUCTS.find((t) => t.slug === slug && t.category !== "Bundle") ?? TOOLS.find((t) => t.slug === slug);

export type Img = { key: string; url?: string } | null | undefined;

/** Status → label + colour for chips. */
export const STATUS: Record<string, { label: string; cls: string }> = {
  locked: { label: "Locked", cls: "bg-paper" },
  idle: { label: "Not run", cls: "bg-paper" },
  running: { label: "Building", cls: "bg-sun" },
  done: { label: "Ready", cls: "bg-mint" },
  error: { label: "Failed", cls: "bg-ink text-sun" },
};
