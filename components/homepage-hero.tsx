"use client";

import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck, Sparkles, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import styles from "./homepage-hero.module.css";
import { type BannerSlideDesign, computeOverlayStyle } from "@/types/banner-design";

// ---------------------------------------------------------------------------
// Type Definitions
// ---------------------------------------------------------------------------
export type GlassConfig = {
  enabled?: boolean;
  bgOpacity?: number; // 0 to 1, e.g. 0.85
  bgColor?: string; // hex, default "#ffffff"
  blurStrength?: "none" | "sm" | "md" | "lg" | "xl";
  borderColor?: string; // hex, default "#eae3d8"
  borderOpacity?: number; // 0 to 1, e.g. 0.8
  borderRadius?: string; // e.g. "16px"
  padding?: string; // e.g. "12px 20px"
  shadowStrength?: "none" | "sm" | "md" | "lg";
};

export type HeroStudioContent = {
  mode?: "studio" | "carousel";
  layout?: "text-left-image-right" | "text-right-image-left" | "centered" | "split-equal";
  height?: "compact" | "default" | "tall" | "screen";
  maxWidth?: "standard" | "wide" | "narrow" | "full";
  verticalAlign?: "center" | "top" | "bottom";

  badge?: {
    text?: string;
    fontSize?: "xs" | "sm" | "base";
    fontWeight?: "normal" | "medium" | "semibold" | "bold";
    color?: string;
    alignment?: "left" | "center" | "right";
    maxWidth?: string;
    lineHeight?: string;
    isVisible?: boolean;
    glass?: GlassConfig;
  };

  brandLockup?: {
    title?: string;
    subtitle?: string;
    isVisible?: boolean;
    color?: string;
    accentColor?: string;
    glass?: GlassConfig;
  };

  headline?: {
    line1?: string;
    line2?: string;
    fontSize?: "3xl" | "4xl" | "5xl" | "6xl";
    fontWeight?: "normal" | "medium" | "semibold" | "bold" | "extrabold";
    color?: string;
    alignment?: "left" | "center" | "right";
    maxWidth?: string;
    lineHeight?: string;
    isVisible?: boolean;
    glass?: GlassConfig;
  };

  subtitle?: {
    text?: string;
    fontSize?: "sm" | "base" | "lg" | "xl";
    fontWeight?: "normal" | "medium" | "semibold";
    color?: string;
    alignment?: "left" | "center" | "right";
    maxWidth?: string;
    lineHeight?: string;
    isVisible?: boolean;
    glass?: GlassConfig;
  };

  ctaGroup?: {
    isVisible?: boolean;
    primaryText?: string;
    primaryUrl?: string;
    primaryBgColor?: string;
    primaryTextColor?: string;
    secondaryText?: string;
    secondaryUrl?: string;
    secondaryBgColor?: string;
    secondaryTextColor?: string;
    alignment?: "left" | "center" | "right";
    glass?: GlassConfig;
  };

  image?: {
    desktopUrl?: string;
    mobileUrl?: string;
    altText?: string;
    focalPoint?: "center" | "right" | "left" | "top" | "bottom";
    displayMode?: "cover" | "contain";
    floatingAnimation?: boolean;
    pedestalGlow?: boolean;
    backgroundColor?: string;
    selectedProductId?: string;
  };

  autoplaySeconds?: number;
};

export type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  media_type: string;
  media_path: string;
  alt_text: string | null;
  button_label: string | null;
  button_href: string | null;
  sort_order: number;
  display_seconds: number;
  starts_at: string | null;
  ends_at: string | null;
  design?: BannerSlideDesign | null;
};

const DEFAULT_BANNER_FALLBACK_IMAGE = "";


// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function hexToRgba(hex: string | undefined, alpha: number): string {
  if (!hex) return `rgba(255, 255, 255, ${alpha})`;
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  if (clean.length !== 6) {
    return `rgba(255, 255, 255, ${alpha})`;
  }
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function computeGlassStyle(config?: GlassConfig): React.CSSProperties {
  if (!config || !config.enabled) {
    return {};
  }
  const bgAlpha = typeof config.bgOpacity === "number" ? config.bgOpacity : 0.88;
  const borderAlpha = typeof config.borderOpacity === "number" ? config.borderOpacity : 0.75;
  const bgColor = config.bgColor || "#ffffff";
  const borderColor = config.borderColor || "#eae3d8";

  const blurMap: Record<string, string> = {
    none: "none",
    sm: "blur(4px)",
    md: "blur(10px)",
    lg: "blur(18px)",
    xl: "blur(26px)",
  };

  const shadowMap: Record<string, string> = {
    none: "none",
    sm: "0 2px 8px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)",
    md: "0 8px 20px rgba(0, 0, 0, 0.06), 0 2px 6px rgba(0, 0, 0, 0.03)",
    lg: "0 14px 32px rgba(0, 0, 0, 0.09), 0 4px 12px rgba(0, 0, 0, 0.04)",
  };

  return {
    background: hexToRgba(bgColor, bgAlpha),
    backdropFilter: blurMap[config.blurStrength || "md"] || "blur(10px)",
    WebkitBackdropFilter: blurMap[config.blurStrength || "md"] || "blur(10px)",
    border: `1px solid ${hexToRgba(borderColor, borderAlpha)}`,
    borderRadius: config.borderRadius || "16px",
    padding: config.padding || "12px 20px",
    boxShadow: shadowMap[config.shadowStrength || "sm"] || "none",
    display: "inline-flex",
    width: "fit-content",
    maxWidth: "100%",
  };
}

function getMediaUrl(path: string): string {
  const value = path.trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return value;

  const cleanPath = value
    .replace(/^\/+/, "")
    .replace(/^storage\/v1\/object\/public\/banner-media\//, "")
    .replace(/^banner-media\//, "");

  return supabase.storage.from("banner-media").getPublicUrl(cleanPath).data.publicUrl;
}

function getSafeHref(value: string | null | undefined): string {
  if (!value?.trim()) return "/products";
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;

  try {
    const url = new URL(href);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString();
    }
  } catch {
    // Fall back to catalogue
  }

  return "/products";
}

function isLegacyDefaultHeroImage(value: string): boolean {
  const path = value.split("?")[0].split("#")[0].toLowerCase();
  return path.endsWith("/images/compact-atta-chakki.jpeg") ||
    path.endsWith("/images/hero-lifestyle-kitchen.jpeg");
}
function isAvailableNow(banner: Banner, now: number): boolean {
  if (banner.starts_at) {
    const starts = new Date(banner.starts_at).getTime();
    if (!Number.isFinite(starts) || starts > now) return false;
  }
  if (banner.ends_at) {
    const ends = new Date(banner.ends_at).getTime();
    if (!Number.isFinite(ends) || ends <= now) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Responsive carousel media (images and videos)
// ---------------------------------------------------------------------------
type BannerMediaProps = {
  src: string;
  mobileSrc?: string;
  mediaType: "image" | "video";
  alt: string;
  fit?: "cover" | "contain";
  focalPoint?: "center" | "top" | "bottom" | "left" | "right";
  mobileFit?: "cover" | "contain";
  mobileFocalPoint?: "center" | "top" | "bottom" | "left" | "right";
  onError?: () => void;
};

function BannerMedia({
  src,
  mobileSrc,
  mediaType,
  alt,
  fit = "cover",
  focalPoint = "center",
  mobileFit = fit,
  mobileFocalPoint = focalPoint,
  onError,
}: BannerMediaProps) {
  const hasMobileOverride = Boolean(mobileSrc && mobileSrc !== src);

  return (
    <div className="absolute inset-0 h-full w-full overflow-hidden">
      {mediaType === "video" ? (
        <>
          <video
            src={src}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={alt}
            className={"h-full w-full " + (hasMobileOverride ? "hidden md:block" : "block")}
            style={{ objectFit: fit, objectPosition: focalPoint }}
            onError={onError}
          />
          {hasMobileOverride && (
            <Image
              src={mobileSrc as string}
              alt={alt}
              fill
              priority
              unoptimized
              sizes="100vw"
              className="md:hidden"
              style={{ objectFit: mobileFit, objectPosition: mobileFocalPoint }}
              onError={onError}
            />
          )}
        </>
      ) : (
        <picture className="block w-full h-auto">
          {hasMobileOverride && (
            <source media="(max-width: 767px)" srcSet={mobileSrc} />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="block w-full h-auto max-w-full"
            onError={onError}
          />
        </picture>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// HomepageHero Component
// ---------------------------------------------------------------------------
export default function HomepageHero({
  content,
  initialBanners,
}: {
  content?: Record<string, unknown>;
  initialBanners?: Banner[];
}) {
  const [banners, setBanners] = useState<Banner[]>(initialBanners ?? []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [bannersLoaded, setBannersLoaded] = useState(Boolean(initialBanners));

  // Parse studio content with robust fallbacks: default to original banner carousel if not explicitly configured as studio
  const heroConfig = useMemo<HeroStudioContent>(() => {
    const c = (content || {}) as Record<string, unknown>;
    const isExplicitStudio = c.mode === "studio";
    return {
      mode: isExplicitStudio ? "studio" : "carousel",
      layout: (c.layout as HeroStudioContent["layout"]) || "text-left-image-right",
      height: (c.height as HeroStudioContent["height"]) || "default",
      maxWidth: (c.maxWidth as HeroStudioContent["maxWidth"]) || "standard",
      verticalAlign: (c.verticalAlign as HeroStudioContent["verticalAlign"]) || "center",
      badge: {
        text: "FRESHNESS • CONVENIENCE • HEALTH",
        fontSize: "xs",
        fontWeight: "semibold",
        color: "#bd2031",
        alignment: "left",
        maxWidth: "100%",
        lineHeight: "1.2",
        isVisible: true,
        glass: {
          enabled: true,
          bgOpacity: 0.88,
          blurStrength: "md",
          borderColor: "#eae3d8",
          borderOpacity: 0.8,
          borderRadius: "9999px",
          padding: "6px 16px",
          shadowStrength: "sm",
        },
        ...((c.badge as object) || {}),
      },
      brandLockup: {
        title: "CALVIN",
        subtitle: "Aatamaker",
        isVisible: true,
        color: "#141211",
        accentColor: "#bd2031",
        glass: {
          enabled: false,
          bgOpacity: 0.88,
          blurStrength: "md",
          borderColor: "#eae3d8",
          borderOpacity: 0.8,
          borderRadius: "16px",
          padding: "8px 16px",
          shadowStrength: "none",
        },
        ...((c.brandLockup as object) || {}),
      },
      headline: {
        line1: "Wholesome, Fresh Atta,",
        line2: "Milled Pure at Home",
        fontSize: "4xl",
        fontWeight: "bold",
        color: "#141211",
        alignment: "left",
        maxWidth: "38rem",
        lineHeight: "1.15",
        isVisible: true,
        glass: {
          enabled: true,
          bgOpacity: 0.9,
          blurStrength: "md",
          borderColor: "#eae3d8",
          borderOpacity: 0.8,
          borderRadius: "20px",
          padding: "16px 24px",
          shadowStrength: "sm",
        },
        ...((c.headline as object) || {}),
      },
      subtitle: {
        text: "Experience 100% natural nutrition with heavy-duty cold grinding technology. Preserve vital bran and germ for genuinely healthier, softer rotis.",
        fontSize: "base",
        fontWeight: "normal",
        color: "#57534e",
        alignment: "left",
        maxWidth: "34rem",
        lineHeight: "1.6",
        isVisible: true,
        glass: {
          enabled: true,
          bgOpacity: 0.88,
          blurStrength: "sm",
          borderColor: "#eae3d8",
          borderOpacity: 0.8,
          borderRadius: "16px",
          padding: "14px 20px",
          shadowStrength: "sm",
        },
        ...((c.subtitle as object) || {}),
      },
      ctaGroup: {
        isVisible: true,
        primaryText: "Shop Atta Chakki",
        primaryUrl: "/products",
        primaryBgColor: "#bd2031",
        primaryTextColor: "#ffffff",
        secondaryText: "Why CALVIN",
        secondaryUrl: "/#why-calvin",
        secondaryBgColor: "#ffffff",
        secondaryTextColor: "#141211",
        alignment: "left",
        glass: {
          enabled: true,
          bgOpacity: 0.88,
          blurStrength: "md",
          borderColor: "#eae3d8",
          borderOpacity: 0.8,
          borderRadius: "9999px",
          padding: "8px 12px",
          shadowStrength: "sm",
        },
        ...((c.ctaGroup as object) || {}),
      },
      image: {
        desktopUrl: "",
        mobileUrl: "",
        altText: "CALVIN Domestic Flour Mill in modern Indian kitchen",
        focalPoint: "center",
        displayMode: "contain",
        floatingAnimation: true,
        pedestalGlow: true,
        backgroundColor: "#f8f5ee",
        selectedProductId: "",
        ...((c.image as object) || {}),
      },
      autoplaySeconds: Number(c.autoplaySeconds) || 5,
    };
  }, [content]);

  // Load database banners for carousel fallback mode
  const loadBanners = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("banners")
        .select(
          "id,title,subtitle,media_type,media_path,alt_text,button_label,button_href,sort_order,display_seconds,starts_at,ends_at"
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) {
        setBanners([]);
        return;
      }

      // Load per-slide design dictionary from store_settings
      const { data: settingData } = await supabase
        .from("store_settings")
        .select("value")
        .eq("setting_key", "carousel_slides_design")
        .maybeSingle();

      const designs = (settingData?.value || {}) as Record<string, BannerSlideDesign>;

      const now = Date.now();
      const available = ((data ?? []) as Banner[])
        .filter(
          (banner) =>
            Boolean(banner.media_path?.trim()) &&
            isAvailableNow(banner, now)
        )
        .map((banner) => ({
          ...banner,
          design: banner.design || designs[banner.id] || null,
        }));

      setBanners(available);
      setActiveIndex(0);
      setMediaFailed(false);
    } catch {
      setBanners([]);
    } finally {
      setBannersLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (initialBanners) return;
    void loadBanners();
  }, [loadBanners, initialBanners]);

  // Autoplay & drag/swipe state
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [suppressClick, setSuppressClick] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const onVis = () => setIsTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Autoplay timer (5s) if running in carousel mode with multiple banners
  useEffect(() => {
    if (heroConfig.mode !== "carousel" || banners.length < 2) return;
    if (isHovered || isDragging || !isTabVisible) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
      setMediaFailed(false);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [activeIndex, banners.length, heroConfig.mode, isHovered, isDragging, isTabVisible]);

  const showPrevious = useCallback(() => {
    if (banners.length < 2) return;
    setActiveIndex((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
    setMediaFailed(false);
  }, [banners.length]);

  const showNext = useCallback(() => {
    if (banners.length < 2) return;
    setActiveIndex((prev) => (prev + 1) % banners.length);
    setMediaFailed(false);
  }, [banners.length]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (banners.length < 2) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    setIsDragging(true);
    setDragStartX(e.clientX);
    setDragDeltaX(0);
    setSuppressClick(false);
  }, [banners.length]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (!isDragging || dragStartX === null) return;
    const delta = e.clientX - dragStartX;
    setDragDeltaX(delta);
    if (Math.abs(delta) > 8) {
      setSuppressClick(true);
    }
  }, [isDragging, dragStartX]);

  const handlePointerEnd = useCallback(() => {
    if (!isDragging) return;
    if (Math.abs(dragDeltaX) > 40) {
      if (dragDeltaX < 0) {
        showNext();
      } else {
        showPrevious();
      }
    }
    setIsDragging(false);
    setDragStartX(null);
    setDragDeltaX(0);
  }, [isDragging, dragDeltaX, showNext, showPrevious]);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchDeltaRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const suppressClickRef = useRef(false);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (banners.length < 2 || e.touches.length === 0) return;
      const t = e.touches[0];
      setIsDragging(true);
      touchStartRef.current = { x: t.clientX, y: t.clientY };
      touchDeltaRef.current = { x: 0, y: 0 };
      suppressClickRef.current = false;
    },
    [banners.length],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (!touchStartRef.current || e.touches.length === 0) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStartRef.current.x;
      const dy = t.clientY - touchStartRef.current.y;
      touchDeltaRef.current = { x: dx, y: dy };
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        suppressClickRef.current = true;
      }
    },
    [],
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (!touchStartRef.current) return;
      const t = e.changedTouches[0];
      const dx = t ? t.clientX - touchStartRef.current.x : touchDeltaRef.current.x;
      const dy = t ? t.clientY - touchStartRef.current.y : touchDeltaRef.current.y;
      if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          showNext();
        } else {
          showPrevious();
        }
      }
      setIsDragging(false);
      touchStartRef.current = null;
      touchDeltaRef.current = { x: 0, y: 0 };
    },
    [showNext, showPrevious],
  );

  const handleTouchCancel = useCallback(() => {
    setIsDragging(false);
    touchStartRef.current = null;
    touchDeltaRef.current = { x: 0, y: 0 };
  }, []);

  const handleClickCapture = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (suppressClick || suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      setSuppressClick(false);
      suppressClickRef.current = false;
    }
  }, [suppressClick]);

  // Class helper for section height
  const heightClass = useMemo(() => {
    switch (heroConfig.height) {
      case "compact":
        return styles.heightCompact;
      case "tall":
        return styles.heightTall;
      case "screen":
        return styles.heightScreen;
      case "default":
      default:
        return styles.heightDefault;
    }
  }, [heroConfig.height]);

  // Class helper for container max width
  const widthClass = useMemo(() => {
    switch (heroConfig.maxWidth) {
      case "wide":
        return styles.widthWide;
      case "narrow":
        return styles.widthNarrow;
      case "full":
        return styles.widthFull;
      case "standard":
      default:
        return styles.widthStandard;
    }
  }, [heroConfig.maxWidth]);

  // Avoid flashing the Studio hero while CMS carousel data is loading.
  if (heroConfig.mode !== "studio" && !bannersLoaded) {
    return (
      <section
        className={styles.hero + " " + heightClass}
        style={{ backgroundColor: "#fdfbf7" }}
        aria-label="Promotional banners loading"
      />
    );
  }
  if (heroConfig.mode !== "studio" && bannersLoaded && banners.length === 0) {
    return null;
  }
  // -------------------------------------------------------------------------
  // RENDER: Pure Database Banner Carousel (Legacy / Opt-in Carousel Mode)
  // -------------------------------------------------------------------------
  if (heroConfig.mode !== "studio" && banners.length > 0) {
    const activeBanner = banners[activeIndex];
    const design = activeBanner.design;

    const rawDesktopOverride = design?.image?.desktopUrl?.trim() || "";
    const desktopOverride = isLegacyDefaultHeroImage(rawDesktopOverride) ? "" : rawDesktopOverride;
    const mobileOverride =
      (design as { mobileImageUrl?: string } | null)?.mobileImageUrl?.trim() ||
      design?.image?.mobileUrl?.trim() ||
      "";
    const desktopSrc = desktopOverride
      ? (desktopOverride.startsWith("http") || desktopOverride.startsWith("/")
          ? desktopOverride
          : getMediaUrl(desktopOverride))
      : getMediaUrl(activeBanner.media_path);
    const mobileSrc = mobileOverride
      ? (mobileOverride.startsWith("http") || mobileOverride.startsWith("/")
          ? mobileOverride
          : getMediaUrl(mobileOverride))
      : desktopSrc;
    const isVideoMedia =
      activeBanner.media_type === "video" &&
      (!desktopOverride ||
        desktopOverride === activeBanner.media_path ||
        /\.(mp4|webm)(?:$|[?#])/i.test(desktopOverride));

    const destination = getSafeHref(design?.ctaGroup?.primaryUrl || activeBanner.button_href);
    const secondaryDestination = getSafeHref(design?.ctaGroup?.secondaryUrl || "/#why-calvin");
    const isExternal = destination.startsWith("http");
    const isSecondaryExternal = secondaryDestination.startsWith("http");
    const showTextOverlay = Boolean(
      (design as { showTextOverlay?: boolean } | null)?.showTextOverlay
    );
    const primaryButtonLabel =
      design?.ctaGroup?.primaryText?.trim() || activeBanner.button_label?.trim() || "";
    const secondaryButtonLabel = design?.ctaGroup?.secondaryText?.trim() || "";

    // Clean image-only default when Text & CTA Overlay is OFF (default)
    if (!showTextOverlay) {
      const cleanMedia = !mediaFailed ? (
        <picture className="block w-full">
          {mobileSrc && mobileSrc !== desktopSrc && (
            <source media="(max-width: 767px)" srcSet={mobileSrc} />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={desktopSrc}
            alt={design?.image?.altText || activeBanner.alt_text || activeBanner.title || "CALVIN Banner"}
            className="block w-full h-auto"
            onError={() => setMediaFailed(true)}
          />
        </picture>
      ) : null;

      return (
        <section
          className="w-full bg-white"
          aria-label="Featured promotions"
        >
          <div className="w-full overflow-hidden">
            {activeBanner.button_href ? (
              isExternal ? (
                <a href={destination} target="_blank" rel="noopener noreferrer" className="block w-full">
                  {cleanMedia}
                </a>
              ) : (
                <Link href={destination} className="block w-full">
                  {cleanMedia}
                </Link>
              )
            ) : (
              cleanMedia
            )}
          </div>

          {banners.length > 1 && (
            <div
              className="flex items-center justify-center gap-2 py-2.5 bg-white"
              role="tablist"
              aria-label="Promotional banners"
            >
              {banners.map((item, index) => {
                const active = index === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show banner ${index + 1}: ${item.title}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      active
                        ? "w-6 bg-[#C82026]"
                        : "w-2 bg-[#D6CFC3] hover:bg-[#9E9689]"
                    }`}
                    onClick={() => {
                      setActiveIndex(index);
                      setMediaFailed(false);
                    }}
                  />
                );
              })}
            </div>
          )}
        </section>
      );
    }

    // Custom Slide Design Branch (only when Admin explicitly enables text/button overlay)
    if (design && showTextOverlay) {
      const isOverlay = design.layout === "full-overlay" || design.layout === "centered-overlay";
      const isCentered = design.layout === "centered-overlay" || design.horizontalAlign === "center";
      const isImageLeft = design.direction === "image-left";
      const overlayStyle = computeOverlayStyle(design.overlay);

      const slideHeightClass =
        design.height === "compact"
          ? styles.heightCompact
          : design.height === "tall"
          ? styles.heightTall
          : design.height === "screen"
          ? styles.heightScreen
          : styles.heightDefault;

      const slideWidthClass =
        design.contentMaxWidth === "wide"
          ? styles.widthWide
          : design.contentMaxWidth === "narrow"
          ? styles.widthNarrow
          : design.contentMaxWidth === "full"
          ? styles.widthFull
          : styles.widthStandard;

      const splitColsClass = (() => {
        switch (design.layout) {
          case "split-50-50":
            return "lg:grid-cols-2";
          case "split-70-30":
            return isImageLeft ? "lg:grid-cols-[30%_70%]" : "lg:grid-cols-[70%_30%]";
          case "split-40-60":
            return isImageLeft ? "lg:grid-cols-[60%_40%]" : "lg:grid-cols-[40%_60%]";
          case "split-30-70":
            return isImageLeft ? "lg:grid-cols-[70%_30%]" : "lg:grid-cols-[30%_70%]";
          case "split-60-40":
          default:
            return isImageLeft ? "lg:grid-cols-[40%_60%]" : "lg:grid-cols-[60%_40%]";
        }
      })();

      const headingFontSize =
        design.heading.fontSize === "6xl"
          ? "text-3xl sm:text-5xl lg:text-6xl"
          : design.heading.fontSize === "5xl"
          ? "text-3xl sm:text-4xl lg:text-5xl"
          : design.heading.fontSize === "3xl"
          ? "text-2xl sm:text-3xl lg:text-4xl"
          : "text-2xl sm:text-4xl lg:text-5xl";

      return (
        <section
          className={`${styles.hero} ${slideHeightClass} select-none touch-pan-y`}
          aria-label="Featured Promotions"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
          onClickCapture={handleClickCapture}
          style={{
            backgroundColor: design.backgroundColor || "#fdfbf7",
            ...(design.height === "custom" && design.customHeightPx
              ? { minHeight: `${design.customHeightPx}px` }
              : {}),
          }}
        >
          {/* Overlay Background if Full Overlay */}
          {isOverlay ? (
            <>
              <div
                className="absolute inset-0 z-0 overflow-hidden"
                style={{ backgroundColor: design.backgroundColor || "#fdfbf7" }}
              >
                {!mediaFailed && (
                  <BannerMedia
                    src={desktopSrc}
                    mobileSrc={mobileSrc}
                    mediaType={isVideoMedia ? "video" : "image"}
                    alt={design.image.altText || activeBanner.alt_text || activeBanner.title}
                    fit={design.image.imageFit || "cover"}
                    focalPoint={design.image.focalPoint || "center"}
                    mobileFit={design.image.mobileImageFit || design.image.imageFit || "cover"}
                    mobileFocalPoint={design.image.mobileFocalPoint || design.image.focalPoint || "center"}
                    onError={() => setMediaFailed(true)}
                  />
                )}
              </div>
              {overlayStyle && (
                <div
                  className="absolute inset-0 z-1 pointer-events-none transition-opacity duration-300"
                  style={overlayStyle}
                  aria-hidden="true"
                />
              )}

              <div
                className={`${styles.heroContainer} ${slideWidthClass} z-10 relative flex flex-col w-full h-full min-h-[inherit] ${
                  design.verticalAlign === "top"
                    ? "justify-start pt-10 sm:pt-16 pb-6"
                    : design.verticalAlign === "bottom"
                    ? "justify-end pb-10 sm:pb-16 pt-6"
                    : "justify-center py-10 sm:py-16"
                }`}
              >
                <div
                  className={`flex flex-col space-y-4 ${
                    isCentered
                      ? "items-center text-center mx-auto"
                      : design.horizontalAlign === "right"
                      ? "items-end text-right ml-auto"
                      : "items-start text-left mr-auto"
                  } ${
                    design.contentMaxWidth === "narrow"
                      ? "max-w-xl"
                      : design.contentMaxWidth === "wide"
                      ? "max-w-4xl"
                      : design.contentMaxWidth === "extra-wide"
                      ? "max-w-6xl"
                      : design.contentMaxWidth === "full"
                      ? "max-w-full"
                      : "max-w-2xl"
                  }`}
                  key={`${activeBanner.id}-content`}
                >
                  {design.badge?.isVisible && design.badge.text && (
                    <div style={computeGlassStyle(design.badge.glass)}>
                      <span
                        className="font-bold tracking-widest text-[11px] sm:text-xs uppercase"
                        style={{ color: design.badge.color || "#bd2031" }}
                      >
                        {design.badge.text}
                      </span>
                    </div>
                  )}

                  {/* Automatic CALVIN Aatamaker overlay removed */}

                  {design.heading?.isVisible && (

                    <div style={computeGlassStyle(design.heading.glass)}>
                      <h1
                        className={`font-display font-bold leading-tight ${headingFontSize}`}
                        style={{
                          color: design.heading.color || "#141211",
                          lineHeight: design.heading.lineHeight || "1.15",
                          textAlign: design.heading.alignment || (isCentered ? "center" : design.horizontalAlign || "left"),
                        }}
                      >
                        <span>{design.heading.text || activeBanner.title}</span>
                        {design.heading.line2 && (
                          <span className="block text-[#bd2031] font-medium italic mt-1">
                            {design.heading.line2}
                          </span>
                        )}
                      </h1>
                    </div>
                  )}

                  {design.description?.isVisible && (
                    <div style={computeGlassStyle(design.description.glass)}>
                      <p
                        className="text-sm sm:text-base leading-relaxed"
                        style={{
                          color: design.description.color || "#57534e",
                          maxWidth: design.description.maxWidth || "32rem",
                          textAlign: design.description.alignment || (isCentered ? "center" : design.horizontalAlign || "left"),
                        }}
                      >
                        {design.description.text || activeBanner.subtitle}
                      </p>
                    </div>
                  )}

                  {design.ctaGroup?.isVisible && (
                    <div style={computeGlassStyle(design.ctaGroup.glass)} className="pt-2">
                      <div className="flex flex-wrap items-center gap-3">
                        {isExternal ? (
                          <a
                            className={styles.primaryCta}
                            href={destination}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              backgroundColor: design.ctaGroup.primaryBgColor || "#bd2031",
                              color: design.ctaGroup.primaryTextColor || "#ffffff",
                            }}
                          >
                            <span>{primaryButtonLabel}</span>
                            <ArrowRight size={17} aria-hidden="true" />
                          </a>
                        ) : (
                          <Link
                            className={styles.primaryCta}
                            href={destination}
                            style={{
                              backgroundColor: design.ctaGroup.primaryBgColor || "#bd2031",
                              color: design.ctaGroup.primaryTextColor || "#ffffff",
                            }}
                          >
                            <span>{primaryButtonLabel}</span>
                            <ArrowRight size={17} aria-hidden="true" />
                          </Link>
                        )}

                        {design.ctaGroup.secondaryText && (
                          isSecondaryExternal ? (
                            <a
                              className={styles.secondaryCta}
                              href={secondaryDestination}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                backgroundColor: design.ctaGroup.secondaryBgColor || "#ffffff",
                                color: design.ctaGroup.secondaryTextColor || "#141211",
                              }}
                            >
                              <span>{secondaryButtonLabel}</span>
                            </a>
                          ) : (
                            <Link
                              className={styles.secondaryCta}
                              href={secondaryDestination}
                              style={{
                                backgroundColor: design.ctaGroup.secondaryBgColor || "#ffffff",
                                color: design.ctaGroup.secondaryTextColor || "#141211",
                              }}
                            >
                              <span>{secondaryButtonLabel}</span>
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* Split Layout Presentation */
            <div className={`${styles.heroContainer} ${slideWidthClass} z-10 relative py-8 sm:py-12`}>
              <div className={`grid gap-8 items-center ${splitColsClass}`}>
                {/* Text Column with Individual Frosted Glass */}
                <div
                  className={`space-y-4 z-10 flex flex-col ${
                    isImageLeft ? "lg:order-2" : "lg:order-1"
                  } ${
                    isCentered
                      ? "items-center text-center mx-auto"
                      : design.horizontalAlign === "right"
                      ? "items-end text-right ml-auto"
                      : "items-start text-left"
                  }`}
                  key={`${activeBanner.id}-content`}
                >
                  {design.badge?.isVisible && design.badge.text && (
                    <div style={computeGlassStyle(design.badge.glass)}>
                      <span
                        className="font-bold tracking-widest text-[11px] sm:text-xs uppercase"
                        style={{ color: design.badge.color || "#bd2031" }}
                      >
                        {design.badge.text}
                      </span>
                    </div>
                  )}

                  {/* Automatic CALVIN Aatamaker overlay removed */}

                  {design.heading?.isVisible && (

                    <div style={computeGlassStyle(design.heading.glass)}>
                      <h1
                        className={`font-display font-bold leading-tight ${headingFontSize}`}
                        style={{
                          color: design.heading.color || "#141211",
                          lineHeight: design.heading.lineHeight || "1.15",
                          textAlign: design.heading.alignment || (isCentered ? "center" : design.horizontalAlign || "left"),
                        }}
                      >
                        <span>{design.heading.text || activeBanner.title}</span>
                        {design.heading.line2 && (
                          <span className="block text-[#bd2031] font-medium italic mt-1">
                            {design.heading.line2}
                          </span>
                        )}
                      </h1>
                    </div>
                  )}

                  {design.description?.isVisible && (
                    <div style={computeGlassStyle(design.description.glass)}>
                      <p
                        className="text-sm sm:text-base leading-relaxed"
                        style={{
                          color: design.description.color || "#57534e",
                          maxWidth: design.description.maxWidth || "32rem",
                          textAlign: design.description.alignment || (isCentered ? "center" : design.horizontalAlign || "left"),
                        }}
                      >
                        {design.description.text || activeBanner.subtitle}
                      </p>
                    </div>
                  )}

                  {design.ctaGroup?.isVisible && (
                    <div style={computeGlassStyle(design.ctaGroup.glass)} className="pt-2">
                      <div className="flex flex-wrap items-center gap-3">
                        {isExternal ? (
                          <a
                            className={styles.primaryCta}
                            href={destination}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              backgroundColor: design.ctaGroup.primaryBgColor || "#bd2031",
                              color: design.ctaGroup.primaryTextColor || "#ffffff",
                            }}
                          >
                            <span>{primaryButtonLabel}</span>
                            <ArrowRight size={17} aria-hidden="true" />
                          </a>
                        ) : (
                          <Link
                            className={styles.primaryCta}
                            href={destination}
                            style={{
                              backgroundColor: design.ctaGroup.primaryBgColor || "#bd2031",
                              color: design.ctaGroup.primaryTextColor || "#ffffff",
                            }}
                          >
                            <span>{primaryButtonLabel}</span>
                            <ArrowRight size={17} aria-hidden="true" />
                          </Link>
                        )}

                        {design.ctaGroup.secondaryText && (
                          isSecondaryExternal ? (
                            <a
                              className={styles.secondaryCta}
                              href={secondaryDestination}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                backgroundColor: design.ctaGroup.secondaryBgColor || "#ffffff",
                                color: design.ctaGroup.secondaryTextColor || "#141211",
                              }}
                            >
                              <span>{secondaryButtonLabel}</span>
                            </a>
                          ) : (
                            <Link
                              className={styles.secondaryCta}
                              href={secondaryDestination}
                              style={{
                                backgroundColor: design.ctaGroup.secondaryBgColor || "#ffffff",
                                color: design.ctaGroup.secondaryTextColor || "#141211",
                              }}
                            >
                              <span>{secondaryButtonLabel}</span>
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Appliance Image Column */}
                <div
                  className={`relative flex items-center justify-center ${
                    isImageLeft ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  {design.image?.pedestalGlow && (
                    <div
                      className="absolute bottom-2 w-3/4 h-12 rounded-full blur-2xl pointer-events-none"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(189,32,49,0.25) 0%, rgba(217,184,143,0.3) 50%, transparent 100%)",
                      }}
                    />
                  )}
                  <div
                    className={"relative w-full max-w-[500px] h-72 sm:h-96 drop-shadow-md " + (design.image?.floatingAnimation ? styles.heroFloating : "")}
                    style={{ backgroundColor: design.backgroundColor || "#fdfbf7" }}
                  >
                    {!mediaFailed && (
                      <BannerMedia
                        src={desktopSrc}
                        mobileSrc={mobileSrc}
                        mediaType={isVideoMedia ? "video" : "image"}
                        alt={design.image?.altText || activeBanner.alt_text || activeBanner.title}
                        fit={design.image?.imageFit || "contain"}
                        focalPoint={design.image?.focalPoint || "center"}
                        mobileFit={design.image?.mobileImageFit || design.image?.imageFit || "contain"}
                        mobileFocalPoint={design.image?.mobileFocalPoint || design.image?.focalPoint || "center"}
                        onError={() => setMediaFailed(true)}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Dots and Arrows */}
          {banners.length > 1 && (
            <div className={styles.controls}>
              <div className={styles.pagination} aria-label="Choose a promotion">
                {banners.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`${styles.dot} ${index === activeIndex ? styles.dotActive : ""}`}
                    aria-label={`Show slide ${index + 1}`}
                    onClick={() => {
                      setActiveIndex(index);
                      setMediaFailed(false);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      );
    }

    // Default Fallback Layout (Preserves 100% backward compatibility for uncustomized slides)
    return (
      <section
        className={`${styles.hero} ${heightClass} select-none touch-pan-y`}
        aria-label="Featured Promotions"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onClickCapture={handleClickCapture}
      >
        <div className={styles.mediaLayer}>
          {!mediaFailed && (
            <BannerMedia
              src={desktopSrc}
              mobileSrc={mobileSrc}
              mediaType={isVideoMedia ? "video" : "image"}
              alt={activeBanner.alt_text || activeBanner.title}
              fit="cover"
              focalPoint="right"
              mobileFit="cover"
              mobileFocalPoint="center"
              onError={() => setMediaFailed(true)}
            />
          )}
        </div>

        <div className={styles.imageOverlay} aria-hidden="true" />

        <div className={`${styles.heroContainer} ${widthClass}`}>
          <div className={styles.heroContent} key={`${activeBanner.id}-content`}>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowLine} />
              <span className={styles.eyebrowText}>FRESHNESS • CONVENIENCE • HEALTH</span>
              <span className={styles.eyebrowLine} />
            </div>

            {/* Default automatic CALVIN Aatamaker overlay removed per brand guidelines */}

            <h1 className={styles.headline}>{activeBanner.title}</h1>


            {activeBanner.subtitle && (
              <p className={styles.description}>{activeBanner.subtitle}</p>
            )}

            <div className={styles.actionGroup}>
              {isExternal ? (
                <a className={styles.primaryCta} href={destination} target="_blank" rel="noopener noreferrer">
                  <span>{primaryButtonLabel}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
              ) : (
                <Link className={styles.primaryCta} href={destination}>
                  <span>{primaryButtonLabel}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}

              <Link className={styles.secondaryCta} href="/#why-calvin">
                <span>Why CALVIN</span>
              </Link>
            </div>
          </div>
        </div>

        {banners.length > 1 && (
          <div className={styles.controls}>
            <div className={styles.pagination} aria-label="Choose a promotion">
              {banners.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.dot} ${index === activeIndex ? styles.dotActive : ""}`}
                  aria-label={`Show slide ${index + 1}`}
                  onClick={() => {
                    setActiveIndex(index);
                    setMediaFailed(false);
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // RENDER: UPGRADED FULLY CUSTOMIZABLE HERO STUDIO (Studio Mode)
  // -------------------------------------------------------------------------
  const {
    layout,
    badge,
    headline,
    subtitle,
    ctaGroup,
    image,
    verticalAlign,
  } = heroConfig;

  // Compute individual glass styles
  const badgeGlassStyle = computeGlassStyle(badge?.glass);
  const headlineGlassStyle = computeGlassStyle(headline?.glass);
  const subtitleGlassStyle = computeGlassStyle(subtitle?.glass);
  const ctaGlassStyle = computeGlassStyle(ctaGroup?.glass);

  // Typography font size mappings
  const headlineSizeMap = {
    "3xl": "text-2xl sm:text-3xl md:text-4xl",
    "4xl": "text-3xl sm:text-4xl md:text-5xl lg:text-[54px]",
    "5xl": "text-4xl sm:text-5xl md:text-6xl lg:text-[62px]",
    "6xl": "text-4xl sm:text-6xl md:text-7xl lg:text-[72px]",
  };

  const subtitleSizeMap = {
    sm: "text-xs sm:text-sm",
    base: "text-sm sm:text-base md:text-lg",
    lg: "text-base sm:text-lg md:text-xl",
    xl: "text-lg sm:text-xl md:text-2xl",
  };

  const badgeSizeMap = {
    xs: "text-[10px] sm:text-[11px]",
    sm: "text-xs sm:text-sm",
    base: "text-sm sm:text-base",
  };

  // Image source resolution
  const configuredDesktopImage = image?.desktopUrl?.trim() || "";
  const resolvedDesktopImage = isLegacyDefaultHeroImage(configuredDesktopImage) ? "" : configuredDesktopImage;
  const resolvedMobileImage = image?.mobileUrl?.trim() || resolvedDesktopImage;

  // Background scrim gradient overlay choice depending on layout
  let scrimOverlayClass = styles.imageOverlay;
  if (layout === "text-right-image-left") {
    scrimOverlayClass = styles.imageOverlayReverse;
  } else if (layout === "centered") {
    scrimOverlayClass = styles.imageOverlayCentered;
  }

  // Layout container classes
  const isCentered = layout === "centered";
  const isReversed = layout === "text-right-image-left";
  const isSplitEqual = layout === "split-equal";

  const verticalAlignClass =
    verticalAlign === "top"
      ? "items-start"
      : verticalAlign === "bottom"
      ? "items-end"
      : "items-center";

  return (
    <section
      className={`${styles.hero} ${heightClass}`}
      style={{ backgroundColor: image?.backgroundColor || "#fdfbf7" }}
      aria-label="CALVIN Aatamaker Hero Showcase"
    >
      {/* 1. Background Ambience / Scrim Layer */}
      <div className={scrimOverlayClass} aria-hidden="true" />

      {/* 2. Main Studio Content Container */}
      <div className={`${styles.heroContainer} ${widthClass} py-8 md:py-14`}>
        <div
          className={`grid gap-8 lg:gap-12 w-full ${verticalAlignClass} ${
            isCentered
              ? "grid-cols-1 text-center"
              : isSplitEqual
              ? "grid-cols-1 lg:grid-cols-2"
              : "grid-cols-1 lg:grid-cols-12"
          }`}
        >
          {/* ---------------------------------------------------------------
              COLUMN A: TEXT CONTENT COLUMN
             --------------------------------------------------------------- */}
          <div
            className={`flex flex-col gap-3.5 z-10 ${
              isCentered
                ? "items-center max-w-3xl mx-auto"
                : isSplitEqual
                ? `${isReversed ? "lg:order-2" : "lg:order-1"} max-w-xl`
                : `${isReversed ? "lg:col-span-7 lg:order-2" : "lg:col-span-7 lg:order-1"} max-w-2xl`
            }`}
          >
            {/* Element 1: Announcement / Eyebrow Badge Container */}
            {badge?.isVisible !== false && badge?.text && (
              <div
                className={`transition-transform duration-300 ${
                  badge.alignment === "center" || isCentered
                    ? "mx-auto"
                    : badge.alignment === "right"
                    ? "ml-auto"
                    : ""
                }`}
                style={badgeGlassStyle}
              >
                <div className={`flex items-center gap-2 ${badgeSizeMap[badge.fontSize || "xs"]}`}>
                  <span
                    className="inline-block w-1.5 h-1.5 rounded-full animate-ping"
                    style={{ backgroundColor: badge.color || "#bd2031" }}
                  />
                  <span
                    className="font-bold uppercase tracking-wider"
                    style={{
                      color: badge.color || "#bd2031",
                      lineHeight: badge.lineHeight || "1.2",
                    }}
                  >
                    {badge.text}
                  </span>
                </div>
              </div>
            )}
            {/* Element 3: Main Headline Container */}
            {headline?.isVisible !== false && (headline?.line1 || headline?.line2) && (
              <div
                className={`transition-transform duration-300 ${
                  headline.alignment === "center" || isCentered
                    ? "mx-auto text-center"
                    : headline.alignment === "right"
                    ? "ml-auto text-right"
                    : "text-left"
                }`}
                style={headlineGlassStyle}
              >
                <h1
                  className={`font-serif tracking-tight leading-[1.12] ${
                    headlineSizeMap[headline.fontSize || "4xl"]
                  }`}
                  style={{
                    color: headline.color || "#141211",
                    maxWidth: headline.maxWidth || "38rem",
                    lineHeight: headline.lineHeight || "1.12",
                  }}
                >
                  {headline.line1 && <span className="block">{headline.line1}</span>}
                  {headline.line2 && (
                    <span className="block text-[#bd2031] font-medium italic sm:not-italic">
                      {headline.line2}
                    </span>
                  )}
                </h1>
              </div>
            )}

            {/* Element 4: Subtitle / Description Container */}
            {subtitle?.isVisible !== false && subtitle?.text && (
              <div
                className={`transition-transform duration-300 ${
                  subtitle.alignment === "center" || isCentered
                    ? "mx-auto text-center"
                    : subtitle.alignment === "right"
                    ? "ml-auto text-right"
                    : "text-left"
                }`}
                style={subtitleGlassStyle}
              >
                <p
                  className={`leading-relaxed ${subtitleSizeMap[subtitle.fontSize || "base"]}`}
                  style={{
                    color: subtitle.color || "#57534e",
                    maxWidth: subtitle.maxWidth || "34rem",
                    lineHeight: subtitle.lineHeight || "1.6",
                  }}
                >
                  {subtitle.text}
                </p>
              </div>
            )}

            {/* Element 5: CTA Action Buttons Container */}
            {ctaGroup?.isVisible !== false && (
              <div
                className={`transition-transform duration-300 ${
                  ctaGroup?.alignment === "center" || isCentered
                    ? "mx-auto"
                    : ctaGroup?.alignment === "right"
                    ? "ml-auto"
                    : ""
                }`}
                style={ctaGlassStyle}
              >
                <div className="flex flex-wrap items-center gap-3">
                  {/* Primary CTA */}
                  {ctaGroup?.primaryText && (
                    <Link
                      href={getSafeHref(ctaGroup?.primaryUrl)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-semibold tracking-wide transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] shadow-md hover:shadow-lg"
                      style={{
                        backgroundColor: ctaGroup?.primaryBgColor || "#bd2031",
                        color: ctaGroup?.primaryTextColor || "#ffffff",
                      }}
                    >
                      <span>{ctaGroup.primaryText}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}

                  {/* Secondary CTA */}
                  {ctaGroup?.secondaryText && (
                    <Link
                      href={getSafeHref(ctaGroup?.secondaryUrl || "/#why-calvin")}
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full text-xs sm:text-sm font-semibold border transition-all duration-200 hover:bg-white/80 active:scale-[0.98]"
                      style={{
                        backgroundColor: ctaGroup?.secondaryBgColor || "#ffffff",
                        color: ctaGroup?.secondaryTextColor || "#141211",
                        borderColor: "#d9d2c7",
                      }}
                    >
                      <span>{ctaGroup.secondaryText}</span>
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Trust Micro-Bullets */}
            <div className={`flex flex-wrap items-center gap-4 pt-1 text-[11px] sm:text-xs font-medium text-stone-500 ${
              isCentered ? "justify-center" : ""
            }`}>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-[#bd2031]" />
                <span>Heavy-Duty Copper Motor</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-[#bd2031]" />
                <span>5-Year Doorstep Warranty</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#bd2031]" />
                <span>Zero Adulteration</span>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------------------
              COLUMN B: HERO APPLIANCE / VISUAL STAGE
             --------------------------------------------------------------- */}
          <div
            className={`relative flex items-center justify-center w-full ${
              isCentered
                ? "order-2 mt-4 max-w-2xl mx-auto"
                : isSplitEqual
                ? `${isReversed ? "lg:order-1" : "lg:order-2"} w-full`
                : `${isReversed ? "lg:col-span-5 lg:order-1" : "lg:col-span-5 lg:order-2"} w-full`
            }`}
          >
            {/* Dedicated Pedestal Glow and Shadow under machine */}
            {image?.pedestalGlow !== false && (
              <div
                className={`absolute bottom-2 sm:bottom-4 w-3/4 max-w-md h-12 rounded-full blur-2xl pointer-events-none ${styles.heroPedestalShadow}`}
                style={{
                  background: "radial-gradient(circle, rgba(189,32,49,0.22) 0%, rgba(217,184,143,0.3) 45%, rgba(0,0,0,0.12) 80%, transparent 100%)",
                }}
                aria-hidden="true"
              />
            )}

            {/* Floating Container */}
            <div
              className={`relative w-full max-w-lg aspect-[4/3] sm:aspect-square min-h-[300px] sm:min-h-[420px] rounded-2xl overflow-hidden drop-shadow-2xl ${
                image?.floatingAnimation !== false ? styles.heroFloating : ""
              }`}
            >
              {resolvedDesktopImage ? (
                image?.mobileUrl ? (
                <>
                  <div className="hidden md:block absolute inset-0">
                    <Image
                      src={resolvedDesktopImage}
                      alt={image?.altText || "CALVIN Domestic Flour Mill"}
                      fill
                      priority
                      unoptimized={true}
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                      className="transition-all duration-700 ease-out"
                      style={{
                        objectFit: image?.displayMode === "cover" ? "cover" : "contain",
                        objectPosition:
                          image?.focalPoint === "center"
                            ? "center center"
                            : image?.focalPoint === "right"
                            ? "right center"
                            : image?.focalPoint === "left"
                            ? "left center"
                            : image?.focalPoint === "top"
                            ? "center top"
                            : "center bottom",
                      }}
                    />
                  </div>
                  <div className="block md:hidden absolute inset-0">
                    <Image
                      src={resolvedMobileImage}
                      alt={image?.altText || "CALVIN Domestic Flour Mill"}
                      fill
                      priority
                      unoptimized={true}
                      sizes="100vw"
                      className="transition-all duration-700 ease-out"
                      style={{
                        objectFit: image?.displayMode === "cover" ? "cover" : "contain",
                        objectPosition:
                          image?.focalPoint === "center"
                            ? "center center"
                            : image?.focalPoint === "right"
                            ? "right center"
                            : image?.focalPoint === "left"
                            ? "left center"
                            : image?.focalPoint === "top"
                            ? "center top"
                            : "center bottom",
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="absolute inset-0">
                  <Image
                    src={resolvedDesktopImage}
                    alt={image?.altText || "CALVIN Domestic Flour Mill"}
                    fill
                    priority
                    unoptimized={true}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                    className="transition-all duration-700 ease-out"
                    style={{
                      objectFit: image?.displayMode === "cover" ? "cover" : "contain",
                      objectPosition:
                        image?.focalPoint === "center"
                          ? "center center"
                          : image?.focalPoint === "right"
                          ? "right center"
                          : image?.focalPoint === "left"
                          ? "left center"
                          : image?.focalPoint === "top"
                          ? "center top"
                          : "center bottom",
                    }}
                  />
                </div>
                )
              ) : (
                <div className="absolute inset-0 bg-[#f8f5ee]" aria-hidden="true" />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
