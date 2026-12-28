import { Check } from "lucide-react";
import type { Product } from "../../api/catalog";

export function ProductReviews({ currentProduct }: { currentProduct: Product }) {
  return (
    <section className="border-t-[3px] border-ink bg-cream px-4 py-12 md:px-8">
      <div className="mx-auto max-w-[1400px]">
        <p className="text-xs font-black uppercase tracking-[0.2em]">What this engine produces</p>
        <h2 className="display mt-2 text-4xl md:text-5xl">{currentProduct.name}</h2>
        <p className="mt-3 max-w-2xl font-semibold">{currentProduct.description}</p>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {currentProduct.features.map((feature) => (
            <li key={feature} className="b3 flex items-start gap-2 bg-paper p-3 text-sm font-bold">
              <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={3} />
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
