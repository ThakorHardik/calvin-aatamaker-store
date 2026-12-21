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
import { CategoryCollectionsEditor } from "@/components/admin/category-collections-editor";
import type { CategoryCollectionConfigItem } from "@/components/storefront/homepage-category-collections";
import { strVal, ImageFieldWithUpload } from "@/components/admin/hero-studio-utils";
import ExploreModelsEditor from "@/components/admin/explore-models-editor";
import { StandardFeaturesEditor } from "@/components/admin/standard-features-editor";
import { ProductFinderEditor } from "@/components/admin/product-finder-editor";

export type SectionType =
  | "announcement_bar"
  | "hero_carousel"
  | "trust_strip"
  | "category_showcase"
  | "featured_products"
  | "standard_features"
  | "explore_models"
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
  content: Record<string, unknown>;
};

type RawProductImage = {
  storage_path: string;
  is_primary?: boolean | null;
  sort_order?: number;
};

type RawProductData = {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  compare_at_price?: number | string | null;
  stock_quantity?: number | string;
  is_featured?: boolean;
  category_id?: string | null;
  product_images?: RawProductImage[] | null;
};

type RawCategoryData = {
  id: string;
  name: string;
  slug: string;
  sort_order?: number;
  is_active?: boolean;
};

type RawSavedSection = {
  key: string;
  isEnabled?: boolean;
  is_enabled?: boolean;
  sortOrder?: number;
  content?: Record<string, unknown>;
};

type DbProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_featured: boolean;
  image: string;
  images?: string[];
};

type DbCategory = {
  id: string;
  name: string;
  slug: string;
  product_count: number;
  show_on_homepage: boolean;
};

type DbBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  button_label: string | null;
  button_href: string | null;
  media_path?: string;
  is_active: boolean;
  sort_order: number;
};

const INITIAL_HOMEPAGE_SECTIONS: HomepageSection[] = [
  {
    id: "sec-announcement",
    key: "announcement_bar",
    title: "Top Announcement Bar",
    category: "Header & Promo",
    description: "Crimson banner at the top of every storefront page highlighting nationwide delivery and warranty.",
    isEnabled: true,
    sortOrder: 1,
    content: {
      text: "Free Doorstep Delivery Across India · 5-Year Domestic Motor Warranty",
      link: "/products",
    },
  },
  {
    id: "sec-hero",
    key: "hero_carousel",
    title: "Hero Studio & Promotional Carousel",
    category: "Header & Promo",
    description: "Primary visual showcase with customizable appliance studio (editorial typography, individual glass containers) and moving promotional banners.",
    isEnabled: true,
    sortOrder: 2,
    content: {
      autoplaySeconds: 5,
      note: "Promotional banner slides are managed in the Hero Banners manager.",
    },
  },
  {
    id: "sec-trust",
    key: "trust_strip",
    title: "Trust & Assurance Strip",
    category: "Story & Trust",
    description: "Multi-item guarantee bar highlighting craftsmanship, motor durability, and genuine parts support.",
    isEnabled: true,
    sortOrder: 3,
    content: {
      items: [
        { id: "t-1", title: "5-Year Motor Warranty", desc: "100% heavy-duty copper-wound motor", icon: "ShieldCheck", isEnabled: true },
        { id: "t-2", title: "Free Nationwide Shipping", desc: "Safely delivered to your doorstep", icon: "Truck", isEnabled: true },
        { id: "t-3", title: "Zero Adulteration", desc: "Fresh, wholesome ghar ka atta daily", icon: "Sparkles", isEnabled: true },
        { id: "t-4", title: "Doorstep Service", desc: "Pan-India support and genuine spares", icon: "Wrench", isEnabled: true },
      ],
    },
  },
  {
    id: "sec-categories",
    key: "category_showcase",
    title: "Shop by Category",
    category: "Catalogue",
    description: "Category showcase with live product counters directly below the promotional header.",
    isEnabled: true,
    sortOrder: 4,
    content: {
      headline: "Our Categories",
      subtitle: "Choose the perfect machine for your family size and domestic grinding requirements.",
      hidden_category_ids: [],
    },
  },
  {
    id: "sec-products",
    key: "featured_products",
    title: "Best Sellers & Products Showcase",
    category: "Catalogue",
    description: "Editorial product collection featuring dynamic hover image angles, pricing, discounts, and real cart additions.",
    isEnabled: true,
    sortOrder: 5,
    content: {
      title: "Best Sellers",
      headline: "Premium Quality for a Healthier Life",
      subtitle: "Experience the perfect blend of tradition and technology. Daily cold-stone grinding ensures fresh atta with all natural bran, germ and nutrients intact.",
      ctaText: "Explore Products",
      ctaLink: "/products",
      featured_product_ids: [],
    },
  },
  {
    id: "sec-standard-features",
    key: "standard_features",
    title: "Standard Features",
    category: "Catalogue",
    description: "Centred Aatamaker machine showcase with 6 editable surrounding engineering features, subtle connector styling, and floating product animation.",
    isEnabled: true,
    sortOrder: 6,
    content: {
      badge: "Engineered Excellence",
      headline: "Standard Features",
      subtitle: "Thoughtful engineering in every detail. Built with food-grade materials and family-safe automation.",
      productId: "",
      customImageUrl: "",
      imageAlt: "CALVIN Aatamaker Standard Features",
      items: [
        { id: "sf-1", title: "Powerful Motor", desc: "High Performance Grinding", icon: "Zap", isEnabled: true },
        { id: "sf-2", title: "Overload Protection", desc: "Motor Safety System", icon: "ShieldCheck", isEnabled: true },
        { id: "sf-3", title: "SS Hopper", desc: "Food Grade Stainless Steel", icon: "Sparkles", isEnabled: true },
        { id: "sf-4", title: "LED Light", desc: "Bright Grinding Chamber", icon: "Lightbulb", isEnabled: true },
        { id: "sf-5", title: "Child Lock", desc: "Safe For Family", icon: "Lock", isEnabled: true },
        { id: "sf-6", title: "Cleaning Brush", desc: "Easy Maintenance", icon: "Brush", isEnabled: true },
      ],
    },
  },
  {
    id: "sec-explore-models",
    key: "explore_models",
    title: "Explore Our Models",
    category: "Catalogue",
    description: "Horizontal product showcase across Regular, Vacuum, and AI Automated Flour Mills with custom ordering.",
    isEnabled: true,
    sortOrder: 6.5,
    content: {
      heading: "EXPLORE OUR MODELS",
      description: "Discover the perfect flour mill for your home.",
      enabledCategorySlugs: ["regular-flour-mill", "vaccume-flour-mill", "ai-automated-flour-mill"],
      categoryOrder: ["regular-flour-mill", "vaccume-flour-mill", "ai-automated-flour-mill"],
      excludedProductIds: [],
      productOrder: [],
    },
  },
  {
    id: "sec-brand-intro",
    key: "brand_intro",
    title: "Brand Introduction & Heritage",
    category: "Story & Trust",
    description: "Heritage narrative, German emery stones, manufacturing story, performance stats, and full-story CTA.",
    isEnabled: true,
    sortOrder: 6,
    content: {
      eyebrow: "Heritage & Craftsmanship",
      headline: "Precision German Engineering Meets Traditional Stone-Ground Purity",
      story1: "Manufactured in Gujarat, CALVIN AATAMAKER was born from a singular mission: to bring authentic, unadulterated whole-grain nutrition back to modern Indian households.",
      story2: "Unlike commercial roller flours that endure temperatures exceeding 90°C and strip vital germ oils, our precision-balanced natural emery stones preserve 100% natural bran, dietary fiber, and authentic golden aroma from grain hopper to your flour container.",
      image_url: "/images/hero-lifestyle-kitchen.jpeg",
      image_alt: "CALVIN Aatamaker in Indian Kitchen",
      stats: [
        { id: "st-1", number: "100%", label: "Copper Motor", isEnabled: true },
        { id: "st-2", number: "Zero", label: "Flour Heating", isEnabled: true },
        { id: "st-3", number: "15+ Yrs", label: "Chassis Life", isEnabled: true },
      ],
      cta_text: "Read Our Full Story",
      cta_link: "/pages/about",
    },
  },
  {
    id: "sec-why",
    key: "why_calvin",
    title: "Why CALVIN (Feature Pillars)",
    category: "Story & Trust",
    description: "Core technical pillars explaining stone milling purity, food-grade chamber, and automated grain sensors.",
    isEnabled: true,
    sortOrder: 7,
    content: {
      headline: "Why Choose Calvin Aatamaker?",
      subtitle: "Packaged flours often lose essential germ and bran oils during industrial high-heat grinding. Calvin preserves the complete grain nutrition.",
      items: [
        { id: "w-1", title: "Cold Grinding Technology", desc: "Keeps flour cool to preserve sensitive vitamins and enzymes.", icon: "ShieldCheck", isEnabled: true },
        { id: "w-2", title: "100% Food-Grade Chamber", desc: "Corrosion-resistant stainless steel with hygienic seals.", icon: "Cpu", isEnabled: true },
        { id: "w-3", title: "Micro-Adjustment Fineness", desc: "Dial from coarse multigrain daliya to super-fine maida.", icon: "Wrench", isEnabled: true },
        { id: "w-4", title: "Child Safety Interlock", desc: "Instant auto-cutoff sensors protect children and pets.", icon: "Home", isEnabled: true },
      ],
    },
  },
  {
    id: "sec-how",
    key: "how_it_works",
    title: "How It Works (Step-by-Step)",
    category: "Story & Trust",
    description: "Visual process operating guide demonstrating how quick and simple domestic grain grinding is.",
    isEnabled: true,
    sortOrder: 8,
    content: {
      headline: "Fresh Atta in 3 Easy Steps",
      subtitle: "Grind wheat, bajra, jowar, rice, dal, and spices in under 5 minutes.",
      steps: [
        { id: "s-1", step: "1", title: "Pour Grain", desc: "Fill hopper with your preferred grain or pulse.", isEnabled: true },
        { id: "s-2", step: "2", title: "Choose Fineness", desc: "Select from 6 included stainless-steel sieves.", isEnabled: true },
        { id: "s-3", step: "3", title: "Press Start", desc: "Collect stone-ground unadulterated flour in minutes.", isEnabled: true },
      ],
    },
  },
  {
    id: "sec-key-benefits",
    key: "key_benefits",
    title: "Key Benefits & Fresh Roti Showcase",
    category: "Story & Trust",
    description: "Showcases puffed warm whole-wheat rotis with a health checklist and crimson 'Good Food Good Mood' badge.",
    isEnabled: true,
    sortOrder: 9,
    content: {
      heading: "Key Benefits",
      subtitle: "Discover the everyday benefits of grinding fresh whole grains at home.",
      image_url: "/images/fresh-roti-stack.jpeg",
      image_alt: "Fresh Stone-Ground Rotis",
      benefits: [
        { id: "b-1", title: "Fresh Atta for Every Meal", desc: "Freshly milled flour retains the natural whole wheat germ and dietary bran for softer rotis and authentic taste.", isEnabled: true },
        { id: "b-2", title: "Convenient & Automatic", desc: "Automatic domestic milling designed for home use. Simply load the grains and collect fresh flour in minutes.", isEnabled: true },
        { id: "b-3", title: "100% Wholesome Grains", desc: "Complete transparency and control over the grains and pulses you choose to feed your family.", isEnabled: true },
      ],
      banner_title: "Good Food",
      banner_subtitle: "Good Mood",
      banner_tagline: "Fresh Stone-Ground Atta",
    },
  },
  {
    id: "sec-finder",
    key: "product_finder",
    title: "Smart Product Selector",
    category: "Catalogue",
    description: "Interactive decision tool helping customers find their ideal machine by household size and preference.",
    isEnabled: true,
    sortOrder: 10,
    content: {
      badgeText: "Smart Product Selector",
      headline: "Find Your Ideal Aatamaker",
      subtitle: "Answer two quick questions to find the perfect machine for your household flour requirements.",
      recommendation_summary: "Engineered with stone-grinding technology, vacuum auto-cleaning, and modular dimensions.",
      recommended_product_id: "",
      q1_label: "1. Select your family size / daily flour requirement",
      q1_choices: [
        { id: "small", label: "2 - 4 Members", sub: "1–2 kg / day", product_id: "", isEnabled: true },
        { id: "medium", label: "4 - 8 Members", sub: "3–5 kg / day", product_id: "", isEnabled: true },
        { id: "large", label: "Joint Family", sub: "6+ kg / day", product_id: "", isEnabled: true },
      ],
      q2_label: "2. Kitchen Priority & Placement",
      q2_choices: [
        { id: "compact", label: "Slim Profile", sub: "Modular fit", product_id: "", isEnabled: true },
        { id: "custom", label: "Bespoke Art", sub: "Custom front", product_id: "", isEnabled: true },
        { id: "performance", label: "High Speed", sub: "Multi-grain", product_id: "", isEnabled: true },
      ],
    },
  },
  {
    id: "sec-faq",
    key: "faq",
    title: "Frequently Asked Questions",
    category: "Assistance",
    description: "Accordion answering questions on grain types, power consumption, warranty, and stone longevity.",
    isEnabled: true,
    sortOrder: 11,
    content: {
      headline: "Frequently Asked Questions",
      subtitle: "Everything you need to know about Calvin domestic flour mills.",
      items: [
        {
          id: "faq-1",
          q: "Can I grind grains other than wheat?",
          a: "Yes! Calvin chakkis grind Wheat, Bajra, Jowar, Maize, Rice, Chana Dal, Besan, and dry spices using dedicated sieves.",
          isEnabled: true,
        },
        {
          id: "faq-2",
          q: "How much electricity does a 1 HP mill consume?",
          a: "Approximately 0.75 units of electricity per hour of operation, costing less than ₹6 for grinding 10 kg of wheat.",
          isEnabled: true,
        },
        {
          id: "faq-3",
          q: "Is any regular stone sharpening or maintenance required?",
          a: "No stone dressing is required. Our emery stones are precision-balanced for thousands of kilograms of lifelong grinding.",
          isEnabled: true,
        },
        {
          id: "faq-4",
          q: "What is the warranty coverage?",
          a: "Every machine comes with an official 5-year manufacturer warranty on the motor and 1-year comprehensive on components.",
          isEnabled: true,
        },
      ],
    },
  },
  {
    id: "sec-newsletter",
    key: "newsletter",
    title: "Enquiry & Assistance Banner",
    category: "Assistance",
    description: "Bottom assistance banner offering product enquiry emails, customer care links, and specialist guidance.",
    isEnabled: true,
    sortOrder: 12,
    content: {
      eyebrow: "Here to help",
      headline: "Finding the right Aatamaker starts here.",
      subtitle: "Have questions about our products? Explore the collection to review the available models, product details and specifications.",
      supportEmail: "care@calvinaatamaker.com",
      primaryButtonLabel: "Contact Us",
      primaryButtonHref: "/pages/contact",
      secondaryButtonLabel: "Explore Products",
      secondaryButtonHref: "/products",
      panelHeading: "Need Personalized Guidance?",
      panelDescription: "Our team helps you choose the perfect machine capacity for your family.",
      panelLinkText: "Speak with a Specialist →",
      panelLinkHref: "/pages/contact",
    },
  },
  {
    id: "sec-support",
    key: "customer_support",
    title: "Customer Support & Channels",
    category: "Footer & Channels",
    description: "Contact phone, customer care email, factory address, and operating hours across header and footer.",
    isEnabled: true,
    sortOrder: 13,
    content: {
      contactEmail: "care@calvinaatamaker.com",
      contactPhone: "+91 98765 43210",
      supportHours: "Mon – Sat: 9 AM – 7 PM",
      address: "Plot 42, GIDC Engineering Zone, Ahmedabad, Gujarat 382445, India",
      whatsappLink: "https://wa.me/919876543210",
    },
  },
  {
    id: "sec-footer",
    key: "site_footer",
    title: "Storefront Footer & Social Links",
    category: "Footer & Channels",
    description: "Brand description, copyright, and verified social media channels in the dark charcoal footer.",
    isEnabled: true,
    sortOrder: 14,
    content: {
      tagline: "Healthy Home. Happy Family.",
      description: "Fresh stone-ground flour at your convenience. Pure, unadulterated, and nutritious for Indian households.",
      facebookUrl: "https://facebook.com/calvinaatamaker",
      instagramUrl: "https://instagram.com/calvinaatamaker",
      youtubeUrl: "https://youtube.com/@calvinaatamaker",
      twitterUrl: "https://twitter.com/calvinaatamaker",
    },
  },
  {
    id: "sec-reviews",
    key: "reviews",
    title: "Customer Reviews (Awaiting Verified Data)",
    category: "Story & Trust",
    description: "Disabled by default. Unverified/sample testimonials have been removed until real customer reviews are submitted.",
    isEnabled: false,
    sortOrder: 15,
    content: {
      statusNote: "Hidden until verified customer feedback records are connected.",
    },
  },
  {
    id: "sec-emi",
    key: "emi_showcase",
    title: "No Cost EMI Partners (Awaiting Merchant Gateway)",
    category: "Catalogue",
    description: "Disabled by default. Bank partner logos remain hidden until merchant EMI agreements are verified.",
    isEnabled: false,
    sortOrder: 16,
    content: {
      statusNote: "Hidden until payment aggregator EMI integration is verified.",
    },
  },
];


function getSectionAnchor(key: SectionType): string {
  switch (key) {
    case "announcement_bar":
    case "hero_carousel":
      return "top";
    case "trust_strip":
      return "trust-strip";
    case "category_showcase":
      return "homepage-category-showcase";
    case "featured_products":
      return "shop";
    case "standard_features":
      return "standard-features";
    case "explore_models":
      return "explore-our-models";
    case "brand_intro":
      return "brand-intro";
    case "why_calvin":
      return "why-calvin";
    case "how_it_works":
      return "how-it-works";
    case "key_benefits":
      return "key-benefits";
    case "product_finder":
      return "product-finder";
    case "faq":
      return "faq";
    case "newsletter":
    case "customer_support":
      return "help";
    case "site_footer":
      return "site-footer";
    default:
      return "top";
  }
}

function getSectionPreviewSummary(sec: HomepageSection): string {
  const c = sec.content || {};
  switch (sec.key) {
    case "announcement_bar":
      return typeof c.text === "string" ? `Text: "${c.text}"` : "Nationwide delivery & warranty notice";
    case "hero_carousel":
      if (c.mode === "carousel") {
        return `Mode: Banners Carousel · Autoplay: ${Number(c.autoplaySeconds) || 5}s`;
      }
      return `Mode: Hero Studio · Layout: ${String(c.layout || "text-left-image-right")} · Height: ${String(c.height || "default")}`;
    case "trust_strip": {
      const items = Array.isArray(c.items) ? c.items : [];
      return `${items.length || 4} Assurance badges configured`;
    }
    case "category_showcase":
      return typeof c.headline === "string" ? `Headline: "${c.headline}"` : "Our Categories Showcase";
    case "featured_products":
      return typeof c.headline === "string" ? `Collection: "${c.headline}"` : "Best Sellers & Featured Machines";
    case "standard_features": {
      const items = Array.isArray(c.items) ? c.items : [];
      return `Central machine showcase with ${items.length || 6} surrounding features`;
    }
    case "brand_intro": {
      const stats = Array.isArray(c.stats) ? c.stats : [];
      return typeof c.headline === "string" ? `Story: "${c.headline}" (${stats.length || 3} metric stats)` : "Heritage & German Craftsmanship Story";
    }
    case "why_calvin": {
      const items = Array.isArray(c.items) ? c.items : [];
      return typeof c.headline === "string" ? `Heading: "${c.headline}" (${items.length || 4} Feature Pillars)` : "4 Feature Pillars";
    }
    case "how_it_works": {
      const steps = Array.isArray(c.steps) ? c.steps : [];
      return typeof c.headline === "string" ? `Heading: "${c.headline}" (${steps.length || 3} Process Steps)` : "Process Steps Visual";
    }
    case "key_benefits": {
      const benefits = Array.isArray(c.benefits) ? c.benefits : [];
      return typeof c.heading === "string" ? `Heading: "${c.heading}" (${benefits.length || 3} points)` : "Key Health & Freshness Benefits";
    }
    case "product_finder": {
      const q1Choices = Array.isArray(c.q1_choices) ? c.q1_choices : [];
      const q2Choices = Array.isArray(c.q2_choices) ? c.q2_choices : [];
      return `${q1Choices.length || 3} Family choices · ${q2Choices.length || 3} Priority choices mapped`;
    }
    case "faq": {
      const itemsCount = Array.isArray(c.items) ? c.items.length : 4;
      return `${itemsCount} Questions & Answers configured`;
    }
    case "newsletter":
      return typeof c.headline === "string" ? `Headline: "${c.headline}"` : "Enquiry & Assistance Banner";
    case "customer_support":
      return `Email: ${c.contactEmail || 'care@calvinaatamaker.com'} · Phone: ${c.contactPhone || '+91 98765 43210'}`;
    case "site_footer":
      return `Tagline: "${c.tagline || 'Healthy Home. Happy Family.'}"`;
    case "reviews":
      return "Hidden until verified customer feedback records are connected";
    case "emi_showcase":
      return "Hidden until payment aggregator EMI integration is verified";
    default:
      return sec.description;
  }
}

export default function AdminHomepageCMSPage() {
  const [sections, setSections] = useState<HomepageSection[]>(INITIAL_HOMEPAGE_SECTIONS);
  const [initialServerSections, setInitialServerSections] = useState<HomepageSection[]>(INITIAL_HOMEPAGE_SECTIONS);
  const [dbProducts, setDbProducts] = useState<DbProduct[]>([]);
  const [dbCategories, setDbCategories] = useState<DbCategory[]>([]);
  const [dbBanners, setDbBanners] = useState<DbBanner[]>([]);
  const [editingSection, setEditingSection] = useState<HomepageSection | null>(null);
  const [editingContent, setEditingContent] = useState<Record<string, unknown>>({});
  const [productSearch, setProductSearch] = useState("");
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info" } | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | SectionCategory>("All");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "visible" | "hidden">("all");

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sections.filter((s) => {
      if (categoryFilter !== "All" && s.category !== categoryFilter) return false;
      if (visibilityFilter === "visible" && !s.isEnabled) return false;
      if (visibilityFilter === "hidden" && s.isEnabled) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sections, searchQuery, categoryFilter, visibilityFilter]);
  const [loading, setLoading] = useState(true);

  // Load live data from Supabase
  async function loadAllCMSData() {
    setLoading(true);
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jxveftfkpmzevjimxzce.supabase.co";

      // 1. Fetch categories
      const { data: catData } = await supabase
        .from("categories")
        .select("id, name, slug, sort_order, is_active")
        .order("sort_order", { ascending: true });

      // 2. Fetch products
      const { data: prodData } = await supabase
        .from("products")
        .select(`
          id, name, slug, price, compare_at_price, stock_quantity, is_featured, category_id,
          product_images (storage_path, is_primary, sort_order)
        `)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      const mappedProducts: DbProduct[] = ((prodData || []) as unknown as RawProductData[]).map((p) => {
        const sortedImgs = [...(p.product_images || [])].sort((a) => (a.is_primary ? -1 : 1));
        const resolvedImages = sortedImgs
          .map((img) => img.storage_path)
          .filter((path): path is string => Boolean(path))
          .map((path) =>
            path.startsWith("http")
              ? path
              : `${supabaseUrl}/storage/v1/object/public/product-media/${path.replace(/^product-media\//, "")}`
          );
        const imgUrl = resolvedImages[0] || "/images/compact-atta-chakki.jpeg";
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: Number(p.price) || 0,
          compare_at_price: p.compare_at_price ? Number(p.compare_at_price) : null,
          stock_quantity: Number(p.stock_quantity) || 0,
          is_featured: Boolean(p.is_featured),
          image: imgUrl,
          images: resolvedImages,
        };
      });

      // 3. Count products per category
      const catMap = new Map<string, number>();
      ((prodData || []) as unknown as RawProductData[]).forEach((p) => {
        if (p.category_id) {
          catMap.set(p.category_id, (catMap.get(p.category_id) || 0) + 1);
        }
      });

      const mappedCategories: DbCategory[] = ((catData || []) as unknown as RawCategoryData[]).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        product_count: catMap.get(c.id) || 0,
        show_on_homepage: true,
      }));

      // 4. Fetch banners
      const { data: bannerData } = await supabase
        .from("banners")
        .select("id, title, subtitle, button_label, button_href, is_active, sort_order")
        .order("sort_order", { ascending: true });

      // 5. Fetch General Store Settings
      const { data: generalData } = await supabase
        .from("store_settings")
        .select("value, setting_value")
        .eq("setting_key", "general_store_settings")
        .maybeSingle();

      const general = (generalData?.value || generalData?.setting_value || {}) as Record<string, unknown>;

      // 6. Fetch CMS sections config
      const { data: cmsSetting } = await supabase
        .from("store_settings")
        .select("value, setting_value")
        .eq("setting_key", "homepage_sections_config")
        .maybeSingle();

      setDbProducts(mappedProducts);
      setDbCategories(mappedCategories);
      setDbBanners(bannerData || []);

      let mergedSections = [...INITIAL_HOMEPAGE_SECTIONS];

      // Synchronize general settings into announcement_bar and customer_support
      mergedSections = mergedSections.map((s) => {
        if (s.key === "announcement_bar" && general.announcementText) {
          return {
            ...s,
            isEnabled: general.announcementEnabled !== false,
            content: {
              ...s.content,
              text: strVal(general.announcementText, strVal(s.content.text)),
              link: strVal(general.announcementLink, strVal(s.content.link)),
            },
          };
        }
        if (s.key === "customer_support") {
          return {
            ...s,
            content: {
              ...s.content,
              contactEmail: strVal(general.contactEmail, strVal(s.content.contactEmail)),
              contactPhone: strVal(general.contactPhone, strVal(s.content.contactPhone)),
              supportHours: strVal(general.supportHours, strVal(s.content.supportHours)),
              address: strVal(general.address, strVal(s.content.address)),
              whatsappLink: strVal(general.whatsappLink, strVal(s.content.whatsappLink)),
            },
          };
        }
        return s;
      });

      // Overlay saved sections from store_settings if exists
      const savedVal = cmsSetting?.value || cmsSetting?.setting_value;
      if (Array.isArray(savedVal) && savedVal.length > 0) {
        const savedMap = new Map<string, RawSavedSection>();
        (savedVal as RawSavedSection[]).forEach((sec) => savedMap.set(sec.key, sec));

        mergedSections = mergedSections.map((base) => {
          const saved = savedMap.get(base.key);
          if (!saved) return base;
          return {
            ...base,
            isEnabled: saved.isEnabled !== false && saved.is_enabled !== false,
            sortOrder: typeof saved.sortOrder === "number" ? saved.sortOrder : base.sortOrder,
            content: {
              ...base.content,
              ...(typeof saved.content === "object" && saved.content !== null ? saved.content : {}),
            },
          };
        });

        // Sort by configured order
        mergedSections.sort((a, b) => a.sortOrder - b.sortOrder);
      }

      setSections(mergedSections);
      setInitialServerSections(JSON.parse(JSON.stringify(mergedSections)));
      setHasUnsavedChanges(false);
    } catch (err: unknown) {
      console.error("Error loading CMS data:", err);
      setToast({
        message: "Failed to load live CMS data from Supabase. Default configuration loaded.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllCMSData();
  }, []);

  // Section visibility toggle
  function handleToggleSection(key: SectionType) {
    setSections((prev) =>
      prev.map((sec) => (sec.key === key ? { ...sec, isEnabled: !sec.isEnabled } : sec))
    );
    setHasUnsavedChanges(true);
  }

  // Section order movement
  function handleMoveSection(index: number, direction: "up" | "down") {
    if (
      (direction === "up" && index === 0) ||
      (direction === "down" && index === sections.length - 1)
    ) {
      return;
    }

    const nextSections = [...sections];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const temp = nextSections[index];
    nextSections[index] = nextSections[targetIndex];
    nextSections[targetIndex] = temp;

    const reordered = nextSections.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
    setSections(reordered);
    setHasUnsavedChanges(true);
  }

  // Open editor for a specific section (with seamless dynamic structure migrations)
  function handleOpenEdit(sec: HomepageSection) {
    const copy = JSON.parse(JSON.stringify(sec.content || {})) as Record<string, unknown>;

    // 0. Hero Studio migration & defaults
    if (sec.key === "hero_carousel") {
      if (!copy.mode) copy.mode = "studio";
      if (!copy.layout) copy.layout = "text-left-image-right";
      if (!copy.height) copy.height = "default";
      if (!copy.maxWidth) copy.maxWidth = "standard";
      if (!copy.verticalAlign) copy.verticalAlign = "center";

      if (!copy.badge || typeof copy.badge !== "object") {
        copy.badge = {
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
        };
      }

      if (!copy.brandLockup || typeof copy.brandLockup !== "object") {
        copy.brandLockup = {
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
        };
      }

      if (!copy.headline || typeof copy.headline !== "object") {
        copy.headline = {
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
        };
      }

      if (!copy.subtitle || typeof copy.subtitle !== "object") {
        copy.subtitle = {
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
        };
      }

      if (!copy.ctaGroup || typeof copy.ctaGroup !== "object") {
        copy.ctaGroup = {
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
        };
      }

      if (!copy.image || typeof copy.image !== "object") {
        copy.image = {
          desktopUrl: "",
          mobileUrl: "",
          altText: "CALVIN Domestic Flour Mill in modern Indian kitchen",
          focalPoint: "center",
          displayMode: "contain",
          floatingAnimation: true,
          pedestalGlow: true,
          backgroundColor: "#f8f5ee",
          selectedProductId: "",
        };
      }

      if (typeof copy.autoplaySeconds !== "number") {
        copy.autoplaySeconds = 5;
      }
    }

    // 1. Trust Strip migration
    if (sec.key === "trust_strip") {
      if (!Array.isArray(copy.items) || copy.items.length === 0) {
        copy.items = [
          { id: "t-1", title: copy.badge1 || "5-Year Motor Warranty", desc: copy.badge1_desc || "100% heavy-duty copper-wound motor", icon: "ShieldCheck", isEnabled: true },
          { id: "t-2", title: copy.badge2 || "Free Nationwide Shipping", desc: copy.badge2_desc || "Safely delivered to your doorstep", icon: "Truck", isEnabled: true },
          { id: "t-3", title: copy.badge3 || "Zero Adulteration", desc: copy.badge3_desc || "Fresh, wholesome ghar ka atta daily", icon: "Sparkles", isEnabled: true },
          { id: "t-4", title: copy.badge4 || "Doorstep Service", desc: copy.badge4_desc || "Pan-India support and genuine spares", icon: "Wrench", isEnabled: true },
        ];
      }
    }

    // 2. Why Calvin migration
    if (sec.key === "why_calvin") {
      if (!Array.isArray(copy.items) || copy.items.length === 0) {
        copy.items = [
          { id: "w-1", title: copy.pillar1_title || "Cold Grinding Technology", desc: copy.pillar1_desc || "Keeps flour cool to preserve sensitive vitamins and enzymes.", icon: "ShieldCheck", isEnabled: true },
          { id: "w-2", title: copy.pillar2_title || "100% Food-Grade Chamber", desc: copy.pillar2_desc || "Corrosion-resistant stainless steel with hygienic seals.", icon: "Cpu", isEnabled: true },
          { id: "w-3", title: copy.pillar3_title || "Micro-Adjustment Fineness", desc: copy.pillar3_desc || "Dial from coarse multigrain daliya to super-fine maida.", icon: "Wrench", isEnabled: true },
          { id: "w-4", title: copy.pillar4_title || "Child Safety Interlock", desc: copy.pillar4_desc || "Instant auto-cutoff sensors protect children and pets.", icon: "Home", isEnabled: true },
        ];
      }
    }

    // 3. How It Works migration
    if (sec.key === "how_it_works") {
      if (!Array.isArray(copy.steps) || copy.steps.length === 0) {
        copy.steps = [
          { id: "s-1", step: "1", title: "Pour Grain", desc: "Fill hopper with your preferred grain or pulse.", isEnabled: true },
          { id: "s-2", step: "2", title: "Choose Fineness", desc: "Select from 6 included stainless-steel sieves.", isEnabled: true },
          { id: "s-3", step: "3", title: "Press Start", desc: "Collect stone-ground unadulterated flour in minutes.", isEnabled: true },
        ];
      }
    }

    // 4. Key Benefits migration
    if (sec.key === "key_benefits") {
      if (!Array.isArray(copy.benefits) || copy.benefits.length === 0) {
        copy.benefits = [
          { id: "b-1", title: "Fresh Atta for Every Meal", desc: "Freshly milled flour retains the natural whole wheat germ and dietary bran for softer rotis and authentic taste.", isEnabled: true },
          { id: "b-2", title: "Convenient & Automatic", desc: "Automatic domestic milling designed for home use. Simply load the grains and collect fresh flour in minutes.", isEnabled: true },
          { id: "b-3", title: "100% Wholesome Grains", desc: "Complete transparency and control over the grains and pulses you choose to feed your family.", isEnabled: true },
        ];
      }
    }

    // 5. Brand Intro stats migration
    if (sec.key === "brand_intro") {
      if (!Array.isArray(copy.stats) || copy.stats.length === 0) {
        copy.stats = [
          { id: "st-1", number: copy.stat1_number || "100%", label: copy.stat1_label || "Copper Motor", isEnabled: true },
          { id: "st-2", number: copy.stat2_number || "Zero", label: copy.stat2_label || "Flour Heating", isEnabled: true },
          { id: "st-3", number: copy.stat3_number || "15+ Yrs", label: copy.stat3_label || "Chassis Life", isEnabled: true },
        ];
      }
    }

    // 6. Product Finder choices migration
    if (sec.key === "product_finder") {
      if (!Array.isArray(copy.q1_choices) || copy.q1_choices.length === 0) {
        copy.q1_choices = [
          { id: "small", label: copy.q1_c1_label || "2 - 4 Members", sub: copy.q1_c1_sub || "1–2 kg / day", product_id: copy.product_mapping_small || "", isEnabled: true },
          { id: "medium", label: copy.q1_c2_label || "4 - 8 Members", sub: copy.q1_c2_sub || "3–5 kg / day", product_id: copy.product_mapping_medium || "", isEnabled: true },
          { id: "large", label: copy.q1_c3_label || "Joint Family", sub: copy.q1_c3_sub || "6+ kg / day", product_id: copy.product_mapping_large || "", isEnabled: true },
        ];
      }
      if (!Array.isArray(copy.q2_choices) || copy.q2_choices.length === 0) {
        copy.q2_choices = [
          { id: "compact", label: copy.q2_c1_label || "Slim Profile", sub: copy.q2_c1_sub || "Modular fit", product_id: copy.product_mapping_compact || "", isEnabled: true },
          { id: "custom", label: copy.q2_c2_label || "Bespoke Art", sub: copy.q2_c2_sub || "Custom front", product_id: copy.product_mapping_custom || "", isEnabled: true },
          { id: "performance", label: copy.q2_c3_label || "High Speed", sub: copy.q2_c3_sub || "Multi-grain", product_id: copy.product_mapping_performance || "", isEnabled: true },
        ];
      }
    }

    // 7. FAQ migration
    if (sec.key === "faq") {
      if (Array.isArray(copy.items)) {
        copy.items = (copy.items as Array<Record<string, unknown>>).map((it, idx) => ({
          id: it.id || `faq-${idx + 1}`,
          q: it.q || "",
          a: it.a || "",
          isEnabled: it.isEnabled !== false,
        }));
      }
    }

    setEditingSection(sec);
    setEditingContent(copy);
  }

  // Save changes from dialog into state
  function handleSaveSectionContent() {
    if (!editingSection) return;

    setSections((prev) =>
      prev.map((sec) =>
        sec.key === editingSection.key ? { ...sec, content: editingContent } : sec
      )
    );
    setEditingSection(null);
    setHasUnsavedChanges(true);
    setToast({
      message: `Updated configuration for "${editingSection.title}". Click "Publish All to Storefront" to push live.`,
      variant: "info",
    });
  }

  // Discard local changes and reload from server
  function handleDiscardChanges() {
    setSections(JSON.parse(JSON.stringify(initialServerSections)));
    setHasUnsavedChanges(false);
    setToast({
      message: "Unsaved modifications discarded. Reloaded saved content from Supabase.",
      variant: "info",
    });
  }

  // Publish all changes to Supabase (with centralized consistency)
  async function handlePublishAll() {
    if (saving) return;
    setConfirmPublishOpen(false);
    setSaving(true);
    try {
      // 1. Store complete config in store_settings (homepage_sections_config)
      const { error: settingsError } = await supabase.from("store_settings").upsert({
        setting_key: "homepage_sections_config",
        category: "catalogue",
        description: "Comprehensive storefront section ordering and structured content",
        value: sections,
        setting_value: sections,
        is_public: true,
        updated_at: new Date().toISOString(),
      });

      if (settingsError) {
        throw new Error(`Failed to save homepage settings: ${settingsError.message}`);
      }

      const syncErrors: string[] = [];

      // 2. Sync individual rows in homepage_sections table for direct DB queries
      for (const sec of sections) {
        try {
          const { error: secErr } = await supabase.from("homepage_sections").upsert(
            {
              section_key: sec.key,
              title: sec.title,
              description: sec.description,
              is_enabled: sec.isEnabled,
              sort_order: sec.sortOrder,
              content: sec.content,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "section_key" }
          );
          if (secErr) {
            syncErrors.push(`Section row "${sec.title}": ${secErr.message}`);
          }
        } catch (err: unknown) {
          syncErrors.push(`Section row "${sec.title}": ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      // 3. Centralised synchronization: announcement, customer support, and footer tagline into general_store_settings
      const announcementSec = sections.find((s) => s.key === "announcement_bar");
      const supportSec = sections.find((s) => s.key === "customer_support");
      const footerSec = sections.find((s) => s.key === "site_footer");

      if (announcementSec || supportSec || footerSec) {
        try {
          const { data: currGeneral } = await supabase
            .from("store_settings")
            .select("value, setting_value")
            .eq("setting_key", "general_store_settings")
            .maybeSingle();

          const existing = (currGeneral?.value || currGeneral?.setting_value || {}) as Record<string, unknown>;

          const updatedGeneral = {
            ...existing,
            ...(announcementSec
              ? {
                announcementEnabled: announcementSec.isEnabled,
                announcementText: announcementSec.content.text || existing.announcementText,
                announcementLink: announcementSec.content.link || existing.announcementLink,
              }
              : {}),
            ...(supportSec
              ? {
                contactEmail: supportSec.content.contactEmail || existing.contactEmail,
                contactPhone: supportSec.content.contactPhone || existing.contactPhone,
                supportHours: supportSec.content.supportHours || existing.supportHours,
                address: supportSec.content.address || existing.address,
                whatsappLink: supportSec.content.whatsappLink || existing.whatsappLink,
              }
              : {}),
            ...(footerSec
              ? {
                tagline: footerSec.content.tagline || existing.tagline,
              }
              : {}),
          };

          const { error: genError } = await supabase.from("store_settings").upsert({
            setting_key: "general_store_settings",
            category: "general",
            description: "Core business contact channels, address, and announcement bar",
            value: updatedGeneral,
            setting_value: updatedGeneral,
            is_public: true,
            updated_at: new Date().toISOString(),
          });

          if (genError) {
            syncErrors.push(`General settings: ${genError.message}`);
          } else {
            // Sync localStorage for immediate client hydration
            localStorage.setItem("calvin-store-settings", JSON.stringify(updatedGeneral));
            window.dispatchEvent(new Event("calvin-settings-updated"));
          }
        } catch (err: unknown) {
          syncErrors.push(`General settings: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      // 4. Centralised synchronization: social links into store_navigation_menus
      if (footerSec && footerSec.content) {
        try {
          const { data: currNav } = await supabase
            .from("store_settings")
            .select("value, setting_value")
            .eq("setting_key", "store_navigation_menus")
            .maybeSingle();

          const existingNav = (currNav?.value || currNav?.setting_value || {}) as Record<string, unknown>;
          const updatedSocials = {
            ...((existingNav.socialLinks as Record<string, string>) || {}),
            facebook: strVal(footerSec.content.facebookUrl, "https://facebook.com/calvinaatamaker"),
            instagram: strVal(footerSec.content.instagramUrl, "https://instagram.com/calvinaatamaker"),
            youtube: strVal(footerSec.content.youtubeUrl, "https://youtube.com/@calvinaatamaker"),
            whatsapp: strVal(supportSec?.content.whatsappLink, "https://wa.me/919876543210"),
          };

          const updatedNav = {
            ...existingNav,
            socialLinks: updatedSocials,
          };

          const { error: navError } = await supabase.from("store_settings").upsert({
            setting_key: "store_navigation_menus",
            category: "navigation",
            description: "Navigation menus and official social links",
            value: updatedNav,
            setting_value: updatedNav,
            is_public: true,
            updated_at: new Date().toISOString(),
          });

          if (navError) {
            syncErrors.push(`Navigation menus: ${navError.message}`);
          } else {
            localStorage.setItem("calvin-nav-menus", JSON.stringify(updatedNav));
            window.dispatchEvent(new Event("calvin-nav-updated"));
          }
        } catch (err: unknown) {
          syncErrors.push(`Navigation menus: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      // Save local cache for instant developer preview
      localStorage.setItem("calvin-homepage-cms-config", JSON.stringify(sections));
      window.dispatchEvent(new Event("calvin-homepage-updated"));

      if (syncErrors.length > 0) {
        setToast({
          message: `Homepage config saved, but ${syncErrors.length} sync warnings occurred: ${syncErrors.slice(0, 2).join("; ")}`,
          variant: "error",
        });
      } else {
        setInitialServerSections(JSON.parse(JSON.stringify(sections)));
        setHasUnsavedChanges(false);
        setToast({
          message: "All homepage sections and business settings published successfully to Supabase!",
          variant: "success",
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save homepage settings.";
      setToast({ message: msg, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  // Filter products in picker
  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return dbProducts;
    const q = productSearch.toLowerCase();
    return dbProducts.filter((p) => p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q));
  }, [dbProducts, productSearch]);

  const activeCount = sections.filter((s) => s.isEnabled).length;

  return (
    <main className="min-h-screen bg-stone-100/60 pb-24 text-stone-900">
      <AdminHeader
        title="Homepage Studio CMS"
        subtitle="Manage storefront section ordering, visibility, and complete content with live Supabase persistence."
      />

      {toast && (
        <AdminToast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Sticky Unsaved Changes Notification Bar */}
      {hasUnsavedChanges && (
        <aside
          aria-label="Unsaved CMS changes notification"
          className="sticky top-0 z-40 bg-amber-500 text-stone-950 px-5 py-2.5 shadow-md flex items-center justify-between"
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            <AlertCircle size={16} />
            <span>You have unsaved changes in Homepage Studio.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiscardChanges}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 text-xs font-bold transition"
            >
              <RotateCcw size={13} />
              <span>Discard Changes</span>
            </button>
            <button
              type="button"
              onClick={handlePublishAll}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-stone-950 hover:bg-stone-900 text-white text-xs font-bold transition shadow-2xs"
            >
              <Save size={13} />
              <span>{saving ? "Publishing..." : "Publish Changes"}</span>
            </button>
          </div>
        </aside>
      )}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Module Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#BD2031]/10 px-3 py-1 text-xs font-bold text-[#BD2031]">
              <Layers size={13} />
              <span>Storefront Studio</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl font-display">
              Homepage Studio & CMS
            </h1>
            <p className="mt-1 text-xs text-stone-500 sm:text-sm">
              Manage complete customer-facing content, repeaters, images, and section layout without editing code.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 transition"
            >
              <ExternalLink size={14} />
              <span>Preview Live Store</span>
            </Link>

            <button
              type="button"
              onClick={handlePublishAll}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#BD2031] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#991B2B] transition disabled:opacity-50"
            >
              <Save size={14} />
              <span>{saving ? "Publishing..." : "Publish Changes"}</span>
            </button>
          </div>
        </div>

        {/* Quick Management Shortcuts Bar */}
        <div className="mb-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-700">
              <Compass size={15} className="text-[#BD2031]" />
              <span>Direct Store Management Shortcuts:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/banners"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-[#BD2031] transition"
              >
                <Layers size={12} />
                <span>Hero Banners</span>
              </Link>
              <Link
                href="/admin/categories"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-[#BD2031] transition"
              >
                <Layers size={12} />
                <span>Shop by Category</span>
              </Link>
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-[#BD2031] transition"
              >
                <Package size={12} />
                <span>Products & Stock</span>
              </Link>
              <Link
                href="/admin/navigation"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-[#BD2031] transition"
              >
                <SlidersHorizontal size={12} />
                <span>Navigation & Menus</span>
              </Link>
              <Link
                href="/admin/pages"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-[#BD2031] transition"
              >
                <FileText size={12} />
                <span>Pages & SEO</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Section List Stats */}
        <div className="mb-4 flex items-center justify-between text-xs text-stone-500 font-medium">
          <span>
            Showing <strong className="text-stone-900">{sections.length}</strong> homepage sections (
            <strong className="text-emerald-700">{activeCount} visible</strong>, {sections.length - activeCount} hidden)
          </span>
          {loading && <span className="text-amber-700 font-semibold animate-pulse">Syncing with database...</span>}
        </div>

        {/* Section Cards */}
        <div className="space-y-3">
          {/* Search & Category / Visibility Filters */}
          <div className="mb-4 space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search homepage sections..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-[#bf1e2e] focus:bg-white transition"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "all", label: `All (${sections.length})` },
                    { key: "visible", label: `Visible (${sections.filter((s) => s.isEnabled).length})` },
                    { key: "hidden", label: `Hidden (${sections.filter((s) => !s.isEnabled).length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setVisibilityFilter(tab.key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      visibilityFilter === tab.key
                        ? "bg-stone-900 text-white"
                        : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", "Header & Promo", "Catalogue", "Story & Trust", "Assistance", "Footer & Channels"] as const).map((cat) => {
                const count = cat === "All" ? sections.length : sections.filter((s) => s.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      categoryFilter === cat
                        ? "bg-[#bf1e2e] text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredSections.map((section) => {
            const idx = sections.findIndex((s) => s.id === section.id);
            const previewText = getSectionPreviewSummary(section);
            const anchor = getSectionAnchor(section.key);

            return (
              <div
                key={section.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between rounded-2xl border p-4 sm:p-5 transition-all gap-4 ${section.isEnabled
                  ? "border-stone-200 bg-white shadow-2xs hover:border-[#BD2031]/30 hover:shadow-xs"
                  : "border-stone-200 bg-stone-50/80 opacity-75"
                  }`}
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  {/* Reordering Controls */}
                  <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5 sm:pt-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, "up")}
                      className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none transition"
                      title="Move Up"
                    >
                      <MoveUp size={14} />
                    </button>
                    <span className="text-[10px] font-bold text-stone-500 font-mono">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => handleMoveSection(idx, "down")}
                      className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 disabled:opacity-30 disabled:pointer-events-none transition"
                      title="Move Down"
                    >
                      <MoveDown size={14} />
                    </button>
                  </div>

                  {/* Section Title & Live Content Preview */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-sm text-stone-900 truncate">
                        {section.title}
                      </h3>
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-semibold text-stone-600">
                        {section.category}
                      </span>
                      {!section.isEnabled && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 line-clamp-1">
                      {section.description}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-stone-600 bg-stone-50 border border-stone-200/60 rounded-lg px-2.5 py-1 w-fit max-w-full">
                      <span className="shrink-0 text-stone-400 font-bold">Content:</span>
                      <span className="truncate text-stone-700">{previewText}</span>
                    </div>
                  </div>
                </div>

                {/* Section Action Buttons */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {/* Storefront Section Jump Link */}
                  <Link
                    href={`/#${anchor}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-600 hover:bg-stone-50 transition"
                    title="View section on storefront"
                  >
                    <ExternalLink size={13} />
                    <span className="hidden md:inline">Preview</span>
                  </Link>

                  {/* Visibility Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleSection(section.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${section.isEnabled
                      ? "border-stone-200 text-stone-700 hover:bg-stone-100"
                      : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      }`}
                    title={section.isEnabled ? "Hide from Storefront" : "Show on Storefront"}
                  >
                    {section.isEnabled ? <Eye size={14} /> : <EyeOff size={14} />}
                    <span>{section.isEnabled ? "Visible" : "Hidden"}</span>
                  </button>

                  {/* Edit Action */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(section)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-stone-900 text-xs font-semibold text-white shadow-2xs hover:bg-[#BD2031] transition"
                  >
                    <Pencil size={13} />
                    <span>Configure</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          SECTION-SPECIFIC CONFIGURATION DIALOG
         ========================================================================= */}
      <AdminDialog
        isOpen={!!editingSection}
        onClose={() => setEditingSection(null)}
        title={editingSection ? `Configure: ${editingSection.title}` : "Section Editor"}
        description="Modify editorial headings, layout settings, dynamic repeatable items, and linked products. Click 'Apply Changes' to queue your edits."
        maxWidth={editingSection?.key === "hero_carousel" ? "6xl" : "4xl"}
      >
        {editingSection && (
          <div className="space-y-5 pb-2">
            {/* Top Storefront Preview Jump */}
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-[11px] font-semibold text-stone-500">
                Where this section appears: <code className="font-mono text-stone-700">#{getSectionAnchor(editingSection.key)}</code>
              </span>
              <Link
                href={`/#${getSectionAnchor(editingSection.key)}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#BD2031] hover:underline"
              >
                <ExternalLink size={13} />
                <span>Preview Section on Storefront</span>
              </Link>
            </div>

            {/* 1. Announcement Bar */}
            {editingSection.key === "announcement_bar" && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Announcement Bar Text
                  </label>
                  <p className="text-[11px] text-stone-500 mb-1.5">
                    Displayed prominently at the very top of every storefront page.
                  </p>
                  <input
                    type="text"
                    value={strVal(editingContent.text)}
                    onChange={(e) => setEditingContent((p) => ({ ...p, text: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-xs font-medium outline-none focus:border-[#BD2031] focus:ring-2 focus:ring-[#BD2031]/10"
                    placeholder="e.g. Free Doorstep Delivery Across India · 5-Year Domestic Motor Warranty"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Destination Link
                  </label>
                  <input
                    type="text"
                    value={strVal(editingContent.link)}
                    onChange={(e) => setEditingContent((p) => ({ ...p, link: e.target.value }))}
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-xs font-mono outline-none focus:border-[#BD2031]"
                    placeholder="/products"
                  />
                </div>
              </div>
            )}

            {/* 2. Upgraded Hero Studio (Customizable Hero Showcase) */}
            {editingSection.key === "hero_carousel" && (
              <HeroStudioEditor
                content={editingContent}
                onChange={(updated) => setEditingContent(updated)}
                products={dbProducts}
                banners={dbBanners}
              />
            )}

            {/* 3. Trust Strip Badges (Dynamic Add/Edit/Delete/Reorder/Toggle) */}
            {editingSection.key === "trust_strip" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Trust & Assurance Badges
                    </label>
                    <p className="text-xs text-stone-500">
                      Add, reorder, edit, and toggle individual assurance badges:
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const items = Array.isArray(editingContent.items) ? [...editingContent.items] : [];
                      items.push({
                        id: `t-${Date.now()}`,
                        title: "New Assurance Badge",
                        desc: "Detailed guarantee point",
                        icon: "ShieldCheck",
                        isEnabled: true,
                      });
                      setEditingContent((p) => ({ ...p, items }));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                  >
                    <Plus size={13} />
                    <span>Add Trust Badge</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {(Array.isArray(editingContent.items)
                    ? (editingContent.items as Array<{
                      id?: string;
                      title?: string;
                      desc?: string;
                      icon?: string;
                      isEnabled?: boolean;
                    }>)
                    : []
                  ).map((item, idx, arr) => (
                    <div
                      key={item.id || idx}
                      className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${item.isEnabled !== false
                        ? "border-stone-200 bg-stone-50"
                        : "border-stone-200 bg-stone-100/70 opacity-60"
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                          Badge #{idx + 1}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const next = [...arr];
                              const temp = next[idx];
                              next[idx] = next[idx - 1];
                              next[idx - 1] = temp;
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            title="Move Up"
                          >
                            <MoveUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arr.length - 1}
                            onClick={() => {
                              const next = [...arr];
                              const temp = next[idx];
                              next[idx] = next[idx + 1];
                              next[idx + 1] = temp;
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            title="Move Down"
                          >
                            <MoveDown size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const next = [...arr];
                              next[idx] = { ...next[idx], isEnabled: item.isEnabled === false };
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ml-1 ${item.isEnabled !== false
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-stone-200 text-stone-600"
                              }`}
                          >
                            {item.isEnabled !== false ? "Visible" : "Hidden"}
                          </button>

                          {arr.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...arr];
                                next.splice(idx, 1);
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                              title="Delete Item"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="text-[10px] font-semibold text-stone-600 block">Title</label>
                          <input
                            type="text"
                            value={item.title || ""}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Icon Style</label>
                          <select
                            value={item.icon || "ShieldCheck"}
                            onChange={(e) => {
                              const next = [...arr];
                              next[idx] = { ...next[idx], icon: e.target.value };
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            <option value="ShieldCheck">Shield / Warranty</option>
                            <option value="Truck">Delivery Truck</option>
                            <option value="Sparkles">Sparkles / Purity</option>
                            <option value="Wrench">Wrench / Service</option>
                            <option value="BadgeCheck">Verified Badge</option>
                            <option value="SlidersHorizontal">Adjustment Sliders</option>
                            <option value="Heart">Heart / Household</option>
                            <option value="Award">Award / Quality</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-stone-600 block">Supporting Description</label>
                        <input
                          type="text"
                          value={item.desc || ""}
                          onChange={(e) => {
                            const next = [...arr];
                            next[idx] = { ...next[idx], desc: e.target.value };
                            setEditingContent((p) => ({ ...p, items: next }));
                          }}
                          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-600"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Category Showcase */}
            {editingSection.key === "category_showcase" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.headline, "Our Categories")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Subtitle Description
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.subtitle)}
                      onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      Homepage Category Visibility & Product Counts
                    </label>
                    <Link
                      href="/admin/categories"
                      className="text-xs font-bold text-[#BD2031] hover:underline inline-flex items-center gap-1"
                    >
                      <Layers size={13} />
                      <span>Manage Categories ↗</span>
                    </Link>
                  </div>

                  <div className="space-y-2 border border-stone-200 rounded-2xl p-3 bg-stone-50">
                    {dbCategories.map((cat) => {
                      const hiddenIds = (editingContent.hidden_category_ids as string[]) || [];
                      const isHidden = hiddenIds.includes(cat.id);

                      return (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-white"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-xs text-stone-900">{cat.name}</span>
                            <span className="text-[11px] text-stone-500 font-mono">/{cat.slug}</span>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                              {cat.product_count} product(s)
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const nextHidden = isHidden
                                ? hiddenIds.filter((id) => id !== cat.id)
                                : [...hiddenIds, cat.id];
                              setEditingContent((p) => ({ ...p, hidden_category_ids: nextHidden }));
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${isHidden
                              ? "bg-stone-100 text-stone-500 hover:bg-stone-200"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                          >
                            {isHidden ? "Hidden from Homepage" : "Shown on Homepage"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 5. Featured Products / Best Sellers */}
            {editingSection.key === "featured_products" && (
              <div className="space-y-4">
                <CategoryCollectionsEditor
                  categories={dbCategories}
                  value={
                    Array.isArray(editingContent.category_collections)
                      ? (editingContent.category_collections as CategoryCollectionConfigItem[])
                      : []
                  }
                  onChange={(next) =>
                    setEditingContent((prev) => ({ ...prev, category_collections: next }))
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Collection Heading
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.title, "Best Sellers")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, title: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Editorial Card Headline
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.headline, "Premium Quality for a Healthier Life")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Editorial Description
                  </label>
                  <textarea
                    rows={2}
                    value={strVal(editingContent.subtitle)}
                    onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Card CTA Button Label
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.ctaText, "Explore Products")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, ctaText: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Card CTA Destination
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.ctaLink, "/products")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, ctaLink: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-mono outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                {/* Products Picker */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      Select Featured Homepage Models
                    </label>
                    <Link
                      href="/admin/products"
                      className="text-xs font-bold text-[#BD2031] hover:underline inline-flex items-center gap-1"
                    >
                      <Package size={13} />
                      <span>Catalogue Manager ↗</span>
                    </Link>
                  </div>

                  <div className="relative mb-3">
                    <Search size={14} className="absolute left-3 top-3 text-stone-400" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filter available machines..."
                      className="w-full rounded-xl border border-stone-300 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#BD2031]"
                    />
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-2 border border-stone-200 rounded-2xl p-2.5 bg-stone-50">
                    {filteredProducts.map((p) => {
                      const featuredIds = (editingContent.featured_product_ids as string[]) || [];
                      const isSelected = featuredIds.includes(p.id) || (featuredIds.length === 0 && p.is_featured);

                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 bg-white"
                        >
                          <div className="flex items-center gap-3">
                            <div className="relative h-11 w-11 rounded-lg border border-stone-200 bg-stone-50 overflow-hidden shrink-0">
                              <Image src={p.image} alt={p.name} fill className="object-cover" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-stone-900">{p.name}</p>
                              <p className="text-[11px] font-semibold text-emerald-700">
                                ₹{p.price.toLocaleString("en-IN")}{" "}
                                {p.compare_at_price && (
                                  <span className="line-through text-stone-400 font-normal">
                                    ₹{p.compare_at_price.toLocaleString("en-IN")}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const next = isSelected
                                ? featuredIds.filter((id) => id !== p.id)
                                : [...featuredIds, p.id];
                              setEditingContent((prev) => ({ ...prev, featured_product_ids: next }));
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${isSelected
                              ? "bg-[#BD2031] text-white hover:bg-[#991B2B]"
                              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                              }`}
                          >
                            {isSelected ? "Featured on Home" : "Make Featured"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 6. Brand Introduction & Heritage Narrative (Dynamic Stats) */}
            {editingSection.key === "brand_intro" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Eyebrow
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.eyebrow, "Heritage & Craftsmanship")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, eyebrow: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Headline
                    </label>
                    <input
                      type="text"
                      value={strVal(
                        editingContent.headline,
                        "Precision German Engineering Meets Traditional Stone-Ground Purity"
                      )}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Story Paragraph 1
                  </label>
                  <textarea
                    rows={2}
                    value={strVal(editingContent.story1)}
                    onChange={(e) => setEditingContent((p) => ({ ...p, story1: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Story Paragraph 2
                  </label>
                  <textarea
                    rows={2}
                    value={strVal(editingContent.story2)}
                    onChange={(e) => setEditingContent((p) => ({ ...p, story2: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <ImageFieldWithUpload
                  label="Story & Lifestyle Image"
                  value={strVal(editingContent.image_url, "/images/hero-lifestyle-kitchen.jpeg")}
                  onChange={(url) => setEditingContent((p) => ({ ...p, image_url: url }))}
                  altValue={strVal(editingContent.image_alt, "CALVIN Aatamaker in Indian Kitchen")}
                  onAltChange={(alt) => setEditingContent((p) => ({ ...p, image_alt: alt }))}
                  presets={[
                    { label: "Kitchen Lifestyle", url: "/images/hero-lifestyle-kitchen.jpeg" },
                    { label: "Compact Atta Chakki", url: "/images/compact-atta-chakki.jpeg" },
                  ]}
                />

                {/* Dynamic Statistics Repeater */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Performance Metric Badges
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const stats = Array.isArray(editingContent.stats) ? [...editingContent.stats] : [];
                        stats.push({
                          id: `st-${Date.now()}`,
                          number: "100%",
                          label: "Metric Label",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, stats }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                    >
                      <Plus size={13} />
                      <span>Add Statistic</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.stats)
                      ? (editingContent.stats as Array<{
                        id?: string;
                        number?: string;
                        label?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((stat, sIdx, sArr) => (
                      <div
                        key={stat.id || sIdx}
                        className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-2.5 ${stat.isEnabled !== false ? "border-stone-200 bg-stone-50" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() => {
                              const next = [...sArr];
                              const temp = next[sIdx];
                              next[sIdx] = next[sIdx - 1];
                              next[sIdx - 1] = temp;
                              setEditingContent((p) => ({ ...p, stats: next }));
                            }}
                            className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                          >
                            <MoveUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === sArr.length - 1}
                            onClick={() => {
                              const next = [...sArr];
                              const temp = next[sIdx];
                              next[sIdx] = next[sIdx + 1];
                              next[sIdx + 1] = temp;
                              setEditingContent((p) => ({ ...p, stats: next }));
                            }}
                            className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                          >
                            <MoveDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...sArr];
                              next[sIdx] = { ...next[sIdx], isEnabled: stat.isEnabled === false };
                              setEditingContent((p) => ({ ...p, stats: next }));
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${stat.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                              }`}
                          >
                            {stat.isEnabled !== false ? "Active" : "Hidden"}
                          </button>
                        </div>

                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Stat (e.g. 100%)"
                            value={stat.number || ""}
                            onChange={(e) => {
                              const next = [...sArr];
                              next[sIdx] = { ...next[sIdx], number: e.target.value };
                              setEditingContent((p) => ({ ...p, stats: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-black text-stone-900"
                          />
                          <input
                            type="text"
                            placeholder="Label (e.g. Copper Motor)"
                            value={stat.label || ""}
                            onChange={(e) => {
                              const next = [...sArr];
                              next[sIdx] = { ...next[sIdx], label: e.target.value };
                              setEditingContent((p) => ({ ...p, stats: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-600"
                          />
                        </div>

                        {sArr.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...sArr];
                              next.splice(sIdx, 1);
                              setEditingContent((p) => ({ ...p, stats: next }));
                            }}
                            className="p-1 text-stone-400 hover:text-red-600 transition shrink-0"
                            title="Delete Stat"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      CTA Button Label
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.cta_text, "Read Our Full Story")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, cta_text: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      CTA Destination Link
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.cta_link, "/pages/about")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, cta_link: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-mono outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 7. Why CALVIN (Dynamic Feature Pillars Repeater) */}
            {editingSection.key === "why_calvin" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.headline, "Why Choose Calvin Aatamaker?")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Story Description
                    </label>
                    <textarea
                      rows={2}
                      value={strVal(editingContent.subtitle)}
                      onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Feature Pillar Cards
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const items = Array.isArray(editingContent.items) ? [...editingContent.items] : [];
                        items.push({
                          id: `w-${Date.now()}`,
                          title: "New Technology Pillar",
                          desc: "Engineering and food purity benefit description.",
                          icon: "ShieldCheck",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, items }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                    >
                      <Plus size={13} />
                      <span>Add Feature Pillar</span>
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.items)
                      ? (editingContent.items as Array<{
                        id?: string;
                        title?: string;
                        desc?: string;
                        icon?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((pillar, pIdx, pArr) => (
                      <div
                        key={pillar.id || pIdx}
                        className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${pillar.isEnabled !== false ? "border-stone-200 bg-stone-50" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                            Pillar #{pIdx + 1}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={pIdx === 0}
                              onClick={() => {
                                const next = [...pArr];
                                const temp = next[pIdx];
                                next[pIdx] = next[pIdx - 1];
                                next[pIdx - 1] = temp;
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={pIdx === pArr.length - 1}
                              onClick={() => {
                                const next = [...pArr];
                                const temp = next[pIdx];
                                next[pIdx] = next[pIdx + 1];
                                next[pIdx + 1] = temp;
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...pArr];
                                next[pIdx] = { ...next[pIdx], isEnabled: pillar.isEnabled === false };
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ml-1 ${pillar.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                }`}
                            >
                              {pillar.isEnabled !== false ? "Visible" : "Hidden"}
                            </button>
                            {pArr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...pArr];
                                  next.splice(pIdx, 1);
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                                title="Delete Pillar"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="text-[10px] font-semibold text-stone-600 block">Pillar Title</label>
                            <input
                              type="text"
                              value={pillar.title || ""}
                              onChange={(e) => {
                                const next = [...pArr];
                                next[pIdx] = { ...next[pIdx], title: e.target.value };
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Icon Style</label>
                            <select
                              value={pillar.icon || "ShieldCheck"}
                              onChange={(e) => {
                                const next = [...pArr];
                                next[pIdx] = { ...next[pIdx], icon: e.target.value };
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                            >
                              <option value="ShieldCheck">Shield / Safety</option>
                              <option value="Cpu">Smart Sensor / CPU</option>
                              <option value="Home">Home / Kitchen</option>
                              <option value="Wrench">Wrench / Stainless Steel</option>
                              <option value="Sparkles">Cold Grinding Purity</option>
                              <option value="Zap">High Torque Motor</option>
                              <option value="CheckCircle2">Quality Assured</option>
                              <option value="Leaf">Natural Nutrition</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Description</label>
                          <textarea
                            rows={2}
                            value={pillar.desc || ""}
                            onChange={(e) => {
                              const next = [...pArr];
                              next[pIdx] = { ...next[pIdx], desc: e.target.value };
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-600"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 8. How It Works Steps (Dynamic Steps Repeater) */}
            {editingSection.key === "how_it_works" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.headline, "Fresh Atta in 3 Easy Steps")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Subtitle
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.subtitle, "Grind wheat, bajra, jowar, rice, dal, and spices in under 5 minutes.")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Process Steps
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const steps = Array.isArray(editingContent.steps) ? [...editingContent.steps] : [];
                        steps.push({
                          id: `s-${Date.now()}`,
                          step: String(steps.length + 1),
                          title: "Next Operating Step",
                          desc: "Step operating instructions for the user.",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, steps }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                    >
                      <Plus size={13} />
                      <span>Add Step</span>
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.steps)
                      ? (editingContent.steps as Array<{
                        id?: string;
                        step?: string;
                        title?: string;
                        desc?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((stepItem, sIdx, sArr) => (
                      <div
                        key={stepItem.id || sIdx}
                        className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${stepItem.isEnabled !== false ? "border-stone-200 bg-stone-50" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-[#BD2031] uppercase tracking-wider">
                            Step #{sIdx + 1}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={sIdx === 0}
                              onClick={() => {
                                const next = [...sArr];
                                const temp = next[sIdx];
                                next[sIdx] = next[sIdx - 1];
                                next[sIdx - 1] = temp;
                                setEditingContent((p) => ({ ...p, steps: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={sIdx === sArr.length - 1}
                              onClick={() => {
                                const next = [...sArr];
                                const temp = next[sIdx];
                                next[sIdx] = next[sIdx + 1];
                                next[sIdx + 1] = temp;
                                setEditingContent((p) => ({ ...p, steps: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...sArr];
                                next[sIdx] = { ...next[sIdx], isEnabled: stepItem.isEnabled === false };
                                setEditingContent((p) => ({ ...p, steps: next }));
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ml-1 ${stepItem.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                }`}
                            >
                              {stepItem.isEnabled !== false ? "Active" : "Hidden"}
                            </button>
                            {sArr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...sArr];
                                  next.splice(sIdx, 1);
                                  setEditingContent((p) => ({ ...p, steps: next }));
                                }}
                                className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                                title="Delete Step"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Step Badge</label>
                            <input
                              type="text"
                              value={stepItem.step || String(sIdx + 1)}
                              onChange={(e) => {
                                const next = [...sArr];
                                next[sIdx] = { ...next[sIdx], step: e.target.value };
                                setEditingContent((p) => ({ ...p, steps: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono font-bold"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="text-[10px] font-semibold text-stone-600 block">Step Title</label>
                            <input
                              type="text"
                              value={stepItem.title || ""}
                              onChange={(e) => {
                                const next = [...sArr];
                                next[sIdx] = { ...next[sIdx], title: e.target.value };
                                setEditingContent((p) => ({ ...p, steps: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Step Description</label>
                          <textarea
                            rows={2}
                            value={stepItem.desc || ""}
                            onChange={(e) => {
                              const next = [...sArr];
                              next[sIdx] = { ...next[sIdx], desc: e.target.value };
                              setEditingContent((p) => ({ ...p, steps: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-600"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 9. Key Benefits & Roti Showcase (Dynamic Checklist Repeater) */}
            {editingSection.key === "key_benefits" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.heading, "Key Benefits")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, heading: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Subtitle
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.subtitle)}
                      onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <ImageFieldWithUpload
                  label="Fresh Roti Showcase Image"
                  value={strVal(editingContent.image_url, "/images/fresh-roti-stack.jpeg")}
                  onChange={(url) => setEditingContent((p) => ({ ...p, image_url: url }))}
                  altValue={strVal(editingContent.image_alt, "Fresh Stone-Ground Rotis")}
                  onAltChange={(alt) => setEditingContent((p) => ({ ...p, image_alt: alt }))}
                  presets={[
                    { label: "Warm Roti Stack", url: "/images/fresh-roti-stack.jpeg" },
                    { label: "Compact Chakki", url: "/images/compact-atta-chakki.jpeg" },
                  ]}
                />

                {/* Crimson Graphic Badge */}
                <div className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50 grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-stone-500">Badge Top Text</label>
                    <input
                      type="text"
                      value={strVal(editingContent.banner_title, "Good Food")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, banner_title: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-stone-500">Badge Gold Text</label>
                    <input
                      type="text"
                      value={strVal(editingContent.banner_subtitle, "Good Mood")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, banner_subtitle: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-stone-500">Badge Tagline</label>
                    <input
                      type="text"
                      value={strVal(editingContent.banner_tagline, "Fresh Stone-Ground Atta")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, banner_tagline: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                {/* Dynamic Key Benefits Points Repeater */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Key Benefit Points (Checklist)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const benefits = Array.isArray(editingContent.benefits) ? [...editingContent.benefits] : [];
                        benefits.push({
                          id: `b-${Date.now()}`,
                          title: "New Health Benefit",
                          desc: "Detailed dietary fiber and germ retention point.",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, benefits }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                    >
                      <Plus size={13} />
                      <span>Add Benefit Point</span>
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.benefits)
                      ? (editingContent.benefits as Array<{
                        id?: string;
                        title?: string;
                        desc?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((benefit, bIdx, bArr) => (
                      <div
                        key={benefit.id || bIdx}
                        className={`p-3.5 rounded-2xl border space-y-2 transition-all ${benefit.isEnabled !== false ? "border-stone-200 bg-stone-50" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                            Benefit Point #{bIdx + 1}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={bIdx === 0}
                              onClick={() => {
                                const next = [...bArr];
                                const temp = next[bIdx];
                                next[bIdx] = next[bIdx - 1];
                                next[bIdx - 1] = temp;
                                setEditingContent((p) => ({ ...p, benefits: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={bIdx === bArr.length - 1}
                              onClick={() => {
                                const next = [...bArr];
                                const temp = next[bIdx];
                                next[bIdx] = next[bIdx + 1];
                                next[bIdx + 1] = temp;
                                setEditingContent((p) => ({ ...p, benefits: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...bArr];
                                next[bIdx] = { ...next[bIdx], isEnabled: benefit.isEnabled === false };
                                setEditingContent((p) => ({ ...p, benefits: next }));
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ml-1 ${benefit.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                }`}
                            >
                              {benefit.isEnabled !== false ? "Active" : "Hidden"}
                            </button>
                            {bArr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...bArr];
                                  next.splice(bIdx, 1);
                                  setEditingContent((p) => ({ ...p, benefits: next }));
                                }}
                                className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                                title="Delete Point"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Title</label>
                          <input
                            type="text"
                            value={benefit.title || ""}
                            onChange={(e) => {
                              const next = [...bArr];
                              next[bIdx] = { ...next[bIdx], title: e.target.value };
                              setEditingContent((p) => ({ ...p, benefits: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Description</label>
                          <textarea
                            rows={2}
                            value={benefit.desc || ""}
                            onChange={(e) => {
                              const next = [...bArr];
                              next[bIdx] = { ...next[bIdx], desc: e.target.value };
                              setEditingContent((p) => ({ ...p, benefits: next }));
                            }}
                            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-600"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 10. Complete Product Finder Management */}
            {editingSection.key === "product_finder" && (
              <div className="space-y-4">
                <ProductFinderEditor
                  editingContent={editingContent}
                  setEditingContent={setEditingContent}
                  dbProducts={dbProducts}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Finder Headline
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.headline, "Find Your Ideal Aatamaker")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Badge Text
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.badgeText, "Smart Product Selector")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, badgeText: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={strVal(
                      editingContent.subtitle,
                      "Answer two quick questions to find the perfect machine for your household flour requirements."
                    )}
                    onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Default Fallback Recommendation
                    </label>
                    <select
                      value={strVal(editingContent.recommended_product_id)}
                      onChange={(e) => setEditingContent((p) => ({ ...p, recommended_product_id: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    >
                      <option value="">Default (First available machine)</option>
                      {dbProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — ₹{p.price.toLocaleString("en-IN")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Recommendation Summary Note
                    </label>
                    <input
                      type="text"
                      value={strVal(
                        editingContent.recommendation_summary,
                        "Engineered with stone-grinding technology, vacuum auto-cleaning, and modular dimensions."
                      )}
                      onChange={(e) => setEditingContent((p) => ({ ...p, recommendation_summary: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                {/* Question 1 Configuration & Dynamic Choices */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#BD2031] uppercase tracking-wider">
                      Question 1: Title & Answer Choice Mappings
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const choices = Array.isArray(editingContent.q1_choices) ? [...editingContent.q1_choices] : [];
                        choices.push({
                          id: `q1-c-${Date.now()}`,
                          label: "New Option Label",
                          sub: "Choice subtext",
                          product_id: dbProducts[0]?.id || "",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, q1_choices: choices }));
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#BD2031] hover:underline"
                    >
                      <Plus size={13} />
                      <span>Add Choice</span>
                    </button>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-stone-600 block">Question 1 Heading</label>
                    <input
                      type="text"
                      value={strVal(editingContent.q1_label, strVal(editingContent.q1Label, "1. Select your family size / daily flour requirement"))}
                      onChange={(e) => setEditingContent((p) => ({ ...p, q1_label: e.target.value, q1Label: e.target.value }))}
                      className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.q1_choices)
                      ? (editingContent.q1_choices as Array<{
                        id: string;
                        label: string;
                        sub: string;
                        product_id?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((c, cIdx, cArr) => (
                      <div
                        key={c.id || cIdx}
                        className={`p-3 rounded-xl border space-y-2 ${c.isEnabled !== false ? "border-stone-200 bg-white" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-stone-500 uppercase">
                            Option #{cIdx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={cIdx === 0}
                              onClick={() => {
                                const next = [...cArr];
                                const temp = next[cIdx];
                                next[cIdx] = next[cIdx - 1];
                                next[cIdx - 1] = temp;
                                setEditingContent((p) => ({ ...p, q1_choices: next }));
                              }}
                              className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={cIdx === cArr.length - 1}
                              onClick={() => {
                                const next = [...cArr];
                                const temp = next[cIdx];
                                next[cIdx] = next[cIdx + 1];
                                next[cIdx + 1] = temp;
                                setEditingContent((p) => ({ ...p, q1_choices: next }));
                              }}
                              className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], isEnabled: c.isEnabled === false };
                                setEditingContent((p) => ({ ...p, q1_choices: next }));
                              }}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ml-1 ${c.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                }`}
                            >
                              {c.isEnabled !== false ? "Active" : "Hidden"}
                            </button>
                            {cArr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...cArr];
                                  next.splice(cIdx, 1);
                                  setEditingContent((p) => ({ ...p, q1_choices: next }));
                                }}
                                className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Label</label>
                            <input
                              type="text"
                              value={c.label}
                              onChange={(e) => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], label: e.target.value };
                                setEditingContent((p) => ({ ...p, q1_choices: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs font-bold"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Subtext</label>
                            <input
                              type="text"
                              value={c.sub}
                              onChange={(e) => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], sub: e.target.value };
                                setEditingContent((p) => ({ ...p, q1_choices: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs text-stone-600"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Mapped Product</label>
                            <select
                              value={c.product_id || ""}
                              onChange={(e) => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], product_id: e.target.value };
                                setEditingContent((p) => ({ ...p, q1_choices: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs font-medium"
                            >
                              <option value="">Default Recommended Machine</option>
                              {dbProducts.map((prod) => (
                                <option key={prod.id} value={prod.id}>
                                  {prod.name} (₹{prod.price.toLocaleString("en-IN")})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Question 2 Configuration & Dynamic Choices */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#BD2031] uppercase tracking-wider">
                      Question 2: Title & Answer Choice Mappings
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const choices = Array.isArray(editingContent.q2_choices) ? [...editingContent.q2_choices] : [];
                        choices.push({
                          id: `q2-c-${Date.now()}`,
                          label: "New Option Label",
                          sub: "Choice subtext",
                          product_id: dbProducts[0]?.id || "",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, q2_choices: choices }));
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#BD2031] hover:underline"
                    >
                      <Plus size={13} />
                      <span>Add Choice</span>
                    </button>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-stone-600 block">Question 2 Heading</label>
                    <input
                      type="text"
                      value={strVal(editingContent.q2_label, strVal(editingContent.q2Label, "2. Kitchen Priority & Placement"))}
                      onChange={(e) => setEditingContent((p) => ({ ...p, q2_label: e.target.value, q2Label: e.target.value }))}
                      className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                  </div>

                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.q2_choices)
                      ? (editingContent.q2_choices as Array<{
                        id: string;
                        label: string;
                        sub: string;
                        product_id?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((c, cIdx, cArr) => (
                      <div
                        key={c.id || cIdx}
                        className={`p-3 rounded-xl border space-y-2 ${c.isEnabled !== false ? "border-stone-200 bg-white" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-stone-500 uppercase">
                            Option #{cIdx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={cIdx === 0}
                              onClick={() => {
                                const next = [...cArr];
                                const temp = next[cIdx];
                                next[cIdx] = next[cIdx - 1];
                                next[cIdx - 1] = temp;
                                setEditingContent((p) => ({ ...p, q2_choices: next }));
                              }}
                              className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={cIdx === cArr.length - 1}
                              onClick={() => {
                                const next = [...cArr];
                                const temp = next[cIdx];
                                next[cIdx] = next[cIdx + 1];
                                next[cIdx + 1] = temp;
                                setEditingContent((p) => ({ ...p, q2_choices: next }));
                              }}
                              className="p-1 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], isEnabled: c.isEnabled === false };
                                setEditingContent((p) => ({ ...p, q2_choices: next }));
                              }}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ml-1 ${c.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                }`}
                            >
                              {c.isEnabled !== false ? "Active" : "Hidden"}
                            </button>
                            {cArr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...cArr];
                                  next.splice(cIdx, 1);
                                  setEditingContent((p) => ({ ...p, q2_choices: next }));
                                }}
                                className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Label</label>
                            <input
                              type="text"
                              value={c.label}
                              onChange={(e) => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], label: e.target.value };
                                setEditingContent((p) => ({ ...p, q2_choices: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs font-bold"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Subtext</label>
                            <input
                              type="text"
                              value={c.sub}
                              onChange={(e) => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], sub: e.target.value };
                                setEditingContent((p) => ({ ...p, q2_choices: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs text-stone-600"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-stone-600 block">Mapped Product</label>
                            <select
                              value={c.product_id || ""}
                              onChange={(e) => {
                                const next = [...cArr];
                                next[cIdx] = { ...next[cIdx], product_id: e.target.value };
                                setEditingContent((p) => ({ ...p, q2_choices: next }));
                              }}
                              className="w-full rounded-lg border border-stone-300 px-2 py-1 text-xs font-medium"
                            >
                              <option value="">Default Recommended Machine</option>
                              {dbProducts.map((prod) => (
                                <option key={prod.id} value={prod.id}>
                                  {prod.name} (₹{prod.price.toLocaleString("en-IN")})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 11. FAQ Management (Dynamic Add/Edit/Delete/Reorder/Toggle) */}
            {editingSection.key === "faq" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Headline
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.headline, "Frequently Asked Questions")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Subtitle
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.subtitle)}
                      onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      FAQ Question & Answer Items
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const items = Array.isArray(editingContent.items) ? [...editingContent.items] : [];
                        items.push({
                          id: `faq-${Date.now()}`,
                          q: "New Question Title",
                          a: "Detailed answer text goes here...",
                          isEnabled: true,
                        });
                        setEditingContent((p) => ({ ...p, items }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#BD2031] transition"
                    >
                      <Plus size={13} />
                      <span>Add Question</span>
                    </button>
                  </div>

                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {(Array.isArray(editingContent.items)
                      ? (editingContent.items as Array<{
                        id?: string;
                        q?: string;
                        a?: string;
                        isEnabled?: boolean;
                      }>)
                      : []
                    ).map((faq, i, fArr) => (
                      <div
                        key={faq.id || i}
                        className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${faq.isEnabled !== false ? "border-stone-200 bg-stone-50" : "border-stone-200 bg-stone-100 opacity-60"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                            Question #{i + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => {
                                const next = [...fArr];
                                const temp = next[i];
                                next[i] = next[i - 1];
                                next[i - 1] = temp;
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveUp size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={i === fArr.length - 1}
                              onClick={() => {
                                const next = [...fArr];
                                const temp = next[i];
                                next[i] = next[i + 1];
                                next[i + 1] = temp;
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                            >
                              <MoveDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...fArr];
                                next[i] = { ...next[i], isEnabled: faq.isEnabled === false };
                                setEditingContent((p) => ({ ...p, items: next }));
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ml-1 ${faq.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                }`}
                            >
                              {faq.isEnabled !== false ? "Active" : "Hidden"}
                            </button>
                            {fArr.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...fArr];
                                  next.splice(i, 1);
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                                title="Delete Question"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Question</label>
                          <input
                            type="text"
                            value={faq.q || ""}
                            onChange={(e) => {
                              const next = [...fArr];
                              next[i] = { ...next[i], q: e.target.value };
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-[#BD2031]"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-stone-600 block">Answer</label>
                          <textarea
                            rows={2}
                            value={faq.a || ""}
                            onChange={(e) => {
                              const next = [...fArr];
                              next[i] = { ...next[i], a: e.target.value };
                              setEditingContent((p) => ({ ...p, items: next }));
                            }}
                            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#BD2031]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 12. Customer Enquiry & Assistance Banner */}
            {editingSection.key === "newsletter" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Banner Eyebrow
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.eyebrow, "Here to help")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, eyebrow: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Support Email
                    </label>
                    <input
                      type="email"
                      value={strVal(editingContent.supportEmail, "care@calvinaatamaker.com")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, supportEmail: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Banner Headline
                  </label>
                  <input
                    type="text"
                    value={strVal(editingContent.headline, "Finding the right Aatamaker starts here.")}
                    onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Subtitle Description
                  </label>
                  <textarea
                    rows={2}
                    value={strVal(
                      editingContent.subtitle,
                      "Have questions about our products? Explore the collection to review the available models, product details and specifications."
                    )}
                    onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5">
                    <span className="text-[10px] font-bold text-stone-500 uppercase">Primary Action Button</span>
                    <input
                      type="text"
                      placeholder="Button Label"
                      value={strVal(editingContent.primaryButtonLabel, "Contact Us")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, primaryButtonLabel: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      placeholder="Destination URL"
                      value={strVal(editingContent.primaryButtonHref, "/pages/contact")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, primaryButtonHref: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>

                  <div className="p-3 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5">
                    <span className="text-[10px] font-bold text-stone-500 uppercase">Secondary Action Button</span>
                    <input
                      type="text"
                      placeholder="Button Label"
                      value={strVal(editingContent.secondaryButtonLabel, "Explore Products")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, secondaryButtonLabel: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      placeholder="Destination URL"
                      value={strVal(editingContent.secondaryButtonHref, "/products")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, secondaryButtonHref: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-stone-200 bg-stone-50 space-y-2">
                  <span className="text-[10px] font-bold text-[#BD2031] uppercase">Assistance Advisory Panel</span>
                  <input
                    type="text"
                    placeholder="Panel Heading"
                    value={strVal(editingContent.panelHeading, "Need Personalized Guidance?")}
                    onChange={(e) => setEditingContent((p) => ({ ...p, panelHeading: e.target.value }))}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <textarea
                    rows={2}
                    placeholder="Panel Description"
                    value={strVal(
                      editingContent.panelDescription,
                      "Our team is available to help you understand grinding capacities, stone specifications, and power consumption."
                    )}
                    onChange={(e) => setEditingContent((p) => ({ ...p, panelDescription: e.target.value }))}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Link Text"
                      value={strVal(editingContent.panelLinkText, "Speak with a Specialist →")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, panelLinkText: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Link Destination"
                      value={strVal(editingContent.panelLinkHref, "/pages/contact")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, panelLinkHref: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 13. Customer Support & Contact Channels */}
            {editingSection.key === "customer_support" && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Customer Care Email
                    </label>
                    <input
                      type="email"
                      value={strVal(editingContent.contactEmail, "care@calvinaatamaker.com")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, contactEmail: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Support Phone Number
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.contactPhone, "+91 98765 43210")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, contactPhone: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Operating Hours
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.supportHours, "Mon – Sat: 9 AM – 7 PM")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, supportHours: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      WhatsApp Chat Link
                    </label>
                    <input
                      type="text"
                      value={strVal(editingContent.whatsappLink, "https://wa.me/919876543210")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, whatsappLink: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-mono outline-none focus:border-[#BD2031]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Business / Factory Address
                  </label>
                  <textarea
                    rows={2}
                    value={strVal(editingContent.address, "Plot 42, GIDC Engineering Zone, Ahmedabad, Gujarat 382445, India")}
                    onChange={(e) => setEditingContent((p) => ({ ...p, address: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>
              </div>
            )}

            {/* 14. Storefront Footer & Social Channels */}
            {editingSection.key === "site_footer" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between pb-1 border-b border-stone-100">
                  <span className="text-xs font-bold text-stone-700 uppercase">Footer Brand Narrative</span>
                  <Link
                    href="/admin/navigation"
                    className="text-xs font-bold text-[#BD2031] hover:underline inline-flex items-center gap-1"
                  >
                    <SlidersHorizontal size={13} />
                    <span>Manage Navigation & Footer Menus ↗</span>
                  </Link>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Footer Brand Tagline
                  </label>
                  <input
                    type="text"
                    value={strVal(editingContent.tagline, "Healthy Home. Happy Family.")}
                    onChange={(e) => setEditingContent((p) => ({ ...p, tagline: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                    Brand Description
                  </label>
                  <textarea
                    rows={2}
                    value={strVal(editingContent.description, "Fresh stone-ground flour at your convenience. Pure, unadulterated, and nutritious for Indian households.")}
                    onChange={(e) => setEditingContent((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600">Facebook URL</label>
                    <input
                      type="text"
                      value={strVal(editingContent.facebookUrl, "https://facebook.com/calvinaatamaker")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, facebookUrl: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600">Instagram URL</label>
                    <input
                      type="text"
                      value={strVal(editingContent.instagramUrl, "https://instagram.com/calvinaatamaker")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, instagramUrl: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600">YouTube URL</label>
                    <input
                      type="text"
                      value={strVal(editingContent.youtubeUrl, "https://youtube.com/@calvinaatamaker")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, youtubeUrl: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600">X (Twitter) URL</label>
                    <input
                      type="text"
                      value={strVal(editingContent.twitterUrl, "https://twitter.com/calvinaatamaker")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, twitterUrl: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 15. Customer Reviews Status */}
            {editingSection.key === "reviews" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs space-y-2 text-amber-900">
                <div className="flex items-center gap-2 font-bold text-amber-800">
                  <Info size={16} />
                  <span>Customer Reviews Status</span>
                </div>
                <p>
                  No fabricated testimonials or fake customer reviews are permitted on the live storefront. The customer reviews table will be connected in a future phase once authenticated buyer submissions are verified.
                </p>
                <p className="font-semibold text-amber-700">
                  This section is kept hidden by default to ensure 100% data integrity.
                </p>
              </div>
            )}

            {/* 16. No Cost EMI Partners Status */}
            {editingSection.key === "emi_showcase" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs space-y-2 text-amber-900">
                <div className="flex items-center gap-2 font-bold text-amber-800">
                  <Info size={16} />
                  <span>Bank Partners & EMI Status</span>
                </div>
                <p>
                  Bank partner logos (HDFC, ICICI, SBI, etc.) and No Cost EMI claims cannot be published without formal payment provider integration.
                </p>
                <p className="font-semibold text-amber-700">
                  Keep this section hidden until the merchant payment gateway onboarding is complete.
                </p>
              </div>
            )}

            {/* Standard Features (Central Machine & Surrounding 6 Highlights) */}
            {editingSection.key === "explore_models" && (
              <ExploreModelsEditor
                content={editingSection.content || {}}
                onChange={(nextContent) =>
                  setEditingSection({ ...editingSection, content: nextContent })
                }
                dbProducts={dbProducts}
                dbCategories={dbCategories}
              />
            )}
            {editingSection.key === "standard_features" && (
              <div className="space-y-6">
                <StandardFeaturesEditor
                  editingContent={editingContent}
                  setEditingContent={setEditingContent}
                  dbProducts={dbProducts}
                />
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 mb-3">
                    Section Header & Central Product
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                        Badge Text
                      </label>
                      <input
                        type="text"
                        value={strVal(editingContent.badge, "Engineered Excellence")}
                        onChange={(e) => setEditingContent((p) => ({ ...p, badge: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#BD2031]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                        Section Headline
                      </label>
                      <input
                        type="text"
                        value={strVal(editingContent.headline, "Standard Features")}
                        onChange={(e) => setEditingContent((p) => ({ ...p, headline: e.target.value }))}
                        className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#BD2031]"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Section Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={strVal(
                        editingContent.subtitle,
                        "Thoughtful engineering in every detail. Built with food-grade materials and family-safe automation."
                      )}
                      onChange={(e) => setEditingContent((p) => ({ ...p, subtitle: e.target.value }))}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    />
                  </div>

                  <div className="mt-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                      Central Showcase Machine (From Supabase Catalogue)
                    </label>
                    <select
                      value={strVal(editingContent.productId, "")}
                      onChange={(e) => setEditingContent((p) => ({ ...p, productId: e.target.value }))}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-[#BD2031]"
                    >
                      <option value="">Default (First Featured Machine)</option>
                      {dbProducts.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.name} — ₹{prod.price.toLocaleString("en-IN")}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-stone-500">
                      Selecting a machine links it to its product specifications and displays its catalogue image.
                    </p>
                  </div>

                  <div className="mt-3">
                    <ImageFieldWithUpload
                      label="Custom Machine Image Override (Optional)"
                      value={strVal(editingContent.customImageUrl, "")}
                      onChange={(url) => setEditingContent((p) => ({ ...p, customImageUrl: url }))}
                      altValue={strVal(editingContent.imageAlt, "CALVIN Aatamaker Standard Features")}
                      onAltChange={(alt) => setEditingContent((p) => ({ ...p, imageAlt: alt }))}
                      presets={[
                        { label: "Compact Chakki", url: "/images/compact-atta-chakki.jpeg" },
                        { label: "Kitchen Lifestyle", url: "/images/hero-lifestyle-kitchen.jpeg" },
                      ]}
                    />
                  </div>
                </div>

                {/* Dynamic Feature Highlights Repeater */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900">
                        Feature Highlights (Surrounding Central Machine)
                      </h4>
                      <p className="text-[11px] text-stone-500">
                        3 on the left, 3 on the right on desktop with connecting indicators.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const current = Array.isArray(editingContent.items)
                          ? (editingContent.items as Array<Record<string, unknown>>)
                          : [
                            { id: "sf-1", title: "Powerful Motor", desc: "High Performance Grinding", icon: "Zap", isEnabled: true },
                            { id: "sf-2", title: "Overload Protection", desc: "Motor Safety System", icon: "ShieldCheck", isEnabled: true },
                            { id: "sf-3", title: "SS Hopper", desc: "Food Grade Stainless Steel", icon: "Sparkles", isEnabled: true },
                            { id: "sf-4", title: "LED Light", desc: "Bright Grinding Chamber", icon: "Lightbulb", isEnabled: true },
                            { id: "sf-5", title: "Child Lock", desc: "Safe For Family", icon: "Lock", isEnabled: true },
                            { id: "sf-6", title: "Cleaning Brush", desc: "Easy Maintenance", icon: "Brush", isEnabled: true },
                          ];
                        const newItem = {
                          id: `sf-${Date.now()}`,
                          title: "New Feature Highlight",
                          desc: "Detailed engineering description",
                          icon: "Sparkles",
                          isEnabled: true,
                        };
                        setEditingContent((p) => ({ ...p, items: [...current, newItem] }));
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-[#BD2031] transition"
                    >
                      <Plus size={12} />
                      <span>Add Feature</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(() => {
                      const items = Array.isArray(editingContent.items) && editingContent.items.length > 0
                        ? (editingContent.items as Array<Record<string, unknown>>)
                        : [
                          { id: "sf-1", title: "Powerful Motor", desc: "High Performance Grinding", icon: "Zap", isEnabled: true },
                          { id: "sf-2", title: "Overload Protection", desc: "Motor Safety System", icon: "ShieldCheck", isEnabled: true },
                          { id: "sf-3", title: "SS Hopper", desc: "Food Grade Stainless Steel", icon: "Sparkles", isEnabled: true },
                          { id: "sf-4", title: "LED Light", desc: "Bright Grinding Chamber", icon: "Lightbulb", isEnabled: true },
                          { id: "sf-5", title: "Child Lock", desc: "Safe For Family", icon: "Lock", isEnabled: true },
                          { id: "sf-6", title: "Cleaning Brush", desc: "Easy Maintenance", icon: "Brush", isEnabled: true },
                        ];

                      return items.map((item, idx) => (
                        <div key={strVal(item.id, `item-${idx}`)} className="rounded-xl border border-stone-200 bg-white p-3.5 shadow-xs">
                          <div className="flex items-center justify-between border-b border-stone-100 pb-2 mb-2.5">
                            <span className="text-[11px] font-bold text-stone-700">
                              Feature #{idx + 1} {idx < 3 ? "(Left Side)" : "(Right Side)"}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [...items];
                                  const temp = next[idx];
                                  next[idx] = next[idx - 1];
                                  next[idx - 1] = temp;
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                                title="Move Up"
                              >
                                <MoveUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === items.length - 1}
                                onClick={() => {
                                  const next = [...items];
                                  const temp = next[idx];
                                  next[idx] = next[idx + 1];
                                  next[idx + 1] = temp;
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                className="p-1 rounded text-stone-400 hover:text-stone-700 disabled:opacity-30"
                                title="Move Down"
                              >
                                <MoveDown size={13} />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], isEnabled: item.isEnabled === false };
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ml-1 ${item.isEnabled !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-600"
                                  }`}
                              >
                                {item.isEnabled !== false ? "Visible" : "Hidden"}
                              </button>

                              {items.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...items];
                                    next.splice(idx, 1);
                                    setEditingContent((p) => ({ ...p, items: next }));
                                  }}
                                  className="p-1 text-stone-400 hover:text-red-600 transition ml-1"
                                  title="Delete Feature"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className="text-[10px] font-semibold text-stone-600 block">Feature Title</label>
                              <input
                                type="text"
                                value={strVal(item.title, "")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], title: e.target.value };
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                placeholder="e.g. Powerful Motor"
                                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-semibold text-stone-600 block">Description / Claim</label>
                              <input
                                type="text"
                                value={strVal(item.desc, "")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], desc: e.target.value };
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                placeholder="e.g. High Performance Grinding"
                                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-semibold text-stone-600 block">Icon</label>
                              <select
                                value={strVal(item.icon, "Sparkles")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], icon: e.target.value };
                                  setEditingContent((p) => ({ ...p, items: next }));
                                }}
                                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                              >
                                <option value="Zap">Zap (Powerful Motor)</option>
                                <option value="ShieldCheck">ShieldCheck (Overload Protection)</option>
                                <option value="Sparkles">Sparkles (SS Hopper / Purity)</option>
                                <option value="Lightbulb">Lightbulb (LED Light)</option>
                                <option value="Lock">Lock (Child Lock)</option>
                                <option value="Brush">Brush (Cleaning Brush)</option>
                                <option value="Wrench">Wrench (Tool / Service)</option>
                                <option value="Cpu">Cpu (Smart Controls)</option>
                                <option value="ShieldAlert">ShieldAlert (Safety Alert)</option>
                                <option value="Sun">Sun (Bright / Fresh)</option>
                                <option value="Flame">Flame (Zero Heat)</option>
                                <option value="Award">Award (Certified)</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSectionContent}
                className="rounded-xl bg-[#BD2031] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B2B] shadow-2xs transition"
              >
                Save Section Changes
              </button>
            </div>
          </div>
        )}
      </AdminDialog>

      {/* Publish Confirmation Dialog */}
      <AdminDialog
        isOpen={confirmPublishOpen}
        onClose={() => setConfirmPublishOpen(false)}
        title="Publish Homepage Changes"
        description="This will update the live storefront homepage content, section ordering, visibility, and related settings."
      >
        <div className="space-y-4">
          <p className="text-xs text-stone-600">
            Are you sure you want to publish your unpublished Homepage Studio changes to the live storefront?
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmPublishOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handlePublishAll()}
              className="rounded-xl bg-[#BD2031] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B2B] disabled:opacity-50"
            >
              {saving ? "Publishing..." : "Confirm & Publish"}
            </button>
          </div>
        </div>
      </AdminDialog>
    </main>
  );
}
