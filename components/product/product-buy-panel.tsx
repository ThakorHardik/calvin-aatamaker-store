"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Heart,
  Minus,
  Monitor,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { PincodeChecker } from "@/components/product/pincode-checker";

export type ProductHighlightItem = {
  id: string;
  title: string;
  desc: string;
  icon?: string;
  isEnabled?: boolean;
};

const HIGHLIGHT_ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  ShieldCheck,
  Settings,
  Sparkles,
  Monitor,
};

interface ProductVariant {
  id: string;
  name: string;
  sku: string | null;
  price: number | null;
  stock_quantity: number;
  options?: Record<string, unknown>;
  is_active: boolean;
  sort_order: number;
}

interface ProductBuyPanelProps {
  product: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    short_description?: string | null;
    price: number;
    compare_at_price?: number | null;
    stock_quantity: number;
    is_customisable?: boolean;
    categories?: { name: string } | null;
  };
  variants?: ProductVariant[];
  selectedVariantId: string | null;
  onSelectVariant: (id: string) => void;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
  isAdding: boolean;
  cartMessage?: string;
  badgeText?: string;
  highlights?: ProductHighlightItem[];
}

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProductBuyPanel({
  product,
  variants = [],
  selectedVariantId,
  onSelectVariant,
  quantity,
  onQuantityChange,
  onAddToCart,
  onBuyNow,
  isAdding,
  cartMessage,
  badgeText,
  highlights = [],
}: ProductBuyPanelProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);

  const activeVariants = variants.filter((v) => v.is_active);
  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? null;

  const currentPrice = selectedVariant?.price ?? product.price;
  const currentStock = selectedVariant
    ? selectedVariant.stock_quantity
    : product.stock_quantity;
  const isAvailable = currentStock > 0;

  const comparePrice = product.compare_at_price;
  const hasSavings =
    comparePrice !== null &&
    comparePrice !== undefined &&
    Number(comparePrice) > Number(currentPrice);

  const savingsAmount = hasSavings
    ? Number(comparePrice) - Number(currentPrice)
    : 0;
  const savingsPercent = hasSavings
    ? Math.round((savingsAmount / Number(comparePrice)) * 100)
    : 0;

  // Indicative monthly EMI (approx 24-month or 12-month)
  const indicativeEmi = Math.round(Number(currentPrice) / 24);

  return (
    <div className="space-y-6">
      {/* Category Eyebrow & Model Badge */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-700 bg-red-50 px-2.5 py-1 rounded-full border border-red-100">
          {product.categories?.name ?? badgeText ?? "COMPACT RANGE"}
        </span>

        {product.sku && (
          <span className="text-[11px] font-mono text-stone-400">
            MODEL: {product.sku}
          </span>
        )}
      </div>

      {/* Product Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
          {product.name}
        </h1>

        {product.short_description && (
          <p className="mt-2.5 text-sm leading-relaxed text-stone-600 sm:text-base">
            {product.short_description}
          </p>
        )}
      </div>

      {/* Pricing Block */}
      <div className="rounded-2xl border border-[#EAE3D8] bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-3xl font-black text-stone-900 sm:text-4xl">
            {formatINR(Number(currentPrice))}
          </span>

          {hasSavings && (
            <>
              <span className="text-base font-medium text-stone-400 line-through">
                {formatINR(Number(comparePrice))}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                Save {formatINR(savingsAmount)} ({savingsPercent}% OFF)
              </span>
            </>
          )}
        </div>

        {/* Taxes & EMI Illustrative Breakdown */}
        <div className="mt-3 rounded-xl bg-stone-50 border border-stone-200/70 p-3 text-xs text-stone-600">
          <div className="flex flex-wrap items-center justify-between gap-1.5 font-medium">
            <span>Inclusive of all GST &amp; Taxes</span>
            <span className="inline-flex items-center gap-1 font-semibold text-stone-800">
              <CreditCard size={13} className="text-red-700" />
              Illustrative EMI from {formatINR(indicativeEmi)}/mo
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500">
            *Illustrative calculation based on a 24-month tenure. This is an estimated mathematical figure, not a formal bank EMI offer. Final EMI availability, tenure, interest rates, and processing fees are determined by your card-issuing bank at checkout. No-Cost EMI is not offered without a certified merchant financing tie-up.
          </p>
        </div>

        {/* Stock Status Indicator */}
        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-stone-100">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isAvailable ? "bg-emerald-500 animate-pulse" : "bg-red-500"
            }`}
          />
          <span
            className={`text-xs font-bold ${
              isAvailable ? "text-emerald-800" : "text-red-700"
            }`}
          >
            {isAvailable ? "Available — Ready to Dispatch" : "Currently Out of Stock"}
          </span>
        </div>
      </div>

      {/* Product Highlights (Admin-configured) */}
      {highlights.filter((h) => h.isEnabled !== false && h.title?.trim()).length > 0 && (
        <div className="space-y-2.5 border-t border-[#EAE3D8] pt-3.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C82026]">
            PRODUCT HIGHLIGHTS
          </div>
          <div className="divide-y divide-[#F0E9DF]">
            {highlights
              .filter((h) => h.isEnabled !== false && h.title?.trim())
              .map((h) => {
                const Icon = h.icon && HIGHLIGHT_ICON_MAP[h.icon] ? HIGHLIGHT_ICON_MAP[h.icon] : null;
                return (
                  <div key={h.id} className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-1">
                    {Icon && (
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF8F7] text-[#C82026] border border-[#C82026]/15">
                        <Icon size={15} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#242424]">{h.title}</div>
                      {h.desc && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#5E5854]">
                          {h.desc}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Variant Selector (if active variants exist) */}
      {activeVariants.length > 0 && (
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
            Select Model Specification / Motor
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeVariants.map((v) => {
              const isSelected = v.id === selectedVariantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVariant(v.id)}
                  className={`flex flex-col items-start p-3 rounded-xl border text-left transition ${
                    isSelected
                      ? "border-red-700 bg-red-50/50 ring-1 ring-red-700"
                      : "border-stone-200 bg-white hover:border-stone-400"
                  }`}
                >
                  <span className="text-xs font-bold text-stone-900">{v.name}</span>
                  <div className="mt-1 flex items-center justify-between w-full text-[11px] text-stone-500">
                    <span>{v.sku ?? "Standard"}</span>
                    <span className="font-semibold text-stone-900">
                      {v.price ? formatINR(Number(v.price)) : formatINR(product.price)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Personalise This Product Studio Card (Preserved Contract) */}
      {product.is_customisable && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles size={18} className="shrink-0 text-amber-700 mt-0.5" />
              <div>
                <strong className="block text-xs font-bold text-amber-950 uppercase tracking-wide">
                  Bespoke Personalisation Studio Available
                </strong>
                <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                  Customize handcrafted timber front veneer, specialized stone-grinding sieve assortment, and bespoke family laser name engraving.
                </p>
              </div>
            </div>

            <Link
              href={`/products/${product.slug}/customize?variant=${
                selectedVariant?.id ?? ""
              }&quantity=${quantity}`}
              className="shrink-0 rounded-xl bg-amber-800 hover:bg-amber-900 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition"
            >
              Open Studio →
            </Link>
          </div>
        </div>
      )}

      {/* Pincode Delivery & Service Checker */}
      <PincodeChecker />

      {/* Quantity & Actions Row */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center gap-3">
          {/* Stepper */}
          <div className="flex items-center rounded-xl border border-[#EAE3D8] bg-white p-1 shadow-2xs">
            <button
              type="button"
              disabled={quantity <= 1}
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-30 transition"
              aria-label="Decrease quantity"
            >
              <Minus size={14} />
            </button>
            <span className="w-10 text-center text-sm font-bold text-stone-900">
              {quantity}
            </span>
            <button
              type="button"
              disabled={quantity >= currentStock}
              onClick={() => onQuantityChange(quantity + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-30 transition"
              aria-label="Increase quantity"
            >
              <Plus size={14} />
            </button>
          </div>

          {/* Add to Cart Button */}
          <button
            id="main-add-to-cart-btn"
            type="button"
            disabled={!isAvailable || isAdding}
            onClick={onAddToCart}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-red-700 px-6 py-3.5 text-sm font-bold text-white shadow-xs hover:bg-red-800 active:scale-98 transition disabled:opacity-50"
          >
            <ShoppingCart size={17} />
            {isAdding ? "Adding to Cart…" : "Add to Cart"}
          </button>

          {/* Wishlist Button */}
          <button
            type="button"
            onClick={() => setIsWishlisted(!isWishlisted)}
            className={`flex h-12 w-12 items-center justify-center rounded-xl border transition ${
              isWishlisted
                ? "border-red-600 bg-red-50 text-red-600"
                : "border-[#EAE3D8] bg-white text-stone-500 hover:text-stone-900 hover:border-stone-400"
            }`}
            title={isWishlisted ? "Remove from Wishlist" : "Save to Wishlist"}
          >
            <Heart size={18} className={isWishlisted ? "fill-red-600" : ""} />
          </button>
        </div>

        {/* Buy Now Button */}
        <button
          type="button"
          disabled={!isAvailable || isAdding}
          onClick={onBuyNow}
          className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-stone-900 bg-stone-900 px-6 py-3.5 text-sm font-bold text-white hover:bg-black active:scale-98 transition disabled:opacity-50"
        >
          <Zap size={16} />
          Buy Now (Direct Checkout)
        </button>

        {/* Cart Toast Message */}
        {cartMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            {cartMessage}
          </div>
        )}
      </div>

      {/* Trust & Guarantee Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#EAE3D8]">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#EAE3D8]">
          <Truck size={16} className="text-red-700 shrink-0" />
          <div className="text-[11px] leading-tight">
            <strong className="block font-bold text-stone-800">Free Delivery</strong>
            <span className="text-stone-500">Insured Pan-India</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#EAE3D8]">
          <ShieldCheck size={16} className="text-red-700 shrink-0" />
          <div className="text-[11px] leading-tight">
            <strong className="block font-bold text-stone-800">1-Year Warranty</strong>
            <span className="text-stone-500">Official Direct Cover</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#EAE3D8]">
          <Zap size={16} className="text-red-700 shrink-0" />
          <div className="text-[11px] leading-tight">
            <strong className="block font-bold text-stone-800">100% Genuine</strong>
            <span className="text-stone-500">Factory Fresh Unit</span>
          </div>
        </div>
      </div>
    </div>
  );
}
