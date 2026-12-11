import type { GlassConfig } from "@/components/homepage-hero";

export type SlideLayoutType =
  | "full-overlay"
  | "centered-overlay"
  | "split-60-40"
  | "split-50-50"
  | "split-70-30"
  | "split-40-60"
  | "split-30-70";

export type SlideDirectionType = "text-left" | "image-left";

export type SlideHeightType = "compact" | "default" | "tall" | "screen" | "custom";

export type BannerSlideOverlay = {
  enabled: boolean;
  color: string;
  opacity: number; // 0 to 1
  direction: "solid" | "to-r" | "to-l" | "to-t" | "to-b" | "radial";
};

export type BannerSlideDesign = {
  layout: SlideLayoutType;
  direction: SlideDirectionType;
  height: SlideHeightType;
  customHeightPx?: number;
  contentMaxWidth: "narrow" | "standard" | "wide" | "extra-wide" | "full";
  horizontalAlign: "left" | "center" | "right";
  verticalAlign: "top" | "center" | "bottom";
  textPadding: "compact" | "standard" | "spacious";
  backgroundColor: string;

  overlay?: BannerSlideOverlay;

  badge: {
    text: string;
    fontSize: "xs" | "sm" | "base";
    fontWeight: "normal" | "medium" | "semibold" | "bold";
    color: string;
    isVisible: boolean;
    glass: GlassConfig;
  };

  heading: {
    text: string;
    line2?: string;
    fontSize: "2xl" | "3xl" | "4xl" | "5xl" | "6xl";
    fontWeight: "normal" | "medium" | "semibold" | "bold" | "extrabold";
    color: string;
    lineHeight: string;
    letterSpacing: string;
    alignment: "left" | "center" | "right";
    maxWidth: string;
    isVisible: boolean;
    glass: GlassConfig;
  };

  description: {
    text: string;
    fontSize: "xs" | "sm" | "base" | "lg" | "xl";
    fontWeight: "normal" | "medium" | "semibold";
    color: string;
    lineHeight: string;
    alignment: "left" | "center" | "right";
    maxWidth: string;
    isVisible: boolean;
    glass: GlassConfig;
  };

  ctaGroup: {
    primaryText: string;
    primaryUrl: string;
    primaryBgColor: string;
    primaryTextColor: string;
    secondaryText: string;
    secondaryUrl: string;
    secondaryBgColor: string;
    secondaryTextColor: string;
    alignment: "left" | "center" | "right";
    isVisible: boolean;
    glass: GlassConfig;
  };

  image: {
    desktopUrl?: string;
    mobileUrl?: string;
    altText?: string;
    imageFit: "contain" | "cover";
    focalPoint: "center" | "top" | "bottom" | "left" | "right";
    mobileImageFit?: "contain" | "cover";
    mobileFocalPoint?: "center" | "top" | "bottom" | "left" | "right";
    backgroundColor?: string;
    floatingAnimation?: boolean;
    pedestalGlow?: boolean;
  };
};

export function computeOverlayStyle(overlay?: BannerSlideOverlay): React.CSSProperties | null {
  if (!overlay || !overlay.enabled || overlay.opacity <= 0) {
    return null;
  }
  const color = overlay.color || "#000000";
  const opacity = Math.max(0, Math.min(1, overlay.opacity));

  const cleanHex = color.replace(/^#/, "");
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  const rgbaFull = `rgba(${r}, ${g}, ${b}, ${opacity})`;
  const rgbaZero = `rgba(${r}, ${g}, ${b}, 0)`;

  switch (overlay.direction) {
    case "to-r":
      return {
        background: `linear-gradient(90deg, ${rgbaFull} 0%, ${rgbaFull} 40%, ${rgbaZero} 100%)`,
      };
    case "to-l":
      return {
        background: `linear-gradient(270deg, ${rgbaFull} 0%, ${rgbaFull} 40%, ${rgbaZero} 100%)`,
      };
    case "to-t":
      return {
        background: `linear-gradient(0deg, ${rgbaFull} 0%, ${rgbaFull} 40%, ${rgbaZero} 100%)`,
      };
    case "to-b":
      return {
        background: `linear-gradient(180deg, ${rgbaFull} 0%, ${rgbaFull} 40%, ${rgbaZero} 100%)`,
      };
    case "radial":
      return {
        background: `radial-gradient(circle at center, ${rgbaFull} 0%, ${rgbaZero} 100%)`,
      };
    case "solid":
    default:
      return {
        backgroundColor: rgbaFull,
      };
  }
}

export function getDefaultSlideDesign(banner: {
  title?: string | null;
  subtitle?: string | null;
  button_label?: string | null;
  button_href?: string | null;
  media_path?: string | null;
  media_type?: string | null;
  alt_text?: string | null;
}): BannerSlideDesign {
  return {
    layout: "full-overlay",
    direction: "text-left",
    height: "default",
    customHeightPx: 580,
    contentMaxWidth: "standard",
    horizontalAlign: "left",
    verticalAlign: "center",
    textPadding: "standard",
    backgroundColor: "#fdfbf7",

    overlay: {
      enabled: false,
      color: "#000000",
      opacity: 0,
      direction: "to-r",
    },

    badge: {
      text: "FRESHNESS • CONVENIENCE • HEALTH",
      fontSize: "xs",
      fontWeight: "semibold",
      color: "#bd2031",
      isVisible: true,
      glass: {
        enabled: true,
        bgColor: "#ffffff",
        bgOpacity: 0.9,
        blurStrength: "md",
        borderColor: "#eae3d8",
        borderOpacity: 0.8,
        borderRadius: "9999px",
        padding: "6px 14px",
        shadowStrength: "sm",
      },
    },

    heading: {
      text: banner.title || "Fresh flour. Feels like home.",
      line2: "",
      fontSize: "4xl",
      fontWeight: "bold",
      color: "#141211",
      lineHeight: "1.15",
      letterSpacing: "normal",
      alignment: "left",
      maxWidth: "36rem",
      isVisible: true,
      glass: {
        enabled: true,
        bgColor: "#ffffff",
        bgOpacity: 0.88,
        blurStrength: "md",
        borderColor: "#eae3d8",
        borderOpacity: 0.75,
        borderRadius: "20px",
        padding: "16px 24px",
        shadowStrength: "sm",
      },
    },

    description: {
      text:
        banner.subtitle ||
        "Bring the goodness of freshly milled flour into your everyday kitchen. Healthy, warm rotis from stone chakra technology.",
      fontSize: "base",
      fontWeight: "normal",
      color: "#57534e",
      lineHeight: "1.6",
      alignment: "left",
      maxWidth: "32rem",
      isVisible: true,
      glass: {
        enabled: true,
        bgColor: "#ffffff",
        bgOpacity: 0.85,
        blurStrength: "md",
        borderColor: "#eae3d8",
        borderOpacity: 0.7,
        borderRadius: "16px",
        padding: "12px 20px",
        shadowStrength: "sm",
      },
    },

    ctaGroup: {
      primaryText: banner.button_label?.trim() || "Shop Atta Chakki",
      primaryUrl: banner.button_href?.trim() || "/products",
      primaryBgColor: "#bd2031",
      primaryTextColor: "#ffffff",
      secondaryText: "Why CALVIN",
      secondaryUrl: "/#why-calvin",
      secondaryBgColor: "#ffffff",
      secondaryTextColor: "#141211",
      alignment: "left",
      isVisible: true,
      glass: {
        enabled: true,
        bgColor: "#ffffff",
        bgOpacity: 0.88,
        blurStrength: "md",
        borderColor: "#eae3d8",
        borderOpacity: 0.75,
        borderRadius: "16px",
        padding: "10px 16px",
        shadowStrength: "sm",
      },
    },

    image: {
      desktopUrl: banner.media_type === "video" ? "" : (banner.media_path || ""),
      mobileUrl: "",
      altText: banner.alt_text || banner.title || "CALVIN Promotional Slide",
      imageFit: "cover",
      focalPoint: "center",
      mobileImageFit: "cover",
      mobileFocalPoint: "center",
      backgroundColor: "#fdfbf7",
      floatingAnimation: false,
      pedestalGlow: false,
    },
  };
}
