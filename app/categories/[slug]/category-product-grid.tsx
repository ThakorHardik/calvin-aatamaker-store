"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Package,
  Plus,
} from "lucide-react";
import { generateCartItemId, readSavedCart, saveCart } from "@/lib/cart";
import type { CartItem } from "@/types/cart";
import type { RealProduct } from "@/components/homepage-product-collection";
import { CompareButton } from "@/components/compare/compare-button";

interface CategoryProductGridProps {
  products: RealProduct[];
  categoryName: string;
}

type SortOption = "featured" | "price-low" | "price-high" | "name";

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function CategoryProductGrid({
  products,
  categoryName,
}: CategoryProductGridProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<Record<string, number>>({});

  const sortedProducts = useMemo(() => {
    const list = [...products];
    switch (sortBy) {
      case "price-low":
        return list.sort((a, b) => Number(a.price) - Number(b.price));
      case "price-high":
        return list.sort((a, b) => Number(b.price) - Number(a.price));
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  }, [products, sortBy]);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }

  function addToCart(product: RealProduct) {
    try {
      const cart = readSavedCart();
      const itemId = generateCartItemId(product.id, null, null);
      const existingIndex = cart.findIndex((item) => item.id === itemId);
      const currentQty =
        existingIndex >= 0 ? Number(cart[existingIndex].quantity) || 0 : 0;

      if (currentQty + 1 > product.stock_quantity) {
        showToast(
          `Only ${product.stock_quantity} unit(s) available for this model.`
        );
        return;
      }

      const cartItem: CartItem = {
        id: itemId,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        unitPrice: Number(product.price),
        quantity: currentQty + 1,
        variantId: null,
        variantName: null,
        sku: product.sku,
        customisationDetails: null,
      };

      if (existingIndex >= 0) {
        cart[existingIndex] = cartItem;
      } else {
        cart.push(cartItem);
      }

      saveCart(cart);
      showToast(`${product.name} added to cart`);
    } catch {
      showToast("Unable to update cart. Please try again.");
    }
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-12 text-center">
        <Package className="mx-auto h-12 w-12 text-[#8A827D]" />
        <h2 className="mt-4 font-display text-xl font-bold text-[#141211]">
          No products in {categoryName} yet
        </h2>
        <p className="mt-2 text-sm text-[#5E5854]">
          Products are being curated for this collection. Explore our full catalog
          below.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#C49A50] px-5 py-2.5 text-xs font-semibold text-[#242424] transition hover:bg-[#d4ab62]"
        >
          <span>Browse All Models</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  return (
    <div>
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-[#D9B88F]/30 bg-[#141211] px-5 py-3.5 text-xs font-semibold text-white shadow-2xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
          <Link
            href="/cart"
            className="ml-2 rounded-lg bg-[#C82026] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#991B2B]"
          >
            View Cart
          </Link>
        </div>
      )}

      {/* Compact Listing Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE3D8] pb-4">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#242424]">
            {categoryName}
          </h1>
          <span className="text-xs sm:text-sm text-[#6D746F]">
            ({sortedProducts.length}{" "}
            {sortedProducts.length === 1 ? "product" : "products"})
          </span>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#5E5854]">
          <span className="sr-only">Sort products</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-full border border-[#DED6CB] bg-white px-4 py-2 text-xs font-semibold text-[#242424] outline-none focus:border-[#C49A50] cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </label>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {sortedProducts.map((product) => {
          const images =
            Array.isArray(product.images) && product.images.length > 0
              ? product.images.filter(Boolean)
              : product.image
                ? [product.image]
                : [];
          const hasMultiple = images.length > 1;
          const isHovered = hoveredId === product.id;
          const manualIdx = galleryIndex[product.id];
          const activeIdx =
            manualIdx !== undefined
              ? manualIdx % images.length
              : isHovered && hasMultiple
                ? 1
                : 0;
          const activeImage = images[activeIdx] || product.image;
          const inStock = product.stock_quantity > 0;

          return (
            <article
              key={product.id}
              onMouseEnter={() => setHoveredId(product.id)}
              onMouseLeave={() => {
                setHoveredId((prev) => (prev === product.id ? null : prev));
                setGalleryIndex((prev) => {
                  if (prev[product.id] === undefined) return prev;
                  const next = { ...prev };
                  delete next[product.id];
                  return next;
                });
              }}
              className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#EAE3D8] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C49A50]/60 hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF8F4] p-3">
                <Link
                  href={`/products/${product.slug}`}
                  className="block h-full w-full"
                  aria-label={`View ${product.name}`}
                >
                  {activeImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeImage}
                      alt={product.name}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#8A827D]">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                </Link>

                {/* Compare Button */}
                <div className="absolute right-2.5 top-2.5 z-10">
                  <CompareButton
                    product={{
                      id: product.id,
                      name: product.name,
                      categorySlug: null,
                      categoryName,
                    }}
                    variant="icon"
                  />
                </div>

                {/* Gallery Prev/Next Controls when multiple images exist */}
                {hasMultiple && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous product image"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setGalleryIndex((prev) => ({
                          ...prev,
                          [product.id]:
                            (activeIdx - 1 + images.length) % images.length,
                        }));
                      }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#242424] shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-white"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next product image"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setGalleryIndex((prev) => ({
                          ...prev,
                          [product.id]: (activeIdx + 1) % images.length,
                        }));
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#242424] shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-white"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5">
                <Link href={`/products/${product.slug}`} className="block">
                  <h2 className="font-display text-sm sm:text-base font-semibold leading-snug text-[#242424] group-hover:text-[#C82026] transition-colors line-clamp-2">
                    {product.name}
                  </h2>
                  {product.short_description && (
                    <p className="mt-1.5 hidden sm:line-clamp-2 text-xs leading-relaxed text-[#5E5854]">
                      {product.short_description}
                    </p>
                  )}
                </Link>

                <div className="mt-3 pt-3 border-t border-[#F2ECE3]">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-base sm:text-lg font-bold text-[#242424]">
                      {formatINR(Number(product.price) || 0)}
                    </span>
                    {product.compare_at_price &&
                      Number(product.compare_at_price) > Number(product.price) && (
                        <span className="text-xs text-[#8A827D] line-through">
                          {formatINR(Number(product.compare_at_price))}
                        </span>
                      )}
                  </div>

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={() => addToCart(product)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#C82026] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#a9191e] disabled:opacity-50"
                  >
                    <Plus size={14} />
                    <span>{inStock ? "Add to Cart" : "Out of Stock"}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
