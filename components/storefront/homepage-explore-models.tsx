"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Share2,
  ShoppingBag,
  ShoppingCart,
  Zap,
} from "lucide-react";
import { CompareButton } from "@/components/compare/compare-button";
import {
  buildWhatsAppHref,
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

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
  amazon_url?: string | null;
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
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [cartNoticeId, setCartNoticeId] = useState<string | null>(null);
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

  function addItemToCart(item: ExploreModelProduct) {
    try {
      const raw = window.localStorage.getItem("calvin-aatamaker-cart");
      const cart: Array<{
        productId: string;
        name: string;
        slug: string;
        price: number;
        quantity: number;
        image?: string | null;
      }> = raw ? JSON.parse(raw) : [];
      const existing = cart.find((c) => c.productId === item.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({
          productId: item.id,
          name: item.name,
          slug: item.slug,
          price: item.price,
          quantity: 1,
          image: item.image ?? null,
        });
      }
      window.localStorage.setItem("calvin-aatamaker-cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("calvin-cart-updated"));
      setCartNoticeId(item.id);
      window.setTimeout(() => {
        setCartNoticeId((prev) => (prev === item.id ? null : prev));
      }, 2500);
    } catch {
      // Ignore storage errors
    }
  }

  function handleBuyNow(item: ExploreModelProduct) {
    addItemToCart(item);
    router.push("/checkout");
  }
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
    if (orderedProducts.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + orderedProducts.length) % orderedProducts.length);
  };

  const goNext = () => {
    if (orderedProducts.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % orderedProducts.length);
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

  const activeProduct = orderedProducts[safeIndex];
  const activeDescription =
    activeProduct.short_description?.trim() ||
    FALLBACK_MODEL_DESCRIPTIONS[activeProduct.name.trim().toLowerCase()] ||
    "";
  const hasValidAmazon = Boolean(
    activeProduct.amazon_url &&
    /^https:\/\/(www\.)?amazon\.[a-z.]+\//i.test(activeProduct.amazon_url.trim())
  );

  const getRelativeOffset = (idx: number) => {
    const total = orderedProducts.length;
    if (total <= 1) return 0;
    let diff = idx - safeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    dragState.current.startX = e.touches[0]?.clientX ?? 0;
  };
  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const endX = e.changedTouches[0]?.clientX ?? dragState.current.startX;
    const delta = endX - dragState.current.startX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  return (
    <section
      id="explore-our-models"
      aria-label={heading}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative bg-[#FBF8F4] py-14 sm:py-20 border-y border-[#ECE7DF] overflow-x-hidden focus:outline-none"
    >
      {/* Subtle radial stage backdrop */}
      <div
        className="pointer-events-none absolute inset-x-0 top-16 mx-auto h-[420px] max-w-4xl rounded-full bg-radial from-[#EFE6D8]/70 via-[#F7F1E7]/30 to-transparent blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center mb-8 sm:mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
            CALVIN COLLECTION
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#242424]">
            {heading}
          </h2>
          <p className="mt-2.5 text-base sm:text-lg font-medium text-[#242424]">
            {description}
          </p>
          <p className="mt-1.5 text-sm text-[#6B6661] leading-relaxed">
            Thoughtfully designed flour mills that bring freshness and convenience to your everyday kitchen.
          </p>
        </div>

        {/* Interactive Multi-Product Stage */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          role="region"
          aria-roledescription="carousel"
          aria-label="Flour mill models"
          className="relative mx-auto flex h-[280px] sm:h-[340px] lg:h-[410px] w-full max-w-6xl items-center justify-center select-none"
        >
          {orderedProducts.map((item, idx) => {
            const offset = getRelativeOffset(idx);
            const absOffset = Math.abs(offset);
            if (absOffset > 2) return null;

            const isActive = offset === 0;
            const validGallery = Array.from(
              new Set(
                [item.image, ...(item.images ?? [])].filter(
                  (u): u is string => Boolean(u && !failedImages[u])
                )
              )
            );
            const isHoveringThis = hoveredProductId === item.id;
            const activeImgSrc =
              isHoveringThis && validGallery.length > 1
                ? validGallery[galleryIndex % validGallery.length]
                : validGallery[0] || null;

            let positionClasses =
              "z-30 scale-100 opacity-100 translate-x-0 cursor-default";
            if (offset === -1) {
              positionClasses =
                "z-20 scale-[0.76] sm:scale-[0.80] opacity-90 hover:opacity-100 -translate-x-[135px] sm:-translate-x-[200px] lg:-translate-x-[250px] translate-y-2 cursor-pointer";
            } else if (offset === 1) {
              positionClasses =
                "z-20 scale-[0.76] sm:scale-[0.80] opacity-90 hover:opacity-100 translate-x-[135px] sm:translate-x-[200px] lg:translate-x-[250px] translate-y-2 cursor-pointer";
            } else if (offset === -2) {
              positionClasses =
                "hidden md:flex z-10 scale-[0.58] lg:scale-[0.62] opacity-75 hover:opacity-95 -translate-x-[360px] lg:-translate-x-[450px] translate-y-4 cursor-pointer";
            } else if (offset === 2) {
              positionClasses =
                "hidden md:flex z-10 scale-[0.58] lg:scale-[0.62] opacity-75 hover:opacity-95 translate-x-[360px] lg:translate-x-[450px] translate-y-4 cursor-pointer";
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (!isActive) setActiveIndex(idx);
                }}
                onMouseEnter={() => {
                  if (isActive) setHoveredProductId(item.id);
                }}
                onMouseLeave={() => {
                  setHoveredProductId((prev) => (prev === item.id ? null : prev));
                }}
                aria-label={isActive ? item.name : `Select ${item.name}`}
                aria-current={isActive ? "true" : undefined}
                className={`absolute flex items-center justify-center transition-all duration-500 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] rounded-2xl ${positionClasses}`}
              >
                {activeImgSrc ? (
                  <img
                    src={activeImgSrc}
                    alt={item.name}
                    draggable={false}
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeImgSrc]: true }))
                    }
                    className={`w-auto object-contain transition-all duration-500 ${isActive
                      ? "h-[240px] sm:h-[300px] lg:h-[370px] drop-shadow-[0_24px_32px_rgba(36,36,36,0.16)]"
                      : "h-[210px] sm:h-[260px] lg:h-[310px] drop-shadow-[0_14px_20px_rgba(36,36,36,0.10)]"
                      }`}
                  />
                ) : (
                  <div className="flex h-48 w-40 items-center justify-center rounded-2xl border border-dashed border-[#D6CFC3] bg-white/70 text-xs text-[#7D847E]">
                    Product Image
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Navigation Controls & Position Indicator */}
        {orderedProducts.length > 1 && (
          <div className="mt-2 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous model"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D8CFC2] bg-white text-[#242424] shadow-xs transition-colors hover:border-[#C82026] hover:bg-[#C82026] hover:text-white active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="min-w-[60px] text-center text-xs font-bold tracking-[0.2em] text-[#5E5854] tabular-nums">
              {String(safeIndex + 1).padStart(2, "0")} /{" "}
              {String(orderedProducts.length).padStart(2, "0")}
            </span>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next model"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D8CFC2] bg-white text-[#242424] shadow-xs transition-colors hover:border-[#C82026] hover:bg-[#C82026] hover:text-white active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Selected Product Information Directly Beneath */}
        <div className="mx-auto mt-6 max-w-xl text-center">
          {activeProduct.category_name && (
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
              {activeProduct.category_name}
            </p>
          )}

          <h3 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#242424]">
            {activeProduct.name}
          </h3>

          {activeDescription && (
            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#5E5854]">
              {activeDescription}
            </p>
          )}

          <p className="mt-4 text-2xl sm:text-3xl font-bold text-[#242424] tabular-nums">
            {formatINR(activeProduct.price)}
          </p>
        </div>

        {/* Centered Shopping Actions */}
        <div className="mx-auto mt-6 max-w-md space-y-3">
          {/* Primary Actions: Add to Cart & Buy Now */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => addItemToCart(activeProduct)}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#C82026] px-4 py-2.5 text-xs sm:text-[13px] font-semibold tracking-wide text-white shadow-xs transition-colors hover:bg-[#A6191E] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span>
                {cartNoticeId === activeProduct.id ? "Added to Cart" : "Add to Cart"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleBuyNow(activeProduct)}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#242424] px-3.5 py-2.5 text-xs sm:text-[13px] font-semibold tracking-wide text-white shadow-xs transition-colors hover:bg-[#141414] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242424] focus-visible:ring-offset-2 cursor-pointer whitespace-nowrap"
            >
              <Zap className="h-4 w-4 shrink-0" />
              <span>Buy Now</span>
            </button>
          </div>

          {/* Secondary Actions */}
          <div className="border-t border-[#ECE7DF] pt-3 grid grid-cols-2 gap-2">
            <CompareButton
              product={{
                id: activeProduct.id,
                name: activeProduct.name,
                categoryName: activeProduct.category_name ?? null,
              }}
              variant="button"
              className="w-full min-h-[40px] rounded-xl border-[#E2DBD0] bg-white/90 px-2 sm:px-3 text-[11px] sm:text-xs font-medium text-[#242424] hover:border-[#242424]/40 hover:bg-[#FAF7F2] whitespace-nowrap"
            />

            <a
              href={buildWhatsAppHref(
                globalSettings.whatsappNumber,
                globalSettings.supportPhone,
                `Hi CALVIN AATAMAKER, I am interested in ${activeProduct.name}.\n\nProduct: ${activeProduct.name}\nPrice: ${formatINR(activeProduct.price)}\nProduct Link: https://www.calvinhome.in/products/${activeProduct.slug}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2DBD0] bg-white/90 px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-medium text-[#242424] transition-colors hover:border-emerald-600/40 hover:bg-emerald-50/40 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
              <span>Ask on WhatsApp</span>
            </a>

            {hasValidAmazon && (
              <a
                href={activeProduct.amazon_url!.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6C994] bg-[#FFF8EB] px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-medium text-[#232F3E] transition-colors hover:border-[#D99B26] hover:bg-[#FFF2D6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] whitespace-nowrap"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                <span>Available at Amazon</span>
              </a>
            )}

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Have a look at this CALVIN AATAMAKER product:\n\n${activeProduct.name}\n\nPrice: ${formatINR(activeProduct.price)}\n\nhttps://www.calvinhome.in/products/${activeProduct.slug}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2DBD0] bg-white/90 px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-medium text-[#242424] transition-colors hover:border-[#242424]/40 hover:bg-[#FAF7F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] whitespace-nowrap ${hasValidAmazon ? "" : "col-span-2"
                }`}
            >
              <Share2 className="h-3.5 w-3.5 shrink-0 text-[#5E5854]" />
              <span>Share with Family</span>
            </a>
          </div>
        </div>

        {/* View Details â€” Centered at the bottom */}
        <div className="mt-7 sm:mt-8 flex justify-center">
          <Link
            href={`/products/${activeProduct.slug}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#242424] px-8 py-3 text-sm font-semibold !text-white shadow-sm transition-colors hover:bg-[#3A3A3A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <span>View Details</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </div>
    </section>
  );
}
