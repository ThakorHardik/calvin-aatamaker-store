"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Search, Plus, Check, LoaderCircle, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  isEligibleForCompare,
  MAX_COMPARE_PRODUCTS,
  useCompare,
} from "@/components/compare/compare-provider";

type SelectableProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  categories?: { name?: string | null; slug?: string | null } | null;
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

function getProductImage(product: SelectableProduct): string | null {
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

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddProductModal({ open, onClose }: AddProductModalProps) {
  const { compareCount, isInCompare, toggleCompare } = useCompare();
  const [products, setProducts] = useState<SelectableProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    async function loadAllEligible() {
      setLoading(true);
      setError(null);
      try {
        const supabase = createClient();
        const { data, error: fetchError } = await supabase
          .from("products")
          .select(
            "id, name, slug, price, compare_at_price, categories(name, slug), product_images(storage_path, alt_text, is_primary, sort_order)"
          )
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });

        if (!active) return;
        if (fetchError) {
          throw new Error("Unable to load products right now.");
        }

        const eligible = ((data ?? []) as unknown as SelectableProduct[]).filter(
          (p) =>
            isEligibleForCompare({
              id: p.id,
              name: p.name,
              categorySlug: p.categories?.slug ?? null,
              categoryName: p.categories?.name ?? null,
            })
        );
        setProducts(eligible);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load products right now."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAllEligible();
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, query]);

  if (!open) return null;

  const limitReached = compareCount >= MAX_COMPARE_PRODUCTS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-compare-title"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full flex-col bg-white shadow-xl sm:h-auto sm:max-h-[85vh] sm:max-w-3xl border border-[#E8E0D4]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E8E0D4] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B18D60]">
              Compare Selection ({compareCount}/{MAX_COMPARE_PRODUCTS})
            </p>
            <h2
              id="add-compare-title"
              className="mt-0.5 text-lg font-semibold text-[#242424]"
            >
              Add a Product to Compare
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product selector"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#E8E0D4] text-[#5C5852] hover:border-[#242424] hover:text-[#242424] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Limit Notice */}
        <div className="border-b border-[#E8E0D4] bg-[#FAF7F2]/70 px-5 py-3.5 sm:px-6 space-y-3">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A938A]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Aatamaker models by name..."
              aria-label="Search Aatamaker models"
              className="h-10 w-full border border-[#D8CFC2] bg-white pl-10 pr-3.5 text-sm text-[#242424] placeholder:text-[#9A938A] focus:border-[#242424] focus:outline-none"
            />
          </div>

          {limitReached && (
            <div className="flex items-center gap-2 border border-[#B18D60]/50 bg-white px-3.5 py-2 text-xs text-[#242424]">
              <AlertCircle size={14} className="shrink-0 text-[#B18D60]" />
              <span>
                Maximum of {MAX_COMPARE_PRODUCTS} products selected. Remove one product
                before adding another.
              </span>
            </div>
          )}
        </div>

        {/* Product List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <LoaderCircle size={24} className="animate-spin text-[#414D43]" />
              <p className="mt-2.5 text-xs text-[#5C5852]">Loading Aatamaker models...</p>
            </div>
          ) : error ? (
            <div className="border border-[#C82026]/30 bg-[#FFF5F5] p-4 text-xs text-[#A6191E]">
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm font-medium text-[#242424]">No matching models found</p>
              <p className="mt-1 text-xs text-[#6B655E]">
                Try clearing your search or browse all Aatamaker models.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filtered.map((product) => {
                const img = getProductImage(product);
                const selected = isInCompare(product.id);
                const disabled = !selected && limitReached;

                return (
                  <div
                    key={product.id}
                    className={`flex items-center gap-3.5 border p-3.5 transition-colors ${
                      selected
                        ? "border-[#414D43] bg-[#FAF7F2]"
                        : "border-[#E8E0D4] bg-white"
                    }`}
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden border border-[#E8E0D4] bg-[#FAF7F2]">
                      {img ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={img}
                          alt={product.name}
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-[#9A938A]">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#242424]">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#414D43]">
                        {formatINR(product.price)}
                      </p>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          if (!selected) {
                            toggleCompare({
                              id: product.id,
                              name: product.name,
                              categorySlug: product.categories?.slug ?? null,
                              categoryName: product.categories?.name ?? null,
                            });
                          }
                        }}
                        className={`mt-2 inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                          selected
                            ? "border border-[#414D43]/40 bg-[#414D43]/10 text-[#414D43] cursor-default"
                            : disabled
                              ? "border border-[#E8E0D4] bg-[#FAF7F2] text-[#9A938A] cursor-not-allowed"
                              : "bg-[#242424] !text-white hover:bg-[#3A3A3A] cursor-pointer"
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check size={12} />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <Plus size={12} />
                            <span>Add to Compare</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
