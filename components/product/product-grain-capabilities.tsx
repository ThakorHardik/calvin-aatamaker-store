"use client";

import { useState } from "react";
import { Flame, Package, Wheat } from "lucide-react";
import type { GrindingCapability } from "@/types/product-studio";

interface ProductGrainCapabilitiesProps {
  title?: string;
  subtitle?: string;
  capabilities: GrindingCapability[];
}

export function ProductGrainCapabilities({
  title = "Milling Capabilities & Grain Versatility",
  subtitle = "Calibrated natural stone chakki yields velvety flours across daily grains, ancient millets, and dry spices.",
  capabilities,
}: ProductGrainCapabilitiesProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const activeItems = capabilities
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (activeItems.length === 0) return null;

  const categories = ["All", ...Array.from(new Set(activeItems.map((c) => c.category)))];

  const filtered =
    selectedCategory === "All"
      ? activeItems
      : activeItems.filter((c) => c.category === selectedCategory);

  return (
    <section className="mt-14 pt-10 border-t border-[#EAE3D8]">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-widest text-red-700">
            GRAIN TO FLOUR PERFORMANCE
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
            {title}
          </h2>
          <p className="mt-2 text-sm text-stone-600 sm:text-base leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-stone-100 border border-stone-200">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                selectedCategory === cat
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-5 shadow-xs hover:border-stone-300 transition"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-red-50 border border-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-800 uppercase tracking-wider">
                  {item.category}
                </span>

                <div className="h-7 w-7 rounded-lg bg-stone-50 flex items-center justify-center text-stone-500">
                  {item.category === "Spices" ? (
                    <Flame size={15} className="text-amber-700" />
                  ) : item.category === "Pulses" ? (
                    <Package size={15} className="text-stone-600" />
                  ) : (
                    <Wheat size={15} className="text-emerald-700" />
                  )}
                </div>
              </div>

              <h3 className="mt-3 text-base font-bold text-stone-900">
                {item.name}
              </h3>

              <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
