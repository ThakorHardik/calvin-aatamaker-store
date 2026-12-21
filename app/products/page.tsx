"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ProductCardGalleryImage } from "@/components/storefront/product-card-gallery-image";
import { CompareButton } from "@/components/compare/compare-button";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wheat,
  X,
} from "lucide-react";

import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { supabase } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
  image_path?: string | null;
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
type PriceFilter = "all" | "under-20k" | "20k-30k" | "above-30k";

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getProductImage(product: Product): string | null {
  const images = [...(product.product_images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) {
      return a.is_primary ? -1 : 1;
    }
    return a.sort_order - b.sort_order;
  });

  const image = images[0];
  if (!image?.storage_path) return null;

  if (/^https?:\/\//i.test(image.storage_path)) {
    return image.storage_path;
  }

  const clean = image.storage_path
    .replace(/^\/+/, "")
    .replace(/^storage\/v1\/object\/public\/product-media\//, "")
    .replace(/^product-media\//, "");

  return supabase.storage.from("product-media").getPublicUrl(clean).data
    .publicUrl;
}

function ProductsContent() {
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [query, setQuery] = useState(searchParams.get("search") ?? "");
  const [activeCategory, setActiveCategory] = useState(
    searchParams.get("category") ?? "all"
  );
  const [priceRange, setPriceRange] = useState<PriceFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [customisableOnly, setCustomisableOnly] = useState(
    searchParams.get("customisable") === "true"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [categoryResult, productResult] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name, slug, image_path, is_active, sort_order")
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
            categories(id, name, slug),
            product_images(
              storage_path,
              alt_text,
              is_primary,
              sort_order
            )
          `
          )
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
      ]);

      if (productResult.error) {
        throw new Error("We couldn't load the products. Please try again.");
      }

      setProducts((productResult.data ?? []) as unknown as Product[]);

      if (categoryResult.error) {
        setCategories([]);
      } else {
        setCategories((categoryResult.data ?? []) as Category[]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the catalogue."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts, refreshKey]);

  // Sync state if URL changes
  useEffect(() => {
    const cat = searchParams.get("category");
    if (cat) setActiveCategory(cat);

    const s = searchParams.get("search");
    if (s !== null) setQuery(s);

    const cust = searchParams.get("customisable");
    if (cust === "true") setCustomisableOnly(true);
  }, [searchParams]);

  // Filter and sort products
  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const searchableText = [
        product.name,
        product.sku ?? "",
        product.short_description ?? "",
        product.description ?? "",
        product.categories?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesQuery =
        !normalizedQuery || searchableText.includes(normalizedQuery);

      // Match category by ID or by slug
      const matchesCategory =
        activeCategory === "all" ||
        (activeCategory === "customisable"
          ? product.is_customisable
          : product.category_id === activeCategory ||
            product.categories?.slug === activeCategory);

      const matchesCustomisation = !customisableOnly || product.is_customisable;

      // Price range filtering
      const price = Number(product.price) || 0;
      const matchesPrice =
        priceRange === "all" ||
        (priceRange === "under-20k" && price < 20000) ||
        (priceRange === "20k-30k" && price >= 20000 && price <= 30000) ||
        (priceRange === "above-30k" && price > 30000);

      return (
        matchesQuery &&
        matchesCategory &&
        matchesCustomisation &&
        matchesPrice
      );
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return Number(a.price) - Number(b.price);

        case "price-high":
          return Number(b.price) - Number(a.price);

        case "name":
          return a.name.localeCompare(b.name);

        case "featured":
        default:
          if (a.is_featured !== b.is_featured) {
            return a.is_featured ? -1 : 1;
          }
          return a.sort_order - b.sort_order;
      }
    });
  }, [products, query, activeCategory, customisableOnly, priceRange, sortBy]);

  function clearFilters() {
    setQuery("");
    setActiveCategory("all");
    setPriceRange("all");
    setCustomisableOnly(false);
    setSortBy("featured");

    window.history.replaceState({}, "", "/products");
  }

  const hasActiveFilters =
    query !== "" ||
    activeCategory !== "all" ||
    priceRange !== "all" ||
    customisableOnly ||
    sortBy !== "featured";

  const activeFilterCount =
    (activeCategory !== "all" ? 1 : 0) +
    (priceRange !== "all" ? 1 : 0) +
    (customisableOnly ? 1 : 0) +
    (query !== "" ? 1 : 0);

  function resolveStorageImage(path: string | null | undefined): string | null {
    if (!path) return null;
    if (/^https?:\/\//i.test(path) || path.startsWith("/")) return path;
    const clean = path
      .replace(/^\/+/, "")
      .replace(/^storage\/v1\/object\/public\/product-media\//, "")
      .replace(/^product-media\//, "");
    return supabase.storage.from("product-media").getPublicUrl(clean).data.publicUrl;
  }

  function getCategoryImage(category: Category): string | null {
    const direct = resolveStorageImage(category.image_path);
    if (direct) return direct;
    const match = products.find(
      (p) =>
        p.category_id === category.id ||
        p.categories?.slug === category.slug
    );
    return match ? getProductImage(match) : null;
  }

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-14 sm:pt-8 sm:pb-16">
        {/* Category Discovery Area */}
        <div className="mb-9">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C82026]">
                Curated Categories
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 font-display">
                Shop by Category
              </h1>
            </div>
            {activeCategory !== "all" && (
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className="shrink-0 rounded-full border border-[#C82026]/25 bg-[#FFF5F5] px-3.5 py-1.5 text-xs font-semibold text-[#C82026] transition hover:bg-[#C82026] hover:text-white"
              >
                View All
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setCustomisableOnly(false);
              }}
              className={`group flex flex-col overflow-hidden rounded-2xl border p-2.5 text-center transition-all duration-200 ${
                activeCategory === "all"
                  ? "border-[#C82026] bg-[#FFF5F5] shadow-sm ring-1 ring-[#C82026]/20"
                  : "border-stone-200 bg-white hover:border-[#C82026]/40 hover:shadow-sm"
              }`}
            >
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-[#FAF8F4] mb-2.5">
                <Wheat
                  size={30}
                  strokeWidth={1.5}
                  className={
                    activeCategory === "all"
                      ? "text-[#C82026]"
                      : "text-stone-600 group-hover:text-[#C82026]"
                  }
                />
              </div>
              <span
                className={`px-1 pb-1 text-xs sm:text-[13px] font-semibold leading-snug ${
                  activeCategory === "all"
                    ? "text-[#C82026]"
                    : "text-stone-800 group-hover:text-[#C82026]"
                }`}
              >
                All Products
              </span>
            </button>

            {categories.map((category) => {
              const catKey = category.slug || category.id;
              const isSelected =
                activeCategory === category.slug || activeCategory === category.id;
              const catImg = getCategoryImage(category);
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(catKey)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border p-2.5 text-center transition-all duration-200 ${
                    isSelected
                      ? "border-[#C82026] bg-[#FFF5F5] shadow-sm ring-1 ring-[#C82026]/20"
                      : "border-stone-200 bg-white hover:border-[#C82026]/40 hover:shadow-sm"
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FAF8F4] p-2.5 mb-2.5 flex items-center justify-center">
                    {catImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={catImg}
                        alt={category.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <Wheat size={28} strokeWidth={1.4} className="text-stone-400" />
                    )}
                  </div>
                  <span
                    className={`px-1 pb-1 text-xs sm:text-[13px] font-semibold leading-snug line-clamp-2 ${
                      isSelected
                        ? "text-[#C82026]"
                        : "text-stone-800 group-hover:text-[#C82026]"
                    }`}
                  >
                    {category.name}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setActiveCategory("customisable");
                setCustomisableOnly(false);
              }}
              className={`group flex flex-col overflow-hidden rounded-2xl border p-2.5 text-center transition-all duration-200 ${
                activeCategory === "customisable"
                  ? "border-[#C82026] bg-[#FFF5F5] shadow-sm ring-1 ring-[#C82026]/20"
                  : "border-stone-200 bg-white hover:border-[#C82026]/40 hover:shadow-sm"
              }`}
            >
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-[#FAF8F4] mb-2.5">
                <Sparkles
                  size={28}
                  strokeWidth={1.5}
                  className={
                    activeCategory === "customisable"
                      ? "text-[#C82026]"
                      : "text-stone-600 group-hover:text-[#C82026]"
                  }
                />
              </div>
              <span
                className={`px-1 pb-1 text-xs sm:text-[13px] font-semibold leading-snug ${
                  activeCategory === "customisable"
                    ? "text-[#C82026]"
                    : "text-stone-800 group-hover:text-[#C82026]"
                }`}
              >
                Personalisation
              </span>
            </button>
          </div>
        </div>

        {/* Shopping Toolbar */}
        <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-stone-900 font-display">
                Shop the Collection
              </h2>
              <span className="text-xs sm:text-sm text-stone-500">
                {loading
                  ? "Loading..."
                  : `${visibleProducts.length} ${
                      visibleProducts.length === 1 ? "product" : "products"
                    } available`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <label className="flex flex-1 sm:flex-initial items-center gap-2.5 rounded-full border border-stone-200 bg-[#FAF8F4] px-4 py-2 focus-within:border-[#C82026] focus-within:bg-white sm:w-64">
                <Search size={16} className="shrink-0 text-stone-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="w-full min-w-0 bg-transparent text-xs sm:text-sm outline-none placeholder:text-stone-400"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    className="text-xs font-semibold text-stone-500 hover:text-[#C82026]"
                  >
                    Clear
                  </button>
                )}
              </label>

              {/* Mobile Filter Drawer Trigger */}
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex lg:hidden items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:border-[#C82026]"
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C82026] px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* Sorting */}
              <label className="flex items-center gap-2 text-xs text-stone-600">
                <span className="sr-only">Sort products</span>
                <select
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as SortOption)
                  }
                  className="rounded-full border border-stone-200 bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-stone-800 outline-none focus:border-[#C82026] focus:bg-white cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </label>
            </div>
          </div>

          {/* Desktop Filter Controls */}
          <div className="hidden lg:flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-400 mr-1">
                Price:
              </span>
              {(
                [
                  { value: "all", label: "All Prices" },
                  { value: "under-20k", label: "Under ₹20,000" },
                  { value: "20k-30k", label: "₹20,000 – ₹30,000" },
                  { value: "above-30k", label: "Above ₹30,000" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriceRange(opt.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    priceRange === opt.value
                      ? "bg-[#C82026] text-white shadow-sm"
                      : "bg-[#FAF8F4] text-stone-700 hover:bg-stone-200/70"
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              <div className="mx-2 h-4 w-px bg-stone-200" />

              <button
                type="button"
                onClick={() => setCustomisableOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  customisableOnly
                    ? "border-[#C82026] bg-[#FFF5F5] text-[#C82026]"
                    : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                }`}
              >
                <Sparkles size={13} />
                <span>Customisable only</span>
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#C82026] hover:bg-[#FFF5F5] transition"
              >
                <RotateCcw size={13} />
                <span>Clear all</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/40 backdrop-blur-xs">
            <div className="flex h-full w-full max-w-xs flex-col bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                <h3 className="text-base font-semibold text-stone-900 font-display">
                  Filter Products
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                  className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                    Price Range
                  </p>
                  <div className="flex flex-col gap-2">
                    {(
                      [
                        { value: "all", label: "All Prices" },
                        { value: "under-20k", label: "Under ₹20,000" },
                        { value: "20k-30k", label: "₹20,000 – ₹30,000" },
                        { value: "above-30k", label: "Above ₹30,000" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPriceRange(opt.value)}
                        className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                          priceRange === opt.value
                            ? "border-[#C82026] bg-[#FFF5F5] text-[#C82026]"
                            : "border-stone-200 bg-white text-stone-700"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {priceRange === opt.value && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                    Features
                  </p>
                  <button
                    type="button"
                    onClick={() => setCustomisableOnly((prev) => !prev)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold transition ${
                      customisableOnly
                        ? "border-[#C82026] bg-[#FFF5F5] text-[#C82026]"
                        : "border-stone-200 bg-white text-stone-700"
                    }`}
                  >
                    <span>Customisable only</span>
                    {customisableOnly && <Check size={14} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 border-t border-stone-200 p-4">
                <button
                  type="button"
                  onClick={() => {
                    clearFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="flex-1 rounded-full border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 rounded-full bg-[#C82026] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#a9191e]"
                >
                  Show {visibleProducts.length}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error Notice */}
        {error && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5">
            <p className="font-semibold text-red-800">
              Unable to load the catalogue
            </p>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="mt-4 rounded-lg bg-[#b91f32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#991b2b]"
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && !error && (
          <div
            className="grid grid-cols-1 gap-6 pt-8 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Loading products"
          >
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="animate-pulse overflow-hidden rounded-2xl border border-stone-200 bg-white"
              >
                <div className="aspect-[4/3] bg-stone-200" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-1/3 rounded bg-stone-200" />
                  <div className="h-5 w-3/4 rounded bg-stone-200" />
                  <div className="h-4 w-full rounded bg-stone-200" />
                  <div className="h-4 w-1/2 rounded bg-stone-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && visibleProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-6 pt-8 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const image = getProductImage(product);
              const inStock = product.stock_quantity > 0;

              return (
                <article
                  key={product.id}
                  onMouseEnter={() => setHoveredProductId(product.id)}
                  onMouseLeave={() => setHoveredProductId((prev) => (prev === product.id ? null : prev))}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-stone-300 hover:shadow-lg"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="block"
                    aria-label={`View ${product.name}`}
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF8F4] p-3">
                      {image ? (
                        <ProductCardGalleryImage
                          isCardHovered={hoveredProductId === product.id}
                          images={
                            product.product_images && product.product_images.length > 0
                              ? [...product.product_images]
                                  .sort((a, b) => (a.is_primary === b.is_primary ? a.sort_order - b.sort_order : a.is_primary ? -1 : 1))
                                  .map((img) => getProductImage({ ...product, product_images: [img] }) ?? "")
                              : [image]
                          }
                          alt={
                            product.product_images?.find(
                              (item) => item.is_primary
                            )?.alt_text || product.name
                          }
                          className="transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-3 text-stone-400">
                          <Wheat size={36} strokeWidth={1.2} />
                          <span className="text-xs font-medium">
                            Product image coming soon
                          </span>
                        </div>
                      )}

                      <div className="absolute right-3 top-3 z-10">
                        <CompareButton
                          product={{
                            id: product.id,
                            name: product.name,
                            categorySlug: product.categories?.slug ?? null,
                            categoryName: product.categories?.name ?? null,
                          }}
                          variant="icon"
                        />
                      </div>

                      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                        {product.is_featured && (
                          <span className="rounded-full bg-stone-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
                            Featured
                          </span>
                        )}

                        {product.is_customisable && (
                          <span className="rounded-full bg-[#b91f32] px-3 py-1.5 text-[11px] font-semibold text-white">
                            Personalise
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#b91f32]">
                        {product.categories?.name ?? "Aatamaker"}
                      </p>

                      <h3 className="mt-2 text-xl font-semibold leading-snug tracking-tight text-stone-900 transition group-hover:text-[#b91f32] font-display">
                        {product.name}
                      </h3>

                      <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-stone-600">
                        {product.short_description ||
                          product.description ||
                          "Discover product details, features and specifications."}
                      </p>
                    </div>
                  </Link>

                  <div className="mt-auto px-5 pb-5 sm:px-6 sm:pb-6">
                    <div className="flex flex-wrap items-end justify-between gap-3 border-t border-stone-100 pt-4">
                      <div>
                        <p className="text-xs text-stone-500">Price</p>

                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <strong className="text-xl font-semibold tracking-tight font-display">
                            {formatINR(Number(product.price) || 0)}
                          </strong>

                          {product.compare_at_price !== null &&
                            Number(product.compare_at_price) >
                              Number(product.price) && (
                              <span className="text-sm text-stone-400 line-through">
                                {formatINR(Number(product.compare_at_price))}
                              </span>
                            )}
                        </div>
                      </div>

                      <span
                        className={`text-xs font-semibold ${
                          inStock ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {inStock ? "In stock" : "Out of stock"}
                      </span>
                    </div>

                    <Link
                      href={`/products/${product.slug}`}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#C82026] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a9191e]"
                    >
                      <span>View product</span>
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && visibleProducts.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center sm:py-24">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f3e8e8] text-[#b91f32]">
              <Search size={24} />
            </span>

            <h3 className="mt-5 text-xl font-semibold font-display">
              No products found
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">
              No products match your current search or filters. Try adjusting
              your search term, price range, or category.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold hover:border-[#b91f32] hover:text-[#b91f32] transition"
            >
              <Check size={16} />
              <span>Clear all filters</span>
            </button>
          </div>
        )}
      </section>
    </>
  );
}

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-[#faf8f4] text-stone-900">
      <StorefrontHeader />
      <Suspense
        fallback={
          <div className="py-24 text-center text-sm text-stone-500">
            Loading collection...
          </div>
        }
      >
        <ProductsContent />
      </Suspense>
      <StorefrontFooter />
    </main>
  );
}
