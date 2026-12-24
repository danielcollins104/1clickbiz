import { useRef, type PointerEvent } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { Product } from "../../api/catalog";

type StepNavProps = {
  tool: Product;
  prevTool: Product | null;
  nextTool: Product | null;
  bizId?: number;
  totalSteps: number;
  prevDone?: boolean;
};

function shortName(tool: Product) {
  return tool.name.replace(/^1-Click\s+/i, "");
}

function hrefFor(slug: string, bizId?: number) {
  return `/dashboard/${slug}${bizId ? `?b=${bizId}` : ""}`;
}

export function StepNav({ tool, prevTool, nextTool, bizId, totalSteps, prevDone }: StepNavProps) {
  const [, setLocation] = useLocation();
  const start = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  const go = (target: Product | null) => {
    if (!target) return;
    setLocation(hrefFor(target.slug, bizId));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    start.current = { x: e.clientX, y: e.clientY };
    suppressClick.current = false;
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
    suppressClick.current = true;
    if (dx < 0) go(nextTool);
    else go(prevTool);
  };

  return (
    <div className="border-b-2 border-ink/20 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/dashboard${bizId ? `?b=${bizId}` : ""}`}
          className="ulink inline-flex items-center gap-2 text-sm font-extrabold uppercase"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={3} /> Back to Dashboard
        </Link>

        {/* Desktop: previous is a revisit action, current is a location, next is the forward CTA */}
        <nav className="hidden items-center gap-2 md:flex" aria-label="Launch steps">
          {prevTool && (
            <Link to={hrefFor(prevTool.slug, bizId)} className="btn btn-sm btn-quiet text-xs font-black">
              <ArrowLeft className="h-3.5 w-3.5" />
              Revisit #{prevTool.num} {shortName(prevTool)}
            </Link>
          )}
          <span className="bg-ink px-2.5 py-1 text-xs font-black uppercase text-sun">
            You are here · Step {tool.num} of {totalSteps}
          </span>
          {nextTool ? (
            <Link to={hrefFor(nextTool.slug, bizId)} className="btn btn-sm btn-yellow text-xs font-black">
              Continue to #{nextTool.num} {shortName(nextTool)} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link to={`/dashboard${bizId ? `?b=${bizId}` : ""}`} className="btn btn-sm btn-yellow text-xs font-black">
              Finish · Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </nav>
      </div>

      {/* Mobile: overlapping card stack, swipe to move. Not a carousel. */}
      <nav className="mt-3 md:hidden" aria-label="Launch steps">
        <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-ink">
          Swipe the stack · previous, now, next
        </p>
        <div
          className="step-stack"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            start.current = null;
          }}
          onClickCapture={(e) => {
            if (!suppressClick.current) return;
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }}
        >
          {prevTool && (
            <Link
              to={hrefFor(prevTool.slug, bizId)}
              className="step-stack-card step-stack-prev"
              aria-label={`Revisit previous step ${prevTool.num}: ${shortName(prevTool)}`}
            >
              <span className="step-stack-kicker">
                {prevDone ? (
                  <>
                    <Check className="h-3 w-3" strokeWidth={3} /> Done · tap to revisit
                  </>
                ) : (
                  "Previous · tap to revisit"
                )}
              </span>
              <span className="step-stack-title">
                #{prevTool.num} {shortName(prevTool)}
              </span>
            </Link>
          )}

          <div className="step-stack-card step-stack-now" aria-current="step">
            <span className="step-stack-kicker">You are here · Step {tool.num} of {totalSteps}</span>
            <span className="step-stack-title">{shortName(tool)}</span>
            <span className="step-stack-hint">Stay on this step, or go forward</span>
          </div>

          {nextTool ? (
            <Link
              to={hrefFor(nextTool.slug, bizId)}
              className="step-stack-card step-stack-next"
              aria-label={`Continue to next step ${nextTool.num}: ${shortName(nextTool)}`}
            >
              <span className="step-stack-kicker">Next · tap to continue</span>
              <span className="step-stack-title">
                #{nextTool.num} {shortName(nextTool)}
              </span>
            </Link>
          ) : (
            <Link
              to={`/dashboard${bizId ? `?b=${bizId}` : ""}`}
              className="step-stack-card step-stack-next"
              aria-label="Finish and return to dashboard"
            >
              <span className="step-stack-kicker">Last step · tap to finish</span>
              <span className="step-stack-title">Back to dashboard</span>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
