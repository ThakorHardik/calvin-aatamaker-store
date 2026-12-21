"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  buildWhatsAppHref,
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Layers,
  Lock,
  MessageCircle,
  Minus,
  Monitor,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Truck,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { PincodeChecker } from "@/components/product/pincode-checker";
import { renderLucideIcon } from "@/components/admin/lucide-icon-picker";
import type { ProductKeyFeature } from "@/types/product-studio";
import { CompareButton } from "@/components/compare/compare-button";

export type ProductHighlightItem = {
  id: string;
  title: string;
  desc: string;
  icon?: string;
  isEnabled?: boolean;
};

export type BladeOption = {
  id: string;
  name: string;
  bladeCount: number;
  description?: string;
  priceAdjustment: number;
  isDefault?: boolean;
  isEnabled?: boolean;
};

const HIGHLIGHT_ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  ShieldCheck,
  Settings,
  Sparkles,
  Monitor,
  Layers,
  Wind,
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
  keyFeatures?: ProductKeyFeature[];
  whatsappEnabled?: boolean;
  whatsappNumber?: string;
  whatsappMessage?: string;
  amazonEnabled?: boolean;
  amazonUrl?: string;
  bladeOptions?: BladeOption[];
  selectedBladeId?: string | null;
  onSelectBlade?: (id: string) => void;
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
  keyFeatures = [],
  whatsappEnabled = true,
  whatsappNumber = "919316460477",
  whatsappMessage,
  amazonEnabled = false,
  amazonUrl = "",
  bladeOptions = [],
  selectedBladeId,
  onSelectBlade,
}: ProductBuyPanelProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [globalSettings, setGlobalSettings] = useState<GlobalSiteSettings>(
    DEFAULT_GLOBAL_SITE_SETTINGS
  );

  useEffect(() => {
    void getGlobalSiteSettings().then(setGlobalSettings);
    const onSettingsUpdated = () => {
      void getGlobalSiteSettings().then(setGlobalSettings);
    };
    window.addEventListener("calvin-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener("calvin-settings-updated", onSettingsUpdated);
    };
  }, []);

  const effectiveWhatsappNumber = globalSettings.whatsappNumber || whatsappNumber;

  const activeVariants = variants.filter((v) => v.is_active);
  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? null;

  const activeBlades = bladeOptions.filter((b) => b.isEnabled !== false);
  const selectedBlade =
    activeBlades.find((b) => b.id === selectedBladeId) ??
    activeBlades.find((b) => b.isDefault) ??
    activeBlades[0] ??
    null;

  const currentPrice =
    Number(selectedVariant?.price ?? product.price) +
    Number(selectedBlade?.priceAdjustment ?? 0);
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

        {/* GST & COD Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-semibold text-emerald-800">
            <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
            <span>Inclusive of all GST &amp; Taxes</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FBF8F4] px-3 py-1 text-xs font-semibold text-[#242424]">
            <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
            <span>Cash on Delivery available</span>
          </span>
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

      {/* Bespoke Personalisation Studio CTA (Immediately below Price & Badges) */}
      {product.is_customisable && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#EAE3D8] pb-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#B18D60]">
              <Sparkles size={12} className="text-[#B18D60] shrink-0" />
              <span>BESPOKE PERSONALISATION</span>
            </div>
            <p className="mt-1 text-sm font-bold text-[#242424]">
              Make it uniquely yours.
            </p>
            <p className="mt-0.5 text-xs text-[#5E5854]">
              Premium finishes, personalised sieve options and custom family engraving.
            </p>
          </div>

          <Link
            href={`/products/${product.slug}/customize?variant=${
              selectedVariant?.id ?? ""
            }&quantity=${quantity}`}
            className="group shrink-0 inline-flex w-full sm:w-auto min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#C49A50] px-6 py-3 text-xs sm:text-sm font-semibold text-[#242424] shadow-sm transition hover:bg-[#d4ab62] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C49A50]"
          >
            <span>Customize Your Aatamaker</span>
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      {/* Product Highlights (Admin-configured) */}
      {highlights.filter((h) => h.isEnabled !== false && h.title?.trim()).length > 0 && (
        <div className="space-y-2.5 border-t border-[#EAE3D8] pt-3.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C82026]">
            PRODUCT HIGHLIGHTS
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {highlights
              .filter((h) => h.isEnabled !== false && h.title?.trim())
              .map((h) => {
                const Icon = h.icon && HIGHLIGHT_ICON_MAP[h.icon] ? HIGHLIGHT_ICON_MAP[h.icon] : null;
                return (
                  <div key={h.id} className="flex items-start gap-2.5 rounded-xl bg-[#FBF8F4]/70 p-2.5">
                    {Icon && (
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#C82026] border border-[#EAE3D8]">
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



      {/* Blade Configuration Selector (when configured) */}
      {activeBlades.length > 0 && (
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#242424]">
            SELECT BLADE CONFIGURATION
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {activeBlades.map((blade) => {
              const isSelected = selectedBlade?.id === blade.id;
              return (
                <button
                  key={blade.id}
                  type="button"
                  onClick={() => onSelectBlade?.(blade.id)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    isSelected
                      ? "border-[#C82026] bg-[#FFF8F7] ring-1 ring-[#C82026]"
                      : "border-[#E5DDD0] bg-white hover:border-[#C82026]/50"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#242424]">{blade.name}</span>
                    <span className="text-xs font-bold text-[#C82026] tabular-nums">
                      {blade.priceAdjustment > 0
                        ? `+ ${formatINR(blade.priceAdjustment)}`
                        : "Included"}
                    </span>
                  </div>
                  {blade.description && (
                    <span className="mt-1 text-[11px] text-[#5E5854]">
                      {blade.description}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Key Features (immediately after Blade Configuration) */}
      {(() => {
        const activeKeyFeatures = keyFeatures
          .filter((f) => f.isEnabled && f.title.trim())
          .sort((a, b) => a.sortOrder - b.sortOrder);
        if (activeKeyFeatures.length === 0) return null;
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-1">
            {activeKeyFeatures.map((feature) => (
              <div
                key={feature.id}
                className="flex items-start gap-2.5 border-b border-[#E8E2D9]/70 pb-2.5"
              >
                {feature.iconName && (
                  <span className="mt-0.5 shrink-0 text-[#C82026]">
                    {renderLucideIcon(feature.iconName, 16)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#242424] leading-snug">
                    {feature.title}
                  </div>
                  {feature.description && (
                    <div className="text-[11px] text-[#77716B] leading-snug mt-0.5">
                      {feature.description}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Pincode Delivery & Service Checker */}
      <PincodeChecker />

      {/* Quantity & Actions Row */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full min-w-0">
          {/* Stepper */}
          <div className="flex items-center justify-between sm:justify-start rounded-xl border border-[#EAE3D8] bg-white p-1 shadow-2xs shrink-0">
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

        {/* Add to Compare */}
        <CompareButton
          product={{
            id: product.id,
            name: product.name,
            categoryName: product.categories?.name ?? null,
          }}
          variant="button"
          className="w-full rounded-xl"
        />

        {/* Ask on WhatsApp */}
        {whatsappEnabled && effectiveWhatsappNumber.replace(/\D/g, "").length >= 10 && (
          <a
            href={buildWhatsAppHref(
              effectiveWhatsappNumber,
              globalSettings.supportPhone,
              whatsappMessage?.trim() ||
                `Hi CALVIN AATAMAKER, I am interested in ${product.name}.\n\nProduct: ${product.name}\nPrice: ${formatINR(Number(currentPrice))}\nProduct Link: ${typeof window !== "undefined" ? window.location.href : `https://www.calvinhome.in/products/${product.slug}`}`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-white px-5 py-3 text-sm font-bold text-emerald-700 transition hover:bg-[#25D366] hover:border-[#25D366] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
          >
            <MessageCircle size={17} />
            <span>Ask on WhatsApp</span>
          </a>
        )}

        {/* Available at Amazon */}
        {amazonEnabled && /^https:\/\/(www\.)?amazon\.[a-z.]+\//i.test(amazonUrl.trim()) && (
          <a
            href={amazonUrl.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-full border border-[#E69A28] bg-[#FFB84D] px-5 py-3 text-sm font-bold text-[#232F3E] shadow-xs transition hover:bg-[#FF9900] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF9900]"
          >
            <ShoppingBag size={16} />
            <span>Available at Amazon</span>
          </a>
        )}

        {/* Share with Family (Direct WhatsApp Share) */}
        <div className="flex items-center justify-end pt-1">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Have a look at this CALVIN AATAMAKER product:\n\n${product.name}${
                selectedBlade ? ` (${selectedBlade.name})` : ""
              }\n\nPrice: ${formatINR(Number(currentPrice))}\n\n${
                typeof window !== "undefined"
                  ? window.location.href
                  : `https://www.calvinhome.in/products/${product.slug}`
              }`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share with Family on WhatsApp"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <Share2 size={14} />
            <span>Share with Family</span>
          </a>
        </div>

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
