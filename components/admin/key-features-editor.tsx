"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { ProductKeyFeature } from "@/types/product-studio";
import { LucideIconPicker, renderLucideIcon } from "@/components/admin/lucide-icon-picker";

interface KeyFeaturesEditorProps {
  features: ProductKeyFeature[];
  onChange: (next: ProductKeyFeature[]) => void;
}

export function KeyFeaturesEditor({ features, onChange }: KeyFeaturesEditorProps) {
  const addFeature = () => {
    onChange([
      ...features,
      {
        id: `kf-${Date.now()}`,
        title: "",
        description: "",
        iconName: "Zap",
        sortOrder: features.length + 1,
        isEnabled: true,
      },
    ]);
  };

  const updateFeature = (idx: number, patch: Partial<ProductKeyFeature>) => {
    onChange(features.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const moveFeature = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= features.length) return;
    const next = [...features];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next.map((f, i) => ({ ...f, sortOrder: i + 1 })));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-stone-900">
            KEY FEATURES
          </h4>
          <p className="text-xs text-stone-500 mt-1">
            Add the important features customers should see beside the product image on the product detail page.
          </p>
        </div>
        <button
          type="button"
          onClick={addFeature}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-black transition"
        >
          <Plus size={14} />
          + Add Key Feature
        </button>
      </div>

      {features.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF7F2] p-6 text-center text-xs text-stone-500">
          No key features configured yet. Click &ldquo;+ Add Key Feature&rdquo; to add product-specific highlights.
        </div>
      ) : (
        <div className="space-y-3">
          {features.map((feature, idx) => (
            <div
              key={feature.id}
              className={`rounded-xl border p-3.5 transition ${
                feature.isEnabled
                  ? "border-stone-200 bg-[#FAF7F2]"
                  : "border-stone-200/70 bg-stone-50 opacity-70"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveFeature(idx, -1)}
                  className="p-1 rounded border border-stone-200 bg-white text-stone-600 hover:text-stone-900 disabled:opacity-30"
                  title="Move Up"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  disabled={idx === features.length - 1}
                  onClick={() => moveFeature(idx, 1)}
                  className="p-1 rounded border border-stone-200 bg-white text-stone-600 hover:text-stone-900 disabled:opacity-30"
                  title="Move Down"
                >
                  <ArrowDown size={12} />
                </button>

                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 cursor-pointer ml-1">
                  <input
                    type="checkbox"
                    checked={feature.isEnabled}
                    onChange={(e) => updateFeature(idx, { isEnabled: e.target.checked })}
                    className="rounded border-stone-300 text-[#C82026] focus:ring-[#C82026]"
                  />
                  <span>Enabled</span>
                </label>

                <button
                  type="button"
                  onClick={() => onChange(features.filter((_, i) => i !== idx))}
                  className="ml-auto p-1.5 rounded text-red-500 hover:bg-red-50 hover:text-red-700"
                  title="Delete Feature"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Select Icon
                  </label>
                  <LucideIconPicker
                    value={feature.iconName}
                    onChange={(iconName) => updateFeature(idx, { iconName })}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Feature Title
                  </label>
                  <input
                    type="text"
                    value={feature.title}
                    onChange={(e) => updateFeature(idx, { title: e.target.value })}
                    placeholder="e.g. 1 HP Copper-Winding Motor"
                    className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                    Feature Description
                  </label>
                  <input
                    type="text"
                    value={feature.description}
                    onChange={(e) => updateFeature(idx, { description: e.target.value })}
                    placeholder="e.g. 100% copper-winding motor · silicon stamping · 2880 RPM"
                    className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-800"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Preview */}
      {features.some((f) => f.isEnabled && f.title.trim()) && (
        <div className="rounded-xl border border-[#E8E2D9] bg-white p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-3">
            Customer Buy-Panel Preview
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {features
              .filter((f) => f.isEnabled && f.title.trim())
              .map((f) => (
                <div key={f.id} className="flex items-start gap-2.5 border-b border-[#E8E2D9]/60 pb-2.5">
                  {f.iconName && (
                    <span className="mt-0.5 shrink-0 text-[#C82026]">
                      {renderLucideIcon(f.iconName, 16)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#242424]">{f.title}</div>
                    {f.description && (
                      <div className="text-[11px] text-[#77716B] leading-snug mt-0.5">
                        {f.description}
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
}
