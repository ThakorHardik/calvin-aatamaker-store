"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Scale, X, ArrowRight, LoaderCircle, Sparkles, Plus } from "lucide-react";
import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import {
  MAX_COMPARE_PRODUCTS,
  useCompare,
} from "@/components/compare/compare-provider";
import { AddProductModal } from "@/components/compare/add-product-modal";
import { createClient } from "@/lib/supabase/client";

type CompareProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  short_description: string | null;
  dimensions_cm: string | Record<string, unknown> | null;
  weight_kg: number | null;
  is_customisable: boolean | null;
  category?: { name?: string | null; slug?: string | null } | null;
  product_images?: Array<{
    storage_path: string;
    alt_text?: string | null;
    is_primary: boolean;
    sort_order: number;
  }>;
};

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getProductImage(product: CompareProduct): string | null {
  const images = product.product_images ?? [];
  if (images.length === 0) return null;
  const sorted = [...images].sort((a, b) =>
    a.is_primary === b.is_primary
      ? a.sort_order - b.sort_order
      : a.is_primary
        ? -1
        : 1
  );
  const path = sorted[0]?.storage_path;
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/")) {
    return path;
  }
  const supabase = createClient();
  return supabase.storage.from("product-media").getPublicUrl(path).data.publicUrl;
}

function formatDimensions(
  val: string | Record<string, unknown> | null | undefined
): string | null {
  if (!val) return null;
  if (typeof val === "string") return val.trim() || null;
  if (typeof val === "object" && !Array.isArray(val)) {
    const entries = Object.entries(val).filter(
      ([, v]) => v != null && String(v).trim() !== ""
    );
    if (entries.length === 0) return null;
    return entries.map(([k, v]) => `${k}: ${v}`).join(" · ");
  }
  return null;
}

type SpecRow = {
  label: string;
  getValue: (p: CompareProduct) => string | null;
};

export default function ComparePage() {
  const { compareIds, removeFromCompare, clearCompare } = useCompare();
  const [products, setProducts] = useState<CompareProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadComparedProducts() {
      if (compareIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("products")
          .select(
            "id, name, slug, price, compare_at_price, short_description, dimensions_cm, weight_kg, is_customisable, category:categories(name, slug), product_images(storage_path, alt_text, is_primary, sort_order)"
          )
          .in("id", compareIds)
          .eq("is_active", true);

        if (!active) return;
        if (error || !Array.isArray(data)) {
          setProducts([]);
          return;
        }

        const byId = new Map<string, CompareProduct>();
        for (const item of data as unknown as CompareProduct[]) {
          byId.set(item.id, item);
        }

        const ordered = compareIds
          .map((id) => byId.get(id))
          .filter((item): item is CompareProduct => Boolean(item));

        setProducts(ordered);
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadComparedProducts();
    return () => {
      active = false;
    };
  }, [compareIds]);

  const specRows = useMemo<SpecRow[]>(() => {
    const candidates: SpecRow[] = [
      {
        label: "Price",
        getValue: (p) => formatINR(p.price),
      },
      {
        label: "Overview",
        getValue: (p) =>
          typeof p.short_description === "string"
            ? p.short_description.trim() || null
            : null,
      },
      {
        label: "Dimensions",
        getValue: (p) => formatDimensions(p.dimensions_cm),
      },
      {
        label: "Weight",
        getValue: (p) => (p.weight_kg != null ? `${p.weight_kg} kg` : null),
      },
      {
        label: "Personalisation",
        getValue: (p) =>
          p.is_customisable ? "Customisable Front Door Available" : "Standard Design",
      },
    ];

    return candidates.filter((row) =>
      products.some((product) => Boolean(row.getValue(product)))
    );
  }, [products]);

  const gridColsClass =
    products.length === 1
      ? "grid-cols-1 max-w-md"
      : products.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#242424]">
      <StorefrontHeader />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center border border-[#E8E0D4] bg-white py-20 text-center">
            <LoaderCircle size={28} className="animate-spin text-[#414D43]" />
            <p className="mt-3 text-sm text-[#5C5852]">Loading selected models...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="mx-auto max-w-2xl border border-[#E8E0D4] bg-white px-6 py-16 text-center sm:px-12">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-[#B18D60]/40 bg-[#FAF7F2] text-[#414D43]">
              <Scale size={24} />
            </div>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[#242424] sm:text-3xl">
              Compare Aatamaker Models
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5C5852] sm:text-base">
              Compare features and specifications to find the right Aatamaker for your home.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setSelectorOpen(true)}
                className="inline-flex h-12 w-full items-center justify-center gap-2 border border-[#B18D60]/40 bg-[#242424] px-7 text-xs font-semibold uppercase tracking-[0.14em] !text-white transition-colors hover:bg-[#3A3A3A] cursor-pointer sm:w-auto"
              >
                <Plus size={15} />
                <span>Add Product</span>
              </button>
              <Link
                href="/products"
                className="inline-flex h-12 w-full items-center justify-center gap-2 border border-[#D8CFC2] bg-white px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#242424] transition-colors hover:border-[#242424] sm:w-auto"
              >
                <span>Explore Aatamakers</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {/* 1. Product Comparison Header */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E0D4] pb-6">
              <div className="max-w-2xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B18D60]">
                  PRODUCT COMPARISON
                </p>
                <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#242424] sm:text-3xl">
                  Find Your Perfect Aatamaker
                </h1>
                <p className="mt-2 text-sm text-[#5C5852]">
                  Compare product features, dimensions, and specifications side by side.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {products.length < MAX_COMPARE_PRODUCTS && (
                  <button
                    type="button"
                    onClick={() => setSelectorOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-[#242424] px-4 py-2 text-xs font-semibold uppercase tracking-wider !text-white transition-colors hover:bg-[#3A3A3A] cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Add Product</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearCompare}
                  className="border border-[#D8CFC2] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#242424] transition-colors hover:border-[#242424] cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* 2. Product Presentation Columns */}
            <div className={`grid gap-5 ${gridColsClass}`}>
              {products.map((product) => {
                const img = getProductImage(product);
                const hasDiscount =
                  product.compare_at_price != null &&
                  product.compare_at_price > product.price;

                return (
                  <article
                    key={product.id}
                    className="flex h-full flex-col border border-[#E8E0D4] bg-white p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2 pb-3">
                      {product.is_customisable ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#414D43]">
                          <Sparkles size={12} className="text-[#B18D60]" />
                          <span>Customisable</span>
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => removeFromCompare(product.id)}
                        aria-label={`Remove ${product.name} from comparison`}
                        title="Remove from comparison"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A746C] hover:text-[#C82026] transition-colors cursor-pointer"
                      >
                        <X size={14} />
                        <span>Remove</span>
                      </button>
                    </div>

                    <Link
                      href={`/products/${product.slug}`}
                      className="block aspect-[4/3] w-full overflow-hidden border border-[#E8E0D4] bg-[#FAF7F2]"
                    >
                      {img ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={img}
                          alt={product.name}
                          className="h-full w-full object-contain p-4 transition-transform duration-300 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#9A938A]">
                          No image
                        </div>
                      )}
                    </Link>

                    <div className="mt-4 flex-1">
                      <Link
                        href={`/products/${product.slug}`}
                        className="block text-lg font-semibold text-[#242424] hover:text-[#C82026] transition-colors"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-2 flex items-baseline gap-2.5">
                        <span className="text-lg font-bold text-[#242424]">
                          {formatINR(product.price)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-[#8A837A] line-through">
                            {formatINR(product.compare_at_price!)}
                          </span>
                        )}
                      </div>

                      {product.short_description && (
                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#5C5852]">
                          {product.short_description}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-2">
                      <Link
                        href={`/products/${product.slug}`}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 bg-[#242424] px-5 text-xs font-semibold uppercase tracking-[0.14em] !text-white transition-colors hover:bg-[#3A3A3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] focus-visible:ring-offset-2"
                      >
                        <span>View Product</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* 3. Specifications Comparison Table */}
            {specRows.length > 0 && (
              <section aria-labelledby="specs-heading" className="space-y-3">
                <h2
                  id="specs-heading"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7A746C]"
                >
                  Specifications
                </h2>
                <div className="overflow-x-auto border border-[#E8E0D4] bg-white">
                  <table className="w-full min-w-[600px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E8E0D4] bg-[#FAF7F2]/80">
                        <th className="w-40 sm:w-48 p-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A746C]">
                          Attribute
                        </th>
                        {products.map((product) => (
                          <th
                            key={`head-${product.id}`}
                            className="border-l border-[#E8E0D4] p-4 text-sm font-semibold text-[#242424]"
                          >
                            {product.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E0D4]">
                      {specRows.map((row) => (
                        <tr key={row.label}>
                          <th
                            scope="row"
                            className="bg-[#FAF7F2]/50 p-4 align-top text-xs font-semibold uppercase tracking-wider text-[#5C5852]"
                          >
                            {row.label}
                          </th>
                          {products.map((product) => {
                            const val = row.getValue(product);
                            return (
                              <td
                                key={`${product.id}-${row.label}`}
                                className="border-l border-[#E8E0D4] p-4 align-top text-sm text-[#242424]"
                              >
                                {val ? (
                                  <span>{val}</span>
                                ) : (
                                  <span className="text-xs text-[#9A938A]">
                                    Not specified
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <StorefrontFooter />

      <AddProductModal
        open={selectorOpen}
        onClose={() => setSelectorOpen(false)}
      />
    </div>
  );
}
