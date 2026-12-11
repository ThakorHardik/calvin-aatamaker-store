"use client";

import { useState } from "react";
import Image from "next/image";
import {
  SlidersHorizontal,
  Type,
  Sparkles,
  ImageIcon,
  Smartphone,
  Tablet,
  Monitor,
  ArrowRight,
  Save,
  LoaderCircle,
  RotateCcw,
  X,
} from "lucide-react";
import {
  computeGlassStyle,
  type GlassConfig,
} from "@/components/homepage-hero";
import {
  GlassConfigEditor,
  ImageFieldWithUpload,
} from "./hero-studio-utils";
import {
  type BannerSlideDesign,
  type BannerSlideOverlay,
  type SlideLayoutType,
  type SlideHeightType,
  getDefaultSlideDesign,
  computeOverlayStyle,
} from "@/types/banner-design";

export type CarouselSlideDesignEditorProps = {
  banner: {
    id: string;
    title: string;
    subtitle: string | null;
    media_path?: string;
    alt_text?: string | null;
    button_label?: string | null;
    button_href?: string | null;
  };
  design: BannerSlideDesign;
  onChange: (updated: BannerSlideDesign) => void;
  onSave: () => Promise<void> | void;
  onClose: () => void;
  isSaving?: boolean;
};

export default function CarouselSlideDesignEditor({
  banner,
  design,
  onChange,
  onSave,
  onClose,
  isSaving = false,
}: CarouselSlideDesignEditorProps) {
  const [activeTab, setActiveTab] = useState<"layout" | "text" | "glass" | "image">("layout");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [activeGlassSection, setActiveGlassSection] = useState<"badge" | "heading" | "desc" | "cta">("heading¶»§q«^