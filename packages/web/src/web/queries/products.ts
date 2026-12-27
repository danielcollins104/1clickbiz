import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { FEATURED_ENGINE_SLUGS, PRODUCTS, isHiddenEngine } from "../../api/catalog";

const STOREFRONT = PRODUCTS.filter(
  (p) => p.category === "Bundle" || (FEATURED_ENGINE_SLUGS as readonly string[]).includes(p.slug),
);

export function useProducts() {
  const opts = orpc.products.list.queryOptions({ staleTime: 5 * 60_000 });
  return useQuery({
    ...opts,
    initialData: { products: STOREFRONT },
    queryFn: async (ctx) => {
      try {
        const res = await opts.queryFn(ctx);
        if (res && res.products && Array.isArray(res.products)) {
          return res;
        }
      } catch (err) {
        console.warn("[useProducts] remote fetch failed, using local catalog", err);
      }
      return { products: STOREFRONT };
    },
  });
}

export function useProduct(slug: string) {
  const opts = orpc.products.get.queryOptions({ input: { slug }, staleTime: 5 * 60_000 });
  const localProduct = isHiddenEngine(slug) ? undefined : PRODUCTS.find((p) => p.slug === slug);
  const localRelated = STOREFRONT.filter((p) => p.slug !== slug).slice(0, 3);
  const fallback = localProduct ? { product: localProduct, related: localRelated } : null;

  return useQuery({
    ...opts,
    initialData: fallback ?? undefined,
    queryFn: async (ctx) => {
      try {
        const res = await opts.queryFn(ctx);
        if (res && res.product) {
          return res;
        }
      } catch (err) {
        console.warn(`[useProduct] remote fetch failed for ${slug}`, err);
      }
      return fallback;
    },
  });
}
