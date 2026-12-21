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
  ShoppingCart,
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
  nextAction?: "next_question" | "question" | "outcome";
  nextQuestionId?: string;
  outcomeId?: string;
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

export type RecommendationOutcome = {
  id: string;
  internalName: string;
  heading: string;
  description?: string;
  isEnabled?: boolean;
  mainProductId: string;
  mainExplanation?: string;
  alt1ProductId?: string;
  alt1Explanation?: string;
  alt2ProductId?: string;
  alt2Explanation?: string;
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

const DEFAULT_QUESTIONS: SelectorQuestion[] = [
  {
    id: "q-family-size",
    title: "How many people are in your household?",
    description: "Helps us match daily grinding capacity and hopper size.",
    required: true,
    isEnabled: true,
    sortOrder: 0,
    options: [
      {
        id: "opt-small-family",
        label: "1–3 Members",
        sub: "Compact daily batches for couples or small families",
        icon: "Users",
        isEnabled: true,
        sortOrder: 0,
        nextAction: "next_question",
      },
      {
        id: "opt-medium-family",
        label: "4–6 Members",
        sub: "Balanced everyday capacity for Indian households",
        icon: "Home",
        isEnabled: true,
        sortOrder: 1,
        nextAction: "next_question",
      },
      {
        id: "opt-large-family",
        label: "7+ Members / Joint Family",
        sub: "High-output motor for frequent bulk grinding",
        icon: "Zap",
        isEnabled: true,
        sortOrder: 2,
        nextAction: "next_question",
      },
    ],
  },
  {
    id: "q-priority",
    title: "What matters most to you in an Aatamaker?",
    description: "Choose the feature that best fits your kitchen routine.",
    required: true,
    isEnabled: true,
    sortOrder: 1,
    options: [
      {
        id: "opt-hygiene",
        label: "Auto-Clean & Vacuum Hygiene",
        sub: "Effortless chamber cleaning with vacuum technology",
        icon: "Sparkles",
        isEnabled: true,
        sortOrder: 0,
        nextAction: "next_question",
      },
      {
        id: "opt-classic",
        label: "Classic Everyday Reliability",
        sub: "Simple, durable stone-milling for daily rotis",
        icon: "Wheat",
        isEnabled: true,
        sortOrder: 1,
        nextAction: "next_question",
      },
      {
        id: "opt-safety",
        label: "Family Safety & Low Noise",
        sub: "Child-safe door lock and quiet operation",
        icon: "ShieldCheck",
        isEnabled: true,
        sortOrder: 2,
        nextAction: "next_question",
      },
    ],
  },
];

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

  const heading =
    typeof content?.heading === "string" && content.heading.trim().length > 0
      ? content.heading
      : "Find Your Ideal Aatamaker";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Answer a few quick questions and we will recommend the best CALVIN Aatamaker for your home.";

  const prevLabel =
    typeof content?.prevButtonLabel === "string" && content.prevButtonLabel.trim().length > 0
      ? content.prevButtonLabel
      : "Previous";

  const nextLabel =
    typeof content?.nextButtonLabel === "string" && content.nextButtonLabel.trim().length > 0
      ? content.nextButtonLabel
      : "Continue";

  const restartLabel =
    typeof content?.restartButtonLabel === "string" &&
    content.restartButtonLabel.trim().length > 0
      ? content.restartButtonLabel
      : "Start Again";

  const eligibleProducts = useMemo(
    () => products.filter((p) => p && p.id && p.slug && p.name),
    [products]
  );

  const productMap = useMemo(() => {
    const map = new Map<string, RealProduct>();
    eligibleProducts.forEach((p) => map.set(p.id, p));
    return map;
  }, [eligibleProducts]);

  const questions = useMemo(() => {
    const raw = (content?.questions as SelectorQuestion[] | undefined) || [];
    const list = Array.isArray(raw) && raw.length > 0 ? raw : DEFAULT_QUESTIONS;
    return list
      .filter((q) => q.isEnabled !== false && q.title?.trim())
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((q) => ({
        ...q,
        options: (q.options || [])
          .filter((o) => o.isEnabled !== false && o.label?.trim())
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      }))
      .filter((q) => q.options.length > 0);
  }, [content?.questions]);

  const outcomes = useMemo(() => {
    const raw = (content?.outcomes as RecommendationOutcome[] | undefined) || [];
    return Array.isArray(raw) ? raw.filter((o) => o.isEnabled !== false) : [];
  }, [content?.outcomes]);

  const [history, setHistory] = useState<string[]>([]);
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(
    questions[0]?.id ?? null
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [activeOutcomeId, setActiveOutcomeId] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [cartNoticeId, setCartNoticeId] = useState<string | null>(null);

  const activeQuestion = useMemo(
    () => questions.find((q) => q.id === currentQuestionId) ?? questions[0] ?? null,
    [questions, currentQuestionId]
  );

  const currentStepIndex = activeQuestion
    ? Math.max(0, questions.findIndex((q) => q.id === activeQuestion.id))
    : 0;

  const selectedOptionId = activeQuestion ? answers[activeQuestion.id] : undefined;
  const selectedOption = activeQuestion?.options.find((o) => o.id === selectedOptionId);

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleContinue = () => {
    if (!activeQuestion) return;
    if (activeQuestion.required !== false && !selectedOption) return;

    if (selectedOption?.nextAction === "outcome" && selectedOption.outcomeId) {
      setActiveOutcomeId(selectedOption.outcomeId);
      setShowResult(true);
      return;
    }

    if (
      selectedOption?.nextAction === "question" &&
      selectedOption.nextQuestionId &&
      questions.some((q) => q.id === selectedOption.nextQuestionId)
    ) {
      setHistory((prev) => [...prev, activeQuestion.id]);
      setCurrentQuestionId(selectedOption.nextQuestionId);
      return;
    }

    const nextIdx = currentStepIndex + 1;
    if (nextIdx < questions.length) {
      setHistory((prev) => [...prev, activeQuestion.id]);
      setCurrentQuestionId(questions[nextIdx].id);
    } else {
      setActiveOutcomeId(null);
      setShowResult(true);
    }
  };

  const handlePrevious = () => {
    if (showResult) {
      setShowResult(false);
      return;
    }
    if (history.length === 0) return;
    const prevId = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentQuestionId(prevId);
  };

  const handleRestart = () => {
    setAnswers({});
    setHistory([]);
    setActiveOutcomeId(null);
    setShowResult(false);
    setCurrentQuestionId(questions[0]?.id ?? null);
  };

  const addItemToCart = (item: RealProduct) => {
    try {
      const raw = localStorage.getItem("calvin-aatamaker-cart");
      const existing = raw ? JSON.parse(raw) : [];
      const cart: Array<{
        productId: string;
        name: string;
        slug: string;
        price: number;
        quantity: number;
        image?: string | null;
      }> = Array.isArray(existing) ? existing : [];

      const existingIdx = cart.findIndex((c) => c.productId === item.id);
      if (existingIdx >= 0) {
        cart[existingIdx].quantity += 1;
      } else {
        cart.push({
          productId: item.id,
          name: item.name,
          slug: item.slug,
          price: item.price,
          quantity: 1,
          image: item.image ?? null,
        });
      }
      localStorage.setItem("calvin-aatamaker-cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("calvin-cart-updated"));
      setCartNoticeId(item.id);
      setTimeout(() => setCartNoticeId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      // ignore storage errors
    }
  };

  const recommendation = useMemo(() => {
    if (!showResult) return null;

    const seen = new Set<string>();
    const pickProduct = (id?: string | null) => {
      if (!id || seen.has(id)) return null;
      const p = productMap.get(id);
      if (!p) return null;
      seen.add(id);
      return p;
    };

    if (activeOutcomeId) {
      const outcome = outcomes.find((o) => o.id === activeOutcomeId);
      if (outcome) {
        const main = pickProduct(outcome.mainProductId);
        const alt1 = pickProduct(outcome.alt1ProductId);
        const alt2 = pickProduct(outcome.alt2ProductId);
        return {
          heading: outcome.heading || "Your Ideal CALVIN Aatamaker",
          description:
            outcome.description ||
            "Based on your kitchen needs, here is our tailored recommendation.",
          main: main
            ? {
                product: main,
                explanation:
                  outcome.mainExplanation ||
                  "Best overall match for your household requirements.",
              }
            : null,
          alternatives: [
            alt1
              ? {
                  product: alt1,
                  explanation:
                    outcome.alt1Explanation || "A great alternative to consider.",
                }
              : null,
            alt2
              ? {
                  product: alt2,
                  explanation:
                    outcome.alt2Explanation || "Another reliable option for your home.",
                }
              : null,
          ].filter(Boolean) as Array<{ product: RealProduct; explanation: string }>,
        };
      }
    }

    // Legacy / scoring fallback across selected options
    const scores = new Map<string, { score: number; explanation?: string }>();
    for (const q of questions) {
      const optId = answers[q.id];
      const opt = q.options.find((o) => o.id === optId);
      if (!opt?.matches) continue;
      for (const m of opt.matches) {
        if (!productMap.has(m.productId)) continue;
        const prev = scores.get(m.productId) || { score: 0 };
        scores.set(m.productId, {
          score: prev.score + (m.priority || 1),
          explanation: m.explanation || prev.explanation,
        });
      }
    }

    const ranked = Array.from(scores.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .map(([id, meta]) => ({
        product: productMap.get(id)!,
        explanation: meta.explanation || "Matched to your selected preferences.",
      }));

    if (ranked.length === 0 && eligibleProducts.length > 0) {
      const fallbackList = eligibleProducts.slice(0, 3).map((p, i) => ({
        product: p,
        explanation:
          i === 0
            ? "Our most popular domestic flour mill for everyday Indian kitchens."
            : "A reliable alternative from the CALVIN collection.",
      }));
      return {
        heading: "Recommended CALVIN Models",
        description:
          "Explore our top-rated domestic flour mills tailored for everyday home use.",
        main: fallbackList[0] ?? null,
        alternatives: fallbackList.slice(1, 3),
      };
    }

    return {
      heading: "Your Ideal CALVIN Aatamaker",
      description:
        "Based on your answers, we have selected the best models for your kitchen.",
      main: ranked[0] ?? null,
      alternatives: ranked.slice(1, 3),
    };
  }, [
    showResult,
    activeOutcomeId,
    outcomes,
    questions,
    answers,
    productMap,
    eligibleProducts,
  ]);

  if (questions.length === 0) return null;

  return (
    <section
      id="product-finder"
      aria-labelledby="product-finder-heading"
      className="relative border-y border-[#E9E2D6] bg-[#FAF7F2] px-4 sm:px-6 lg:px-8 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center mb-10 sm:mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#5C6650]">
            {badgeText}
          </p>
          <h2
            id="product-finder-heading"
            className="mt-2.5 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#242424]"
          >
            {heading}
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#5E5854]">
            {subtitle}
          </p>
        </div>

        {/* Consultation Container */}
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4 sm:p-8 lg:p-10 shadow-[0_14px_38px_-16px_rgba(36,36,36,0.10)]">
          {!showResult && activeQuestion ? (
            <div>
              {/* Progress Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#5C6650]">
                  Step {currentStepIndex + 1} of {questions.length}
                </span>
                <div className="flex-1 max-w-xs h-1.5 rounded-full bg-[#EFEAE0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5C6650] transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((currentStepIndex + 1) / questions.length) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Question */}
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#242424]">
                {activeQuestion.title}
              </h3>
              {activeQuestion.description && (
                <p className="mt-2 text-sm sm:text-base text-[#5E5854]">
                  {activeQuestion.description}
                </p>
              )}

              {/* Options Grid */}
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeQuestion.options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id;
                  const Icon = opt.icon ? SELECTOR_ICON_MAP[opt.icon] : undefined;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOption(activeQuestion.id, opt.id)}
                      aria-pressed={isSelected}
                      className={`group relative flex flex-col items-start text-left rounded-xl border p-5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5C6650] ${
                        isSelected
                          ? "border-[#5C6650] bg-[#F5F7F2] ring-1 ring-[#5C6650]"
                          : "border-[#E6DFD3] bg-[#FAF7F2]/50 hover:border-[#C5BCA8] hover:bg-[#FAF7F2]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 mb-3">
                        {Icon ? (
                          <span
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border ${
                              isSelected
                                ? "border-[#5C6650]/30 bg-[#5C6650] text-white"
                                : "border-[#E2DBD0] bg-white text-[#5C6650]"
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                        ) : (
                          <span className="h-10 w-10" />
                        )}
                        {isSelected && (
                          <CheckCircle2 className="h-5 w-5 text-[#5C6650] shrink-0" />
                        )}
                      </div>
                      <p className="text-base font-bold text-[#242424]">
                        {opt.label}
                      </p>
                      {opt.sub && (
                        <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#5E5854]">
                          {opt.sub}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Navigation Controls */}
              <div className="mt-8 pt-6 border-t border-[#EFEAE0] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={history.length === 0}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#D8CFC2] bg-white px-5 py-2.5 text-sm font-semibold text-[#242424] transition hover:border-[#242424] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{prevLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={handleContinue}
                  disabled={activeQuestion.required !== false && !selectedOption}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#242424] px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-[#141414] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>
                    {currentStepIndex === questions.length - 1 ||
                    selectedOption?.nextAction === "outcome"
                      ? "See Recommendation"
                      : nextLabel}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : recommendation ? (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#EFEAE0]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5C6650]">
                    PERSONALIZED CONSULTATION
                  </p>
                  <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#242424]">
                    {recommendation.heading}
                  </h3>
                  <p className="mt-1 text-sm text-[#5E5854]">
                    {recommendation.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-[#D8CFC2] bg-white px-4 py-2 text-xs font-semibold text-[#242424] hover:border-[#242424] cursor-pointer self-start sm:self-center"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{restartLabel}</span>
                </button>
              </div>

              {recommendation.main ? (
                <div className="mt-8 space-y-8">
                  {/* Main Recommendation */}
                  <div className="rounded-2xl border border-[#D9CEBC] bg-[#FAF7F2] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    <div className="md:col-span-5 flex items-center justify-center bg-white rounded-xl p-4 border border-[#ECE7DF]">
                      {recommendation.main.product.image ? (
                        <img
                          src={recommendation.main.product.image}
                          alt={recommendation.main.product.name}
                          className="max-h-[240px] w-auto object-contain"
                        />
                      ) : (
                        <div className="h-44 w-44 flex items-center justify-center text-xs text-[#7D847E]">
                          Product Image
                        </div>
                      )}
                    </div>
                    <div className="md:col-span-7">
                      <span className="inline-flex items-center rounded-full bg-[#5C6650] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white">
                        BEST MATCH FOR YOU
                      </span>
                      <h4 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#242424]">
                        {recommendation.main.product.name}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#5E5854]">
                        {recommendation.main.explanation}
                      </p>
                      <p className="mt-4 text-2xl font-bold text-[#242424] tabular-nums">
                        {formatINR(recommendation.main.product.price)}
                      </p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => addItemToCart(recommendation.main!.product)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C82026] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#A6191E] cursor-pointer"
                        >
                          <ShoppingCart className="h-4 w-4" />
                          <span>
                            {cartNoticeId === recommendation.main.product.id
                              ? "Added to Cart"
                              : "Add to Cart"}
                          </span>
                        </button>
                        <Link
                          href={`/products/${recommendation.main.product.slug}`}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#242424] bg-white px-6 py-2.5 text-sm font-semibold text-[#242424] hover:bg-[#242424] hover:text-white transition-colors"
                        >
                          <span>View Product</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Alternative Recommendations */}
                  {recommendation.alternatives.length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#5E5854] mb-4">
                        Alternative Recommendations
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {recommendation.alternatives.map((alt, i) => (
                          <div
                            key={alt.product.id}
                            className="flex flex-col sm:flex-row gap-4 rounded-xl border border-[#E6DFD3] bg-white p-5 items-center sm:items-start"
                          >
                            <div className="h-28 w-28 shrink-0 flex items-center justify-center rounded-lg bg-[#FAF7F2] p-2 border border-[#EFEAE0]">
                              {alt.product.image ? (
                                <img
                                  src={alt.product.image}
                                  alt={alt.product.name}
                                  className="max-h-24 w-auto object-contain"
                                />
                              ) : (
                                <span className="text-[11px] text-[#7D847E]">Image</span>
                              )}
                            </div>
                            <div className="flex-1 text-center sm:text-left">
                              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C6650]">
                                Alternative 0{i + 1}
                              </p>
                              <h5 className="mt-1 font-display text-lg font-bold text-[#242424]">
                                {alt.product.name}
                              </h5>
                              <p className="mt-1 text-xs leading-relaxed text-[#5E5854]">
                                {alt.explanation}
                              </p>
                              <p className="mt-2 text-base font-bold text-[#242424] tabular-nums">
                                {formatINR(alt.product.price)}
                              </p>
                              <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2">
                                <button
                                  type="button"
                                  onClick={() => addItemToCart(alt.product)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#242424] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-black cursor-pointer"
                                >
                                  <ShoppingCart className="h-3.5 w-3.5" />
                                  <span>
                                    {cartNoticeId === alt.product.id ? "Added" : "Add to Cart"}
                                  </span>
                                </button>
                                <Link
                                  href={`/products/${alt.product.slug}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D8CFC2] px-3.5 py-1.5 text-xs font-semibold text-[#242424] hover:border-[#242424]"
                                >
                                  <span>View Product</span>
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-8 rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-8 text-center">
                  <p className="text-base font-semibold text-[#242424]">
                    No matching products are currently available for this combination.
                  </p>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#242424] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{restartLabel}</span>
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
