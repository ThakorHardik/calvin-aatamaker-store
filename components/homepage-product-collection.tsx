"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ProductCardGalleryImage } from "@/components/storefront/product-card-gallery-image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wheat,
} from "lucide-react";
import { generateCartItemId, readSavedCart, saveCart } from "@/lib/cart";
import type { CartItem } from "@/types/cart";

export type RealProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  short_description: string | null;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  dimensions_cm: Record<string, string | number | null> | null;
  weight_kg: number | null;
  is_customisable: boolean;
  is_featured: boolean;
  category_name?: string;
  category_slug?: string;
  category_id?: string | null;
  image: string;
  images?: string[];
};

export type RealCategory = {
  id: string;
  name: string;
  slug: string;
  image_path?: string | null;
};

type HomepageProductCollectionProps = {
  products: RealProduct[];
  categories: RealCategory[];
  content?: Record<string, unknown>;
};

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function HomepageProductCollection({
  products,
  content,
}: HomepageProductCollectionProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const sectionTitle =
    typeof content?.title === "string" && content.title.trim().length > 0
      ? content.title
      : "Best Sellers";

  const cardHeadline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Premium Quality for a Healthier Life";

  const cardSubtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Experience the perfect blend of tradition and technology. Daily cold-stone grinding ensures fresh atta with all natural bran, germ and nutrients intact.";

  const ctaText =
    typeof content?.ctaText === "string" && content.ctaText.trim().length > 0
      ? content.ctaText
      : "Explore Products";

  const ctaLink =
    typeof content?.ctaLink === "string" && content.ctaLink.trim().length > 0
      ? content.ctaLink
      : "/products";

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

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }

  // Display active products; fallback to seed product if list empty
  const displayProducts = useMemo(() => {
    if (products.length > 0) return products;
    return [
      {
        id: "default-seed",
        name: "CALVIN Automatic Atta Maker",
        slug: "compact-domestic-aatamaker-20c2f7",
        sku: "CAL-DOM-01",
        short_description: "Compact flour mill designed for modern Indian kitchens.",
        description: "Stone-ground domestic atta chakki for daily fresh flour.",
        price: 18999,
        compare_at_price: 24999,
        stock_quantity: 97,
        dimensions_cm: { depth: "34", width: "48", height: "88" },
        weight_kg: null,
        is_customisable: true,
        is_featured: true,
        image: "/images/compact-atta-chakki.jpeg",
      },
    ];
  }, [products]);

  return (
    <section
      id="shop"
      className="relative overflow-hidden border-b border-[#EAE3D8] bg-[#FAF7F2] px-5 py-14 sm:py-20"
      aria-labelledby="bestsellers-heading"
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-[#D9B88F]/30 bg-[#141211] px-5 py-3.5 text-xs font-semibold text-white shadow-2xl transition animate-in fade-in slide-in-from-bottom-3"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
          <Link
            href="/cart"
            className="ml-2 rounded-lg bg-[#BD2031] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#991B2B]"
          >
            View Cart
          </Link>
        </div>
      )}

      <div className="mx-auto max-w-7xl">
        {/* Section Header with Accent Lines */}
        <div className="mb-10 flex items-center justify-center gap-4 text-center">
          <span className="hidden h-px w-20 bg-[#BD2031]/40 sm:block sm:w-32" />
          <h2
            id="bestsellers-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl lg:text-4xl"
          >
            {sectionTitle}
          </h2>
          <span className="hidden h-px w-20 bg-[#BD2031]/40 sm:block sm:w-32" />
        </div>

        {/* Best Sellers Unified 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 items-stretch">
          {/* --------------------------------------------------------------
              1. EDITORIAL TAGLINE FEATURE CARD (Column 1, Row 1)
             -------------------------------------------------------------- */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-1 relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#EEEEEE] bg-white p-5 sm:p-7 shadow-xs">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-[#C82026]" aria-hidden="true" />
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
                <Wheat size={15} />
                <span>STONE MILLING PURITY</span>
              </div>

              <h3 className="mt-3 font-display text-xl font-bold leading-snug text-[#C82026] sm:text-2xl">
                Premium Quality for a Healthier Life
              </h3>

              <p className="mt-3 text-xs leading-relaxed text-[#252525] sm:text-sm">
                Experience the perfect blend of tradition and technology. Daily cold-stone grinding ensures fresh atta with all natural bran, germ and nutrients intact.
              </p>
            </div>

            <div className="mt-6 pt-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-[#C82026] px-5 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition-all hover:bg-[#A6191E] hover:shadow-md"
              >
                <span>Explore Products</span>
                <ArrowRight size={14} />
              </Link>

              <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#EEEEEE] bg-[#FFF8F7] px-3 py-2.5 text-[11px] font-semibold text-[#252525]">
                <ShieldCheck size={15} className="text-[#C82026] shrink-0" />
                <span>Official Manufacturer Warranty &amp; Dedicated Support</span>
              </div>
            </div>
          </div>

          {displayProducts.map((product) => {
              const comparePrice = product.compare_at_price;
              const discountPercent =
                comparePrice && comparePrice > product.price
                  ? Math.round(
                      ((comparePrice - product.price) / comparePrice) * 100
                    )
                  : null;

              return (
                <div
                  key={product.id}
                  onMouseEnter={() => setHoveredId(product.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === product.id ? null : prev))}
                  className="group relative flex flex-col justify-between rounded-3xl border border-[#EAE3D8] bg-white p-4 sm:p-5 shadow-xs transition-all duration-300 hover:border-[#D9B88F] hover:shadow-lg min-w-0"
                >
                  {/* Top Badge: Best Seller */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="rounded-full bg-[#BD2031] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-2xs">
                      Best Seller
                    </span>

                    {product.is_customisable && (
                      <span className="rounded-full border border-[#D9B88F] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-semibold text-[#8C6D46]">
                        Bespoke Art Panel
                      </span>
                    )}
                  </div>

                  {/* Product Image Stage */}
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative my-4 flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#FAF8F5] p-6"
                  >
                    <ProductCardGalleryImage
                      isCardHovered={hoveredId === product.id}
                      images={
                        Array.isArray((product as { images?: string[] }).images) &&
                        (product as { images?: string[] }).images!.length > 0
                          ? (product as { images?: string[] }).images!
                          : Array.isArray((product as { gallery_images?: string[] }).gallery_images) &&
                            (product as { gallery_images?: string[] }).gallery_images!.length > 0
                          ? (product as { gallery_images?: string[] }).gallery_images!
                          : [product.image || "/images/compact-atta-chakki.jpeg"]
                      }
                      alt={product.name}
                      className="p-2 transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  {/* Product Details */}
                  <div className="flex flex-col gap-2">
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-display text-base font-bold text-[#141211] transition-colors group-hover:text-[#BD2031]"
                    >
                      {product.name}
                    </Link>

                    {product.short_description && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-[#5E5854]">
                        {product.short_description}
                      </p>
                    )}

                    {/* Pricing with Discount */}
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="text-lg font-bold text-[#141211]">
                        {formatINR(product.price)}
                      </span>

                      {comparePrice && comparePrice > product.price && (
                        <span className="text-xs text-[#8A827D] line-through">
                          {formatINR(comparePrice)}
                        </span>
                      )}

                      {discountPercent && (
                        <span className="rounded-md bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-[#BD2031]">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    {/* Stock status indicator */}
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                      <span>In Stock · Ready to Dispatch</span>
                    </div>

                    {/* Actions: Add to Cart & View Details */}
                    <div className="mt-3 flex items-center gap-2 pt-2 border-t border-[#F5EFE6]">
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="flex-1 min-w-0 flex items-center justify-center gap-2 rounded-xl bg-[#BD2031] px-3 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#991B2B]"
                      >
                        <ShoppingBag size={14} />
                        <span>Add to Cart</span>
                      </button>

                      <Link
                        href={`/products/${product.slug}`}
                        className="flex items-center justify-center rounded-xl border border-[#D9D2C7] bg-[#FAF8F5] p-2.5 text-[#141211] transition-colors hover:border-[#BD2031] hover:text-[#BD2031]"
                        title="View specifications"
                      >
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </section>
  );
}
