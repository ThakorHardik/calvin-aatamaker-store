"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  Monitor,
  Plus,
  Search,
  Smartphone,
  Trash2,
} from "lucide-react";
import HomepageProductFinder, {
  SELECTOR_ICON_MAP,
  type SelectorOption,
  type SelectorOptionMatch,
  type SelectorProductEntry,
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

type EditorTab = "basic" | "products" | "questions" | "matching" | "preview";

const ICON_NAMES = ["None", ...Object.keys(SELECTOR_ICON_MAP)];
const BEST_MATCH_SCORE = 5;
const ALSO_SUITABLE_SCORE = 2;

export function ProductFinderEditor({
  editingContent,
  setEditingContent,
  dbProducts,
}: ProductFinderEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>("basic");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [expandedQuestionId, setExpandedQuestionId] = useState<string>("q1");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [testAnswers, setTestAnswers] = useState<Record<string, string>>({});

  const selectorProducts: SelectorProductEntry[] = useMemo(() => {
    const raw = Array.isArray(editingContent.selectorProducts)
      ? (editingContent.selectorProducts as SelectorProductEntry[])
      : [];
    return [...raw].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [editingContent.selectorProducts]);

  const includedProducts = useMemo(() => {
    if (selectorProducts.length === 0) return dbProducts;
    return selectorProducts
      .filter((e) => e.isEnabled !== false)
      .map((e) => dbProducts.find((p) => p.id === e.productId) || null)
      .filter((p): p is AdminProductRow => p !== null);
  }, [selectorProducts, dbProducts]);

  const questions: SelectorQuestion[] = useMemo(() => {
    const raw = Array.isArray(editingContent.questions)
      ? (editingContent.questions as SelectorQuestion[])
      : [
          {
            id: "q1",
            title: "How many people are in your family?",
            required: true,
            isEnabled: true,
            sortOrder: 0,
            options: [
              { id: "small", label: "2–4 Members", sub: "1–2 kg / day", icon: "Users", isEnabled: true, sortOrder: 0, matches: [] },
              { id: "medium", label: "4–8 Members", sub: "3–5 kg / day", icon: "Users", isEnabled: true, sortOrder: 1, matches: [] },
              { id: "large", label: "Joint Family", sub: "6+ kg / day", icon: "Home", isEnabled: true, sortOrder: 2, matches: [] },
            ],
          },
          {
            id: "q2",
            title: "What matters most in your kitchen?",
            required: true,
            isEnabled: true,
            sortOrder: 1,
            options: [
              { id: "compact", label: "Slim Profile", sub: "Modular fit", icon: "SlidersHorizontal", isEnabled: true, sortOrder: 0, matches: [] },
              { id: "custom", label: "Bespoke Art", sub: "Custom front", icon: "Sparkles", isEnabled: true, sortOrder: 1, matches: [] },
              { id: "performance", label: "High Speed", sub: "Multi-grain", icon: "Zap", isEnabled: true, sortOrder: 2, matches: [] },
            ],
          },
        ];
    return [...raw].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [editingContent.questions]);

  const updateSelectorProducts = (next: SelectorProductEntry[]) => {
    setEditingContent((p) => ({
      ...p,
      selectorProducts: next.map((item, idx) => ({ ...item, sortOrder: idx })),
    }));
  };

  const updateQuestions = (next: SelectorQuestion[]) => {
    setEditingContent((p) => ({
      ...p,
      questions: next.map((q, idx) => ({ ...q, sortOrder: idx })),
    }));
  };

  const toggleProduct = (productId: string) => {
    const exists = selectorProducts.some((p) => p.productId === productId);
    if (exists) {
      updateSelectorProducts(selectorProducts.filter((p) => p.productId !== productId));
    } else {
      updateSelectorProducts([
        ...selectorProducts,
        { productId, isEnabled: true, sortOrder: selectorProducts.length },
      ]);
    }
  };

  const moveProduct = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= selectorProducts.length) return;
    const copy = [...selectorProducts];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateSelectorProducts(copy);
  };

  const updateOption = (qId: string, optId: string, patch: Partial<SelectorOption>) => {
    updateQuestions(
      questions.map((q) =>
        q.id !== qId
          ? q
          : {
              ...q,
              options: q.options.map((o) => (o.id === optId ? { ...o, ...patch } : o)),
            }
      )
    );
  };

  // Convert between Best Match / Also Suitable and internal priority scores
  const getMatchRoles = (opt: SelectorOption) => {
    const sorted = [...(opt.matches || [])]
      .filter((m) => (m.priority ?? 0) > 0)
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    const bestMatchId = sorted[0]?.productId || "";
    const alsoSuitableIds = sorted.slice(1).map((m) => m.productId);
    return { bestMatchId, alsoSuitableIds };
  };

  const setMatchRoles = (qId: string, optId: string, bestMatchId: string, alsoSuitableIds: string[]) => {
    const matches: SelectorOptionMatch[] = [];
    if (bestMatchId) {
      matches.push({ productId: bestMatchId, priority: BEST_MATCH_SCORE });
    }
    for (const id of alsoSuitableIds) {
      if (id && id !== bestMatchId) {
        matches.push({ productId: id, priority: ALSO_SUITABLE_SCORE });
      }
    }
    updateOption(qId, optId, { matches });
  };

  const configuredOptionsCount = useMemo(() => {
    let count = 0;
    for (const q of questions) {
      for (const o of q.options) {
        if ((o.matches || []).some((m) => (m.priority ?? 0) > 0)) count += 1;
      }
    }
    return count;
  }, [questions]);

  const testRecommendation = useMemo(() => {
    if (includedProducts.length === 0) return null;
    const scores = new Map<string, number>();
    for (const p of includedProducts) scores.set(p.id, 0);
    for (const q of questions) {
      const optId = testAnswers[q.id];
      const opt = q.options.find((o) => o.id === optId);
      if (!opt) continue;
      for (const m of opt.matches || []) {
        if (scores.has(m.productId)) {
          scores.set(m.productId, (scores.get(m.productId) ?? 0) + (m.priority ?? 0));
        }
      }
    }
    const maxScore = Math.max(...Array.from(scores.values()), 0);
    if (maxScore === 0) {
      const defId = typeof editingContent.defaultProductId === "string" ? editingContent.defaultProductId : "";
      return includedProducts.find((p) => p.id === defId) || includedProducts[0];
    }
    return [...includedProducts].sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0))[0];
  }, [includedProducts, questions, testAnswers, editingContent.defaultProductId]);

  const filteredCatalogue = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return dbProducts.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.category_name || "").toLowerCase().includes(q));
  }, [dbProducts, productSearch]);

  const previewProducts: RealProduct[] = useMemo(
    () =>
      dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: null,
        short_description: p.short_description ?? null,
        description: p.short_description ?? "",
        price: Number(p.price) || 0,
        compare_at_price: null,
        stock_quantity: 10,
        dimensions_cm: null,
        weight_kg: null,
        is_customisable: false,
        is_featured: Boolean(p.is_featured),
        category_name: p.category_name,
        image: p.image_url || p.image || "/images/compact-atta-chakki.jpeg",
      })),
    [dbProducts]
  );

  const tabs: Array<{ id: EditorTab; label: string }> = [
    { id: "basic", label: "1. Basic Settings" },
    { id: "products", label: "2. Products" },
    { id: "questions", label: "3. Questions & Answers" },
    { id: "matching", label: "4. Product Matching" },
    { id: "preview", label: "5. Preview" },
  ];

  return (
    <div className="space-y-5">
      {/* Guided 5-Step Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
              activeTab === tab.id
                ? "bg-[#C82026] text-white shadow-2xs"
                : "text-stone-700 hover:bg-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. BASIC SETTINGS */}
      {activeTab === "basic" && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">Eyebrow</label>
              <input
                type="text"
                value={typeof editingContent.badgeText === "string" ? editingContent.badgeText : "SMART PRODUCT FINDER"}
                onChange={(e) => setEditingContent((p) => ({ ...p, badgeText: e.target.value }))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">Main Heading</label>
              <input
                type="text"
                value={typeof editingContent.headline === "string" ? editingContent.headline : "Find Your Ideal Aatamaker"}
                onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">Short Description</label>
            <textarea
              rows={2}
              value={
                typeof editingContent.subtitle === "string"
                  ? editingContent.subtitle
                  : "Tell us a little about your family and kitchen. We'll help you discover the Aatamaker that best matches your everyday needs."
              }
              onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={editingContent.showAlternatives !== false}
              onChange={(e) => setEditingContent((p) => ({ ...p, showAlternatives: e.target.checked }))}
              className="h-4 w-4 accent-[#C82026]"
            />
            <span>Show Alternative Matching Products</span>
          </label>

          {/* Collapsible Advanced Settings */}
          <div className="rounded-xl border border-stone-200 bg-white">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold text-stone-700"
            >
              <span>Advanced Settings (Button Labels)</span>
              {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showAdvanced && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-stone-100 p-3.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-1">Continue Button</label>
                  <input
                    type="text"
                    value={typeof editingContent.continueLabel === "string" ? editingContent.continueLabel : "Continue"}
                    onChange={(e) => setEditingContent((p) => ({ ...p, continueLabel: e.target.value }))}
                    className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-1">View Product Button</label>
                  <input
                    type="text"
                    value={typeof editingContent.viewProductLabel === "string" ? editingContent.viewProductLabel : "View Product"}
                    onChange={(e) => setEditingContent((p) => ({ ...p, viewProductLabel: e.target.value }))}
                    className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-1">Start Again Button</label>
                  <input
                    type="text"
                    value={typeof editingContent.startAgainLabel === "string" ? editingContent.startAgainLabel : "Start Again"}
                    onChange={(e) => setEditingContent((p) => ({ ...p, startAgainLabel: e.target.value }))}
                    className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PRODUCTS */}
      {activeTab === "products" && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-900">
              {selectorProducts.length} products selected
            </span>
            <div className="relative w-full sm:w-64">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
            {filteredCatalogue.map((prod) => {
              const isAdded = selectorProducts.some((p) => p.productId === prod.id);
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => toggleProduct(prod.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs ${
                    isAdded ? "border-[#C82026] bg-[#FFF8F7]" : "border-stone-200 bg-white"
                  }`}
                >
                  <img
                    src={prod.image_url || prod.image || "/images/compact-atta-chakki.jpeg"}
                    alt={prod.name}
                    className="h-10 w-10 rounded object-contain bg-stone-50 p-0.5 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-stone-900 truncate">{prod.name}</div>
                    <div className="text-[10px] text-stone-500">
                      {prod.category_name || "Flour Mill"} · ₹{prod.price.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${isAdded ? "bg-[#C82026] text-white" : "bg-stone-100 text-stone-600"}`}>
                    {isAdded ? "Included" : "+ Add"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">
              Default Recommended Product
            </label>
            <select
              value={typeof editingContent.defaultProductId === "string" ? editingContent.defaultProductId : ""}
              onChange={(e) => setEditingContent((p) => ({ ...p, defaultProductId: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="">First Included Product</option>
              {includedProducts.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name}
                </option>
              ))}
            </select>
          </div>

          {selectorProducts.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {selectorProducts.map((entry, idx) => {
                const prod = dbProducts.find((p) => p.id === entry.productId);
                if (!prod) return null;
                return (
                  <div key={entry.productId} className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs">
                    <span className="font-semibold text-stone-800">#{idx + 1} {prod.name}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveProduct(idx, -1)} disabled={idx === 0} className="p-1 rounded border disabled:opacity-30"><ArrowUp size={11} /></button>
                      <button type="button" onClick={() => moveProduct(idx, 1)} disabled={idx === selectorProducts.length - 1} className="p-1 rounded border disabled:opacity-30"><ArrowDown size={11} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. QUESTIONS & ANSWERS */}
      {activeTab === "questions" && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-900">
              Questions ({questions.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const id = `q-${Date.now()}`;
                updateQuestions([
                  ...questions,
                  {
                    id,
                    title: "New Question",
                    required: true,
                    isEnabled: true,
                    sortOrder: questions.length,
                    options: [
                      { id: `opt-${Date.now()}-1`, label: "Option 1", sub: "", icon: "Sparkles", isEnabled: true, sortOrder: 0, matches: [] },
                      { id: `opt-${Date.now()}-2`, label: "Option 2", sub: "", icon: "Sparkles", isEnabled: true, sortOrder: 1, matches: [] },
                    ],
                  },
                ]);
                setExpandedQuestionId(id);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C82026] px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              <Plus size={12} /> Add Question
            </button>
          </div>

          <div className="space-y-3">
            {questions.map((q, qIdx) => {
              const isOpen = expandedQuestionId === q.id;
              return (
                <div key={q.id} className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-stone-50/70">
                    <button
                      type="button"
                      onClick={() => setExpandedQuestionId(isOpen ? "" : q.id)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C82026]">
                        QUESTION {String(qIdx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-xs font-bold text-stone-900 truncate">{q.title}</span>
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestions(
                            questions.map((item) =>
                              item.id === q.id ? { ...item, isEnabled: item.isEnabled === false } : item
                            )
                          )
                        }
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          q.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {q.isEnabled !== false ? "Enabled" : "Disabled"}
                      </button>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => updateQuestions(questions.filter((item) => item.id !== q.id))}
                          className="p-1 rounded border border-red-200 text-red-600"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="p-3.5 space-y-3 border-t border-stone-100">
                      <input
                        type="text"
                        value={q.title}
                        onChange={(e) =>
                          updateQuestions(questions.map((item) => (item.id === q.id ? { ...item, title: e.target.value } : item)))
                        }
                        className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold"
                      />

                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => (
                          <div key={opt.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-stone-200 bg-stone-50 p-2">
                            <select
                              value={opt.icon || "None"}
                              onChange={(e) => updateOption(q.id, opt.id, { icon: e.target.value === "None" ? "" : e.target.value })}
                              className="sm:col-span-2 rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                            >
                              {ICON_NAMES.map((ic) => (
                                <option key={ic} value={ic}>{ic}</option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={opt.label}
                              onChange={(e) => updateOption(q.id, opt.id, { label: e.target.value })}
                              className="sm:col-span-4 rounded border border-stone-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                            <input
                              type="text"
                              value={opt.sub || ""}
                              placeholder="Short description"
                              onChange={(e) => updateOption(q.id, opt.id, { sub: e.target.value })}
                              className="sm:col-span-5 rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              disabled={q.options.length <= 2}
                              onClick={() =>
                                updateQuestions(
                                  questions.map((item) =>
                                    item.id === q.id
                                      ? { ...item, options: item.options.filter((_, i) => i !== oIdx) }
                                      : item
                                  )
                                )
                              }
                              className="sm:col-span-1 p-1 rounded border border-red-200 bg-white text-red-600 disabled:opacity-30"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateQuestions(
                            questions.map((item) =>
                              item.id === q.id
                                ? {
                                    ...item,
                                    options: [
                                      ...item.options,
                                      {
                                        id: `opt-${Date.now()}`,
                                        label: "New Option",
                                        sub: "",
                                        icon: "Sparkles",
                                        isEnabled: true,
                                        sortOrder: item.options.length,
                                        matches: [],
                                      },
                                    ],
                                  }
                                : item
                            )
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-bold text-stone-700"
                      >
                        <Plus size={12} /> Add Answer Option
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. PRODUCT MATCHING (Simple Best Match + Also Suitable) */}
      {activeTab === "matching" && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-900">
              {configuredOptionsCount} answer option(s) configured
            </span>
          </div>

          <div className="space-y-3">
            {questions.map((q) => (
              <div key={q.id} className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
                  {q.title}
                </div>
                {q.options.map((opt) => {
                  const { bestMatchId, alsoSuitableIds } = getMatchRoles(opt);
                  return (
                    <div key={opt.id} className="rounded-xl border border-stone-200 bg-white p-3 space-y-2.5">
                      <div className="text-xs font-bold text-stone-900">
                        When customer selects: <span className="text-[#C82026]">{opt.label}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-stone-600 mb-1">
                            Best Match
                          </label>
                          <select
                            value={bestMatchId}
                            onChange={(e) => setMatchRoles(q.id, opt.id, e.target.value, alsoSuitableIds)}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                          >
                            <option value="">None</option>
                            {includedProducts.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-stone-600 mb-1">
                            Also Suitable (Optional)
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {includedProducts
                              .filter((p) => p.id !== bestMatchId)
                              .map((p) => {
                                const isChecked = alsoSuitableIds.includes(p.id);
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => {
                                      const nextAlso = isChecked
                                        ? alsoSuitableIds.filter((id) => id !== p.id)
                                        : [...alsoSuitableIds, p.id];
                                      setMatchRoles(q.id, opt.id, bestMatchId, nextAlso);
                                    }}
                                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                                      isChecked
                                        ? "border-[#C82026] bg-[#FFF8F7] text-[#C82026]"
                                        : "border-stone-200 bg-stone-50 text-stone-600"
                                    }`}
                                  >
                                    {p.name}
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Test Product Matching */}
          <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#C82026]">
              Test Product Matching
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {questions.map((q) => (
                <select
                  key={q.id}
                  value={testAnswers[q.id] || ""}
                  onChange={(e) => setTestAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                >
                  <option value="">{q.title}</option>
                  {q.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            {testRecommendation && (
              <div className="rounded-lg bg-[#FBF8F4] px-3 py-2 text-xs font-semibold text-stone-800">
                Recommended: <span className="text-[#C82026]">{testRecommendation.name}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. PREVIEW */}
      {activeTab === "preview" && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-800">
              <Eye size={14} className="text-[#C82026]" /> Live Selector Preview
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-stone-200 p-0.5 bg-stone-50">
              <button
                type="button"
                onClick={() => setPreviewMode("desktop")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                  previewMode === "desktop" ? "bg-white text-[#C82026] shadow-2xs" : "text-stone-600"
                }`}
              >
                <Monitor size={12} /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("mobile")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                  previewMode === "mobile" ? "bg-white text-[#C82026] shadow-2xs" : "text-stone-600"
                }`}
              >
                <Smartphone size={12} /> Mobile
              </button>
            </div>
          </div>

          <div className={`mx-auto overflow-hidden rounded-xl border border-stone-200 ${previewMode === "mobile" ? "max-w-[390px]" : "w-full"}`}>
            <HomepageProductFinder products={previewProducts} content={editingContent} />
          </div>
        </div>
      )}
    </div>
  );
}
