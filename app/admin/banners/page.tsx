"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import {
  ImagePlus,
  LoaderCircle,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  Sparkles,
  Layers,
  ExternalLink,
  Palette,
  Send,
} from "lucide-react";
import HeroStudioEditor from "@/components/admin/hero-studio-editor";
import CarouselSlideDesignEditor from "@/components/admin/carousel-slide-design-editor";
import {
  type BannerSlideDesign,
  getDefaultSlideDesign,
} from "@/types/banner-design";

type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  media_type: "image" | "video";
  media_path: string;
  alt_text: string | null;
  button_label: string | null;
  button_href: string | null;
  sort_order: number;
  display_seconds: number;
  is_active: boolean;
  created_at: string;
  design?: BannerSlideDesign | null;
};

type FormState = {
  title: string;
  subtitle: string;
  media_type: "image" | "video";
  alt_text: string;
  button_label: string;
  button_href: string;
  sort_order: number;
  display_seconds: number;
  is_active: boolean;
};

const blankForm: FormState = {
  title: "",
  subtitle: "",
  media_type: "image",
  alt_text: "",
  button_label: "",
  button_href: "/products",
  sort_order: 0,
  display_seconds: 5,
  is_active: false,
};

const DEFAULT_HERO_STUDIO_CONTENT: Record<string, unknown> = {
  ¶»§q«^