"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import HomepageProductFinder, {
  SELECTOR_ICON_MAP,
  type SelectorOption,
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

const ICON_NAMES = ["None", ...Object.keys(SELECTOR_ICON_MAP)];

export function ProductFinderEditor({
  editingContent,
  setEditingContent,
  dbProducts,
}: ProductFinderEditorProps) {
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [activeQuestionId, setActiveQuestionId] = useState<string>("");

  const selectorProducts: SelectorProductEntry[] = useMemo(() => {
    const raw = Array.isArray(editingContent.selectorProducts)
      ? (editingContent.selectorProducts as SelectorProductEntry[])
      : [];
    return [...raw].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [editingContent.selectorProducts]);

  const questions: SelectorQuestion[] = useMemo(() => {
    const raw = Array.isArray(editingContent.questions)
      ? (editingContent.questions as SelectorQuestion[])
      : [
          {
            id: "q1",
            title: "Family size / daily flour requirement",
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
            title: "Kitchen Priority & Placement",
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

  const selectedQId =
    activeQuestionId && questions.some((q) => q.id === activeQuestionId)
      ? activeQuestionId
      : questions[0]?.id ?? "";

  const activeQuestion = questions.find((q) => q.id === selectedQId) ?? null;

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

  const addQuestion = () => {
    const id = `q-${Date.now()}`;
    const next: SelectorQuestion[] = [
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
    ];
    updateQuestions(next);
    setActiveQuestionId(id);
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

  return (
    <div className="space-y-6">
      {/* A. Section Settings */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
          Section Settings &amp; Copy
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">Eyebrow</label>
            <input
              type="text"
              value={typeof editingContent.badgeText === "string" ? editingContent.badgeText : "SMART PRODUCT SELECTOR"}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">Supporting Heading</label>
            <input
              type="text"
              value={typeof editingContent.supportingHeading === "string" ? editingContent.supportingHeading : "The right fit for your home starts here."}
              onChange={(e) => setEditingContent((p) => ({ ...p, supportingHeading: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-stone-700 mb-1">Default Recommendation</label>
            <select
              value={typeof editingContent.defaultProductId === "string" ? editingContent.defaultProductId : ""}
              onChange={(e) => setEditingContent((p) => ({ ...p, defaultProductId: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="">First Enabled Selector Product</option>
              {dbProducts.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={editingContent.showAlternatives !== false}
              onChange={(e) => setEditingContent((p) => ({ ...p, showAlternatives: e.target.checked }))}
              className="h-4 w-4 accent-[#C82026]"
            />
            <span>Show Alternatives</span>
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
            <span className="text-xs font-semibold text-stone-700">Max Alternatives:</span>
            <input
              type="number"
              min={0}
              max={4}
              value={Number(editingContent.maxAlternatives ?? 2)}
              onChange={(e) => setEditingContent((p) => ({ ...p, maxAlternatives: Number(e.target.value) || 0 }))}
              className="w-16 rounded border border-stone-300 px-2 py-1 text-xs font-bold"
            />
          </div>
          <div>
            <input
              type="text"
              placeholder="View Product button text"
              value={typeof editingContent.viewProductLabel === "string" ? editingContent.viewProductLabel : "View Product"}
              onChange={(e) => setEditingContent((p) => ({ ...p, viewProductLabel: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* B. Product Catalogue Selection */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
          Eligible Selector Products ({selectorProducts.length} selected)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
          {dbProducts.map((prod) => {
            const isAdded = selectorProducts.some((p) => p.productId === prod.id);
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => toggleProduct(prod.id)}
                className={`flex items-center gap-2.5 rounded-xl border p-2 text-left text-xs ${
                  isAdded ? "border-[#C82026] bg-[#FFF8F7]" : "border-stone-200 bg-white"
                }`}
              >
                <img
                  src={prod.image_url || prod.image || "/images/compact-atta-chakki.jpeg"}
                  alt={prod.name}
                  className="h-9 w-9 rounded object-contain bg-stone-50 p-0.5 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-stone-900 truncate">{prod.name}</div>
                  <div className="text-[10px] text-stone-500">₹{prod.price.toLocaleString("en-IN")}</div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isAdded ? "bg-[#C82026] text-white" : "bg-stone-100 text-stone-600"}`}>
                  {isAdded ? "Included" : "+ Add"}
                </span>
              </button>
            );
          })}
        </div>

        {selectorProducts.length > 0 && (
          <div className="space-y-1.5 pt-2">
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

      {/* C, D, E. Questions, Options & MATCH PRODUCTS */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
            Questions &amp; Product Matching ({questions.length})
          </h4>
          <button
            type="button"
            onClick={addQuestion}
            className="inline-flex items-center gap-1 rounded-lg bg-[#C82026] px-2.5 py-1.5 text-[11px] font-bold text-white"
          >
            <Plus size={12} /> Add Question
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {questions.map((q, qIdx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setActiveQuestionId(q.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                q.id === selectedQId ? "border-[#C82026] bg-[#C82026] text-white" : "border-stone-200 bg-white text-stone-700"
              }`}
            >
              Q{qIdx + 1}: {q.title.slice(0, 24)}
            </button>
          ))}
        </div>

        {activeQuestion && (
          <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={activeQuestion.title}
                onChange={(e) =>
                  updateQuestions(
                    questions.map((q) => (q.id === activeQuestion.id ? { ...q, title: e.target.value } : q))
                  )
                }
                className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold"
              />
              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => updateQuestions(questions.filter((q) => q.id !== activeQuestion.id))}
                  className="p-1.5 rounded-lg border border-red-200 text-red-600"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>

            <div className="space-y-3">
              {activeQuestion.options.map((opt, oIdx) => (
                <div key={opt.id} className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <select
                      value={opt.icon || "None"}
                      onChange={(e) => updateOption(activeQuestion.id, opt.id, { icon: e.target.value === "None" ? "" : e.target.value })}
                      className="sm:col-span-2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs"
                    >
                      {ICON_NAMES.map((ic) => (
                        <option key={ic} value={ic}>{ic}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={opt.label}
                      placeholder="Option label"
                      onChange={(e) => updateOption(activeQuestion.id, opt.id, { label: e.target.value })}
                      className="sm:col-span-4 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={opt.sub || ""}
                      placeholder="Subtitle"
                      onChange={(e) => updateOption(activeQuestion.id, opt.id, { sub: e.target.value })}
                      className="sm:col-span-5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={activeQuestion.options.length <= 2}
                      onClick={() =>
                        updateQuestions(
                          questions.map((q) =>
                            q.id === activeQuestion.id
                              ? { ...q, options: q.options.filter((_, i) => i !== oIdx) }
                              : q
                          )
                        )
                      }
                      className="sm:col-span-1 p-1.5 rounded border border-red-200 bg-white text-red-600 disabled:opacity-30"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {/* MATCH PRODUCTS */}
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#C82026]">
                      MATCH PRODUCTS (Priority Score)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {dbProducts.map((prod) => {
                        const existingMatch = (opt.matches || []).find((m) => m.productId === prod.id);
                        return (
                          <div key={prod.id} className="flex items-center justify-between gap-2 rounded border border-stone-100 px-2 py-1 text-[11px]">
                            <span className="truncate font-medium text-stone-800">{prod.name}</span>
                            <input
                              type="number"
                              min={0}
                              max={10}
                              value={existingMatch?.priority ?? 0}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                                const others = (opt.matches || []).filter((m) => m.productId !== prod.id);
                                const nextMatches = val > 0 ? [...others, { productId: prod.id, priority: val }] : others;
                                updateOption(activeQuestion.id, opt.id, { matches: nextMatches });
                              }}
                              className="w-14 rounded border border-stone-300 px-1.5 py-0.5 text-xs font-bold text-center"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  updateQuestions(
                    questions.map((q) =>
                      q.id === activeQuestion.id
                        ? {
                            ...q,
                            options: [
                              ...q.options,
                              {
                                id: `opt-${Date.now()}`,
                                label: "New Option",
                                sub: "",
                                icon: "Sparkles",
                                isEnabled: true,
                                sortOrder: q.options.length,
                                matches: [],
                              },
                            ],
                          }
                        : q
                    )
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:border-[#C82026]"
              >
                <Plus size={12} /> Add Option
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Preview */}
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
    </div>
  );
}
