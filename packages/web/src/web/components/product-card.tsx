import { Link, useLocation } from "wouter";
import { ArrowUpRight, Zap, Sparkles } from "lucide-react";
import { BUNDLE_SLUG, PRODUCTS, type Product } from "../../api/catalog";
import { useCart } from "../lib/cart";
import { money } from "../lib/format";
import { ProductArt } from "./product-art";
import { WishlistButton } from "./WishlistButton";

const PRODUCTS_LAUNCH = PRODUCTS.find((p) => p.slug === BUNDLE_SLUG)!;

/** Horizontal compact card — featured subscription engine card. */
export function ArrivalCard({ p }: { p: Product }) {
  const { add } = useCart();
  const [, navigate] = useLocation();
  const isPlan = p.category === "Bundle";
  const priceSuffix = p.billing === "one_time" ? " once" : p.billing === "year" ? "/yr" : p.billing === "month" || isPlan ? "/mo" : "";
  return (
    <div className="card card-lift group flex gap-4 bg-paper p-3">
      <div className="relative block w-28 shrink-0 sm:w-32">
        <Link to={`/product/${p.slug}`} className="block">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" className="b3 aspect-[4/5] w-full object-cover" />
          ) : (
            <ProductArt tone={p.tone} icon={p.icon} num={p.num} size="card" className="aspect-[4/5] w-full" />
          )}
        </Link>
        <div className="absolute top-1.5 right-1.5 z-10">
          <WishlistButton product={p} size="sm" />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink">
          {isPlan ? p.name : "Included in Launch Pass"}
        </span>
        <Link to={`/product/${p.slug}`} className="mt-1.5 block">
          <h3 className="display line-clamp-2 text-base leading-tight hover:underline">{p.name}</h3>
        </Link>
        <p className="mt-1 line-clamp-2 text-xs font-semibold text-muted">{p.tagline}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span className="display text-xl">
            {isPlan ? money(p.price) : "Launch Pass"}
            <span className="font-sans text-sm font-bold normal-case">{isPlan ? priceSuffix : ""}</span>
          </span>
          <button
            type="button"
            aria-label={`Subscribe to ${p.name}`}
            onClick={() => {
              if (isPlan) {
                add(p, { open: false });
                navigate("/subscribe");
              } else {
                navigate(`/product/${p.slug}`);
              }
            }}
            className="btn btn-sm btn-yellow !px-2.5 text-xs font-black cursor-pointer"
          >
            {isPlan ? "Checkout" : "Preview"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Tall editorial card with photography — popular subscription engine card. */
export function BestSellerCard({ p, rank }: { p: Product; rank: number }) {
  const { add } = useCart();
  const [, navigate] = useLocation();
  return (
    <div className="group relative">
      <div className="relative">
        <Link to={`/product/${p.slug}`} className="block">
          <div className="b3 hard relative aspect-[3/4] overflow-hidden bg-ink transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1">
            {p.image ? (
              <img
                src={p.image}
                alt={p.name}
                className="h-full w-full object-cover grayscale-0 transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <ProductArt tone={p.tone} icon={p.icon} num={p.num} className="h-full w-full border-0" />
            )}
            <span className="display absolute left-3 top-3 bg-sun px-2 py-1 text-2xl b3">#{rank}</span>
            <span className="absolute right-3 bottom-3 grid h-10 w-10 place-items-center bg-paper b3 opacity-0 transition-opacity group-hover:opacity-100">
              <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
            </span>
          </div>
        </Link>
        <div className="absolute right-3 top-3 z-10">
          <WishlistButton product={p} size="sm" />
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/product/${p.slug}`}>
            <h3 className="display text-xl leading-none hover:underline">{p.name}</h3>
          </Link>
          <p className="mt-1 line-clamp-1 text-sm font-semibold text-muted">{p.tagline}</p>
          <p className="display mt-2 text-lg">
            {p.category === "Bundle" ? money(p.price) : "In Launch Pass"}
            <span className="font-sans text-sm normal-case">{p.billing === "one_time" ? " once" : p.billing === "year" ? "/yr" : p.category === "Bundle" ? "/mo" : ""}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            add(p.category === "Bundle" ? p : PRODUCTS_LAUNCH, { open: false });
            navigate("/subscribe");
          }}
          className="btn btn-sm btn-yellow shrink-0 font-black shadow-[2px_2px_0px_#000] cursor-pointer"
        >
          <Zap className="h-3.5 w-3.5 fill-ink" /> {p.category === "Bundle" ? "Checkout" : "Launch Pass"}
        </button>
      </div>
    </div>
  );
}

/** Grid card for the tools & subscriptions directory. */
export function GridCard({ p }: { p: Product }) {
  const { add } = useCart();
  const [, navigate] = useLocation();
  const isPlan = p.category === "Bundle";
  const priceSuffix = p.billing === "one_time" ? " once" : p.billing === "year" ? "/yr" : "/mo";
  return (
    <div className="card card-lift flex flex-col bg-paper">
      <div className="relative block overflow-hidden border-b-[3px] border-ink">
        <Link to={`/product/${p.slug}`} className="block">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-500 hover:scale-105" />
          ) : (
            <ProductArt tone={p.tone} icon={p.icon} num={p.num} size="md" className="aspect-square w-full border-0" />
          )}
        </Link>
        <span className="display absolute left-3 top-3 bg-paper px-2 py-0.5 text-lg b3">{p.num}</span>
        <div className="absolute right-3 top-3 z-10">
          <WishlistButton product={p} size="sm" />
        </div>
        <span className="absolute bottom-3 right-3 bg-ink px-2 py-0.5 text-xs font-extrabold uppercase tracking-wider text-sun">
          {p.slug === BUNDLE_SLUG ? "Pay once · Best value" : isPlan ? "Optional hosting" : "Included in Launch Pass"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <span className="text-xs font-extrabold uppercase tracking-widest">
          {p.slug === BUNDLE_SLUG ? "Launch Pass · one-time" : isPlan ? "Keep It Live · optional" : `${p.category} engine`}
        </span>
        <Link to={`/product/${p.slug}`}>
          <h3 className="display mt-1 text-xl hover:underline">{p.name}</h3>
        </Link>
        <p className="mt-1 text-sm font-semibold text-muted">{p.tagline}</p>
        <div className="mt-auto flex flex-col gap-3 pt-4">
          <span className="display text-2xl whitespace-nowrap">
            {isPlan ? money(p.price) : "Included"}
            <span className="font-sans text-sm normal-case">{isPlan ? priceSuffix : " in Launch Pass"}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              add(isPlan ? p : PRODUCTS_LAUNCH, { open: false });
              navigate("/subscribe");
            }}
            className="btn btn-sm btn-yellow w-full font-black shadow-[2px_2px_0px_#000] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={3} /> {isPlan ? "Checkout" : "Get Launch Pass"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton({ className = "h-40" }: { className?: string }) {
  return <div className={`b3 animate-pulse bg-cream ${className}`} />;
}
