"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  GitBranch,
  Layers,
  Monitor,
  Plus,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
} from "lucide-react";
import HomepageProductFinder, {
  SELECTOR_ICON_MAP,
  type RecommendationOutcome,
  type SelectorOption,
  type SelectorQuestion,
} from "@/components/homepage-product-finder";
import type { RealProduct } from "@/components/homepage-product-collection";

type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  image?: string;
  image_url?: string;
  short_description?: string | null;
  category_name?: string;
  is_featured?: boolean;
};

type ProductFinderEditorProps = {
  editingContent: Record<string, unknown>;
  setEditingContent: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  dbProducts: AdminProductRow[];
};

type EditorTab = "overview" | "questions" | "journey" | "outcomes" | "preview";

const ICON_NAMES = ["None", ...Object.keys(SELECTOR_ICON_MAP)];

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function ProductFinderEditor({
  editingContent,
  setEditingContent,
  dbProducts,
}: ProductFinderEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>("overview");
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">(
    "desktop"
  );

  const questions = useMemo<SelectorQuestion[]>(() => {
    const raw = editingContent.questions;
    return Array.isArray(raw) ? (raw as SelectorQuestion[]) : [];
  }, [editingContent.questions]);

  const outcomes = useMemo<RecommendationOutcome[]>(() => {
    const raw = editingContent.outcomes;
    return Array.isArray(raw) ? (raw as RecommendationOutcome[]) : [];
  }, [editingContent.outcomes]);

  const totalOptions = useMemo(
    () => questions.reduce((sum, q) => sum + (q.options?.length ?? 0), 0),
    [questions]
  );

  const realProducts = useMemo<RealProduct[]>(
    () =>
      dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.slug,
        price: p.price,
        compare_at_price: null,
        stock_quantity: 10,
        is_customisable: false,
        is_featured: Boolean(p.is_featured),
        image: p.image || p.image_url || "",
        short_description: p.short_description ?? "",
        description: p.short_description ?? "",
        category_name: p.category_name ?? "",
        category_slug: "",
        dimensions_cm: null,
        weight_kg: null,
      })),
    [dbProducts]
  );

  const productMap = useMemo(() => {
    const m = new Map<string, AdminProductRow>();
    dbProducts.forEach((p) => m.set(p.id, p));
    return m;
  }, [dbProducts]);

  const updateQuestions = (next: SelectorQuestion[]) => {
    setEditingContent((prev) => ({
      ...prev,
      questions: next.map((q, i) => ({ ...q, sortOrder: i })),
    }));
  };

  const updateOutcomes = (next: RecommendationOutcome[]) => {
    setEditingContent((prev) => ({
      ...prev,
      outcomes: next,
    }));
  };

  const addQuestion = () => {
    const id = `q-${Date.now()}`;
    const newQ: SelectorQuestion = {
      id,
      title: `New Question ${questions.length + 1}`,
      description: "",
      required: true,
      isEnabled: true,
      sortOrder: questions.length,
      options: [
        {
          id: `opt-${Date.now()}-1`,
          label: "Option 1",
          sub: "",
          icon: "Sparkles",
          isEnabled: true,
          sortOrder: 0,
          nextAction: "next_question",
        },
      ],
    };
    updateQuestions([...questions, newQ]);
    setExpandedQuestionId(id);
  };

  const duplicateQuestion = (q: SelectorQuestion) => {
    const id = `q-${Date.now()}`;
    const copy: SelectorQuestion = {
      ...q,
      id,
      title: `${q.title} (Copy)`,
      options: (q.options || []).map((o, i) => ({
        ...o,
        id: `opt-${Date.now()}-${i}`,
      })),
    };
    updateQuestions([...questions, copy]);
    setExpandedQuestionId(id);
  };

  const deleteQuestion = (qId: string, title: string) => {
    if (!window.confirm(`Delete question "${title}" and all its options?`)) return;
    updateQuestions(questions.filter((q) => q.id !== qId));
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const copy = [...questions];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateQuestions(copy);
  };

  const updateOption = (qId: string, optId: string, patch: Partial<SelectorOption>) => {
    updateQuestions(
      questions.map((q) =>
        q.id === qId
          ? {
              ...q,
              options: q.options.map((o) => (o.id === optId ? { ...o, ...patch } : o)),
            }
          : q
      )
    );
  };

  const addOption = (qId: string) => {
    updateQuestions(
      questions.map((q) =>
        q.id === qId
          ? {
              ...q,
              options: [
                ...(q.options || []),
                {
                  id: `opt-${Date.now()}`,
                  label: `Option ${(q.options?.length ?? 0) + 1}`,
                  sub: "",
                  icon: "Sparkles",
                  isEnabled: true,
                  sortOrder: q.options?.length ?? 0,
                  nextAction: "next_question",
                },
              ],
            }
          : q
      )
    );
  };

  const deleteOption = (qId: string, optId: string, label: string) => {
    if (!window.confirm(`Delete option "${label}"?`)) return;
    updateQuestions(
      questions.map((q) =>
        q.id === qId
          ? { ...q, options: q.options.filter((o) => o.id !== optId) }
          : q
      )
    );
  };

  const addOutcome = () => {
    const newOutcome: RecommendationOutcome = {
      id: `out-${Date.now()}`,
      internalName: `Recommendation ${outcomes.length + 1}`,
      heading: "Your Ideal CALVIN Aatamaker",
      description: "Tailored to your household preferences.",
      isEnabled: true,
      mainProductId: dbProducts[0]?.id ?? "",
      mainExplanation: "Best overall match for your needs.",
      alt1ProductId: dbProducts[1]?.id ?? "",
      alt1Explanation: "Great alternative option.",
      alt2ProductId: dbProducts[2]?.id ?? "",
      alt2Explanation: "Another reliable choice.",
    };
    updateOutcomes([...outcomes, newOutcome]);
  };

  const tabs: Array<{ id: EditorTab; label: string; icon: typeof Layers }> = [
    { id: "overview", label: "Overview & Content", icon: Layers },
    { id: "questions", label: `Questions (${questions.length})`, icon: Sparkles },
    { id: "outcomes", label: `Results (${outcomes.length})`, icon: CheckCircle2 },
    { id: "journey", label: "Visual Journey", icon: GitBranch },
    { id: "preview", label: "Live Preview", icon: Eye },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-stone-900 text-white"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW & CONTENT */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <p className="text-xs font-medium text-stone-500">Configured Questions</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{questions.length}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <p className="text-xs font-medium text-stone-500">Total Options</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{totalOptions}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <p className="text-xs font-medium text-stone-500">Recommendation Results</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{outcomes.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Eyebrow / Small Heading
              </label>
              <input
                type="text"
                value={String(editingContent.badgeText ?? "SMART PRODUCT SELECTOR")}
                onChange={(e) =>
                  setEditingContent((p) => ({ ...p, badgeText: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Main Heading
              </label>
              <input
                type="text"
                value={String(editingContent.heading ?? "Find Your Ideal Aatamaker")}
                onChange={(e) =>
                  setEditingContent((p) => ({ ...p, heading: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Supporting Description
              </label>
              <textarea
                rows={2}
                value={String(
                  editingContent.subtitle ??
                    "Answer a few quick questions and we will recommend the best CALVIN Aatamaker for your home."
                )}
                onChange={(e) =>
                  setEditingContent((p) => ({ ...p, subtitle: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Previous Button Label
              </label>
              <input
                type="text"
                value={String(editingContent.prevButtonLabel ?? "Previous")}
                onChange={(e) =>
                  setEditingContent((p) => ({ ...p, prevButtonLabel: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Continue Button Label
              </label>
              <input
                type="text"
                value={String(editingContent.nextButtonLabel ?? "Continue")}
                onChange={(e) =>
                  setEditingContent((p) => ({ ...p, nextButtonLabel: e.target.value }))
                }
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. QUESTIONS & OPTIONS BUILDER */}
      {activeTab === "questions" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-600">
              Build your step-by-step questions and connect each option to the next question or a recommendation result.
            </p>
            <button
              type="button"
              onClick={addQuestion}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-black cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Question
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
              No custom questions configured yet. Click &ldquo;Add Question&rdquo; to start building your flow.
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q, idx) => {
                const isExpanded = expandedQuestionId === q.id;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-stone-200 bg-white overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-50 px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedQuestionId(isExpanded ? null : q.id)
                        }
                        className="flex-1 text-left font-semibold text-sm text-stone-900 cursor-pointer"
                      >
                        Q{idx + 1}: {q.title}{" "}
                        <span className="ml-2 text-xs font-normal text-stone-500">
                          ({q.options?.length ?? 0} options)
                        </span>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, 1)}
                          disabled={idx === questions.length - 1}
                          className="p-1.5 text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateQuestion(q)}
                          className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteQuestion(q.id, q.title)}
                          className="p-1.5 text-red-600 hover:text-red-800 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 space-y-4 border-t border-stone-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-700 mb-1">
                              Question Title
                            </label>
                            <input
                              type="text"
                              value={q.title}
                              onChange={(e) =>
                                updateQuestions(
                                  questions.map((item) =>
                                    item.id === q.id
                                      ? { ...item, title: e.target.value }
                                      : item
                                  )
                                )
                              }
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-700 mb-1">
                              Supporting Description
                            </label>
                            <input
                              type="text"
                              value={q.description ?? ""}
                              onChange={(e) =>
                                updateQuestions(
                                  questions.map((item) =>
                                    item.id === q.id
                                      ? { ...item, description: e.target.value }
                                      : item
                                  )
                                )
                              }
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                              Options
                            </p>
                            <button
                              type="button"
                              onClick={() => addOption(q.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Add Option
                            </button>
                          </div>

                          {(q.options || []).map((opt) => (
                            <div
                              key={opt.id}
                              className="rounded-lg border border-stone-200 bg-stone-50/70 p-3 space-y-2.5"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                  type="text"
                                  placeholder="Option title"
                                  value={opt.label}
                                  onChange={(e) =>
                                    updateOption(q.id, opt.id, { label: e.target.value })
                                  }
                                  className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                                />
                                <input
                                  type="text"
                                  placeholder="Short description"
                                  value={opt.sub ?? ""}
                                  onChange={(e) =>
                                    updateOption(q.id, opt.id, { sub: e.target.value })
                                  }
                                  className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                                />
                                <div className="flex items-center gap-2">
                                  <select
                                    value={opt.icon ?? "None"}
                                    onChange={(e) =>
                                      updateOption(q.id, opt.id, {
                                        icon:
                                          e.target.value === "None"
                                            ? undefined
                                            : e.target.value,
                                      })
                                    }
                                    className="flex-1 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-xs"
                                  >
                                    {ICON_NAMES.map((ic) => (
                                      <option key={ic} value={ic}>
                                        Icon: {ic}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => deleteOption(q.id, opt.id, opt.label)}
                                    className="p-1.5 text-red-600 hover:text-red-800 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Next Action Mapping */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-stone-200/70">
                                <div>
                                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                    Customer selects this option &rarr;
                                  </label>
                                  <select
                                    value={opt.nextAction ?? "next_question"}
                                    onChange={(e) =>
                                      updateOption(q.id, opt.id, {
                                        nextAction: e.target.value as
                                          | "next_question"
                                          | "question"
                                          | "outcome",
                                      })
                                    }
                                    className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    <option value="next_question">
                                      Continue to next question
                                    </option>
                                    <option value="question">
                                      Jump to specific question
                                    </option>
                                    <option value="outcome">
                                      Show Recommendation Result
                                    </option>
                                  </select>
                                </div>

                                {opt.nextAction === "question" && (
                                  <div>
                                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                      Target Question
                                    </label>
                                    <select
                                      value={opt.nextQuestionId ?? ""}
                                      onChange={(e) =>
                                        updateOption(q.id, opt.id, {
                                          nextQuestionId: e.target.value,
                                        })
                                      }
                                      className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                                    >
                                      <option value="">Select question...</option>
                                      {questions
                                        .filter((other) => other.id !== q.id)
                                        .map((other, oi) => (
                                          <option key={other.id} value={other.id}>
                                            Q{oi + 1}: {other.title}
                                          </option>
                                        ))}
                                    </select>
                                  </div>
                                )}

                                {opt.nextAction === "outcome" && (
                                  <div>
                                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                      Recommendation Result
                                    </label>
                                    <select
                                      value={opt.outcomeId ?? ""}
                                      onChange={(e) =>
                                        updateOption(q.id, opt.id, {
                                          outcomeId: e.target.value,
                                        })
                                      }
                                      className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                                    >
                                      <option value="">Select result...</option>
                                      {outcomes.map((out) => (
                                        <option key={out.id} value={out.id}>
                                          {out.internalName}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. RECOMMENDATION RESULTS BUILDER */}
      {activeTab === "outcomes" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-600">
              Configure recommendation outcomes with 1 Main Recommendation and 2 Alternative Recommendations.
            </p>
            <button
              type="button"
              onClick={addOutcome}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-black cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Result
            </button>
          </div>

          {outcomes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
              No recommendation results yet. Click &ldquo;Add Result&rdquo; to create your first outcome.
            </div>
          ) : (
            <div className="space-y-4">
              {outcomes.map((out) => {
                const mainProd = productMap.get(out.mainProductId);
                return (
                  <div
                    key={out.id}
                    className="rounded-xl border border-stone-200 bg-white p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                      <input
                        type="text"
                        value={out.internalName}
                        onChange={(e) =>
                          updateOutcomes(
                            outcomes.map((o) =>
                              o.id === out.id ? { ...o, internalName: e.target.value } : o
                            )
                          )
                        }
                        className="font-bold text-sm text-stone-900 border border-stone-200 rounded-md px-2.5 py-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${out.internalName}"?`)) {
                            updateOutcomes(outcomes.filter((o) => o.id !== out.id));
                          }
                        }}
                        className="p-1.5 text-red-600 hover:text-red-800 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Customer-Facing Heading
                        </label>
                        <input
                          type="text"
                          value={out.heading}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id ? { ...o, heading: e.target.value } : o
                              )
                            )
                          }
                          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Short Explanation
                        </label>
                        <input
                          type="text"
                          value={out.description ?? ""}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id ? { ...o, description: e.target.value } : o
                              )
                            )
                          }
                          className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    {/* Main Recommendation */}
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Main Recommendation (Best Match)
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                        <select
                          value={out.mainProductId}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id ? { ...o, mainProductId: e.target.value } : o
                              )
                            )
                          }
                          className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Select main product...</option>
                          {dbProducts.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={
                                p.id === out.alt1ProductId || p.id === out.alt2ProductId
                              }
                            >
                              {p.name} ({formatINR(p.price)})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Why this is the best match..."
                          value={out.mainExplanation ?? ""}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id
                                  ? { ...o, mainExplanation: e.target.value }
                                  : o
                              )
                            )
                          }
                          className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      {mainProd && (
                        <div className="flex items-center gap-3 pt-1 text-xs text-stone-700">
                          {(mainProd.image || mainProd.image_url) && (
                            <img
                              src={mainProd.image || mainProd.image_url}
                              alt={mainProd.name}
                              className="h-10 w-10 rounded border bg-white object-contain"
                            />
                          )}
                          <span className="font-semibold">{mainProd.name}</span>
                          <span>{formatINR(mainProd.price)}</span>
                        </div>
                      )}
                    </div>

                    {/* Alternatives */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 space-y-2">
                        <p className="text-xs font-bold text-stone-700">
                          Alternative Recommendation 01
                        </p>
                        <select
                          value={out.alt1ProductId ?? ""}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id ? { ...o, alt1ProductId: e.target.value } : o
                              )
                            )
                          }
                          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="">None</option>
                          {dbProducts.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={
                                p.id === out.mainProductId || p.id === out.alt2ProductId
                              }
                            >
                              {p.name} ({formatINR(p.price)})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Why this alternative fits..."
                          value={out.alt1Explanation ?? ""}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id
                                  ? { ...o, alt1Explanation: e.target.value }
                                  : o
                              )
                            )
                          }
                          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 space-y-2">
                        <p className="text-xs font-bold text-stone-700">
                          Alternative Recommendation 02
                        </p>
                        <select
                          value={out.alt2ProductId ?? ""}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id ? { ...o, alt2ProductId: e.target.value } : o
                              )
                            )
                          }
                          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="">None</option>
                          {dbProducts.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={
                                p.id === out.mainProductId || p.id === out.alt1ProductId
                              }
                            >
                              {p.name} ({formatINR(p.price)})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Why this alternative fits..."
                          value={out.alt2Explanation ?? ""}
                          onChange={(e) =>
                            updateOutcomes(
                              outcomes.map((o) =>
                                o.id === out.id
                                  ? { ...o, alt2Explanation: e.target.value }
                                  : o
                              )
                            )
                          }
                          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. VISUAL CUSTOMER JOURNEY */}
      {activeTab === "journey" && (
        <div className="space-y-4">
          <p className="text-xs text-stone-600">
            Visual map of your configured customer selection flow:
          </p>
          {questions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
              Add questions in the Questions tab to see the customer journey map.
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q, qi) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-4"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-900">
                    QUESTION {String(qi + 1).padStart(2, "0")}: {q.title}
                  </p>
                  <div className="mt-2.5 space-y-1.5 pl-4 border-l-2 border-stone-300">
                    {(q.options || []).map((opt) => {
                      let targetLabel = "Next Question";
                      let isWarning = false;

                      if (opt.nextAction === "question") {
                        const targetIdx = questions.findIndex(
                          (x) => x.id === opt.nextQuestionId
                        );
                        if (targetIdx >= 0) {
                          targetLabel = `QUESTION ${String(targetIdx + 1).padStart(2, "0")} (${questions[targetIdx].title})`;
                        } else {
                          targetLabel = "Missing target question";
                          isWarning = true;
                        }
                      } else if (opt.nextAction === "outcome") {
                        const out = outcomes.find((o) => o.id === opt.outcomeId);
                        if (out) {
                          targetLabel = `RESULT: ${out.internalName}`;
                        } else {
                          targetLabel = "Missing recommendation result";
                          isWarning = true;
                        }
                      } else if (qi === questions.length - 1) {
                        targetLabel = "Final Recommendation (Scoring / Fallback)";
                      }

                      return (
                        <div
                          key={opt.id}
                          className="flex flex-wrap items-center gap-2 text-xs"
                        >
                          <span className="font-semibold text-stone-800">
                            {opt.label}
                          </span>
                          <span className="text-stone-400">&rarr;</span>
                          <span
                            className={
                              isWarning
                                ? "inline-flex items-center gap-1 font-semibold text-amber-700"
                                : "font-medium text-emerald-700"
                            }
                          >
                            {isWarning && <AlertTriangle className="h-3 w-3" />}
                            {targetLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. LIVE CUSTOMER PREVIEW */}
      {activeTab === "preview" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-600">
              Interactive preview using your current draft configuration:
            </p>
            <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setPreviewDevice("desktop")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  previewDevice === "desktop" ? "bg-white shadow-xs" : "text-stone-600"
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice("tablet")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  previewDevice === "tablet" ? "bg-white shadow-xs" : "text-stone-600"
                }`}
              >
                <Tablet className="h-3.5 w-3.5" />
                Tablet
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice("mobile")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  previewDevice === "mobile" ? "bg-white shadow-xs" : "text-stone-600"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-stone-100 p-4 flex justify-center">
            <div
              className={`w-full transition-all ${
                previewDevice === "mobile"
                  ? "max-w-[390px]"
                  : previewDevice === "tablet"
                  ? "max-w-[768px]"
                  : "max-w-full"
              }`}
            >
              <HomepageProductFinder products={realProducts} content={editingContent} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
