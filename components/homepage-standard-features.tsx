"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Zap,
  ShieldCheck,
  Sparkles,
  Lightbulb,
  Lock,
  Brush,
  Wrench,
  Cpu,
  ShieldAlert,
  Sun,
  Flame,
  Award,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import type { RealProduct } from "./homepage-product-collection";
import styles from "./homepage-standard-features.module.css";

export type StandardFeatureItem = {
  id: string;
  title: string;
  desc: string;
  icon?: string;
  imageUrl?: string;
  imageAlt?: string;
  isEnabled?: boolean;
  is_enabled?: boolean;
};

interface HomepageStandardFeaturesProps {
  products?: RealProduct[];
  content?: Record<string, unknown>;
}

const ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  ShieldCheck,
  Sparkles,
  Lightbulb,
  Lock,
  Brush,
  Wrench,
  Cpu,
  ShieldAlert,
  Sun,
  Flame,
  Award,
  CheckCircle2,
};

const DEFAULT_FEATURES: StandardFeatureItem[] = [
  {
    id: "sf-1",
    title: "Powerful Motor",
    desc: "High Performance Grinding",
    icon: "Zap",
    isEnabled: true,
  },
  {
    id: "sf-2",
    title: "Overload Protection",
    desc: "Motor Safety System",
    icon: "ShieldCheck",
    isEnabled: true,
  },
  {
    id: "sf-3",
    title: "SS Hopper",
    desc: "Food Grade Stainless Steel",
    icon: "Sparkles",
    isEnabled: true,
  },
  {
    id: "sf-4",
    title: "LED Light",
    desc: "Bright Grinding Chamber",
    icon: "Lightbulb",
    isEnabled: true,
  },
  {
    id: "sf-5",
    title: "Child Lock",
    desc: "Safe For Family",
    icon: "Lock",
    isEnabled: true,
  },
  {
    id: "sf-6",
    title: "Cleaning Brush",
    desc: "Easy Maintenance",
    icon: "Brush",
    isEnabled: true,
  },
];

type FeatureThemeType = "motor" | "shield" | "hopper" | "led" | "lock" | "brush" | "generic";

function detectFeatureTheme(item: StandardFeatureItem): FeatureThemeType {
  const icon = (item.icon || "").toLowerCase();
  const title = (item.title || "").toLowerCase();

  if (icon === "zap" || title.includes("motor") || title.includes("power")) {
    return "motor";
  }
  if (
    icon === "shieldcheck" ||
    icon === "shieldalert" ||
    title.includes("overload") ||
    title.includes("protect") ||
    title.includes("safety")
  ) {
    return "shield";
  }
  if (
    icon === "sparkles" ||
    title.includes("hopper") ||
    title.includes("stainless") ||
    title.includes("ss ")
  ) {
    return "hopper";
  }
  if (icon === "lightbulb" || icon === "sun" || title.includes("led") || title.includes("light")) {
    return "led";
  }
  if (icon === "lock" || title.includes("lock") || title.includes("child")) {
    return "lock";
  }
  if (icon === "brush" || title.includes("brush") || title.includes("clean") || title.includes("maintenance")) {
    return "brush";
  }
  return "generic";
}

export type StandardFeaturesProductConfig = {
  productId: string;
  isEnabled?: boolean;
  sortOrder?: number;
  selectedImageUrl?: string | null;
  features?: StandardFeatureItem[];
};

export default function HomepageStandardFeatures({
  products = [],
  content = {},
}: HomepageStandardFeaturesProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const badge =
    typeof content?.badge === "string" && content.badge.trim().length > 0
      ? content.badge
      : "Engineered Excellence";

  const headline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Standard Features";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Thoughtful engineering in every detail. Built with food-grade materials and family-safe automation.";

  const autoplayEnabled = content?.autoplayEnabled !== false;
  const rawInterval = Number(content?.autoplayIntervalSeconds);
  const autoplayIntervalMs =
    Number.isFinite(rawInterval) && rawInterval >= 3 && rawInterval <= 30
      ? rawInterval * 1000
      : 5000;

  const globalFallbackFeatures = useMemo(() => {
    if (Array.isArray(content?.items) && content.items.length > 0) {
      const rawItems = content.items as StandardFeatureItem[];
      const filtered = rawItems.filter(
        (item) => item.isEnabled !== false && item.is_enabled !== false && Boolean(item.title?.trim())
      );
      if (filtered.length > 0) return filtered;
    }
    return DEFAULT_FEATURES;
  }, [content?.items]);

  const slides = useMemo(() => {
    const rawShowcase = Array.isArray(content?.showcaseProducts)
      ? (content.showcaseProducts as StandardFeaturesProductConfig[])
      : [];

    if (rawShowcase.length > 0) {
      const configured = rawShowcase
        .filter((entry) => entry && entry.isEnabled !== false && entry.productId)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((entry) => {
          const product = products.find((p) => p.id === entry.productId) || null;
          if (!product) return null;
          const entryFeatures = Array.isArray(entry.features)
            ? entry.features.filter(
                (f) => f.isEnabled !== false && f.is_enabled !== false && Boolean(f.title?.trim())
              )
            : [];
          return {
            product,
            selectedImageUrl:
              typeof entry.selectedImageUrl === "string" && entry.selectedImageUrl.trim().length > 0
                ? entry.selectedImageUrl.trim()
                : null,
            features: entryFeatures.length > 0 ? entryFeatures : globalFallbackFeatures,
          };
        })
        .filter(
          (s): s is { product: RealProduct; selectedImageUrl: string | null; features: StandardFeatureItem[] } =>
            s !== null
        );

      if (configured.length > 0) return configured;
    }

    const selectedProductId = typeof content?.productId === "string" ? content.productId.trim() : "";
    const primaryProduct =
      (selectedProductId ? products.find((p) => p.id === selectedProductId) : null) ||
      products.find((p) => p.is_featured) ||
      products[0] ||
      null;

    if (!primaryProduct) return [];

    const orderedProducts = [
      primaryProduct,
      ...products.filter((p) => p.id !== primaryProduct.id),
    ];

    return orderedProducts.map((product) => ({
      product,
      selectedImageUrl: null,
      features: globalFallbackFeatures,
    }));
  }, [content?.showcaseProducts, content?.productId, products, globalFallbackFeatures]);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] ?? null;
  const selectedProduct = activeSlide?.product ?? null;
  const features = activeSlide?.features ?? globalFallbackFeatures;

  const customImageUrl =
    typeof content?.customImageUrl === "string" && content.customImageUrl.trim().length > 0
      ? content.customImageUrl.trim()
      : null;

  const selectedSlideImage =
    activeSlide?.selectedImageUrl && !failedImageUrls[activeSlide.selectedImageUrl]
      ? activeSlide.selectedImageUrl
      : null;

  const productImage =
    selectedSlideImage ||
    selectedProduct?.image ||
    customImageUrl ||
    "/images/compact-atta-chakki.jpeg";

  const imageAlt = selectedProduct
    ? `${selectedProduct.name} - Standard Features Showcase`
    : typeof content?.imageAlt === "string" && content.imageAlt.trim().length > 0
      ? content.imageAlt
      : "CALVIN Aatamaker Standard Features";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mq.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!autoplayEnabled || slides.length <= 1 || isPaused || isTabHidden || prefersReducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, autoplayIntervalMs);
    return () => window.clearInterval(timer);
  }, [autoplayEnabled, slides.length, isPaused, isTabHidden, prefersReducedMotion, autoplayIntervalMs, safeIndex]);

  const goPrev = () => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  // Split into left and right columns for desktop layout
  const midPoint = Math.ceil(features.length / 2);
  const leftFeatures = features.slice(0, midPoint);
  const rightFeatures = features.slice(midPoint);

  const delayClasses = [
    styles.delay1,
    styles.delay2,
    styles.delay3,
    styles.delay4,
    styles.delay5,
    styles.delay6,
  ];

  function renderFeatureIconWithAnimation(item: StandardFeatureItem, theme: FeatureThemeType) {
    const IconComponent = (item.icon && ICON_MAP[item.icon]) ? ICON_MAP[item.icon] : Sparkles;

    return (
      <div className="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFFDF9] via-[#FAF7F2] to-[#F3ECE1] border border-[#E6D7C3] text-[#BD2031] shadow-2xs transition-all duration-300 group-hover:scale-105 group-hover:border-[#BD2031]/40 group-hover:shadow-xs">
        {/* Feature-Specific Micro-Animation Elements */}
        {theme === "motor" && (
          <>
            <span className={styles.motorEnergyRing} aria-hidden="true" />
            <span className={styles.motorPulseLayer} aria-hidden="true" />
          </>
        )}

        {theme === "shield" && (
          <div className={`relative flex items-center justify-center w-full h-full rounded-2xl overflow-hidden ${styles.shieldContainer}`}>
            <span className={styles.shieldLightSweep} aria-hidden="true" />
          </div>
        )}

        {theme === "hopper" && (
          <span className={styles.steelShimmer} aria-hidden="true" />
        )}

        {theme === "led" && (
          <span className={styles.ledHalo} aria-hidden="true" />
        )}

        {theme === "lock" && (
          <span className={styles.lockStatusDot} aria-hidden="true" title="Safety Lock Active" />
        )}

        {theme === "generic" && (
          <span className={styles.defaultFeatureGlow} aria-hidden="true" />
        )}

        {/* Icon Component / Custom Image */}
        <div className={`relative z-10 flex items-center justify-center ${theme === "lock" ? styles.lockMotion : ""} ${theme === "brush" ? styles.brushSweep : ""}`}>
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt={item.imageAlt || item.title}
              width={26}
              height={26}
              className="h-6.5 w-6.5 object-contain"
            />
          ) : (
            <IconComponent
              size={22}
              strokeWidth={1.85}
              className={`transition-colors duration-300 ${
                theme === "hopper"
                  ? "text-[#C5A059] group-hover:text-[#BD2031]"
                  : "text-[#BD2031]"
              }`}
            />
          )}
        </div>
      </div>
    );
  }

  function renderFeatureCard(item: StandardFeatureItem, side: "left" | "right", index: number) {
    const theme = detectFeatureTheme(item);
    const delayClass = delayClasses[index % delayClasses.length];
    const entryClass = side === "left" ? styles.entryLeft : styles.entryRight;

    return (
      <div
        key={item.id}
        className={`group relative flex items-center gap-4.5 rounded-2xl border border-[#EBE3D5] bg-white/95 p-5 shadow-[0_4px_20px_-4px_rgba(20,18,17,0.04),0_2px_6px_-2px_rgba(20,18,17,0.02)] backdrop-blur-xs transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#BD2031]/30 hover:shadow-[0_12px_28px_-6px_rgba(20,18,17,0.08),0_4px_12px_-2px_rgba(20,18,17,0.04)] ${entryClass} ${delayClass} ${
          side === "left" ? "lg:flex-row-reverse lg:text-right" : "lg:flex-row lg:text-left"
        }`}
      >
        {/* Desktop Animated Connector with Traveling Pulse */}
        <div className={`hidden lg:block ${side === "left" ? styles.connectorTrackLeft : styles.connectorTrackRight}`} aria-hidden="true" />

        {/* Dedicated Animated Icon Container */}
        {renderFeatureIconWithAnimation(item, theme)}

        {/* Text Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 justify-start">
            <h4 className="text-[15px] font-bold tracking-tight text-[#141211] group-hover:text-[#BD2031] transition-colors truncate">
              {item.title}
            </h4>
          </div>
          <p className="text-xs sm:text-[13px] text-[#635C57] leading-relaxed">
            {item.desc}
          </p>
        </div>
      </div>
    );
  }

  return (
    <section
      id="standard-features"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF8F5] px-5 py-18 sm:py-24 lg:py-28 overflow-hidden"
      aria-labelledby="standard-features-heading"
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") goPrev();
        if (e.key === "ArrowRight") goNext();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.changedTouches[0]?.clientX ?? null;
        setIsPaused(true);
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null) {
          const delta = endX - startX;
          if (delta > 40) goPrev();
          if (delta < -40) goNext();
        }
        touchStartX.current = null;
        setIsPaused(false);
      }}
    >
      {/* Background Architectural Subtle Lighting Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[520px] rounded-full bg-radial from-[#E6D7C3]/25 via-[#BD2031]/5 to-transparent blur-3xl pointer-events-none" />

      <div className="relative mx-auto max-w-7xl">
        {/* Section Header */}
        <div className={`mx-auto max-w-3xl text-center mb-14 sm:mb-18 lg:mb-20 ${styles.entryFadeUp}`}>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BD2031]/20 bg-[#BD2031]/5 px-3.5 py-1.5 text-[11px] font-bold tracking-widest uppercase text-[#BD2031] shadow-2xs">
            <Sparkles size={12} className="text-[#BD2031]" />
            <span>{badge}</span>
          </span>

          <h2
            id="standard-features-heading"
            className="mt-4 font-serif text-3xl font-bold tracking-tight text-[#141211] sm:text-4xl lg:text-5xl"
          >
            {headline}
          </h2>

          <p className="mt-3.5 text-sm sm:text-base text-[#5E5854] leading-relaxed max-w-2xl mx-auto">
            {subtitle}
          </p>
        </div>

        {/* =========================================================================
            DESKTOP COMPOSITION (3 Left, Central Floating Product, 3 Right)
           ========================================================================= */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
          {/* Left Column (3 features) */}
          <div className="lg:col-span-4 flex flex-col gap-6.5">
            {leftFeatures.map((item, idx) => renderFeatureCard(item, "left", idx))}
          </div>

          {/* Central Showcase Column (Aatamaker Hero Stage) */}
          <div className={`lg:col-span-4 flex flex-col items-center justify-center text-center px-2 ${styles.entryFadeUp}`}>
            <div className="relative w-full max-w-[360px] flex flex-col items-center">
              {/* Radial Backdrop Aura */}
              <div
                className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[340px] rounded-full bg-radial from-[#BD2031]/12 via-[#E6D7C3]/20 to-transparent blur-2xl pointer-events-none ${styles.pedestalGlowRing}`}
              />

              {/* Central Floating Product Stage with Side Arrows */}
              <div className="relative z-10 flex w-full items-center justify-center px-10">
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous product"
                    className="absolute left-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#DDD5C9] bg-white/95 text-[#C82026] shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:border-[#C82026] hover:bg-[#FFF8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C82026]"
                  >
                    <ChevronLeft size={18} />
                  </button>
                )}

                <div className={`relative z-10 w-full aspect-3/4 flex items-center justify-center p-2 ${styles.floatingProduct}`}>
                  <Image
                    src={productImage}
                    alt={imageAlt}
                    width={400}
                    height={520}
                    className="max-h-[390px] w-auto object-contain drop-shadow-[0_22px_30px_rgba(20,18,17,0.22)] transition-transform duration-500 hover:scale-103"
                    priority={false}
                    onError={() => {
                      if (selectedSlideImage) {
                        setFailedImageUrls((prev) => ({ ...prev, [selectedSlideImage]: true }));
                      }
                    }}
                  />
                </div>

                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next product"
                    className="absolute right-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#DDD5C9] bg-white/95 text-[#C82026] shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:border-[#C82026] hover:bg-[#FFF8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C82026]"
                  >
                    <ChevronRight size={18} />
                  </button>
                )}
              </div>

              {/* Dynamic Pedestal Ground Shadow */}
              <div
                className={`mt-2 h-4 w-52 rounded-[100%] bg-stone-900/20 blur-xs ${styles.pedestalShadow}`}
                aria-hidden="true"
              />

              {/* Illuminated Circular Floor Base */}
              <div
                className="mt-1 h-1.5 w-60 rounded-full bg-gradient-to-r from-transparent via-[#E6D7C3]/60 to-transparent blur-2xs"
                aria-hidden="true"
              />

              {/* Product Badge, Carousel Controls & Deep-link */}
              {selectedProduct && (
                <div className="relative z-10 mt-7 flex flex-col items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#BD2031]/25 bg-[#BD2031]/5 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-[#BD2031]">
                    Standard On All Calvin Models
                  </span>
                  <h3 className="text-base font-bold text-[#141211]">
                    {selectedProduct.name}
                  </h3>
                  {selectedProduct.short_description && (
                    <p className="max-w-xs line-clamp-2 text-xs text-[#5E5854]">
                      {selectedProduct.short_description}
                    </p>
                  )}
                  <Link
                    href={`/products/${selectedProduct.slug}`}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#BD2031] transition-colors"
                  >
                    <span>View Specifications</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              )}

              {slides.length > 1 && (
                <div className="relative z-10 mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous product"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDD5C9] bg-white text-[#141211] shadow-2xs transition-colors hover:border-[#BD2031] hover:text-[#BD2031]"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {slides.map((s, idx) => (
                      <button
                        key={s.product.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Show ${s.product.name}`}
                        aria-current={idx === safeIndex ? "true" : undefined}
                        className={`h-2 rounded-full transition-all ${
                          idx === safeIndex
                            ? "w-6 bg-[#BD2031]"
                            : "w-2 bg-[#D6CEC2] hover:bg-[#B8ADA0]"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next product"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDD5C9] bg-white text-[#141211] shadow-2xs transition-colors hover:border-[#BD2031] hover:text-[#BD2031]"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (3 features) */}
          <div className="lg:col-span-4 flex flex-col gap-6.5">
            {rightFeatures.map((item, idx) => renderFeatureCard(item, "right", idx + midPoint))}
          </div>
        </div>

        {/* =========================================================================
            TABLET & MOBILE COMPOSITION (Product Centered, 2-Column Grid Below)
           ========================================================================= */}
        <div className="lg:hidden flex flex-col items-center">
          {/* Central Machine Showcase */}
          <div className={`relative w-full max-w-[280px] sm:max-w-[320px] mb-12 flex flex-col items-center text-center ${styles.entryFadeUp}`}>
            {/* Ambient Background Aura */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-radial from-[#BD2031]/10 via-[#E6D7C3]/15 to-transparent blur-xl pointer-events-none" />

            {/* Floating Machine Image with Side Arrows */}
            <div className="relative z-10 flex w-full items-center justify-center px-10">
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous product"
                  className="absolute left-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#DDD5C9] bg-white/95 text-[#141211] shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:border-[#BD2031] hover:text-[#BD2031] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD2031]"
                >
                  <ChevronLeft size={18} />
                </button>
              )}

              <div className={`relative z-10 w-full aspect-3/4 flex items-center justify-center p-2 ${styles.floatingProduct}`}>
                <Image
                  src={productImage}
                  alt={imageAlt}
                  width={320}
                  height={420}
                  className="max-h-[310px] w-auto object-contain drop-shadow-[0_18px_24px_rgba(20,18,17,0.18)]"
                  onError={() => {
                    if (selectedSlideImage) {
                      setFailedImageUrls((prev) => ({ ...prev, [selectedSlideImage]: true }));
                    }
                  }}
                />
              </div>

              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next product"
                  className="absolute right-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#DDD5C9] bg-white/95 text-[#141211] shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:border-[#BD2031] hover:text-[#BD2031] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BD2031]"
                >
                  <ChevronRight size={18} />
                </button>
              )}
            </div>

            {/* Floor Shadow */}
            <div
              className={`mt-1.5 h-3.5 w-44 rounded-[100%] bg-stone-900/18 blur-xs ${styles.pedestalShadow}`}
              aria-hidden="true"
            />

            {selectedProduct && (
              <div className="mt-4 flex flex-col items-center gap-1">
                <span className="text-[10px] font-bold tracking-wider uppercase text-[#BD2031]">
                  Featured Model
                </span>
                <h3 className="text-sm font-bold text-[#141211]">
                  {selectedProduct.name}
                </h3>
                {selectedProduct.short_description && (
                  <p className="max-w-xs line-clamp-2 text-xs text-[#5E5854]">
                    {selectedProduct.short_description}
                  </p>
                )}
                <Link
                  href={`/products/${selectedProduct.slug}`}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-[#BD2031] transition-colors"
                >
                  <span>View Specifications</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            )}

            {slides.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous product"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDD5C9] bg-white text-[#141211] shadow-2xs transition-colors hover:border-[#BD2031] hover:text-[#BD2031]"
                >
                  <ChevronLeft size={15} />
                </button>
                <div className="flex items-center gap-1.5">
                  {slides.map((s, idx) => (
                    <button
                      key={s.product.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Show ${s.product.name}`}
                      aria-current={idx === safeIndex ? "true" : undefined}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeIndex
                          ? "w-6 bg-[#BD2031]"
                          : "w-2 bg-[#D6CEC2] hover:bg-[#B8ADA0]"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next product"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDD5C9] bg-white text-[#141211] shadow-2xs transition-colors hover:border-[#BD2031] hover:text-[#BD2031]"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Refined Features Grid */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
            {features.map((item, idx) => {
              const theme = detectFeatureTheme(item);
              const delayClass = delayClasses[idx % delayClasses.length];

              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-4 rounded-2xl border border-[#EBE3D5] bg-white/95 p-4.5 shadow-[0_4px_16px_-4px_rgba(20,18,17,0.04)] backdrop-blur-xs transition-all duration-300 hover:border-[#BD2031]/30 hover:shadow-md ${styles.entryFadeUp} ${delayClass}`}
                >
                  {/* Icon Container with Micro-Animation */}
                  {renderFeatureIconWithAnimation(item, theme)}

                  <div className="flex-1 min-w-0">
                    <h4 className="text-[14px] font-bold text-[#141211] truncate">
                      {item.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-[#635C57] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
