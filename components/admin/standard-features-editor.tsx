"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Box,
  ExternalLink,
  Eye,
  Monitor,
  Plus,
  Search,
  Smartphone,
  Trash2,
} from "lucide-react";
import HomepageStandardFeatures, {
  type StandardFeatureItem,
  type StandardFeaturesProductConfig,
} from "@/components/homepage-standard-features";
import type { RealProduct } from "@/components/homepage-product-collection";

const ICON_OPTIONS = [
  "Zap",
  "ShieldCheck",
  "Sparkles",
  "Lightbulb",
  "Lock",
  "Brush",
  "Wrench",
  "Cpu",
  "ShieldAlert",
  "Sun",
  "Flame",
  "Award",
  "CheckCircle2",
];

type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  image_url?: string;
  image?: string;
  images?: string[];
  short_description?: string | null;
  category_name?: string;
  is_active?: boolean;
  is_featured?: boolean;
  model_url?: string | null;
};

type StandardFeaturesEditorProps = {
  editingContent: Record<string, unknown>;
  setEditingContent: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  dbProducts: AdminProductRow[];
};

export function StandardFeaturesEditor({
  editingContent,
  setEditingContent,
  dbProducts,
}: StandardFeaturesEditorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedConfigProductId, setSelectedConfigProductId] = useState<string>("");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");

  const showcaseProducts: StandardFeaturesProductConfig[] = useMemo(() => {
    const raw = Array.isArray(editingContent.showcaseProducts)
      ? (editingContent.showcaseProducts as StandardFeaturesProductConfig[])
      : [];
    return [...raw].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [editingContent.showcaseProducts]);

  const activeConfigProductId =
    selectedConfigProductId &&
    showcaseProducts.some((p) => p.productId === selectedConfigProductId)
      ? selectedConfigProductId
      : showcaseProducts[0]?.productId ?? "";

  const activeConfigEntry =
    showcaseProducts.find((p) => p.productId === activeConfigProductId) ?? null;

  const filteredCatalogue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dbProducts.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category_name || "").toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [dbProducts, searchQuery]);

  const updateShowcaseProducts = (next: StandardFeaturesProductConfig[]) => {
    const normalized = next.map((item, idx) => ({ ...item, sortOrder: idx }));
    setEditingContent((prev) => ({ ...prev, showcaseProducts: normalized }));
  };

  const toggleProductInShowcase = (productId: string) => {
    const exists = showcaseProducts.some((p) => p.productId === productId);
    if (exists) {
      updateShowcaseProducts(showcaseProducts.filter((p) => p.productId !== productId));
    } else {
      const next: StandardFeaturesProductConfig[] = [
        ...showcaseProducts,
        {
          productId,
          isEnabled: true,
          sortOrder: showcaseProducts.length,
          features: [],
        },
      ];
      updateShowcaseProducts(next);
      setSelectedConfigProductId(productId);
    }
  };

  const moveProduct = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= showcaseProducts.length) return;
    const copy = [...showcaseProducts];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    updateShowcaseProducts(copy);
  };

  const toggleProductEnabled = (productId: string) => {
    updateShowcaseProducts(
      showcaseProducts.map((p) =>
        p.productId === productId ? { ...p, isEnabled: p.isEnabled === false } : p
      )
    );
  };

  const updateProductFeatures = (productId: string, features: StandardFeatureItem[]) => {
    updateShowcaseProducts(
      showcaseProducts.map((p) => (p.productId === productId ? { ...p, features } : p))
    );
  };

  const updateProductSelectedImage = (productId: string, selectedImageUrl: string | null) => {
    updateShowcaseProducts(
      showcaseProducts.map((p) =>
        p.productId === productId ? { ...p, selectedImageUrl } : p
      )
    );
  };

  const addFeatureToProduct = (productId: string) => {
    const entry = showcaseProducts.find((p) => p.productId === productId);
    const current = Array.isArray(entry?.features) ? entry.features : [];
    const next: StandardFeatureItem[] = [
      ...current,
      {
        id: `feat-${Date.now()}`,
        title: "New Feature",
        desc: "Describe this engineering highlight",
        icon: "Sparkles",
        isEnabled: true,
      },
    ];
    updateProductFeatures(productId, next);
  };

  const moveFeature = (productId: string, idx: number, dir: -1 | 1) => {
    const entry = showcaseProducts.find((p) => p.productId === productId);
    const current = Array.isArray(entry?.features) ? [...entry.features] : [];
    const target = idx + dir;
    if (target < 0 || target >= current.length) return;
    const [moved] = current.splice(idx, 1);
    current.splice(target, 0, moved);
    updateProductFeatures(productId, current);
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
      {/* 1. Section Header & Autoplay */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
          Section Header &amp; Autoplay
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Badge Text
            </label>
            <input
              type="text"
              value={typeof editingContent.badge === "string" ? editingContent.badge : "Engineered Excellence"}
              onChange={(e) => setEditingContent((p) => ({ ...p, badge: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#BD2031]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
              Section Headline
            </label>
            <input
              type="text"
              value={typeof editingContent.headline === "string" ? editingContent.headline : "Standard Features"}
              onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#BD2031]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
            Section Subtitle
          </label>
          <textarea
            rows={2}
            value={
              typeof editingContent.subtitle === "string"
                ? editingContent.subtitle
                : "Thoughtful engineering in every detail. Built with food-grade materials and family-safe automation."
            }
            onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-800 cursor-pointer">
            <input
              type="checkbox"
              checked={editingContent.autoplayEnabled !== false}
              onChange={(e) =>
                setEditingContent((p) => ({ ...p, autoplayEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-[#BD2031]"
            />
            <span>Enable Auto-Rotation</span>
          </label>

          <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
            <span className="text-xs font-semibold text-stone-700 whitespace-nowrap">
              Interval (sec):
            </span>
            <input
              type="number"
              min={3}
              max={30}
              value={Number(editingContent.autoplayIntervalSeconds) || 7}
              onChange={(e) =>
                setEditingContent((p) => ({
                  ...p,
                  autoplayIntervalSeconds: Math.max(3, Math.min(30, Number(e.target.value) || 7)),
                }))
              }
              className="w-20 rounded-lg border border-stone-300 px-2 py-1 text-xs font-bold outline-none focus:border-[#BD2031]"
            />
          </div>
        </div>
      </div>

      {/* 2. Product Catalogue Browser */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
            Select Showcase Products ({showcaseProducts.length} selected)
          </h4>
          <div className="relative w-full sm:w-64">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#BD2031]"
            />
          </div>
        </div>

        <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
          {filteredCatalogue.map((prod) => {
            const isSelected = showcaseProducts.some((p) => p.productId === prod.id);
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => toggleProductInShowcase(prod.id)}
                className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                  isSelected
                    ? "border-[#BD2031] bg-[#FFF8F7]"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <img
                  src={prod.image_url || "/images/compact-atta-chakki.jpeg"}
                  alt={prod.name}
                  className="h-10 w-10 rounded-lg object-contain bg-stone-50 p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-stone-900 truncate">{prod.name}</div>
                  <div className="flex items-center gap-2 text-[10px] text-stone-500">
                    <span>{prod.category_name || "Flour Mill"}</span>
                    {prod.model_url && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                        <Box size={10} /> 3D
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isSelected ? "bg-[#BD2031] text-white" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {isSelected ? "Added" : "+ Add"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Selected Products Order & Per-Product Features */}
      {showcaseProducts.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
            Selected Products Order &amp; Per-Product Features
          </h4>

          <div className="space-y-2">
            {showcaseProducts.map((entry, idx) => {
              const prod = dbProducts.find((p) => p.id === entry.productId);
              if (!prod) return null;
              const isActive = entry.productId === activeConfigProductId;
              return (
                <div
                  key={entry.productId}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 ${
                    isActive ? "border-[#BD2031] bg-white" : "border-stone-200 bg-white/80"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedConfigProductId(entry.productId)}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                  >
                    <span className="text-[11px] font-bold text-stone-400 w-5">#{idx + 1}</span>
                    <img
                      src={prod.image_url || "/images/compact-atta-chakki.jpeg"}
                      alt={prod.name}
                      className="h-9 w-9 rounded-lg object-contain bg-stone-50 p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900 truncate">{prod.name}</div>
                      <div className="text-[10px] text-stone-500">
                        {(entry.features?.length ?? 0)} custom feature(s)
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleProductEnabled(entry.productId)}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                        entry.isEnabled !== false
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {entry.isEnabled !== false ? "Active" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProduct(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProduct(idx, 1)}
                      disabled={idx === showcaseProducts.length - 1}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <Link
                      href={`/admin/products`}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-[#BD2031]"
                      title="Open Products Admin"
                    >
                      <ExternalLink size={12} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleProductInShowcase(entry.productId)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      title="Remove from showcase"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {activeConfigEntry && (() => {
            const activeProd = dbProducts.find((p) => p.id === activeConfigEntry.productId);
            const galleryImages = activeProd?.images ?? [];
            const defaultImg = activeProd?.image_url || activeProd?.image || "/images/compact-atta-chakki.jpeg";
            const currentSelected = activeConfigEntry.selectedImageUrl || null;
            const previewImg = currentSelected || defaultImg;

            return (
              <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-4">
                {/* SHOWCASE IMAGE */}
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                        SHOWCASE IMAGE
                      </h5>
                      <p className="text-[11px] text-stone-500">
                        Choose which product gallery image appears in the homepage Standard Features section.
                      </p>
                    </div>
                    {currentSelected && (
                      <button
                        type="button"
                        onClick={() => updateProductSelectedImage(activeConfigEntry.productId, null)}
                        className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:border-[#C82026] hover:text-[#C82026]"
                      >
                        Use Default Product Image
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <div className="md:col-span-4 flex flex-col items-center rounded-xl border border-stone-200 bg-white p-3">
                      <img
                        src={previewImg}
                        alt={activeProd?.name || "Selected showcase preview"}
                        className="h-36 w-full object-contain"
                      />
                      <span className="mt-2 text-[10px] font-semibold text-stone-500">
                        {currentSelected ? "Selected Gallery Image" : "Default Product Image"}
                      </span>
                    </div>

                    <div className="md:col-span-8">
                      {galleryImages.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-4 text-xs text-stone-500">
                          No gallery images found for {activeProd?.name || "this product"}. The default product image will be used.
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {galleryImages.map((imgUrl, gIdx) => {
                            const isSelected = currentSelected === imgUrl;
                            return (
                              <button
                                key={`${imgUrl}-${gIdx}`}
                                type="button"
                                onClick={() =>
                                  updateProductSelectedImage(activeConfigEntry.productId, imgUrl)
                                }
                                className={`relative flex flex-col items-center rounded-xl border p-1.5 bg-white transition ${
                                  isSelected
                                    ? "border-[#C82026] ring-2 ring-[#C82026]/20"
                                    : "border-stone-200 hover:border-stone-300"
                                }`}
                              >
                                <img
                                  src={imgUrl}
                                  alt={`${activeProd?.name || "Product"} gallery ${gIdx + 1}`}
                                  className="h-16 w-full object-contain"
                                />
                                {isSelected && (
                                  <span className="mt-1 rounded-full bg-[#C82026] px-2 py-0.5 text-[9px] font-bold text-white">
                                    Selected
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold text-stone-900">
                    Features for: {activeProd?.name}
                  </h5>
                  <button
                    type="button"
                    onClick={() => addFeatureToProduct(activeConfigEntry.productId)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#BD2031] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#991B2B]"
                  >
                    <Plus size={12} /> Add Feature
                  </button>
                </div>

              {(activeConfigEntry.features ?? []).length === 0 && (
                <p className="text-[11px] text-stone-500">
                  No custom features added yet — this product will use the default Standard Features until you add custom ones.
                </p>
              )}

              <div className="space-y-2">
                {(activeConfigEntry.features ?? []).map((feat, fIdx) => (
                  <div
                    key={feat.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-stone-200 bg-stone-50 p-2.5"
                  >
                    <select
                      value={feat.icon || "Sparkles"}
                      onChange={(e) => {
                        const next = [...(activeConfigEntry.features ?? [])];
                        next[fIdx] = { ...feat, icon: e.target.value };
                        updateProductFeatures(activeConfigEntry.productId, next);
                      }}
                      className="sm:col-span-2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs"
                    >
                      {ICON_OPTIONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={feat.title}
                      placeholder="Feature title"
                      onChange={(e) => {
                        const next = [...(activeConfigEntry.features ?? [])];
                        next[fIdx] = { ...feat, title: e.target.value };
                        updateProductFeatures(activeConfigEntry.productId, next);
                      }}
                      className="sm:col-span-3 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={feat.desc}
                      placeholder="Short description"
                      onChange={(e) => {
                        const next = [...(activeConfigEntry.features ?? [])];
                        next[fIdx] = { ...feat, desc: e.target.value };
                        updateProductFeatures(activeConfigEntry.productId, next);
                      }}
                      className="sm:col-span-5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="sm:col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => moveFeature(activeConfigEntry.productId, fIdx, -1)}
                        disabled={fIdx === 0}
                        className="p-1 rounded border border-stone-200 bg-white disabled:opacity-30"
                      >
                        <ArrowUp size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFeature(activeConfigEntry.productId, fIdx, 1)}
                        disabled={fIdx === (activeConfigEntry.features?.length ?? 0) - 1}
                        className="p-1 rounded border border-stone-200 bg-white disabled:opacity-30"
                      >
                        <ArrowDown size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (activeConfigEntry.features ?? []).filter(
                            (_, i) => i !== fIdx
                          );
                          updateProductFeatures(activeConfigEntry.productId, next);
                        }}
                        className="p-1 rounded border border-red-200 bg-white text-red-600"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 4. Live Desktop / Mobile Preview */}
      <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-800">
            <Eye size={14} className="text-[#BD2031]" /> Live Showcase Preview
          </span>
          <div className="flex items-center gap-1 rounded-lg border border-stone-200 p-0.5 bg-stone-50">
            <button
              type="button"
              onClick={() => setPreviewMode("desktop")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                previewMode === "desktop" ? "bg-white text-[#BD2031] shadow-2xs" : "text-stone-600"
              }`}
            >
              <Monitor size={12} /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("mobile")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                previewMode === "mobile" ? "bg-white text-[#BD2031] shadow-2xs" : "text-stone-600"
              }`}
            >
              <Smartphone size={12} /> Mobile
            </button>
          </div>
        </div>

        <div
          className={`mx-auto overflow-hidden rounded-xl border border-stone-200 ${
            previewMode === "mobile" ? "max-w-[390px]" : "w-full"
          }`}
        >
          <HomepageStandardFeatures products={previewProducts} content={editingContent} />
        </div>
      </div>
    </div>
  );
}
