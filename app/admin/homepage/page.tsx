"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase/client";
import {
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Pencil,
  Save,
  ExternalLink,
  Plus,
  Trash2,
  Search,
  AlertCircle,
  Package,
  Layers,
  Info,
  RotateCcw,
  SlidersHorizontal,
  Compass,
  FileText,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminDialog } from "@/components/admin/admin-dialog";
import { AdminToast } from "@/components/admin/admin-toast";
import HeroStudioEditor from "@/components/admin/hero-studio-editor";
import { strVal, ImageFieldWithUpload } from "@/components/admin/hero-studio-utils";

export type SectionType =
  | "announcement_bar"
  | "hero_carousel"
  | "trust_strip"
  | "category_showcase"
  | "featured_products"
  | "standard_features"
  | "brand_intro"
  | "why_calvin"
  | "how_it_works"
  | "key_benefits"
  | "product_finder"
  | "faq"
  | "customer_support"
  | "newsletter"
  | "site_footer"
  | "reviews"
  | "emi_showcase";

export type SectionCategory =
  | "Header & Promo"
  | "Catalogue"
  | "Story & Trust"
  | "Assistance"
  | "Footer & Channels";

export type HomepageSection = {
  id: string;
  key: SectionType;
  title: string;
  category: SectionCategory;
  description: string;
  isEnabled: boolean;
  sortOrder: number;
  content: Re¶»§q«^