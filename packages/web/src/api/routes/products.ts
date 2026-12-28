import { z } from "zod";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { FEATURED_ENGINE_SLUGS, PRODUCTS, isHiddenEngine } from "../catalog";

const storefront = PRODUCTS.filter(
  (p) => p.category === "Bundle" || (FEATURED_ENGINE_SLUGS as readonly string[]).includes(p.slug),
);

export const products = {
  list: base.handler(() => ({ products: storefront })),
  get: base.input(z.object({ slug: z.string() })).handler(({ input }) => {
    if (isHiddenEngine(input.slug) || input.slug === "phase-1-launch") {
      throw new ORPCError("NOT_FOUND", { message: "Product not found" });
    }
    const product = PRODUCTS.find((p) => p.slug === input.slug);
    if (!product) throw new ORPCError("NOT_FOUND", { message: "Product not found" });
    const related = storefront
      .filter((p) => p.slug !== product.slug)
      .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
      .slice(0, 4);
    return { product, related };
  }),
};
