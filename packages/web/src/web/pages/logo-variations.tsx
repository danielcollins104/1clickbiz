import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { ArrowLeft, Loader2, Wand2 } from "lucide-react";
import { PageLoader } from "../components/protected-route";
import { ChooseButton } from "../components/viewers/common";
import {
  CURATED_LOGO_PALETTES,
  requestLogoTweak,
  requestLogoVariations,
  type GeneratedLogoConcept,
  type LogoVariation,
} from "../lib/ai-logo-engine";
import {
  readLocalLogoContent,
  saveLocalLogoConcepts,
  useBusiness,
  useBusinesses,
  useChoose,
} from "../queries/business";

type LogoContent = {
  chosen?: number;
  concepts?: GeneratedLogoConcept[];
  variations?: LogoVariation[];
  chosenVariation?: number;
  variationSourceId?: string;
};

export default function LogoVariationsPage() {
  const params = new URLSearchParams(useSearch());
  const { data: list, isLoading: listLoading } = useBusinesses();
  const bizId = Number(params.get("b")) || list?.[0]?.id;
  const { data, isLoading: bizLoading } = useBusiness(bizId);
  const choose = useChoose();
  const chosenFromUrl = params.get("c");
  const [content, setContent] = useState<LogoContent>({});
  const [variations, setVariations] = useState<LogoVariation[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tweakPrompt, setTweakPrompt] = useState("");
  const [isTweaking, setIsTweaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const palette = CURATED_LOGO_PALETTES[0]!;
  const bizName = data?.business.name || "Brand";
  const query = bizId ? `?b=${bizId}` : "";

  const chosen = useMemo(() => {
    if (chosenFromUrl != null && chosenFromUrl !== "" && !Number.isNaN(Number(chosenFromUrl))) {
      return Number(chosenFromUrl);
    }
    return typeof content.chosen === "number" ? content.chosen : 0;
  }, [chosenFromUrl, content.chosen]);

  const concepts = (content.concepts ?? []) as GeneratedLogoConcept[];
  const chosenConcept = concepts[chosen] ?? concepts[0];
  const headerConcept = variations[selected] ?? chosenConcept;

  const refreshFromStorage = () => {
    if (!bizId) return null;
    const local = readLocalLogoContent(bizId) as LogoContent | null;
    const remote = (data?.assets?.["logo-generation"]?.content ?? {}) as LogoContent;
    const next = local?.concepts?.length ? local : remote;
    setContent(next);
    return next;
  };

  useEffect(() => {
    refreshFromStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bizId, data]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!bizId) {
        setLoading(false);
        return;
      }
      const latest = (readLocalLogoContent(bizId) as LogoContent | null) ?? content;
      const listConcepts = (latest.concepts ?? []) as GeneratedLogoConcept[];
      const index =
        chosenFromUrl != null && chosenFromUrl !== "" && !Number.isNaN(Number(chosenFromUrl))
          ? Number(chosenFromUrl)
          : typeof latest.chosen === "number"
            ? latest.chosen
            : 0;
      const source = listConcepts[index] ?? listConcepts[0];
      if (!source) {
        setLoading(false);
        return;
      }
      if (
        Array.isArray(latest.variations) &&
        latest.variations.length > 0 &&
        latest.variationSourceId === source.id
      ) {
        if (!cancelled) {
          setVariations(latest.variations);
          setSelected(typeof latest.chosenVariation === "number" ? latest.chosenVariation : 0);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      const next = await requestLogoVariations({
        concept: source,
        businessName: bizName,
        palette,
      });
      if (cancelled) return;
      setVariations(next);
      setSelected(0);
      saveLocalLogoConcepts(bizId, listConcepts, index, {
        variations: next,
        chosenVariation: 0,
        variationSourceId: source.id,
      });
      refreshFromStorage();
      setLoading(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bizId, chosenFromUrl, chosenConcept?.id]);

  const pickVariation = (idx: number) => {
    const picked = variations[idx];
    if (!picked || !bizId || !chosenConcept) return;
    setSelected(idx);
    const nextConcepts = concepts.map((c, i) =>
      i === chosen ? { ...c, ...picked, id: chosenConcept.id } : c,
    );
    saveLocalLogoConcepts(bizId, nextConcepts, chosen, {
      variations,
      chosenVariation: idx,
      variationSourceId: chosenConcept.id,
    });
    refreshFromStorage();
    choose.mutate({ id: bizId, tool: "logo-generation", index: chosen });
    setNotice(`Using ${picked.variationLabel.toLowerCase()} of your chosen logo.`);
  };

  const handleTweak = async () => {
    const adjustment = tweakPrompt.trim();
    const current = variations[selected] ?? chosenConcept;
    if (!adjustment || !current || !bizId) return;
    setIsTweaking(true);
    setError(null);
    setNotice(null);
    try {
      const tweaked = await requestLogoTweak({
        concept: current,
        businessName: bizName,
        adjustment,
        palette,
      });
      const nextConcepts = (concepts.length ? concepts : [tweaked]).map((c, i) => (i === chosen ? tweaked : c));
      const nextVars = await requestLogoVariations({
        concept: tweaked,
        businessName: bizName,
        palette,
      });
      setVariations(nextVars);
      setSelected(0);
      saveLocalLogoConcepts(bizId, nextConcepts, chosen, {
        variations: nextVars,
        chosenVariation: 0,
        variationSourceId: tweaked.id,
      });
      refreshFromStorage();
      setTweakPrompt("");
      setNotice("Updated this logo from your prompt. The versions below match the new mark.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not adjust that logo. Try again.");
    } finally {
      setIsTweaking(false);
    }
  };

  if (listLoading || (bizId && bizLoading && !content.concepts)) {
    return <PageLoader label="Opening logo variations" />;
  }

  if (!chosenConcept) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="display text-4xl">Pick a logo first.</h1>
        <Link to={`/dashboard/logo-generation${query}`} className="btn mt-6">
          Back to logo options
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink/20 pb-4">
        <Link
          to={`/dashboard/logo-generation${query}`}
          className="ulink inline-flex items-center gap-2 text-sm font-extrabold uppercase"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={3} /> Back to logo options
        </Link>
        <span className="bg-ink px-2.5 py-1 text-xs font-black uppercase text-sun">
          Variations of the logo you chose
        </span>
      </div>

      <header className="mt-5 grid gap-6 border-b-[3px] border-ink pb-6 md:grid-cols-[160px_1fr] md:items-center">
        <img
          src={headerConcept?.image?.url}
          alt="The logo you chose"
          className="b3 hard aspect-square w-full bg-white object-contain"
        />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em]">Chosen logo · {bizName}</p>
          <h1 className="display mt-1 text-4xl md:text-5xl">Versions of this logo</h1>
          <p className="mt-2 max-w-3xl font-semibold">
            These are variations of the mark you picked, not a new set of unrelated concepts. Choose the version you want on your site, or describe a change below.
          </p>
        </div>
      </header>

      {loading ? (
        <p className="mt-8 flex items-center gap-2 font-extrabold">
          <Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} /> Making versions of your chosen logo…
        </p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {variations.map((item, i) => {
            const isSelected = i === selected;
            return (
              <article key={item.id || i} className={`b3 hard flex flex-col ${isSelected ? "bg-sun/25 ring-4 ring-ink" : "bg-paper"}`}>
                <div className="flex items-center justify-between gap-2 border-b-[3px] border-ink px-4 py-2.5">
                  <span className="font-black text-xs uppercase">{item.variationLabel}</span>
                  <span className="bg-mint px-2 py-0.5 text-[10px] font-black uppercase">Same logo</span>
                </div>
                <div className="m-4 aspect-square border-[3px] border-ink bg-white">
                  <img src={item.image?.url} alt={item.variationLabel} className="h-full w-full object-contain" />
                </div>
                <p className="px-4 pb-3 text-xs font-semibold text-ink/80">{item.variationHint}</p>
                <div className="mt-auto border-t-[3px] border-ink p-4">
                  <ChooseButton selected={isSelected} disabled={choose.isPending} onClick={() => pickVariation(i)} />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section className="b3 hard mt-8 bg-paper p-5 md:p-6">
        <p className="text-xs font-black uppercase tracking-wider">Adjust this chosen logo</p>
        <h2 className="display mt-1 text-2xl">Tweak it with a text prompt</h2>
        <p className="mt-1 text-sm font-semibold text-ink/80">
          Describe a change to the version you have selected. The other logo options stay as they are.
        </p>
        <form
          className="mt-4 flex flex-col gap-3 md:flex-row md:items-center"
          onSubmit={(e) => {
            e.preventDefault();
            void handleTweak();
          }}
        >
          <label htmlFor="logo-variation-tweak" className="sr-only">
            Describe how to adjust the chosen logo
          </label>
          <input
            id="logo-variation-tweak"
            className="input flex-1 font-semibold text-sm"
            maxLength={400}
            value={tweakPrompt}
            onChange={(e) => setTweakPrompt(e.target.value)}
            placeholder="Describe the change"
            disabled={isTweaking}
          />
          <button type="submit" className="btn btn-yellow shrink-0 font-black" disabled={isTweaking || !tweakPrompt.trim()}>
            {isTweaking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Adjusting this logo…
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" /> Adjust this logo
              </>
            )}
          </button>
        </form>
        {notice && <p className="mt-3 text-sm font-extrabold">{notice}</p>}
        {error && (
          <p role="alert" className="mt-3 text-sm font-extrabold">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
