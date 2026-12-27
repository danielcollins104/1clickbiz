export function SocialProofTicker({ className = "" }: { className?: string }) {
  return (
    <div
      className={`border-b-[3px] border-ink bg-sun py-2.5 px-4 flex flex-wrap items-center justify-between gap-3 text-ink text-xs font-black uppercase tracking-wider ${className}`}
    >
      <span>Free preview · 8 questions · website, brand, and plan outline</span>
      <span className="bg-paper px-2 py-0.5 border border-ink">Launch Pass $49 once · 0% revenue take</span>
    </div>
  );
}
