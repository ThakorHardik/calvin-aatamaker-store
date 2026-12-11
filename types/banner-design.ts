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
    