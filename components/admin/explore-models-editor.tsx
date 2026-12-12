"use client";

import { useMemo } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff } from "lucide-react";

type DbProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  category_id?: string | null;
  image?: string | null;
};

type DbCategory = {
  id: string;
  name: string;
  slug: string;
};

const DEFAULT_CATEGORIES = [
  { slug: "regular-flour-mill", name: "Regular Flour Mill" },
  { slug: "vaccume-flour-mill", name: "Vacuum Flour Mill" },
  { slug: "ai-automated-flour-mill", name: "AI Automated Flour Mill" },
];

export default function ExploreModelsEditor({
  content,
  onChange,
  dbProducts,
  dbCategories,
}: {
  content: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  dbProducts: DbProduct[];
  dbCategories: DbCategory[];
}) {
  const heading =
    typeof content.heading === "string" ? content.heading : "EXPLORE OUR MODELS";
  const description =
    typeof content.description === "string"
      ? content.description
      : "Discover the perfect flour mill for your home.";

  // Resolve the 3 flour mill categories from dbCategories (falling back to defaults)
  const flourMillCategories = useMemo(() => {
    const matched = DEFAULT_CATEGORIES.map((def) => {
      const found = dbCategories.find(
        (c) =>
          c.slug.toLowerCase() === def.slug ||
          c.name.toLowerCase().includes(def.name.toLowerCase().replace("vacuum", "vaccume")) ||
          c.name.toLowerCase().includes(def.name.toLowerCase())
      );
      return found
        ? { id: found.id, slug: found.slug, name: found.name }
        : { id: "", slug: def.slug, name: def.name };
    });

    const savedOrder = Array.isArray(content.categoryOrder)
      ? (content.categoryOrder as string[])
      : [];
    if (savedOrder.length === 0) return matched;

    const bySlug = new Map(matched.map((c) => [c.slug, c]));
    const ordered: typeof matched = [];
    for (const slug of savedOrder) {
      const item = bySlug.get(slug);
      if (item) {
        ordered.push(item);
        bySlug.delete(slug);
      }
    }
    for (const item of bySlug.values()) ordered.push(item);
    return ordered;
  }, [dbCategories, content.categoryOrder]);

  const enabledCategorySlugs: string[] = useMemo(() => {
    if (Array.isArray(content.enabledCategorySlugs)) {
      return content.enabledCategorySlugs as string[];
    }
    return flourMillCategories.map((c) => c.slug);
  }, [content.enabledCategorySlugs, flourMillCategories]);

  const excludedProductIds: string[] = useMemo(() => {
    return Array.isArray(content.excludedProductIds)
      ? (content.excludedProductIds as string[])
      : [];
  }, [content.excludedProductIds]);

  const categoryById = useMemo(() => {
    const map = new Map<string, DbCategory>();
    for (const c of dbCategories) map.set(c.id, c);
    return map;
  }, [dbCategories]);

  // Eligible products from the 3 flour mill categories
  const eligibleProducts = useMemo(() => {
    const catIds = new Set(flourMillCategories.map((c) => c.id).filter(Boolean));
    const filtered = dbProducts.filter((p) => {
      if (p.category_id && catIds.has(p.category_id)) return true;
      const cat = p.category_id ? categoryById.get(p.category_id) : null;
      const name = (cat?.name || "").toLowerCase();
      return (
        name.includes("regular flour mill") ||
        name.includes("vacuum flour mill") ||
        name.includes("vaccume flour mill") ||
        name.includes("ai automated flour mill")
      );
    });

    const savedOrder = Array.isArray(content.productOrder)
      ? (content.productOrder as string[])
      : [];
    if (savedOrder.length === 0) return filtered;

    const byId = new Map(filtered.map((p) => [p.id, p]));
    const ordered: DbProduct[] = [];
    for (const id of savedOrder) {
      const item = byId.get(id);
      if (item) {
        ordered.push(item);
        byId.delete(id);
      }
    }
    for (const item of byId.values()) ordered.push(item);
    return ordered;
  }, [dbProducts, flourMillCategories, categoryById, content.productOrder]);

  const toggleCategory = (slug: string) => {
    const next = enabledCategorySlugs.includes(slug)
      ? enabledCategorySlugs.filter((s) => s !== slug)
      : [...enabledCategorySlugs, slug];
    onChange({ ...content, enabledCategorySlugs: next });
  };

  const moveCategory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= flourMillCategories.length) return;
    const next = flourMillCategories.map((c) => c.slug);
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({ ...content, categoryOrder: next });
  };

  const toggleProduct = (id: string) => {
    const next = excludedProductIds.includes(id)
      ? excludedProductIds.filter((x) => x !== id)
      : [...excludedProductIds, id];
    onChange({ ...content, excludedProductIds: next });
  };

  const moveProduct = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= eligibleProducts.length) return;
    const next = eligibleProducts.map((p) => p.id);
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({ ...content, productOrder: next });
  };

  return (
    <div className="space-y-6">
      {/* Heading & Supporting Text */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Section Content
        </h4>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Section Heading
          </label>
          <input
            type="text"
            value={heading}
            onChange={(e) => onChange({ ...content, heading: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            placeholder="EXPLORE OUR MODELS"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Supporting Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => onChange({ ...content, description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            placeholder="Discover the perfect flour mill for your home."
          />
        </div>
      </div>

      {/* Category Settings */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Categories ({enabledCategorySlugs.length} / {flourMillCategories.length} enabled)
          </h4>
        </div>
        <div className="space-y-2">
          {flourMillCategories.map((cat, idx) => {
            const isEnabled = enabledCategorySlugs.includes(cat.slug);
            return (
              <div
                key={cat.slug}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={() => toggleCategory(cat.slug)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900"
                  />
                  <span>{cat.name}</span>
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveCategory(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${cat.name} up`}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCategory(idx, 1)}
                    disabled={idx === flourMillCategories.length - 1}
                    aria-label={`Move ${cat.name} down`}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Product Sequence & Visibility */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Models Sequence ({eligibleProducts.length - excludedProductIds.length} active)
          </h4>
          <span className="text-[11px] text-slate-500">
            Reorder or hide models without deleting catalogue records
          </span>
        </div>

        {eligibleProducts.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No eligible flour mill products found.
          </p>
        ) : (
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {eligibleProducts.map((prod, idx) => {
              const isIncluded = !excludedProductIds.includes(prod.id);
              const catName = prod.category_id
                ? categoryById.get(prod.category_id)?.name || "Flour Mill"
                : "Flour Mill";
              return (
                <div
                  key={prod.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 transition ${
                    isIncluded
                      ? "border-slate-200 bg-white"
                      : "border-slate-200/70 bg-slate-100/70 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {prod.image ? (
                      <img
                        src={prod.image}
                        alt={prod.name}
                        className="h-10 w-10 rounded-md object-contain bg-[#F5F2EB] p-1 shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-md bg-slate-100 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {prod.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{catName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleProduct(prod.id)}
                      aria-label={isIncluded ? `Hide ${prod.name}` : `Show ${prod.name}`}
                      className={`rounded p-1.5 text-xs font-medium ${
                        isIncluded
                          ? "text-emerald-700 hover:bg-emerald-50"
                          : "text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {isIncluded ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProduct(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${prod.name} up`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProduct(idx, 1)}
                      disabled={idx === eligibleProducts.length - 1}
                      aria-label={`Move ${prod.name} down`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
