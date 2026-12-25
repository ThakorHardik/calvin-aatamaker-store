"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wheat,
  X,
} from "lucide-react";

import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { ProductCardGalleryImage } from "@/components/storefront/product-card-gallery-image";
import { CompareButton } from "@/components/compare/compare-button";
import { supabase } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  parent_id: string | null;
  is_active: boolean;
  sort_order: number;
};

type ProductImage = {
  storage_path: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string | null;
  short_description: string | null;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_customisable: boolean;
  is_featured: boolean;
  sort_order: number;
  categories: {
    id?: string;
    name: string;
    slug?: string;
  } | null;
  product_images: ProductImage[];
};

type SortOption = "featured" | "price-low" | "price-high" | "name";

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function resolveStorageImage(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  const clean = path
    .replace(/^\/+/, "")
    .replace(/^storage\/v1\/object\/public\/product-media\//, "")
    .replace(/^product-media\//, "");

  if (!clean) return null;
  return supabase.storage.from("product-media").getPublicUrl(clean).data.publicUrl;
}

function getSortedProductImages(product: Product): string[] {
  const images = [...(product.product_images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });
  return images
    .map((img) => resolveStorageImage(img.storage_path))
    .filter((url): url is string => Boolean(url));
}

export default function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState<string | null>(null);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [customisableOnly, setCustomisableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  // Popover / Drawer states
  const [pricePopoverOpen, setPricePopoverOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const pricePopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pricePopoverRef.current && !pricePopoverRef.current.contains(e.target as Node)) {
        setPricePopoverOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Dynamic price range slider state
  const maxProductPrice = useMemo(() => {
    if (products.length === 0) return 50000;
    const max = Math.max(...products.map((p) => Number(p.price) || 0));
    return max > 0 ? Math.ceil(max / 500) * 500 : 50000;
  }, [products]);

  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(50000);
  const [priceTouched, setPriceTouched] = useState(false);

  useEffect(() => {
    if (!priceTouched) {
      setPriceMax(maxProductPrice);
    }
  }, [maxProductPrice, priceTouched]);

  const loadShopData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [categoryRes, productRes] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name, slug, description, image_path, parent_id, is_active, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("products")
          .select(
            `
            id,
            category_id,
            name,
            slug,
            sku,
            short_description,
            description,
            price,
            compare_at_price,
            stock_quantity,
            is_customisable,
            is_featured,
            sort_order,
            categories (id, name, slug),
            product_images (storage_path, alt_text, is_primary, sort_order)
          `
          )
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
      ]);

      if (categoryRes.error) throw categoryRes.error;
      if (productRes.error) throw productRes.error;

      setCategories((categoryRes.data ?? []) as Category[]);
      setProducts((productRes.data ?? []) as unknown as Product[]);
    } catch {
      setError("Unable to load shop catalogue right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShopData();
  }, [loadShopData]);

  // Top-level main categories only (parent_id IS NULL)
  const mainCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );

  // Subcategories belonging to the currently selected main category
  const activeSubcategories = useMemo(() => {
    if (!selectedMainCategoryId) return [];
    return categories.filter((c) => c.parent_id === selectedMainCategoryId);
  }, [categories, selectedMainCategoryId]);

  const effectiveMax = priceTouched ? priceMax : maxProductPrice;
  const minPct = maxProductPrice > 0 ? (priceMin / maxProductPrice) * 100 : 0;
  const maxPct = maxProductPrice > 0 ? (effectiveMax / maxProductPrice) * 100 : 100;

  const activeFilterCount =
    (selectedMainCategoryId ? 1 : 0) +
    (selectedSubcategoryId ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (customisableOnly ? 1 : 0) +
    (priceMin > 0 || (priceTouched && priceMax < maxProductPrice) ? 1 : 0);

  // Filtered & sorted products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedSubcategoryId) {
        if (p.category_id !== selectedSubcategoryId) return false;
      } else if (selectedMainCategoryId) {
        const childIds = new Set(
          categories
            .filter((c) => c.parent_id === selectedMainCategoryId)
            .map((c) => c.id)
        );
        if (p.category_id !== selectedMainCategoryId && !childIds.has(p.category_id ?? "")) {
          return false;
        }
      }

      const price = Number(p.price) || 0;
      if (price < priceMin || price > effectiveMax) return false;

      if (inStockOnly && p.stock_quantity <= 0) return false;
      if (customisableOnly && !p.is_customisable) return false;

      if (q) {
        const hay = `${p.name} ${p.sku ?? ""} ${p.short_description ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price-low") return Number(a.price) - Number(b.price);
      if (sortBy === "price-high") return Number(b.price) - Number(a.price);
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
  }, [
    products,
    categories,
    selectedMainCategoryId,
    selectedSubcategoryId,
    priceMin,
    effectiveMax,
    inStockOnly,
    customisableOnly,
    searchQuery,
    sortBy,
  ]);

  function resetAllFilters() {
    setSelectedMainCategoryId(null);
    setSelectedSubcategoryId(null);
    setSearchQuery("");
    setInStockOnly(false);
    setCustomisableOnly(false);
    setSortBy("featured");
    setPriceMin(0);
    setPriceMax(maxProductPrice);
    setPriceTouched(false);
  }

  const priceSliderUI = (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
        <span>Price Range</span>
        <span className="font-mono text-[#C82026]">
          {formatINR(priceMin)} – {formatINR(effectiveMax)}
        </span>
      </div>
      <div className="relative h-7 flex items-center">
        <div className="w-full h-1.5 rounded-full bg-stone-200 relative">
          <div
            className="absolute h-1.5 rounded-full bg-[#C82026]"
            style={{
              left: `${minPct}%`,
              right: `${100 - maxPct}%`,
            }}
          />
        </div>
        <input
          type="range"
          aria-label="Minimum price"
          min={0}
          max={maxProductPrice}
          step={500}
          value={priceMin}
          onChange={(e) => {
            const val = Math.min(Number(e.target.value), effectiveMax - 500);
            setPriceMin(Math.max(0, val));
            setPriceTouched(true);
          }}
          className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#C82026] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow cursor-pointer"
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={0}
          max={maxProductPrice}
          step={500}
          value={effectiveMax}
          onChange={(e) => {
            const val = Math.max(Number(e.target.value), priceMin + 500);
            setPriceMax(Math.min(maxProductPrice, val));
            setPriceTouched(true);
          }}
          className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#C82026] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow cursor-pointer"
        />
      </div>
      {(priceMin > 0 || (priceTouched && priceMax < maxProductPrice)) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setPriceMin(0);
              setPriceMax(maxProductPrice);
              setPriceTouched(false);
            }}
            className="text-[11px] font-semibold text-[#C82026] hover:underline"
          >
            Reset price
          </button>
        </div>
      )}
    </div>
  );

  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <StorefrontHeader />

      {/* 1. COMPACT MAIN CATEGORIES (parent_id IS NULL) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-7 pb-5">
        <div className="mb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C82026]">
              CALVIN AATAMAKER
            </p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              Shop
            </h1>
          </div>
          <p className="text-xs text-stone-500">
            Select a category to filter or explore its full collection.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl border border-stone-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mainCategories.map((category) => {
              const imgUrl = resolveStorageImage(category.image_path);
              const isSelected = selectedMainCategoryId === category.id;
              return (
                <div
                  key={category.id}
                  onClick={() => {
                    if (isSelected) {
                      setSelectedMainCategoryId(null);
                      setSelectedSubcategoryId(null);
                    } else {
                      setSelectedMainCategoryId(category.id);
                      setSelectedSubcategoryId(null);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedMainCategoryId(isSelected ? null : category.id);
                      setSelectedSubcategoryId(null);
                    }
                  }}
                  className={`group cursor-pointer flex items-center gap-4 rounded-xl border bg-white px-4 py-3.5 sm:px-5 sm:py-4 transition-all duration-200 ${
                    isSelected
                      ? "border-[#C82026] ring-1 ring-[#C82026] shadow-xs"
                      : "border-stone-200 hover:border-[#C82026]/50 hover:shadow-xs"
                  }`}
                >
                  <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 flex items-center justify-center">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={category.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Wheat size={26} strokeWidth={1.4} className="text-stone-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 group-hover:text-[#C82026] transition-colors">
                      {category.name}
                    </h2>
                    {category.description && (
                      <p className="mt-0.5 text-xs text-stone-500 line-clamp-1">
                        {category.description}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/categories/${category.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Explore ${category.name}`}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#C82026] hover:underline"
                  >
                    <span>Explore</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {/* Subcategory Pills when a main category is selected */}
        {activeSubcategories.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mr-1">
              Subcategories:
            </span>
            <button
              type="button"
              onClick={() => setSelectedSubcategoryId(null)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                selectedSubcategoryId === null
                  ? "bg-[#C82026] text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:border-[#C82026]"
              }`}
            >
              All
            </button>
            {activeSubcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() =>
                  setSelectedSubcategoryId(selectedSubcategoryId === sub.id ? null : sub.id)
                }
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  selectedSubcategoryId === sub.id
                    ? "bg-[#C82026] text-white"
                    : "border border-stone-200 bg-white text-stone-700 hover:border-[#C82026]"
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 2. COMPACT FILTER TOOLBAR + PRODUCT LISTING */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16">
        {/* Desktop Filter Toolbar */}
        <div className="hidden md:flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-2.5 mb-6">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mr-1">
              Filters
            </span>

            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                aria-label="Search products"
                className="h-9 w-44 rounded-lg border border-stone-200 bg-white pl-8 pr-2.5 text-xs text-stone-900 outline-none focus:border-[#C82026]"
              />
            </div>

            {/* Price Popover */}
            <div className="relative" ref={pricePopoverRef}>
              <button
                type="button"
                onClick={() => setPricePopoverOpen((o) => !o)}
                className={`h-9 inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  priceMin > 0 || (priceTouched && priceMax < maxProductPrice)
                    ? "border-[#C82026] bg-red-50/60 text-[#C82026]"
                    : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                }`}
              >
                <span>
                  Price: {formatINR(priceMin)} – {formatINR(effectiveMax)}
                </span>
                <ChevronDown size={13} />
              </button>
              {pricePopoverOpen && (
                <div className="absolute left-0 top-11 z-30 w-72 rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
                  {priceSliderUI}
                </div>
              )}
            </div>

            {/* In Stock */}
            <label
              className={`h-9 inline-flex items-center gap-2 rounded-lg border px-3 text-xs font-medium cursor-pointer transition-colors ${
                inStockOnly
                  ? "border-[#C82026] bg-red-50/60 text-[#C82026]"
                  : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
              }`}
            >
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#C82026]"
              />
              <span>In stock</span>
            </label>

            {/* Customisable */}
            <label
              className={`h-9 inline-flex items-center gap-2 rounded-lg border px-3 text-xs font-medium cursor-pointer transition-colors ${
                customisableOnly
                  ? "border-[#C82026] bg-red-50/60 text-[#C82026]"
                  : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
              }`}
            >
              <input
                type="checkbox"
                checked={customisableOnly}
                onChange={(e) => setCustomisableOnly(e.target.checked)}
                className="accent-[#C82026]"
              />
              <Sparkles size={12} />
              <span>Customisable</span>
            </label>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-9 inline-flex items-center gap-1 px-2 text-xs font-semibold text-[#C82026] hover:underline"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Right: Count + Sort */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-stone-500">
              <strong className="text-stone-900">{filteredProducts.length}</strong> products
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-9 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-900 outline-none focus:border-[#C82026]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Mobile Filter & Sort Row */}
        <div className="md:hidden flex items-center justify-between gap-2 mb-5">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="h-9 inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-800"
          >
            <SlidersHorizontal size={14} className="text-[#C82026]" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#C82026] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">{filteredProducts.length} items</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-9 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-900 outline-none focus:border-[#C82026]"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low–High</option>
              <option value="price-high">Price: High–Low</option>
              <option value="name">Name: A–Z</option>
            </select>
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-black/40 flex items-end">
            <div className="w-full rounded-t-2xl bg-white p-5 space-y-5 max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <span className="text-sm font-bold text-stone-900">Filter Products</span>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                  className="p-1 text-stone-500"
                >
                  <X size={18} />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Search
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search models or SKU..."
                  className="h-10 w-full rounded-lg border border-stone-200 px-3 text-xs text-stone-900 outline-none focus:border-[#C82026]"
                />
              </div>

              {priceSliderUI}

              <div className="flex flex-col gap-3 pt-2 border-t border-stone-100 text-xs">
                <label className="inline-flex items-center gap-2.5 text-stone-800">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-[#C82026]"
                  />
                  <span>In stock only</span>
                </label>
                <label className="inline-flex items-center gap-2.5 text-stone-800">
                  <input
                    type="checkbox"
                    checked={customisableOnly}
                    onChange={(e) => setCustomisableOnly(e.target.checked)}
                    className="accent-[#C82026]"
                  />
                  <span>Customisable only</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAllFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="h-10 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700"
                >
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="h-10 rounded-lg bg-[#C82026] text-xs font-semibold text-white"
                >
                  Show {filteredProducts.length} Results
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Product Grid */}
        {error ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        ) : filteredProducts.length === 0 && !loading ? (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
            <p className="text-sm font-semibold text-stone-900">No matching products found.</p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#C82026] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A61A20] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredProducts.map((product) => {
              const galleryImages = getSortedProductImages(product);
              return (
                <div
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-all duration-300 hover:border-[#C82026]/50 hover:shadow-md"
                >
                  <Link href={`/products/${product.slug}`} className="block relative aspect-[4/3] bg-stone-50 overflow-hidden">
                    <ProductCardGalleryImage
                      images={galleryImages}
                      alt={product.name}
                      className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                        <span>{product.categories?.name || "Aatamaker"}</span>
                        {product.stock_quantity > 0 ? (
                          <span className="text-emerald-700 font-medium">In Stock</span>
                        ) : (
                          <span className="text-red-600 font-medium">Out of Stock</span>
                        )}
                      </div>
                      <Link href={`/products/${product.slug}`}>
                        <h3 className="mt-1 text-base font-bold text-stone-900 group-hover:text-[#C82026] transition-colors line-clamp-2">
                          {product.name}
                        </h3>
                      </Link>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-stone-100">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-bold font-mono text-stone-900">
                          {formatINR(Number(product.price))}
                        </span>
                        {product.compare_at_price && Number(product.compare_at_price) > Number(product.price) && (
                          <span className="text-xs font-mono text-stone-400 line-through">
                            {formatINR(Number(product.compare_at_price))}
                          </span>
                        )}
                      </div>
                      <CompareButton
                        product={{
                          id: product.id,
                          name: product.name,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <StorefrontFooter />
    </main>
  );
}
