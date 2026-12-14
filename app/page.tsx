import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

import StorefrontHeader from "@/components/storefront-header";
import HomepageHero, { type Banner as HeroBanner } from "@/components/homepage-hero";
import HomepageCategoryShowcase, {
  type CategoryWithCount,
} from "@/components/homepage-category-showcase";
import HomepageEmiShowcase from "@/components/homepage-emi-showcase";
import HomepageTrustStrip from "@/components/homepage-trust-strip";
import HomepageExploreModels, { type ExploreModelsConfig } from "@/components/storefront/homepage-explore-models";
import HomepageProductCollection, {
  type RealProduct,
  type RealCategory,
} from "@/components/homepage-product-collection";
import HomepageStandardFeatures from "@/components/homepage-standard-features";
import HomepageWhyCalvin from "@/components/homepage-why-calvin";
import HomepageBrandIntro from "@/components/homepage-brand-intro";
import HomepageHowItWorks from "@/components/homepage-how-it-works";
import HomepageKeyBenefits from "@/components/homepage-key-benefits";
import HomepageProductFinder from "@/components/homepage-product-finder";
import HomepageReviews from "@/components/homepage-reviews";
import HomepageFaq from "@/components/homepage-faq";
import HomepageContact from "@/components/homepage-contact";
import StorefrontFooter from "@/components/storefront-footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calvin Aatamaker | Fresh flour, made at home",
  description:
    "Explore compact, stone-ground domestic aatamakers by Calvin. Thoughtful design, natural nutrition, and personalized flour milling for Indian kitchens.",
  openGraph: {
    title: "Calvin Aatamaker | Fresh flour, made at home",
    description:
      "Explore compact, stone-ground domestic aatamakers by Calvin. Thoughtful design, natural nutrition, and personalized flour milling for Indian kitchens.",
    type: "website",
    locale: "en_IN",
  },
};

type SupabaseProductRow = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string | null;
  short_description: string | null;
  description: string | null;
  price: number | string;
  compare_at_price: number | string | null;
  stock_quantity: number | string;
  dimensions_cm: Record<string, string | number | null> | null;
  weight_kg: number | string | null;
  is_customisable: boolean;
  is_featured: boolean;
  sort_order: number;
  categories: { id?: string; name?: string; slug?: string } | null;
  product_images: Array<{
    id: string;
    storage_path: string;
    alt_text: string | null;
    is_primary: boolean;
    sort_order: number;
  }> | null;
};

type SectionConfigItem = {
  key: string;
  isEnabled: boolean;
  sortOrder: number;
  content?: Record<string, unknown>;
};

const DEFAULT_SECTION_ORDER: SectionConfigItem[] = [
  { key: "hero_carousel", isEnabled: true, sortOrder: 1 },
  { key: "emi_showcase", isEnabled: true, sortOrder: 1.5 },
  { key: "trust_strip", isEnabled: true, sortOrder: 2 },
  { key: "category_showcase", isEnabled: true, sortOrder: 3 },
  { key: "featured_products", isEnabled: true, sortOrder: 4 },
  { key: "standard_features", isEnabled: true, sortOrder: 5 },
  { key: "explore_models", isEnabled: true, sortOrder: 5.5 },
  { key: "brand_intro", isEnabled: true, sortOrder: 6 },
  { key: "why_calvin", isEnabled: true, sortOrder: 7 },
  { key: "how_it_works", isEnabled: true, sortOrder: 8 },
  { key: "key_benefits", isEnabled: true, sortOrder: 9 },
  { key: "product_finder", isEnabled: true, sortOrder: 10 },
  { key: "faq", isEnabled: true, sortOrder: 11 },
  { key: "newsletter", isEnabled: true, sortOrder: 12 },
];

function getProductImageUrl(
  storagePath: string | null | undefined,
  supabaseUrl: string
): string {
  if (!storagePath) return "/images/compact-atta-chakki.jpeg";
  if (/^https?:\/\//i.test(storagePath)) return storagePath;
  if (storagePath.startsWith("/")) return storagePath;

  const clean = storagePath
    .replace(/^\/+/, "")
    .replace(/^storage\/v1\/object\/public\/product-media\//, "")
    .replace(/^product-media\//, "");

  return `${supabaseUrl}/storage/v1/object/public/product-media/${clean}`;
}

export default async function HomePage() {
  try {
  const supabase = await createClient();
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://jxveftfkpmzevjimxzce.supabase.co";

  // Fetch active banners + slide designs server-side so hero renders immediately in SSR HTML
  const [{ data: rawBanners }, { data: slideDesignSetting }] = await Promise.all([
    supabase
      .from("banners")
      .select(
        "id,title,subtitle,media_type,media_path,alt_text,button_label,button_href,sort_order,display_seconds,starts_at,ends_at"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("store_settings")
      .select("value")
      .eq("setting_key", "carousel_slides_design")
      .maybeSingle(),
  ]);

  const nowMs = Date.now();
  const slideDesignsMap = (slideDesignSetting?.value || {}) as Record<string, HeroBanner["design"]>;
  const initialBanners: HeroBanner[] = ((rawBanners ?? []) as HeroBanner[])
    .filter((b) => {
      if (!b.media_path?.trim()) return false;
      const startOk = !b.starts_at || new Date(b.starts_at).getTime() <= nowMs;
      const endOk = !b.ends_at || new Date(b.ends_at).getTime() >= nowMs;
      return startOk && endOk;
    })
    .map((b) => ({
      ...b,
      design: b.design || slideDesignsMap[b.id] || null,
    }));

  // 1. Fetch active categories (gracefully fallback if parent_id migration is not yet applied)
  let rawCategories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_path: string | null;
    sort_order: number;
    is_active: boolean;
    parent_id?: string | null;
  }> | null = null;

  const catWithParent = await supabase
    .from("categories")
    .select("id, name, slug, description, image_path, sort_order, is_active, parent_id")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (catWithParent.error) {
    const catFallback = await supabase
      .from("categories")
      .select("id, name, slug, description, image_path, sort_order, is_active")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    rawCategories = catFallback.data;
  } else {
    rawCategories = catWithParent.data;
  }

  const categories: RealCategory[] = (rawCategories ?? [])
    .filter((cat) => !cat.parent_id)
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      image_path: cat.image_path,
    }));

  // 2. Fetch active products with categories and images
  const { data: rawProducts } = await supabase
    .from("products")
    .select(
      `
      id,
      category_id,
      name,
      slug,
      sku,
      short_description,
      description,
      price,
      compare_at_price,
      stock_quantity,
      dimensions_cm,
      weight_kg,
      is_customisable,
      is_featured,
      sort_order,
      categories (id, name, slug),
      product_images (id, storage_path, alt_text, is_primary, sort_order)
    `
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const products: RealProduct[] = (
    (rawProducts ?? []) as unknown as SupabaseProductRow[]
  ).map((p) => {
    const sortedImages = [...(p.product_images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });

    const primaryStoragePath = sortedImages[0]?.storage_path;
    const imageUrl = getProductImageUrl(primaryStoragePath, supabaseUrl);
    const imageUrls =
      sortedImages.length > 0
        ? sortedImages.map((img) =>
          getProductImageUrl(img.storage_path, supabaseUrl)
        )
        : [imageUrl];

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      short_description: p.short_description,
      description: p.description || "",
      price: Number(p.price) || 0,
      compare_at_price: p.compare_at_price ? Number(p.compare_at_price) : null,
      stock_quantity: Number(p.stock_quantity) || 0,
      dimensions_cm: p.dimensions_cm || null,
      weight_kg: p.weight_kg ? Number(p.weight_kg) : null,
      is_customisable: Boolean(p.is_customisable),
      is_featured: Boolean(p.is_featured),
      category_name: p.categories?.name,
      category_slug: p.categories?.slug,
      category_id: p.category_id,
      image: imageUrl,
      images: imageUrls,
    };
  });

  // Calculate dynamic product counts for categories from real products
  const productCountMap = new Map<string, number>();
  products.forEach((p) => {
    if (p.category_id) {
      productCountMap.set(
        p.category_id,
        (productCountMap.get(p.category_id) ?? 0) + 1
      );
    }
  });

  const childrenByParentId = new Map<string, string[]>();
  (rawCategories ?? []).forEach((cat) => {
    if (cat.parent_id) {
      const list = childrenByParentId.get(cat.parent_id) ?? [];
      list.push(cat.id);
      childrenByParentId.set(cat.parent_id, list);
    }
  });

  const getRecursiveProductCount = (rootId: string): number => {
    const visited = new Set<string>();
    const stack = [rootId];
    let total = 0;
    while (stack.length > 0) {
      const currentId = stack.pop()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      total += productCountMap.get(currentId) ?? 0;
      const children = childrenByParentId.get(currentId);
      if (children) {
        for (const childId of children) {
          if (!visited.has(childId)) {
            stack.push(childId);
          }
        }
      }
    }
    return total;
  };

  const categoryShowcaseCards: CategoryWithCount[] = (rawCategories ?? [])
    .filter((cat) => cat.parent_id === null)
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image_path: cat.image_path,
      sort_order: cat.sort_order ?? 0,
      product_count: getRecursiveProductCount(cat.id),
      image_url: getProductImageUrl(cat.image_path, supabaseUrl),
      show_on_homepage:
        (cat as Record<string, unknown>).show_on_homepage !== false,
    }));

  // 3. Fetch General Store Settings (Contact channels, business address, announcements)
  let generalSettings: Record<string, unknown> | null = null;
  try {
    const { data: generalRow } = await supabase
      .from("store_settings")
      .select("value, setting_value")
      .eq("setting_key", "general_store_settings")
      .maybeSingle();

    if (generalRow) {
      generalSettings = (generalRow.value || generalRow.setting_value || null) as Record<string, unknown> | null;
    }
  } catch {
    generalSettings = null;
  }

  // 4. Fetch CMS Section Configuration (Respecting Admin Enables/Disables and Ordering)
  let dynamicSections: SectionConfigItem[] = [];
  let hasValidCmsConfig = false;

  try {
    const { data: cmsSetting } = await supabase
      .from("store_settings")
      .select("value, setting_value")
      .eq("setting_key", "homepage_sections_config")
      .maybeSingle();

    if (cmsSetting) {
      const val = cmsSetting.value || cmsSetting.setting_value;
      if (Array.isArray(val) && val.length > 0) {
        dynamicSections = (val as Array<Record<string, unknown>>).map((s, idx) => {
          const key = String(s.key || s.section_key || "");
          const sortOrder =
            typeof s.sortOrder === "number"
              ? s.sortOrder
              : typeof s.sort_order === "number"
                ? s.sort_order
                : idx + 1;

          return {
            key,
            isEnabled: s.isEnabled !== false && s.is_enabled !== false,
            sortOrder,
            content:
              typeof s.content === "object" && s.content !== null
                ? (s.content as Record<string, unknown>)
                : undefined,
          };
        });
        hasValidCmsConfig = true;
      }
    }

    if (!hasValidCmsConfig) {
      // Check homepage_sections table
      const { data: tableSections } = await supabase
        .from("homepage_sections")
        .select("section_key, is_enabled, sort_order, content")
        .order("sort_order", { ascending: true });

      if (tableSections && tableSections.length > 0) {
        dynamicSections = tableSections.map((s, idx) => ({
          key: s.section_key,
          isEnabled: Boolean(s.is_enabled),
          sortOrder: s.sort_order ?? idx + 1,
          content:
            typeof s.content === "object" && s.content !== null
              ? (s.content as Record<string, unknown>)
              : undefined,
        }));
        hasValidCmsConfig = true;
      }
    }
  } catch {
    hasValidCmsConfig = false;
  }

  // Use default homepage sections when no valid CMS configuration exists
  if (!hasValidCmsConfig || dynamicSections.length === 0) {
    dynamicSections = DEFAULT_SECTION_ORDER;
  } else {
    // If loading from legacy table records that predated new sections, merge default new sections
    for (const def of DEFAULT_SECTION_ORDER) {
      if (!dynamicSections.some((s) => s.key === def.key)) {
        dynamicSections.push(def);
      }
    }
  }

  // Respect admin settings: filter out disabled sections and sort strictly by configured sort_order
  const activeSections = dynamicSections
    .filter((sec) => sec.isEnabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Ensure emi_showcase appears immediately after hero_carousel and before trust_strip
  const emiIdx = activeSections.findIndex((s) => s.key === "emi_showcase");
  const heroIdx = activeSections.findIndex((s) => s.key === "hero_carousel");
  if (emiIdx !== -1 && heroIdx !== -1 && emiIdx !== heroIdx + 1) {
    const [emiSec] = activeSections.splice(emiIdx, 1);
    const newHeroIdx = activeSections.findIndex((s) => s.key === "hero_carousel");
    activeSections.splice(newHeroIdx + 1, 0, emiSec);
  }

  return (
    <main id="top" className="min-h-screen bg-[#FAF7F2] text-stone-900">
      {/* 1. Shared Header with Top Announcement Bar */}
      <StorefrontHeader settings={generalSettings ?? undefined} />

      {/* 2. Dynamically Rendered Homepage CMS Sections */}
      {activeSections.map((section) => {
        switch (section.key) {
          case "hero_carousel":
            return (
              <HomepageHero
                key="hero_carousel"
                content={section.content}
                initialBanners={initialBanners}
              />
            );

          case "trust_strip":
            return (
              <HomepageTrustStrip
                key="trust_strip"
                content={section.content}
              />
            );

          case "featured_products":
            return (
              <HomepageProductCollection
                key="featured_products"
                products={products}
                categories={categories}
                content={section.content}
              />
            );

          case "explore_models": {
            const exploreConfig = (section.content || {}) as ExploreModelsConfig;
            return (
              <HomepageExploreModels
                key="explore_models"
                products={products}
                config={{ ...exploreConfig, enabled: section.isEnabled !== false && exploreConfig.enabled !== false }}
              />
            );
          }
          case "standard_features": {
            return (
              <HomepageStandardFeatures
                key="standard_features"
                products={products}
                content={section.content}
              />
            );
          }

          case "brand_intro":
            return (
              <HomepageBrandIntro
                key="brand_intro"
                content={section.content}
              />
            );

          case "category_showcase":
            return (
              <HomepageCategoryShowcase
                key="category_showcase"
                categories={categoryShowcaseCards}
                content={section.content}
              />
            );

          case "why_calvin":
            return (
              <HomepageWhyCalvin
                key="why_calvin"
                content={section.content}
              />
            );

          case "how_it_works":
            return (
              <HomepageHowItWorks
                key="how_it_works"
                content={section.content}
              />
            );

          case "key_benefits":
            return (
              <HomepageKeyBenefits
                key="key_benefits"
                content={section.content}
              />
            );

          case "product_finder":
            return (
              <HomepageProductFinder
                key="product_finder"
                products={products}
                content={section.content}
              />
            );

          case "reviews":
            // Reviews component will return null if no verified reviews exist in DB
            return (
              <HomepageReviews
                key="reviews"
                content={section.content}
              />
            );

          case "emi_showcase":
            // EMI component will return null unless explicitly enabled with verified merchant offers
            return (
              <HomepageEmiShowcase
                key="emi_showcase"
                content={section.content}
              />
            );

          case "faq":
            return (
              <HomepageFaq
                key="faq"
                content={section.content}
              />
            );

          case "customer_support":
          case "newsletter":
            return (
              <HomepageContact
                key={section.key}
                content={section.content}
              />
            );

          default:
            return null;
        }
      })}

      {/* 3. Shared Footer */}
      <StorefrontFooter settings={generalSettings ?? undefined} />
    </main>
  );
  } catch (err: unknown) {
    console.error("HOMEPAGE RENDER ERROR DETECTED:", err);
    throw err;
  }
}
