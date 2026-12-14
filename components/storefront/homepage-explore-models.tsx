"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export type ExploreModelProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  short_description?: string | null;
  image?: string | null;
  images?: string[];
  category_id?: string | null;
  category_name?: string | null;
};

export type ExploreModelsConfig = {
  enabled?: boolean;
  heading?: string;
  description?: string;
  enabledCategorySlugs?: string[];
  categoryOrder?: string[];
  excludedProductIds?: string[];
  productOrder?: string[];
};

const DEFAULT_FLOUR_MILL_CATEGORY_KEYWORDS = [
  "regular flour mill",
  "vacuum flour mill",
  "vaccume flour mill",
  "ai automated flour mill",
  "flour-mill",
  "vaccume-flour-mill",
];

const FALLBACK_MODEL_DESCRIPTIONS: Record<string, string> = {
  "nature luxe":
    "A personal touch for your kitchen, with a design made to feel uniquely yours.",
  "nature luxe vaccume":
    "A modern flour-milling companion with a streamlined look for everyday kitchens.",
  zenith:
    "An everyday essential designed to bring fresh, home-ground flour into your routine.",
  "zenith vaccume":
    "A refined vacuum flour mill for a more considered kitchen setup.",
  "calvin neo":
    "Simple, practical and designed to fit naturally into everyday home life.",
  "calvin neo vaccume":
    "A contemporary take on home flour milling, designed for everyday convenience.",
};

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function HomepageExploreModels({
  products,
  config,
}: {
  products: ExploreModelProduct[];
  config?: ExploreModelsConfig | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
  });
  const scrollRaf = useRef<number | null>(null);

  const isEnabled = config?.enabled !== false;
  const heading = config?.heading?.trim() || "EXPLORE OUR MODELS";
  const description =
    config?.description?.trim() || "Find the perfect Aatamaker for your home.";

  const orderedProducts = useMemo(() => {
    const enabledSet =
      Array.isArray(config?.enabledCategorySlugs) && config.enabledCategorySlugs.length > 0
        ? new Set(config.enabledCategorySlugs.map((s) => s.toLowerCase()))
        : null;

    const excludedSet = new Set(
      Array.isArray(config?.excludedProductIds) ? config.excludedProductIds : []
    );

    const eligible = products.filter((p) => {
      if (excludedSet.has(p.id)) return false;
      const catName = (p.category_name || "").toLowerCase();
      if (enabledSet) {
        return Array.from(enabledSet).some((key) =>
          catName.includes(key.replace(/-/g, " ")) ||
          catName.includes(key.replace("vaccume", "vacuum")) ||
          catName.includes(key)
        );
      }
      return DEFAULT_FLOUR_MILL_CATEGORY_KEYWORDS.some((kw) => catName.includes(kw));
    });

    const pool = eligible.length > 0 ? eligible : products;

    const byId = new Map<string, ExploreModelProduct>();
    for (const p of pool) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }

    const customOrder = Array.isArray(config?.productOrder) ? config.productOrder : [];
    if (customOrder.length === 0) {
      return Array.from(byId.values());
    }

    const result: ExploreModelProduct[] = [];
    const seen = new Set<string>();
    for (const id of customOrder) {
      const item = byId.get(id);
      if (item && !seen.has(id)) {
        result.push(item);
        seen.add(id);
      }
    }
    for (const item of byId.values()) {
      if (!seen.has(item.id)) {
        result.push(item);
        seen.add(item.id);
      }
    }
    return result;
  }, [products, config]);

  useEffect(() => {
    setHoveredProductId(null);
    setGalleryIndex(0);
  }, [activeIndex]);

  useEffect(() => {
    if (!hoveredProductId) {
      setGalleryIndex(0);
      return;
    }
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const hoveredItem = orderedProducts.find((p) => p.id === hoveredProductId);
    if (!hoveredItem) return;
    const validGallery = Array.from(
      new Set([hoveredItem.image, ...(hoveredItem.images ?? [])].filter((u): u is string => Boolean(u && !failedImages[u])))
    );
    if (validGallery.length <= 1) return;

    setGalleryIndex(1);
    const timer = window.setInterval(() => {
      setGalleryIndex((prev) => (prev + 1) % validGallery.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [hoveredProductId, orderedProducts, failedImages]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || orderedProducts.length === 0) return;
      const clamped = Math.max(0, Math.min(index, orderedProducts.length - 1));
      const slide = track.querySelector<HTMLElement>(`[data-slide-index="${clamped}"]`);
      if (!slide) return;
      const targetLeft = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
      setActiveIndex(clamped);
    },
    [orderedProducts.length]
  );

  const handleScroll = useCallback(() => {
    if (scrollRaf.current !== null) return;
    scrollRaf.current = window.requestAnimationFrame(() => {
      scrollRaf.current = null;
      const track = trackRef.current;
      if (!track) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      const slides = track.querySelectorAll<HTMLElement>("[data-slide-index]");
      let closestIdx = 0;
      let minDist = Infinity;
      slides.forEach((slide) => {
        const slideCenter = slide.offsetLeft + slide.clientWidth / 2;
        const dist = Math.abs(center - slideCenter);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = Number(slide.dataset.slideIndex || 0);
        }
      });
      setActiveIndex(closestIdx);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (scrollRaf.current !== null) {
        window.cancelAnimationFrame(scrollRaf.current);
      }
    };
  }, []);

  if (!isEnabled || orderedProducts.length === 0) {
    return null;
  }

  const safeIndex = activeIndex >= orderedProducts.length ? 0 : activeIndex;

  const goPrev = () => {
    const prev = (safeIndex - 1 + orderedProducts.length) % orderedProducts.length;
    scrollToIndex(prev);
  };

  const goNext = () => {
    const next = (safeIndex + 1) % orderedProducts.length;
    scrollToIndex(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    dragState.current = {
      isDown: true,
      startX: e.pageX - track.offsetLeft,
      scrollLeft: track.scrollLeft,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track || !dragState.current.isDown) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.2;
    track.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDrag = () => {
    dragState.current.isDown = false;
  };

  return (
    <section
      id="explore-our-models"
      aria-label={heading}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="bg-[#FBF8F4] py-14 sm:py-20 border-t border-[#ECE7DF] overflow-x-hidden focus:outline-none"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 sm:mb-12">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
              CALVIN COLLECTION
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242424]">
              {heading}
            </h2>
            <p className="mt-2.5 text-base sm:text-lg font-medium text-[#242424]">
              {description}
            </p>
            <p className="mt-1.5 text-sm text-[#6B6661] leading-relaxed">
              Thoughtfully designed flour mills that bring freshness and convenience to your everyday kitchen.
            </p>
          </div>

          {orderedProducts.length > 1 && (
            <div className="flex items-center gap-3 self-start sm:self-end">
              <span className="text-xs font-semibold tracking-wider text-[#6B6661] tabular-nums">
                {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(orderedProducts.length).padStart(2, "0")}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div
        ref={trackRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        role="region"
        aria-roledescription="carousel"
        aria-label="Flour mill models"
        className="flex gap-4 sm:gap-6 lg:gap-8 overflow-x-auto snap-x snap-mandatory scroll-smooth px-4 sm:px-8 lg:px-[10%] pb-4 cursor-grab active:cursor-grabbing [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {orderedProducts.map((item, idx) => {
          const isActive = idx === safeIndex;
          const displayDescription =
            item.short_description?.trim() ||
            FALLBACK_MODEL_DESCRIPTIONS[item.name.trim().toLowerCase()] ||
            "";
          const validGallery = Array.from(
            new Set([item.image, ...(item.images ?? [])].filter((u): u is string => Boolean(u && !failedImages[u])))
          );
          const isHoveringThis = hoveredProductId === item.id;
          const activeImgSrc =
            isHoveringThis && validGallery.length > 1
              ? validGallery[galleryIndex % validGallery.length]
              : validGallery[0] || null;
          return (
            <article
              key={item.id}
              data-slide-index={idx}
              aria-hidden={!isActive}
              className={`snap-center shrink-0 w-[92%] sm:w-[86%] lg:w-[82%] max-w-[1080px] transition-opacity duration-300 ${
                isActive ? "opacity-100" : "opacity-45 hover:opacity-80"
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 sm:gap-8 lg:gap-12">
                {/* Large Product Image (Open Editorial Stage, No Box Border) */}
                <div className="lg:col-span-7 flex flex-col items-center">
                  <div
                    onMouseEnter={() => setHoveredProductId(item.id)}
                    onMouseLeave={() => setHoveredProductId((prev) => (prev === item.id ? null : prev))}
                    className="relative flex w-full items-center justify-center p-4 sm:px-14 sm:py-8 min-h-[260px] sm:min-h-[340px] lg:min-h-[440px]"
                  >
                    <div
                      className="pointer-events-none absolute inset-6 rounded-full bg-radial from-[#EDE3D6]/55 via-[#F5EFE6]/25 to-transparent blur-2xl"
                      aria-hidden="true"
                    />

                    {orderedProducts.length > 1 && (
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous model"
                        className="hidden sm:inline-flex absolute left-2 top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#DCD5CA] bg-white/95 text-[#C82026] shadow-sm transition hover:border-[#C82026] hover:bg-[#C82026] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                    )}

                    {activeImgSrc ? (
                      <img
                        key={activeImgSrc}
                        src={activeImgSrc}
                        alt={item.name}
                        draggable={false}
                        onError={() => setFailedImages((prev) => ({ ...prev, [activeImgSrc]: true }))}
                        className="relative z-10 max-h-[250px] sm:max-h-[320px] lg:max-h-[400px] w-auto object-contain select-none drop-shadow-[0_20px_28px_rgba(36,36,36,0.12)] transition-opacity duration-300"
                      />
                    ) : (
                      <div className="relative z-10 flex h-48 w-48 items-center justify-center rounded-2xl border border-dashed border-[#D6CFC3] text-xs text-[#7D847E]">
                        Product Image
                      </div>
                    )}

                    {orderedProducts.length > 1 && (
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next model"
                        className="hidden sm:inline-flex absolute right-2 top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#DCD5CA] bg-white/95 text-[#C82026] shadow-sm transition hover:border-[#C82026] hover:bg-[#C82026] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Mobile-only balanced arrows directly below image */}
                  {orderedProducts.length > 1 && (
                    <div className="mt-2 flex sm:hidden items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous model"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD5CA] bg-white text-[#C82026] shadow-sm transition hover:border-[#C82026] hover:bg-[#C82026] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next model"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD5CA] bg-white text-[#C82026] shadow-sm transition hover:border-[#C82026] hover:bg-[#C82026] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Model Information */}
                <div className="lg:col-span-5 px-2 sm:px-4 lg:px-0 flex flex-col justify-center gap-4">
                  <div>
                    {item.category_name && (
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C82026]">
                        {item.category_name}
                      </p>
                    )}

                    <h3 className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#242424]">
                      {item.name}
                    </h3>

                    {displayDescription && (
                      <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#5E5854]">
                        {displayDescription}
                      </p>
                    )}

                    <p className="mt-5 text-2xl sm:text-3xl font-bold text-[#242424] tabular-nums">
                      {formatINR(item.price)}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col items-start gap-2.5">
                    <Link
                      href={`/products/${item.slug}`}
                      className="inline-flex w-full sm:w-auto min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#C82026] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A6191E] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026] focus-visible:ring-offset-2"
                    >
                      View Details
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <p className="text-xs text-[#6B6661]">
                      Explore features, specifications and more.
                    </p>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination Dots */}
      {orderedProducts.length > 1 && (
        <div
          className="mt-6 flex items-center justify-center gap-2 px-4"
          role="tablist"
          aria-label="Select model slide"
        >
          {orderedProducts.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`View ${item.name}`}
                onClick={() => scrollToIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  active
                    ? "w-7 bg-[#1E2420]"
                    : "w-2 bg-[#CFC8BC] hover:bg-[#9E9689]"
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
