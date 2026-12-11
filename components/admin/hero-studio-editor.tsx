"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  SlidersHorizontal,
  Type,
  Sparkles,
  ImageIcon,
  Smartphone,
  Monitor,
  ArrowRight,
  Layers,
  Save,
  LoaderCircle,
} from "lucide-react";
import {
  computeGlassStyle,
  type GlassConfig,
} from "@/components/homepage-hero";
import {
  GlassConfigEditor,
  ImageFieldWithUpload,
  strVal,
} from "./hero-studio-utils";

export type HeroStudioEditorProps = {
  content: Record<string, unknown>;
  onChange: (updated: Record<string, unknown>) => void;
  products?: Array<{ id: string; name: string; image: string; price: number }>;
  banners?: Array<{
    id: string;
    title: string;
    subtitle: string | null;
    media_path?: string;
    button_label?: string | null;
    button_href?: string | null;
  }>;
  onSave?: () => Promise<void> | void;
  isSaving?: boolean;
  standalone?: boolean;
};

export default function HeroStudioEditor({
  content,
  onChange,
  products = [],
  banners = [],
  onSave,
  isSaving = false,
  standalone = false,
}: HeroStudioEditorProps) {
  const [heroTab, setHeroTab] = useState<"layout" | "text" | "glass" | "image">("layout");
  const [heroPreviewMode, setHeroPreviewMode] = useState<"desktop" | "mobile">("desktop");

  const heroMode = (content.mode as string) || "carousel";
  const heroLayout = (content.layout as string) || "text-left-image-right";
  const heroHeight = (content.height as string) || "default";
  const ¶»§q«^