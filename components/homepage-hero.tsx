"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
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
    alignment?: "left"¶»§q«^