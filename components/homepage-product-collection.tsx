"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ProductCardGalleryImage } from "@/components/storefront/product-card-gallery-image";
import { CompareButton } from "@/components/compare/compare-button";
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
                  className="group relative flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-3.5 sm:p-5 shadow-[0_2px_8px_rgba(20,18,17,0.03)] transition-all duration-300 hover:border-[#B18D60]/55 hover:shadow-[0_8px_20px_rgba(20,18,17,0.06)] min-w-0"
                >
                  <div>
                    {/* Top Badge: Best Seller */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-full bg-[#C82026] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        Best Seller
                      </span>
                  </div>

                  {/* Product Image Stage */}
                  <div className="relative my-3.5">
                    <div className="absolute right-2.5 top-2.5 z-10 opacity-100 md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:focus-within:opacity-100 transition-all duration-200">
                      <CompareButton
                        product={{
                          id: product.id,
                          name: product.name,
                        }}
                        variant="icon"
                      />
                    </div>

                    <Link
                      href={`/products/${product.slug}`}
                      className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-[#FAF8F5]/75"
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
                        className="h-full w-full object-contain object-center transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </Link>
                  </div>

                    {/* Product Details */}
                    <div className="flex flex-col gap-1.5">
                      <Link
                        href={`/products/${product.slug}`}
                        className="font-display text-sm sm:text-base font-bold leading-snug text-[#141211] transition-colors group-hover:text-[#C82026] break-words line-clamp-2 min-h-[2.5rem]"
                      >
                        {product.name}
                      </Link>

                      <p className="line-clamp-2 min-h-[2.25rem] text-[11px] sm:text-xs leading-relaxed text-[#5E5854]">
                        {product.short_description || ""}
                      </p>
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

                      {discountPercent && (
                        <span className="text-[11px] font-semibold text-[#C82026]">
                          {discountPercent}% off
                        </span>
                      )}
                    </div>

                  {/* Actions: Add to Cart & View Details */}
                  <div className="mt-1 flex items-center gap-2 pt-2.5 border-t border-[#F3EDE4]">
                    <button
                      type="button"
                      onClick={() => addToCart(product)}
                      disabled={product.stock_quantity <= 0}
                      className="flex-1 min-w-0 min-h-[40px] flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-[#242424] px-2 sm:px-3 py-2 text-[10.5px] sm:text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#3A3A3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag size={13} className="hidden min-[400px]:inline shrink-0" />
                      <span>Add to Cart</span>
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
            );
          })}
        </div>
      </div>
    </section>
  );
}
