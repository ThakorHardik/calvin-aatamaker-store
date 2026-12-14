"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Home,
  Leaf,
  Lock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { RealProduct } from "./homepage-product-collection";

export type SelectorOptionMatch = {
  productId: string;
  priority: number;
  explanation?: string;
};

export type SelectorOption = {
  id: string;
  label: string;
  sub?: string;
  icon?: string;
  isEnabled?: boolean;
  sortOrder?: number;
  matches?: SelectorOptionMatch[];
};

export type SelectorQuestion = {
  id: string;
  title: string;
  description?: string;
  helperText?: string;
  required?: boolean;
  isEnabled?: boolean;
  sortOrder?: number;
  options: SelectorOption[];
};

export type SelectorProductEntry = {
  productId: string;
  isEnabled?: boolean;
  sortOrder?: number;
};

export const SELECTOR_ICON_MAP: Record<string, LucideIcon> = {
  Users,
  Home,
  SlidersHorizontal,
  Sparkles,
  Zap,
  ShieldCheck,
  Wheat,
  Leaf,
  Cpu,
  Lock,
};

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

interface ProductFinderProps {
  products: RealProduct[];
  content?: Record<string, unknown>;
}

export default function HomepageProductFinder({
  products,
  content,
}: ProductFinderProps) {
  const badgeText =
    typeof content?.badgeText === "string" && content.badgeText.trim().length > 0
      ? content.badgeText
      : "SMART PRODUCT SELECTOR";

  const headline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Find Your Ideal Aatamaker";

  const supportingHeading =
    typeof content?.supportingHeading === "string" && content.supportingHeading.trim().length > 0
      ? content.supportingHeading
      : "The right fit for your home starts here.";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Tell us a little about your family and kitchen. We'll help you discover the Aatamaker that best matches your everyday flour requirements.";

  const continueLabel =
    typeof content?.continueLabel === "string" && content.continueLabel.trim().length > 0
      ? content.continueLabel
      : "Continue";

  const backLabel =
    typeof content?.backLabel === "string" && content.backLabel.trim().length > 0
      ? content.backLabel
      : "Back";

  const resultHeading =
    typeof content?.resultHeading === "string" && content.resultHeading.trim().length > 0
      ? content.resultHeading
      : "YOUR RECOMMENDED MATCH";

  const viewProductLabel =
    typeof content?.viewProductLabel === "string" && content.viewProductLabel.trim().length > 0
      ? content.viewProductLabel
      : "View Product";

  const changeAnswersLabel =
    typeof content?.changeAnswersLabel === "string" && content.changeAnswersLabel.trim().length > 0
      ? content.changeAnswersLabel
      : "Change Answers";

  const startAgainLabel =
    typeof content?.startAgainLabel === "string" && content.startAgainLabel.trim().length > 0
      ? content.startAgainLabel
      : "Start Again";

  const defaultExplanation =
    typeof content?.resultExplanation === "string" && content.resultExplanation.trim().length > 0
      ? content.resultExplanation
      : typeof content?.recommendation_summary === "string" && content.recommendation_summary.trim().length > 0
      ? content.recommendation_summary
      : "Matched to your household and kitchen preferences from our current collection.";

  const showAlternatives = content?.showAlternatives !== false;
  const maxAlternatives = Math.max(0, Math.min(4, Number(content?.maxAlternatives ?? 2) || 2));

  // Eligible products from selectorProducts or active catalogue
  const eligibleProducts = useMemo(() => {
    const rawEntries = Array.isArray(content?.selectorProducts)
      ? (content.selectorProducts as SelectorProductEntry[])
      : [];

    if (rawEntries.length > 0) {
      return rawEntries
        .filter((e) => e && e.isEnabled !== false && e.productId)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((e) => products.find((p) => p.id === e.productId) || null)
        .filter((p): p is RealProduct => p !== null);
    }
    return products;
  }, [content?.selectorProducts, products]);

  // Questions (new structured array or legacy q1/q2 fallback)
  const questions: SelectorQuestion[] = useMemo(() => {
    if (Array.isArray(content?.questions) && content.questions.length > 0) {
      return (content.questions as SelectorQuestion[])
        .filter((q) => q && q.isEnabled !== false && Boolean(q.title?.trim()))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((q) => ({
          ...q,
          options: (q.options || [])
            .filter((o) => o && o.isEnabled !== false && Boolean(o.label?.trim()))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        }))
        .filter((q) => q.options.length > 0);
    }

    const q1Label =
      typeof content?.q1_label === "string" && content.q1_label.trim().length > 0
        ? content.q1_label
        : "Family size / daily flour requirement";
    const q2Label =
      typeof content?.q2_label === "string" && content.q2_label.trim().length > 0
        ? content.q2_label
        : "Kitchen Priority & Placement";

    return [
      {
        id: "q1",
        title: q1Label,
        required: true,
        isEnabled: true,
        sortOrder: 0,
        options: [
          { id: "small", label: "2–4 Members", sub: "1–2 kg / day", icon: "Users" },
          { id: "medium", label: "4–8 Members", sub: "3–5 kg / day", icon: "Users" },
          { id: "large", label: "Joint Family", sub: "6+ kg / day", icon: "Home" },
        ],
      },
      {
        id: "q2",
        title: q2Label,
        required: true,
        isEnabled: true,
        sortOrder: 1,
        options: [
          { id: "compact", label: "Slim Profile", sub: "Modular fit", icon: "SlidersHorizontal" },
          { id: "custom", label: "Bespoke Art", sub: "Custom front", icon: "Sparkles" },
          { id: "performance", label: "High Speed", sub: "Multi-grain", icon: "Zap" },
        ],
      },
    ];
  }, [content]);

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const safeStepIndex = questions.length > 0 ? Math.min(stepIndex, questions.length - 1) : 0;
  const currentQuestion = questions[safeStepIndex] ?? null;

  const recommendation = useMemo(() => {
    if (eligibleProducts.length === 0) {
      return { primary: null, alternatives: [] as RealProduct[], explanation: defaultExplanation };
    }

    const scores = new Map<string, number>();
    const explanations: string[] = [];
    for (const p of eligibleProducts) {
      scores.set(p.id, 0);
    }

    for (const q of questions) {
      const selectedOptId = answers[q.id];
      if (!selectedOptId) continue;
      const opt = q.options.find((o) => o.id === selectedOptId);
      if (!opt || !Array.isArray(opt.matches)) continue;
      for (const m of opt.matches) {
        if (scores.has(m.productId)) {
          scores.set(m.productId, (scores.get(m.productId) ?? 0) + (Number(m.priority) || 0));
          if (m.explanation?.trim()) {
            explanations.push(m.explanation.trim());
          }
        }
      }
    }

    const maxScore = Math.max(...Array.from(scores.values()), 0);
    const ranked = [...eligibleProducts].sort((a, b) => {
      const diff = (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0);
      return diff;
    });

    const defaultId = typeof content?.defaultProductId === "string" ? content.defaultProductId : "";
    const defaultProd = eligibleProducts.find((p) => p.id === defaultId) || eligibleProducts[0];

    const primary = maxScore > 0 ? ranked[0] : defaultProd;
    const alternatives = ranked.filter((p) => p.id !== primary.id).slice(0, maxAlternatives);

    return {
      primary,
      alternatives,
      explanation: explanations[0] || defaultExplanation,
    };
  }, [eligibleProducts, questions, answers, content?.defaultProductId, maxAlternatives, defaultExplanation]);

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    setValidationError(null);
  };

  const handleContinue = () => {
    if (!currentQuestion) return;
    if (currentQuestion.required !== false && !answers[currentQuestion.id]) {
      setValidationError("Please select an option to continue.");
      return;
    }
    setValidationError(null);
    if (safeStepIndex < questions.length - 1) {
      setStepIndex(safeStepIndex + 1);
    } else {
      setShowResults(true);
    }
  };

  const handleBack = () => {
    setValidationError(null);
    if (showResults) {
      setShowResults(false);
      return;
    }
    if (safeStepIndex > 0) {
      setStepIndex(safeStepIndex - 1);
    }
  };

  const handleStartAgain = () => {
    setAnswers({});
    setStepIndex(0);
    setShowResults(false);
    setValidationError(null);
  };

  if (questions.length === 0 || eligibleProducts.length === 0) return null;

  return (
    <section
      id="product-finder"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FBF8F4] px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      aria-labelledby="product-finder-heading"
    >
      <div className="mx-auto max-w-5xl">
        {/* Introduction */}
        <div className="mx-auto max-w-2xl text-center mb-10 sm:mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
            {badgeText}
          </p>
          <h2
            id="product-finder-heading"
            className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242424]"
          >
            {headline}
          </h2>
          <p className="mt-2.5 text-base sm:text-lg font-medium text-[#242424]">
            {supportingHeading}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#5E5854]">
            {subtitle}
          </p>
        </div>

        {/* Questionnaire or Results */}
        {!showResults && currentQuestion ? (
          <div className="rounded-3xl border border-[#EAE3D8] bg-white p-5 sm:p-8 lg:p-10 shadow-[0_8px_30px_rgba(36,36,36,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-[#F0EAE0]">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C82026] tabular-nums">
                  {String(safeStepIndex + 1).padStart(2, "0")} / {String(questions.length).padStart(2, "0")}
                </span>
                <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#242424]">
                  {currentQuestion.title}
                </h3>
                {currentQuestion.description && (
                  <p className="mt-1 text-sm text-[#5E5854]">{currentQuestion.description}</p>
                )}
              </div>
              {currentQuestion.helperText && (
                <span className="text-xs text-[#6B6661]">{currentQuestion.helperText}</span>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
              {currentQuestion.options.map((opt) => {
                const isSelected = answers[currentQuestion.id] === opt.id;
                const Icon = opt.icon && SELECTOR_ICON_MAP[opt.icon] ? SELECTOR_ICON_MAP[opt.icon] : null;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(currentQuestion.id, opt.id)}
                    aria-pressed={isSelected}
                    className={`group flex flex-col items-start justify-between rounded-2xl border p-4 sm:p-5 text-left transition-all min-h-[96px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C82026] ${
                      isSelected
                        ? "border-[#C82026] bg-[#FFF8F7] ring-2 ring-[#C82026]/20"
                        : "border-[#E5DDD0] bg-[#FBF8F4]/50 hover:border-[#C82026]/40 hover:bg-white"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      {Icon ? (
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                            isSelected
                              ? "border-[#C82026] bg-[#C82026] text-white"
                              : "border-[#E5DDD0] bg-white text-[#C82026]"
                          }`}
                        >
                          <Icon size={17} />
                        </div>
                      ) : (
                        <span />
                      )}
                      {isSelected && <CheckCircle2 size={18} className="text-[#C82026] shrink-0" />}
                    </div>

                    <div className="mt-3">
                      <div className="font-display text-base font-bold text-[#242424]">
                        {opt.label}
                      </div>
                      {opt.sub && (
                        <div className="mt-0.5 text-xs text-[#5E5854]">{opt.sub}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {validationError && (
              <p role="alert" className="mt-4 text-xs font-semibold text-[#C82026]">
                {validationError}
              </p>
            )}

            <div className="mt-7 flex items-center justify-between gap-3 pt-5 border-t border-[#F0EAE0]">
              <button
                type="button"
                onClick={handleBack}
                disabled={safeStepIndex === 0}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#DDD5C9] bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#242424] transition hover:border-[#242424] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeft size={15} />
                <span>{backLabel}</span>
              </button>

              <button
                type="button"
                onClick={handleContinue}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#C82026] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-[#A6191E]"
              >
                <span>{safeStepIndex === questions.length - 1 ? "See Recommendation" : continueLabel}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        ) : (
          recommendation.primary && (
            <div className="space-y-8">
              <div className="rounded-3xl border border-[#EAE3D8] bg-white p-6 sm:p-8 lg:p-10 shadow-[0_8px_30px_rgba(36,36,36,0.04)]">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
                  <div className="lg:col-span-6 flex items-center justify-center rounded-2xl bg-[#FBF8F4] p-6 min-h-[240px] sm:min-h-[300px]">
                    <img
                      src={recommendation.primary.image || "/images/compact-atta-chakki.jpeg"}
                      alt={recommendation.primary.name}
                      className="max-h-[260px] w-auto object-contain"
                    />
                  </div>

                  <div className="lg:col-span-6 flex flex-col gap-3">
                    <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
                      {resultHeading}
                    </span>
                    {recommendation.primary.category_name && (
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6661]">
                        {recommendation.primary.category_name}
                      </span>
                    )}
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#242424]">
                      {recommendation.primary.name}
                    </h3>
                    <p className="text-xl sm:text-2xl font-bold text-[#242424] tabular-nums">
                      {formatINR(recommendation.primary.price)}
                    </p>
                    {recommendation.primary.short_description && (
                      <p className="text-sm text-[#5E5854] leading-relaxed">
                        {recommendation.primary.short_description}
                      </p>
                    )}
                    <p className="rounded-xl border border-[#F0E9DF] bg-[#FBF8F4] px-3.5 py-2.5 text-xs text-[#242424]">
                      {recommendation.explanation}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/products/${recommendation.primary.slug}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#C82026] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A6191E]"
                      >
                        <span>{viewProductLabel}</span>
                        <ArrowRight size={15} />
                      </Link>
                      <button
                        type="button"
                        onClick={handleBack}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DDD5C9] bg-white px-4 py-2.5 text-xs font-semibold text-[#242424] hover:border-[#242424]"
                      >
                        <ArrowLeft size={14} />
                        <span>{changeAnswersLabel}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStartAgain}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-semibold text-[#6B6661] hover:text-[#C82026]"
                      >
                        <RotateCcw size={13} />
                        <span>{startAgainLabel}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {showAlternatives && recommendation.alternatives.length > 0 && (
                <div>
                  <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#6B6661]">
                    Other Suitable Models
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {recommendation.alternatives.map((alt) => (
                      <Link
                        key={alt.id}
                        href={`/products/${alt.slug}`}
                        className="flex items-center gap-4 rounded-2xl border border-[#EAE3D8] bg-white p-4 transition hover:border-[#C82026]/40"
                      >
                        <img
                          src={alt.image || "/images/compact-atta-chakki.jpeg"}
                          alt={alt.name}
                          className="h-16 w-16 shrink-0 object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm font-bold text-[#242424] truncate">
                            {alt.name}
                          </div>
                          <div className="text-xs font-semibold text-[#C82026]">
                            {formatINR(alt.price)}
                          </div>
                        </div>
                        <ArrowRight size={15} className="text-[#6B6661] shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </section>
  );
}
