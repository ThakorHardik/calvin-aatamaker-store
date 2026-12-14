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
        {/* Section Header */}
        <div className="mb-8 sm:mb-12 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
            CURATED FAVORITES
          </p>
          <div className="mt-2 flex items-center justify-center gap-4">
            <span className="hidden h-px w-16 bg-[#C82026]/30 sm:block sm:w-24" />
            <h2
              id="bestsellers-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl lg:text-4xl"
            >
              {sectionTitle}
            </h2>
            <span className="hidden h-px w-16 bg-[#C82026]/30 sm:block sm:w-24" />
          </div>
          <p className="mx-auto mt-2.5 max-w-xl text-xs leading-relaxed text-[#5E5854] sm:text-sm">
            Our most trusted domestic flour mills, crafted for daily fresh, nutrient-rich atta.
          </p>
        </div>

        {/* Best Sellers Responsive Grid */}
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6 items-stretch">
          {/* --------------------------------------------------------------
              1. EDITORIAL TAGLINE FEATURE CARD
             -------------------------------------------------------------- */}
          <div className="col-span-1 min-[380px]:col-span-2 md:col-span-3 xl:col-span-1 relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#EAE3D8]/90 bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(20,18,17,0.03)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#C82026]" aria-hidden="true" />
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
                <Wheat size={15} />
                <span>STONE MILLING PURITY</span>
              </div>

              <h3 className="mt-3 font-display text-xl font-bold leading-snug text-[#141211] sm:text-2xl">
                {cardHeadline}
              </h3>

              <p className="mt-2.5 text-xs leading-relaxed text-[#5E5854] sm:text-sm">
                {cardSubtitle}
              </p>
            </div>

            <div className="mt-6 pt-3">
              <Link
                href={ctaLink}
                className="inline-flex items-center gap-2 rounded-full bg-[#C82026] px-5 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition-all hover:bg-[#A6191E] hover:shadow-md"
              >
                <span>{ctaText}</span>
                <ArrowRight size={14} />
              </Link>

              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#F0E9DF] bg-[#FFF9F8] px-3 py-2.5 text-[11px] font-semibold text-[#252525]">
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
                  className="group relative flex flex-col justify-between rounded-2xl border border-[#EAE3D8]/90 bg-white p-3.5 sm:p-5 shadow-[0_2px_10px_rgba(20,18,17,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C82026]/30 hover:shadow-[0_12px_28px_rgba(20,18,17,0.08)] min-w-0"
                >
                  <div>
                    {/* Top Badge: Best Seller */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-full bg-[#C82026] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        Best Seller
                      </span>

                      {product.is_customisable && (
                        <span className="rounded-full border border-[#E5D8C5] bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-semibold text-[#7A5E3A]">
                          Customisable
                        </span>
                      )}
                    </div>

                    {/* Product Image Stage */}
                    <Link
                      href={`/products/${product.slug}`}
                      className="relative my-3.5 flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-[#FAF8F5]/75 p-3 sm:p-4"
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
                        className="p-1.5 sm:p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </Link>

                    {/* Product Details */}
                    <div className="flex flex-col gap-1.5">
                      <Link
                        href={`/products/${product.slug}`}
                        className="font-display text-sm sm:text-base font-bold leading-snug text-[#141211] transition-colors group-hover:text-[#C82026] break-words"
                      >
                        {product.name}
                      </Link>

                      {product.short_description && (
                        <p className="line-clamp-2 text-[11px] sm:text-xs leading-relaxed text-[#5E5854]">
                          {product.short_description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Pricing & Actions */}
                  <div className="mt-3 flex flex-col gap-2">
                    {/* Pricing with Discount */}
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-base sm:text-lg font-bold text-[#141211]">
                        {formatINR(product.price)}
                      </span>

                      {comparePrice && comparePrice > product.price && (
                        <span className="text-[11px] sm:text-xs text-[#8A827D] line-through">
                          {formatINR(comparePrice)}
                        </span>
                      )}

                      {discountPercent && (
                        <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-[#C82026]">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    {/* Stock status indicator */}
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                      <span className="truncate">
                        {product.stock_quantity > 0
                          ? "In Stock · Ready to Dispatch"
                          : "Currently Out of Stock"}
                      </span>
                    </div>

                    {/* Actions: Add to Cart & View Details */}
                    <div className="mt-1 flex items-center gap-2 pt-2.5 border-t border-[#F3EDE4]">
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        disabled={product.stock_quantity <= 0}
                        className="flex-1 min-w-0 min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl bg-[#C82026] px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#A6191E] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ShoppingBag size={14} className="shrink-0" />
                        <span className="truncate">Add to Cart</span>
                      </button>

                      <Link
                        href={`/products/${product.slug}`}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#DDD5C9] bg-[#FAF8F5] p-2 text-[#141211] transition-colors hover:border-[#C82026] hover:text-[#C82026]"
                        title="View product details"
                        aria-label={`View ${product.name}`}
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
