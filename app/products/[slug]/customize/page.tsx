"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Layers,
  LoaderCircle,
  Package,
  Palette,
  Rotate3d,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Type,
  Wheat,
  Zap,
} from "lucide-react";

import { EditorCanvas } from "@/components/customizer/2d-editor-canvas";
import { ViewportPreview, type ViewportPreviewHandle } from "@/components/customizer/3d-viewport-preview";
import {
  StudioToolbarPanel,
  type StudioTemplateItem,
  type StudioToolKey,
} from "@/components/customizer/studio-toolbar-panel";
import { PHOTO_FRAME_OPTIONS, SOLID_SHAPE_OPTIONS } from "@/lib/customizer-shapes";
import type {
  CanvasLayer,
  TextLayer,
  PhotoLayer,
  ShapeLayer,
  PhotoFrameLayer,
  SolidShapeKind,
  PhotoFrameKind,
  FrontDoorTemplate,
  Product3DModel,
  ProductPrintableSurface,
} from "@/types/3d-model";

import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { supabase } from "@/lib/supabase/client";
import {
  computeDesignFingerprint,
  generateCartItemId,
  readSavedCart,
  saveCart,
  formatCustomisationSummary,
} from "@/lib/cart";
import type { CartItem } from "@/types/cart";
import { initialProducts } from "@/lib/mock-data";
import {
  type ProductCustomizationConfig,
  computeCustomizationPriceDelta,
  validateCustomizationSubmission,
} from "@/types/customization";
import { buildImmutableCustomizationSnapshot } from "@/lib/3d/order-snapshot";
import { renderCanonicalFlatArtworkDataUrl } from "@/lib/3d/canonical-artwork";
import { extractStoragePath, resolveCustomizationAssetUrl } from "@/lib/3d/storage-assets";
import { sanitizeLayersForLocalStorage } from "@/lib/3d/artwork-cache";

type ProductImage = {
  id: string;
  storage_path: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

type ProductVariant = {
  id: string;
  name: string;
  sku: string | null;
  price: number | null;
  stock_quantity: number;
  options: Record<string, unknown>;
  is_active: boolean;
  sort_order: number;
};

type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string | null;
  short_description: string | null;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  dimensions_cm: Record<string, string | number | null> | null;
  weight_kg: number | null;
  is_customisable: boolean;
  is_featured: boolean;
  customization_config: ProductCustomizationConfig | null;
  categories: { name: string } | null;
  product_images: ProductImage[];
  product_variants: ProductVariant[];
};

export type CustomizationStep = "options" | "personalise" | "preview" | "review";

interface StepConfig {
  id: CustomizationStep;
  stepNumber: number;
  title: string;
  shortTitle: string;
  subtitle: string;
}

const CUSTOMIZATION_STEPS: StepConfig[] = [
  {
    id: "options",
    stepNumber: 1,
    title: "1. Model & Options",
    shortTitle: "Options",
    subtitle: "Select machine options and configurations",
  },
  {
    id: "personalise",
    stepNumber: 2,
    title: "2. Personalise Door",
    shortTitle: "Artwork",
    subtitle: "Add custom inscription or photo onto door",
  },
  {
    id: "preview",
    stepNumber: 3,
    title: "3. 3D Inspection",
    shortTitle: "3D View",
    subtitle: "Explore your custom appliance in full 360°",
  },
  {
    id: "review",
    stepNumber: 4,
    title: "4. Review & Order",
    shortTitle: "Review",
    subtitle: "Confirm your build and add to cart",
  },
];

const DEFAULT_FALLBACK_CONFIG: ProductCustomizationConfig = {
  enabled: true,
  mode: "demonstration",
  allow_photo_upload: true,
  allow_text_tools: true,
  max_photo_size_mb: 10,
  max_text_layers: 5,
  fields: [],
};

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function storageImageUrl(path: string | null | undefined): string {
  if (!path) return "/images/calvin-aatamaker-logo.png";
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path
    .replace(/^\/+/, "")
    .replace(/^storage\/v1\/object\/public\/product-media\//, "")
    .replace(/^product-media\//, "");
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jxveftfkpmzevjimxzce.supabase.co";
  return `${base}/storage/v1/object/public/product-media/${clean}`;
}

/**
 * Generates an instantaneous client-side 2D preview thumbnail of the customized machine
 * with the selected finish, door panel, customer artwork, and official CALVIN logo applied.
 */
function generateDesignThumbnailDataUrl(
  layers: CanvasLayer[],
  finish = "matte_black",
  width = 280,
  height = 400
): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // 1. Studio Backdrop (Warm ivory #F5F3EF)
  ctx.fillStyle = "#F5F3EF";
  ctx.fillRect(0, 0, width, height);

  // 2. Soft Ground Contact Shadow
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(width / 2, height - 20, width * 0.38, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.fill();
  ctx.restore();

  // Machine Chassis Bounding Dimensions
  const machX = 35;
  const machY = 25;
  const machW = width - 70;
  const machH = height - 60;

  // 3. Sturdy Rubber Base Feet
  ctx.fillStyle = "#0E0E12";
  ctx.fillRect(machX + 10, machY + machH - 2, 20, 8);
  ctx.fillRect(machX + machW - 30, machY + machH - 2, 20, 8);

  // 4. Main Cabinet Body (Matte charcoal/black powder-coat)
  const bodyGrad = ctx.createLinearGradient(machX, machY, machX + machW, machY);
  bodyGrad.addColorStop(0, "#1F1F26");
  bodyGrad.addColorStop(0.5, "#282832");
  bodyGrad.addColorStop(1, "#18181F");

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(machX, machY, machW, machH, [8, 8, 4, 4]);
  ctx.fill();

  ctx.strokeStyle = "#383844";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 5. Top Lid / Stainless Steel Hopper Accent
  ctx.fillStyle = "#454552";
  ctx.fillRect(machX + 8, machY + 2, machW - 16, 6);
  ctx.fillStyle = "#A8A8B4";
  ctx.fillRect(machX + 16, machY + 3, machW - 32, 2);

  // 6. Front Door Panel
  const doorX = machX + 12;
  const doorY = machY + 16;
  const doorW = machW - 24;
  const doorH = machH - 32;

  // Door background matching selected finish
  let doorBase = "#191920";
  if (finish === "teak_grain") doorBase = "#8B4513";
  else if (finish === "royal_walnut") doorBase = "#4A2E18";
  else if (finish === "brushed_brass") doorBase = "#C5A059";

  const doorGrad = ctx.createLinearGradient(doorX, doorY, doorX, doorY + doorH);
  doorGrad.addColorStop(0, doorBase);
  doorGrad.addColorStop(1, finish === "matte_black" ? "#14141A" : doorBase);
  ctx.fillStyle = doorGrad;
  ctx.beginPath();
  ctx.roundRect(doorX, doorY, doorW, doorH, 4);
  ctx.fill();

  ctx.strokeStyle = finish === "brushed_brass" ? "#96782E" : "#2D2D38";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 7. Door Handle (Brushed stainless steel on right)
  const handleX = doorX + doorW - 8;
  const handleY = doorY + doorH * 0.35;
  const handleH = doorH * 0.28;
  ctx.fillStyle = "#8F909A";
  ctx.fillRect(handleX, handleY, 4, handleH);
  ctx.fillStyle = "#D4D4DC";
  ctx.fillRect(handleX + 1, handleY + 2, 2, handleH - 4);

  // 8. Printable Safe Area Sub-region inside Door
  const printMarginX = 6;
  const printMarginY = 8;
  const printX = doorX + printMarginX;
  const printY = doorY + printMarginY;
  const printW = doorW - printMarginX * 2 - 8;
  const printH = doorH - printMarginY * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(printX, printY, printW, printH);
  ctx.clip();

  const sorted = [...layers].filter((l) => l.visible).sort((a, b) => a.zIndex - b.zIndex);
  for (const layer of sorted) {
    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1.0;
    const lx = printX + layer.x * printW;
    const ly = printY + layer.y * printH;
    const lw = layer.width * printW;
    const lh = layer.height * printH;

    ctx.translate(lx + lw / 2, ly + lh / 2);
    if (layer.rotationDeg) {
      ctx.rotate((layer.rotationDeg * Math.PI) / 180);
    }

    if (layer.type === "photo") {
      const photoLayer = layer as { imageUrl: string; crop?: { x: number; y: number; width: number; height: number } };
      const domImg = document.querySelector(`img[src="${photoLayer.imageUrl}"]`) as HTMLImageElement | null;
      if (domImg && domImg.complete && domImg.naturalWidth > 0) {
        if (photoLayer.crop) {
          const sx = Math.max(0, photoLayer.crop.x * domImg.naturalWidth);
          const sy = Math.max(0, photoLayer.crop.y * domImg.naturalHeight);
          const sw = Math.min(domImg.naturalWidth - sx, photoLayer.crop.width * domImg.naturalWidth);
          const sh = Math.min(domImg.naturalHeight - sy, photoLayer.crop.height * domImg.naturalHeight);
          ctx.drawImage(domImg, sx, sy, sw, sh, -lw / 2, -lh / 2, lw, lh);
        } else {
          ctx.drawImage(domImg, -lw / 2, -lh / 2, lw, lh);
        }
      } else {
        ctx.fillStyle = "#2D3748";
        ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
        ctx.strokeStyle = "#D97706";
        ctx.lineWidth = 1;
        ctx.strokeRect(-lw / 2, -lh / 2, lw, lh);
        ctx.fillStyle = "#F7FAFC";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("📷 Bespoke Photo", 0, 3);
      }
    } else if (layer.type === "text") {
      const textL = layer as TextLayer;
      ctx.fillStyle = textL.fillColorHex || "#FFFFFF";
      const fontSize = Math.max(9, (textL.fontSizePt || 24) * (printH / 620));
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.textAlign = (textL.textAlign as CanvasTextAlign) || "center";
      ctx.textBaseline = "middle";
      ctx.fillText(textL.text || "", 0, 0);
    }
    ctx.restore();
  }
  ctx.restore();

  // 9. Official CALVIN Brand Logo at Upper Center of Door
  const logoW = Math.min(68, doorW * 0.44);
  const logoH = logoW * (30 / 120);
  const logoX = doorX + (doorW - logoW) / 2;
  const logoY = doorY + 8;

  ctx.fillStyle = "rgba(18, 18, 22, 0.95)";
  ctx.beginPath();
  ctx.roundRect(logoX - 4, logoY - 2, logoW + 8, logoH + 4, 3);
  ctx.fill();
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 0.8;
  ctx.stroke();

  const logoDom = document.querySelector(`img[src*="calvin-aatamaker-logo.png"]`) as HTMLImageElement | null;
  if (logoDom && logoDom.complete && logoDom.naturalWidth > 0) {
    ctx.drawImage(logoDom, logoX, logoY, logoW, logoH);
  } else {
    ctx.fillStyle = "#F59E0B";
    ctx.font = "bold 9px 'Cinzel', serif, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CALVIN", logoX + logoW / 2, logoY + logoH / 2);
  }

  return canvas.toDataURL("image/png");
}

function PersonalizationStudioContent() {
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;

  const initialVariantParam = searchParams.get("variant") || "";
  const initialQuantityParam = parseInt(searchParams.get("quantity") || "1", 10);
  const editDesignIdParam = searchParams.get("editDesignId") || "";

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariantParam);
  const [quantity, setQuantity] = useState(Number.isNaN(initialQuantityParam) ? 1 : Math.max(1, initialQuantityParam));
  const [customValues, setCustomValues] = useState<Record<string, string | number | boolean | null>>({});
  const [validationError, setValidationError] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [savingDesign, setSavingDesign] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeDesignId, setActiveDesignId] = useState<string>(editDesignIdParam || "");
  const viewportRef = useRef<ViewportPreviewHandle>(null);

  // Stepper State (Guided 4-Step Customer Journey)
  const [currentStep, setCurrentStep] = useState<CustomizationStep>("options");
  const [visualStageMode, setVisualStageMode] = useState<"3d" | "2d" | "photos">("2d");
  const [activeStudioTool, setActiveStudioTool] = useState<StudioToolKey | null>(null);
  const [selectedStudioLayerId, setSelectedStudioLayerId] = useState<string | null>(null);
  const [studioBgColor, setStudioBgColor] = useState<string>("#FFFFFF");

  // 3D Model & Printable Surface State
  const [modelProfile, setModelProfile] = useState<Product3DModel | null>(null);
  const [surfaceProfile, setSurfaceProfile] = useState<ProductPrintableSurface | null>(null);
  const [canvasLayers, setCanvasLayers] = useState<CanvasLayer[]>([]);

  const loadProduct = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError("");

    const selectFieldsWithConfig = `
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
      customization_config,
      categories(name),
      product_images(
        id,
        storage_path,
        alt_text,
        is_primary,
        sort_order
      ),
      product_variants(
        id,
        name,
        sku,
        price,
        stock_quantity,
        options,
        is_active,
        sort_order
      )
    `;

    const selectFieldsWithoutConfig = `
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
      categories(name),
      product_images(
        id,
        storage_path,
        alt_text,
        is_primary,
        sort_order
      ),
      product_variants(
        id,
        name,
        sku,
        price,
        stock_quantity,
        options,
        is_active,
        sort_order
      )
    `;

    try {
      let queryResult = await supabase
        .from("products")
        .select(selectFieldsWithConfig)
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (queryResult.error && queryResult.error.message.includes("customization_config")) {
        console.warn("customization_config column pending migration, querying base product columns:", queryResult.error.message);
        queryResult = await supabase
          .from("products")
          .select(selectFieldsWithoutConfig)
          .eq("slug", slug)
          .eq("is_active", true)
          .maybeSingle();
      }

      if (!queryResult.data && !queryResult.error && slug === "compact-domestic-aatamaker") {
        let altResult = await supabase
          .from("products")
          .select(selectFieldsWithConfig)
          .ilike("slug", "compact-domestic-aatamaker%")
          .eq("is_active", true)
          .limit(1)
          .maybeSingle();

        if (altResult.error && altResult.error.message.includes("customization_config")) {
          altResult = await supabase
            .from("products")
            .select(selectFieldsWithoutConfig)
            .ilike("slug", "compact-domestic-aatamaker%")
            .eq("is_active", true)
            .limit(1)
            .maybeSingle();
        }

        if (altResult.data) {
          queryResult = altResult;
        }
      }

      const { data, error: queryError } = queryResult;

      const isLocalDev =
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1" ||
          process.env.NODE_ENV === "development");
      const isDemoSlug =
        slug.includes("compact-domestic-aatamaker") ||
        slug === "calvin-compact-01" ||
        slug.includes("mini-compact");

      if (queryError) {
        if (isLocalDev && isDemoSlug) {
          console.warn("Local dev fallback for demonstration slug due to DB error:", slug, queryError.message);
        } else {
          setError(`Unable to load customizable product: ${queryError.message}`);
          setLoading(false);
          return;
        }
      }

      if (!data) {
        if (!isLocalDev || !isDemoSlug) {
          setError("This product is unavailable or could not be found.");
          setLoading(false);
          return;
        }
      }

      let typedProduct: Product;

      if (!data) {
        console.warn("Customization product query fallback to demo catalog:", slug);
        const isMini = slug.includes("mini-compact");
        const fallback = isMini
          ? {
              id: "aat-002",
              name: "CALVIN Mini Compact Domestic Flour Mill",
              slug: slug,
              category: "Compact range",
              description: "Ultra-compact kitchen tabletop flour mill for small modern families.",
              price: 14999,
              image: "/images/compact-atta-chakki.jpeg",
              dimensions: { height: "65 cm", width: "35 cm", depth: "28 cm" },
              badge: "Tabletop model",
              customisable: true,
              active: true,
              stock: 8,
            }
          : (initialProducts.find((p) => p.slug === slug || slug.includes(p.slug)) || initialProducts[0]);
        typedProduct = {
          id: fallback.id,
          category_id: null,
          name: fallback.name,
          slug: fallback.slug,
          sku: isMini ? "CALVIN-MINI-01" : "CALVIN-COMPACT-01",
          short_description: fallback.description,
          description: fallback.description,
          price: fallback.price,
          compare_at_price: null,
          stock_quantity: fallback.stock,
          dimensions_cm: fallback.dimensions
            ? {
              height: fallback.dimensions.height.replace(/[^0-9.]/g, ""),
              width: fallback.dimensions.width.replace(/[^0-9.]/g, ""),
              depth: fallback.dimensions.depth.replace(/[^0-9.]/g, ""),
            }
            : null,
          weight_kg: null,
          is_customisable: true,
          is_featured: true,
          customization_config: DEFAULT_FALLBACK_CONFIG,
          categories: { name: fallback.category },
          product_images: [{ id: "img-1", storage_path: fallback.image, alt_text: fallback.name, is_primary: true, sort_order: 1 }],
          product_variants: [],
        };
      } else {
        const sortedImages = [...(data.product_images ?? [])].sort((a, b) => {
          if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
          return (a.sort_order ?? 0) - (b.sort_order ?? 0);
        });

        const sortedVariants = [...(data.product_variants ?? [])]
          .filter((v) => v.is_active)
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

        const rawData = data as Record<string, unknown>;
        typedProduct = {
          ...data,
          customization_config: (rawData.customization_config as ProductCustomizationConfig | null) ?? null,
          categories: (Array.isArray(data.categories) ? data.categories[0] : data.categories) as { name: string } | null,
          price: Number(data.price),
          compare_at_price: data.compare_at_price ? Number(data.compare_at_price) : null,
          stock_quantity: Number(data.stock_quantity),
          product_images: sortedImages,
          product_variants: sortedVariants,
        };
      }

      setProduct(typedProduct);

      // Fetch 3D Model and Printable Surface Profile
      try {
        let loadedModel: Product3DModel | null = null;
        let loadedSurface: ProductPrintableSurface | null = null;

        const configuredModelId = typedProduct.customization_config?.model_id;
        const configuredSurfaceId = typedProduct.customization_config?.surface_id;

        // 1. Try fetching assigned model by ID if specified in product customization_config
        if (configuredModelId) {
          const { data: byId } = await supabase
            .from("product_3d_models")
            .select("*")
            .eq("id", configuredModelId)
            .maybeSingle();
          if (byId) loadedModel = byId as Product3DModel;
        }

        // 2. Fallback: query latest model linked by product_id
        if (!loadedModel) {
          const { data: byProd } = await supabase
            .from("product_3d_models")
            .select("*")
            .eq("product_id", typedProduct.id)
            .order("version", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (byProd) loadedModel = byProd as Product3DModel;
        }

        // 3. Fetch printable surface profile
        if (loadedModel) {
          if (configuredSurfaceId) {
            const { data: sById } = await supabase
              .from("product_printable_surfaces")
              .select("*")
              .eq("id", configuredSurfaceId)
              .maybeSingle();
            if (sById) loadedSurface = sById as ProductPrintableSurface;
          }
          if (!loadedSurface) {
            const { data: sByModel } = await supabase
              .from("product_printable_surfaces")
              .select("*")
              .eq("model_id", loadedModel.id)
              .maybeSingle();
            if (sByModel) loadedSurface = sByModel as ProductPrintableSurface;
          }
        }

        // 4. Backward Compatibility: If no DB model assigned, preserve prototype for compact product family
        const isCompactFamily =
          (typedProduct.slug.includes("compact-domestic-aatamaker") ||
            typedProduct.slug === "calvin-compact-01" ||
            (typedProduct.sku ? typedProduct.sku.toUpperCase().includes("COMPACT") : false)) &&
          !typedProduct.slug.includes("mini-compact");

        if (loadedModel) {
          setModelProfile(loadedModel);
          setSurfaceProfile(loadedSurface);
        } else if (isCompactFamily) {
          setModelProfile({
            id: "m-compact-01",
            product_id: typedProduct.id,
            model_code: "CALVIN-COMPACT-01",
            name: "CALVIN Compact Domestic Flour Mill",
            version: 1,
            status: "draft",
            is_active: true,
            dimensions_mm: { width: 480, height: 880, depth: 340 },
            glb_storage_path: "/models/calvin-compact-01-photoreal-v11.glb",
            thumbnail_path: "/models/renders/perspective_3qtr.png",
            front_mesh_name: "Front_Print_Surface",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
          setSurfaceProfile({
            id: "s-front-01",
            model_id: "m-compact-01",
            surface_key: "front_door_panel",
            surface_name: "Front Door Panel",
            mesh_target_name: "Front_Print_Surface",
            material_slot_name: "mat_front_print",
            physical_width_mm: 380,
            physical_height_mm: 620,
            safe_margins_mm: { top: 15, bottom: 25, left: 15, right: 15, bleed: 3 },
            fixed_branding: {
              enabled: true,
              locked: true,
              brand_text: "CALVIN",
              position: "top_center",
              offset_x_mm: 0,
              offset_y_mm: 35,
              width_mm: 120,
              height_mm: 30,
            },
            uv_mapping: { uv_channel: 0, u_min: 0, u_max: 1, v_min: 0, v_max: 1, flip_y: false, rotation_deg: 0 },
            cutout_zones: [],
            status: "calibrated",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        } else {
          // Explicit unassigned state: Product isolation
          setModelProfile(null);
          setSurfaceProfile(null);
        }
      } catch (mErr) {
        console.warn("3D model registry lookup skipped:", mErr);
      }

      // Variant parameter matching
      const availableVariants = typedProduct.product_variants || [];
      const matchedVariant = availableVariants.find((v) => v.id === initialVariantParam);
      if (matchedVariant) {
        setSelectedVariantId(matchedVariant.id);
      } else {
        const firstAvailable = availableVariants.find((v) => v.stock_quantity > 0) || availableVariants[0];
        if (firstAvailable) setSelectedVariantId(firstAvailable.id);
      }

      // Initialize default selections
      const config = typedProduct.customization_config?.enabled && typedProduct.customization_config?.fields?.length
        ? typedProduct.customization_config
        : DEFAULT_FALLBACK_CONFIG;

      const initialValues: Record<string, string | number | boolean | null> = {};
      for (const field of config.fields) {
        if (field.required && field.options && field.options.length > 0) {
          initialValues[field.id] = field.options[0].value;
        } else {
          initialValues[field.id] = "";
        }
      }
      setCustomValues(initialValues);

      const restoreDesignLayers = async (prod: Product) => {
        if (typeof window === "undefined") return;
        try {
          const rawSaved = localStorage.getItem("calvin-customer-designs");
          let loadedLayers: CanvasLayer[] | null = null;
          let loadedOptions: Record<string, string | number | boolean | null> | null = null;
          let loadedDesignId: string | null = null;

          if (rawSaved) {
            const parsed = JSON.parse(rawSaved) as Record<
              string,
              {
                layers?: CanvasLayer[];
                options?: Record<string, string | number | boolean | null>;
                designId?: string;
              }
            >;
            const targetDesign = editDesignIdParam
              ? parsed[editDesignIdParam]
              : (parsed[prod.id] ||
                parsed[prod.slug] ||
                (slug ? parsed[slug] : null));
            if (targetDesign && Array.isArray(targetDesign.layers)) {
              loadedLayers = targetDesign.layers;
              loadedOptions = targetDesign.options || null;
              loadedDesignId = targetDesign.designId || null;
            }
          }

          if (!loadedLayers) {
            try {
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                const query = supabase
                  .from("customer_designs")
                  .select("id, design_data")
                  .eq("customer_id", user.id)
                  .order("updated_at", { ascending: false });

                if (editDesignIdParam) {
                  query.eq("id", editDesignIdParam);
                } else {
                  query.eq("product_id", prod.id).limit(1);
                }

                const { data: dbDesigns } = await query;
                if (dbDesigns && dbDesigns.length > 0) {
                  const dbDesign = dbDesigns[0];
                  const data = dbDesign.design_data as {
                    layers?: CanvasLayer[];
                    options?: Record<string, string | number | boolean | null>;
                  };
                  if (data?.layers && Array.isArray(data.layers)) {
                    loadedLayers = data.layers;
                    loadedOptions = data.options || null;
                    loadedDesignId = dbDesign.id;
                  }
                }
              }
            } catch (dbErr) {
              console.warn("Could not check customer_designs:", dbErr);
            }
          }

          if (loadedLayers && Array.isArray(loadedLayers)) {
            const restoredLayers: CanvasLayer[] = loadedLayers.map((l) => {
              if (l.type === "photo") {
                const p = l as PhotoLayer;
                const permanentPath = p.storagePath || extractStoragePath(p.imageUrl) || "";
                const freshUrl = resolveCustomizationAssetUrl(permanentPath || p.imageUrl);
                return {
                  ...p,
                  storagePath: permanentPath || p.storagePath,
                  imageUrl: freshUrl || p.imageUrl,
                };
              }
              return l;
            });

            setCanvasLayers(restoredLayers);
            if (loadedOptions) {
              setCustomValues((prev) => ({ ...prev, ...loadedOptions }));
            }
            if (loadedDesignId) {
              setActiveDesignId(loadedDesignId);
            }
          }
        } catch (e) {
          console.warn("Could not load cached design:", e);
        }
      };

      await restoreDesignLayers(typedProduct);
    } catch (err: unknown) {
      console.warn("Product loading fallback:", err);
      setError("Unable to load product personalisation studio. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [slug, initialVariantParam, editDesignIdParam]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  // Selected variant details
  const selectedVariant = useMemo(() => {
    if (!product || !selectedVariantId) return null;
    return product.product_variants.find((v) => v.id === selectedVariantId) || null;
  }, [product, selectedVariantId]);

  // Resolved customization configuration
  const activeConfig: ProductCustomizationConfig = useMemo(() => {
    if (product?.customization_config?.enabled) {
      return {
        ...product.customization_config,
        fields: Array.isArray(product.customization_config.fields) ? product.customization_config.fields : [],
      };
    }
    return DEFAULT_FALLBACK_CONFIG;
  }, [product]);

  // Determine whether this product supports an options/finish configuration step
  const hasOptionsStep = useMemo(() => {
    const hasVariants = (product?.product_variants?.length ?? 0) > 0;
    const hasConfigFields = (activeConfig.fields?.length ?? 0) > 0;
    return hasVariants || hasConfigFields;
  }, [product, activeConfig]);

  // Dynamic step configuration based on supported options
  const steps = useMemo<StepConfig[]>(() => {
    if (hasOptionsStep) {
      return CUSTOMIZATION_STEPS;
    }
    return [
      {
        id: "personalise",
        stepNumber: 1,
        title: "1. Personalise Door",
        shortTitle: "Artwork",
        subtitle: "Add custom inscription or photo onto door",
      },
      {
        id: "preview",
        stepNumber: 2,
        title: "2. 3D Inspection",
        shortTitle: "3D View",
        subtitle: "Explore your custom appliance in full 360°",
      },
      {
        id: "review",
        stepNumber: 3,
        title: "3. Review & Order",
        shortTitle: "Review",
        subtitle: "Confirm your build and add to cart",
      },
    ];
  }, [hasOptionsStep]);

  // Automatically advance to personalise if options step is not supported
  useEffect(() => {
    if (product && !hasOptionsStep && currentStep === "options") {
      setCurrentStep("personalise");
    }
  }, [product, hasOptionsStep, currentStep]);

  // Price calculations
  const basePrice = selectedVariant?.price !== null && selectedVariant?.price !== undefined
    ? Number(selectedVariant.price)
    : Number(product?.price || 0);

  const customizationPriceDelta = useMemo(() => {
    return computeCustomizationPriceDelta(activeConfig, customValues);
  }, [activeConfig, customValues]);

  const finalUnitPrice = basePrice + customizationPriceDelta;
  const currentStock = selectedVariant ? selectedVariant.stock_quantity : (product?.stock_quantity ?? 0);
  const isAvailable = currentStock > 0;

  // Selected cabinet finish key for texture mapping (only if defined in product fields)
  const hasFinishField = (activeConfig.fields || []).some((f) => f.id === "front_panel_finish");
  const selectedFinish =
    hasFinishField &&
      typeof customValues.front_panel_finish === "string" &&
      customValues.front_panel_finish
      ? customValues.front_panel_finish
      : undefined;

  // Verified dimensions and weight formatting
  const formattedDimensions = useMemo(() => {
    if (product?.dimensions_cm && typeof product.dimensions_cm === "object") {
      const d = product.dimensions_cm as Record<string, unknown>;
      const width = d.width ? String(d.width).trim() : null;
      const depth = d.depth ? String(d.depth).trim() : null;
      const height = d.height ? String(d.height).trim() : null;
      if (width && depth && height) {
        return `${width} × ${depth} × ${height} cm`;
      }
    }
    if (modelProfile?.dimensions_mm) {
      const { width, depth, height } = modelProfile.dimensions_mm;
      if (width && depth && height) {
        return `${width} × ${depth} × ${height} mm`;
      }
    }
    return null;
  }, [product, modelProfile]);

  const formattedWeight = useMemo(() => {
    if (typeof product?.weight_kg === "number" && product.weight_kg > 0) {
      return `${product.weight_kg} kg`;
    }
    return null;
  }, [product]);

  function handleFieldValueChange(fieldId: string, val: string | number | boolean | null) {
    setCustomValues((prev) => ({ ...prev, [fieldId]: val }));
    setValidationError("");
  }

  function handleReset() {
    const resetValues: Record<string, string | number | boolean | null> = {};
    for (const field of activeConfig.fields) {
      if (field.required && field.options && field.options.length > 0) {
        resetValues[field.id] = field.options[0].value;
      } else {
        resetValues[field.id] = "";
      }
    }
    setCustomValues(resetValues);
    setCanvasLayers([]);
    setValidationError("");
    showToast("Design reset to standard factory finish.");
  }

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }

  // Synchronize visual stage mode with current step
  useEffect(() => {
    if (currentStep === "personalise") {
      setVisualStageMode("2d");
    } else if (currentStep === "preview" || currentStep === "review") {
      setVisualStageMode("3d");
    }
  }, [currentStep]);

  async function uploadPreviewToStorage(
    dataUrl: string,
    designId: string
  ): Promise<{ url: string; storagePath: string; error?: string }> {
    if (!dataUrl || !dataUrl.startsWith("data:")) return { url: dataUrl, storagePath: dataUrl };
    try {
      const res = await fetch("/api/customizations/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "preview",
          dataUrl,
          designId,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (typeof json.url === "string" && json.url.length > 0) {
          return {
            url: json.url,
            storagePath: typeof json.storagePath === "string" ? json.storagePath : json.url,
          };
        }
      }
      return { url: dataUrl, storagePath: "", error: "Upload failed on server." };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      console.warn("Preview storage upload fallback to local dataUrl:", err);
      return { url: dataUrl, storagePath: "", error: msg };
    }
  }

  async function uploadArtworkToStorage(
    dataUrl: string,
    designId: string
  ): Promise<{ url: string; storagePath: string; error?: string }> {
    if (!dataUrl || !dataUrl.startsWith("data:")) return { url: dataUrl, storagePath: dataUrl };
    try {
      const res = await fetch("/api/customizations/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "artwork",
          dataUrl,
          designId,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (typeof json.url === "string" && json.url.length > 0) {
          return {
            url: json.url,
            storagePath: typeof json.storagePath === "string" ? json.storagePath : json.url,
          };
        }
      }
      return { url: dataUrl, storagePath: "", error: "Upload failed on server." };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      console.warn("Artwork storage upload fallback to local dataUrl:", err);
      return { url: dataUrl, storagePath: "", error: msg };
    }
  }

  async function persistDesignRecord(
    designId: string,
    previewUrl: string,
    storagePath?: string,
    artworkPath?: string
  ) {
    if (!product) return;
    try {
      const permanentPath = storagePath || previewUrl;
      const persistentLayers = canvasLayers.map((l) => {
        if (l.type === "photo") {
          const p = l as PhotoLayer;
          const extracted = p.storagePath || extractStoragePath(p.imageUrl) || "";
          return {
            ...p,
            storagePath: extracted || p.storagePath,
            // If imageUrl is raw dataUrl > 50KB, strip from localStorage copy to prevent quota error
            imageUrl: extracted || (p.imageUrl.startsWith("data:") && p.imageUrl.length > 50000 ? "" : p.imageUrl),
          };
        }
        return l;
      });

      const designDoc = {
        designId,
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        modelCode: modelProfile?.model_code || "CALVIN-COMPACT-01",
        surfaceKey: surfaceProfile?.surface_key || "front_door_panel",
        layers: persistentLayers,
        options: customValues,
        mode: "demonstration",
        previewUrl,
        storagePath: permanentPath,
        artworkPath: artworkPath || null,
        updatedAt: new Date().toISOString(),
      };

      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("calvin-customer-designs");
          const store = raw ? JSON.parse(raw) : {};
          store[designId] = designDoc;
          store[product.id] = designDoc;
          if (product.slug) {
            store[product.slug] = designDoc;
          }
          localStorage.setItem("calvin-customer-designs", JSON.stringify(store));
        } catch (storageErr) {
          console.warn("LocalStorage save design draft quota warning:", storageErr);
        }
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("customer_designs").upsert({
          id: designId,
          customer_id: user.id,
          product_id: product.id,
          model_id: modelProfile?.id || null,
          surface_id: surfaceProfile?.id || null,
          design_title: `${product.name} Custom Prototype Design`,
          design_data: {
            version: 1,
            model_code: modelProfile?.model_code || "CALVIN-COMPACT-01",
            surface_key: surfaceProfile?.surface_key || "front_door_panel",
            layers: persistentLayers,
            options: customValues,
            mode: "demonstration",
            flat_artwork_path: artworkPath || null,
          },
          preview_thumbnail_path: permanentPath,
          status: "cart",
          updated_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn("Design persistence warning:", err);
    }
  }

  async function handleSaveDesign() {
    if (!product) return;
    setSavingDesign(true);
    const designId = activeDesignId || crypto.randomUUID();
    setActiveDesignId(designId);

    let rawPreview = "";
    try {
      if (viewportRef.current) {
        const snap = await viewportRef.current.capture3DSnapshot();
        if (snap) rawPreview = snap;
      }
    } catch (e) {
      console.warn("3D snapshot capture error during save:", e);
    }
    if (!rawPreview) {
      rawPreview = generateDesignThumbnailDataUrl(canvasLayers, selectedFinish);
    }

    let rawArtwork = "";
    try {
      if (viewportRef.current?.captureFlatArtworkSnapshot) {
        const snap = await viewportRef.current.captureFlatArtworkSnapshot();
        if (snap) rawArtwork = snap;
      }
    } catch (e) {
      console.warn("Flat artwork snapshot error:", e);
    }
    if (!rawArtwork) {
      rawArtwork = await renderCanonicalFlatArtworkDataUrl(canvasLayers, {
        finish: selectedFinish,
      });
    }

    const [previewResult, artworkResult] = await Promise.all([
      uploadPreviewToStorage(rawPreview, designId),
      uploadArtworkToStorage(rawArtwork, designId),
    ]);

    await persistDesignRecord(
      designId,
      previewResult.url,
      previewResult.storagePath,
      artworkResult.storagePath
    );
    setSavingDesign(false);
    if (previewResult.error || artworkResult.error) {
      showToast("Design saved locally in browser drafts (cloud sync pending).");
    } else {
      showToast("✓ Custom design saved to your drafts!");
    }
  }

  async function executeAddToCartOrBuyNow(isBuyNow = false) {
    if (!product || addingToCart || buyingNow) return;

    // Check if any visible photo layer is still uploading to cloud storage
    const pendingPhotoUpload = canvasLayers.some(
      (l) => l.visible && l.type === "photo" && !(l as PhotoLayer).storagePath && (l as PhotoLayer).imageUrl.startsWith("blob:")
    );
    if (pendingPhotoUpload) {
      setValidationError("Please wait a moment while your artwork finishes uploading to cloud storage.");
      setCurrentStep("personalise");
      return;
    }

    const validation = validateCustomizationSubmission(activeConfig, customValues);
    if (!validation.valid) {
      setValidationError(validation.error);
      if (hasOptionsStep) {
        setCurrentStep("options");
      } else {
        setCurrentStep("personalise");
      }
      return;
    }

    if (isBuyNow) setBuyingNow(true);
    else setAddingToCart(true);
    setValidationError("");

    try {
      const savedItems = readSavedCart();
      const variant = selectedVariant;
      const cleanVariantId = variant?.id ?? null;

      const currentFingerprint = computeDesignFingerprint(
        product.id,
        cleanVariantId,
        canvasLayers,
        customValues
      );

      const existingMatchingItem = savedItems.find(
        (it) =>
          it.isCustomized &&
          it.productId === product.id &&
          (it.variantId ?? null) === cleanVariantId &&
          it.customisationDetails?._design_fingerprint === currentFingerprint
      );

      const designId = existingMatchingItem?.designId || crypto.randomUUID();
      setActiveDesignId(designId);

      let rawPreview = "";
      try {
        if (viewportRef.current) {
          const snap = await viewportRef.current.capture3DSnapshot();
          if (snap) rawPreview = snap;
        }
      } catch (e) {
        console.warn("3D snapshot error:", e);
      }
      if (!rawPreview) {
        rawPreview = generateDesignThumbnailDataUrl(canvasLayers, selectedFinish);
      }

      let rawArtwork = "";
      try {
        if (viewportRef.current?.captureFlatArtworkSnapshot) {
          const snap = await viewportRef.current.captureFlatArtworkSnapshot();
          if (snap) rawArtwork = snap;
        }
      } catch (e) {
        console.warn("Flat artwork error:", e);
      }
      if (!rawArtwork) {
        rawArtwork = await renderCanonicalFlatArtworkDataUrl(canvasLayers, {
          finish: selectedFinish,
        });
      }

      const [previewResult, artworkResult] = await Promise.all([
        uploadPreviewToStorage(rawPreview, designId),
        uploadArtworkToStorage(rawArtwork, designId),
      ]);
      const previewThumbnail = previewResult.url;

      // Sanitize layers to ensure 5MB-10MB base64 data URLs are stripped from localStorage snapshot
      const sanitizedLayers = sanitizeLayersForLocalStorage(
        canvasLayers as unknown as Array<Record<string, unknown>>
      );

      const snapshot = buildImmutableCustomizationSnapshot({
        designId,
        designFingerprint: currentFingerprint,
        mode: "demonstration",
        modelCode: modelProfile?.model_code || "CALVIN-COMPACT-01",
        surfaceKey: surfaceProfile?.surface_key || "front_door_panel",
        surfaceDimensionsMm: {
          width: surfaceProfile?.physical_width_mm || 380,
          height: surfaceProfile?.physical_height_mm || 620,
        },
        layers: sanitizedLayers,
        options: validation.cleanValues,
        priceDelta: customizationPriceDelta,
        summary: formatCustomisationSummary(validation.cleanValues),
        previewStoragePath: previewResult.storagePath || "",
        previewImage: previewResult.url,
        flatArtworkStoragePath: artworkResult.storagePath || "",
        flatArtworkUrl: artworkResult.url,
      });

      await persistDesignRecord(
        designId,
        previewResult.url,
        previewResult.storagePath,
        artworkResult.storagePath
      );

      const cleanCustomDetails: Record<string, string | number | boolean | null> = {
        ...validation.cleanValues,
        _design_id: designId,
        _design_fingerprint: currentFingerprint,
        _model_code: modelProfile?.model_code || "CALVIN-COMPACT-01",
        _surface_key: surfaceProfile?.surface_key || "front_door_panel",
        _layers_count: canvasLayers.filter((l) => l.visible).length,
        _mode: "demonstration",
        _preview_storage_path: previewResult.storagePath || "",
        _preview_thumbnail_path: previewResult.storagePath || "",
        _preview_image: previewResult.url,
        _flat_artwork_path: artworkResult.storagePath || "",
        _flat_artwork_storage_path: artworkResult.storagePath || "",
        _flat_artwork_url: artworkResult.url,
        _customization_summary: `${canvasLayers.filter((l) => l.visible).length} Custom Layer(s)`,
        _snapshot: JSON.stringify(snapshot),
        _snapshot_version: 1,
      };

      const summary = formatCustomisationSummary(cleanCustomDetails);

      const cartItemId = generateCartItemId(
        product.id,
        cleanVariantId,
        cleanCustomDetails,
        designId
      );

      const existingIndex = savedItems.findIndex((it) => it.id === cartItemId);
      let nextItems: CartItem[];

      const newItem: CartItem = {
        id: cartItemId,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: previewThumbnail || (product.product_images[0]?.storage_path ? storageImageUrl(product.product_images[0]?.storage_path) : null),
        unitPrice: finalUnitPrice,
        baseUnitPrice: basePrice,
        customisationPriceDelta: customizationPriceDelta,
        customisationSummary: summary,
        quantity,
        variantId: variant?.id ?? null,
        variantName: variant?.name ?? null,
        sku: variant?.sku ?? product.sku,
        customisationDetails: cleanCustomDetails,
        availableStock: currentStock,
        isCustomized: true,
        designId,
        modelCode: modelProfile?.model_code || "CALVIN-COMPACT-01",
        modelVersion: modelProfile?.version || 1,
        surfaceKey: surfaceProfile?.surface_key || "front_door_panel",
        customPreviewUrl: previewThumbnail,
        customizationMode: "demonstration",
      };

      if (existingIndex >= 0) {
        nextItems = savedItems.map((it, idx) =>
          idx === existingIndex
            ? {
              ...it,
              quantity: Math.min(currentStock, it.quantity + quantity),
              unitPrice: finalUnitPrice,
              baseUnitPrice: basePrice,
              customisationPriceDelta: customizationPriceDelta,
              customisationSummary: summary,
              customPreviewUrl: previewThumbnail,
              customisationDetails: cleanCustomDetails,
            }
            : it
        );
      } else {
        nextItems = [...savedItems, newItem];
      }

      saveCart(nextItems);

      if (isBuyNow) {
        router.push("/checkout");
      } else {
        showToast("✓ Customized aatamaker added to your cart!");
        setTimeout(() => {
          router.push("/cart");
        }, 500);
      }
    } catch (err: unknown) {
      console.error("Failed to add customized item to cart:", err);
      setValidationError("Failed to add to cart. Please try again.");
    } finally {
      setAddingToCart(false);
      setBuyingNow(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex flex-col justify-between">
        <StorefrontHeader />
        <div className="flex flex-1 items-center justify-center py-24 text-stone-500">
          <LoaderCircle size={28} className="animate-spin text-[#b91f32] mr-3" />
          <span className="text-sm font-medium">Opening Personalisation Studio…</span>
        </div>
        <StorefrontFooter />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex flex-col justify-between">
        <StorefrontHeader />
        <div className="mx-auto max-w-xl py-20 px-4 text-center">
          <Package size={48} className="mx-auto text-stone-400 mb-4" />
          <h2 className="text-lg font-bold text-stone-800">Product Studio Unavailable</h2>
          <p className="mt-2 text-xs text-stone-500">{error || "Product not found."}</p>
          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
          >
            <ArrowLeft size={14} /> Back to Catalogue
          </Link>
        </div>
        <StorefrontFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col justify-between selection:bg-amber-100 selection:text-amber-900 pb-20 lg:pb-0">
      <StorefrontHeader />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-5 z-50 rounded-xl bg-stone-900 text-white px-4 py-3 shadow-2xl flex items-center gap-2 border border-stone-700 animate-slide-in">
          <BookmarkCheck size={16} className="text-emerald-400" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      <main className="mx-auto max-w-[1440px] w-full px-4 sm:px-6 py-4 sm:py-6 flex-1">
        {/* Navigation Breadcrumb & Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <Link
              href={`/products/${product.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 transition"
            >
              <ArrowLeft size={14} />
              <span>Back to Overview</span>
            </Link>
            <span className="text-stone-300">/</span>
            <span className="text-xs font-bold text-stone-900">
              Personalisation Studio
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveDesign}
              disabled={savingDesign}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition shadow-2xs"
            >
              {savingDesign ? <LoaderCircle size={13} className="animate-spin text-amber-600" /> : <Save size={13} />}
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition shadow-2xs"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MAIN WORKSPACE GRID                                                       */}
        {/* ========================================================================= */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ----------------------------------------------------------------------- */}
          {/* LEFT COLUMN: HERO 3D VIEWPORT / 2D CANVAS STAGE                         */}
          {/* ----------------------------------------------------------------------- */}
          <section className="lg:col-span-7 xl:col-span-7 space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-stone-200 bg-white p-3 sm:p-4 shadow-sm">
              {/* Viewport: 2D Editor Canvas */}
              {visualStageMode === "2d" && (
                <div className="mt-3 flex flex-col-reverse lg:flex-row gap-4 items-stretch lg:items-start">
                  <div className="w-full lg:w-auto shrink-0">
                    <StudioToolbarPanel
                      activeTool={activeStudioTool}
                      onSelectTool={setActiveStudioTool}
                      layers={canvasLayers}
                      selectedLayerId={selectedStudioLayerId}
                      onSelectLayer={setSelectedStudioLayerId}
                      onMoveLayer={(id, dir) => {
                        const idx = canvasLayers.findIndex((l) => l.id === id);
                        const target = idx + dir;
                        if (idx < 0 || target < 0 || target >= canvasLayers.length) return;
                        const next = [...canvasLayers];
                        [next[idx], next[target]] = [next[target], next[idx]];
                        setCanvasLayers(next.map((l, i) => ({ ...l, zIndex: i + 1 })));
                      }}
                      onToggleLayerVisibility={(id) =>
                        setCanvasLayers(
                          canvasLayers.map((l) =>
                            l.id === id ? { ...l, visible: l.visible === false ? true : false } : l
                          )
                        )
                      }
                      onToggleLayerLock={(id) =>
                        setCanvasLayers(
                          canvasLayers.map((l) =>
                            l.id === id ? { ...l, locked: !l.locked } : l
                          )
                        )
                      }
                      onDuplicateLayer={(id) => {
                        const src = canvasLayers.find((l) => l.id === id);
                        if (!src) return;
                        const copy: CanvasLayer = {
                          ...src,
                          id: `${src.id}-copy-${Date.now()}`,
                          name: `${src.name || src.type} Copy`,
                          x: Math.min(0.9, src.x + 0.04),
                          y: Math.min(0.9, src.y + 0.04),
                          zIndex: canvasLayers.length + 1,
                        };
                        setCanvasLayers([...canvasLayers, copy]);
                        setSelectedStudioLayerId(copy.id);
                      }}
                      onDeleteLayer={(id) =>
                        setCanvasLayers(canvasLayers.filter((l) => l.id !== id))
                      }
                      onUploadImage={(file) => {
                        const url = URL.createObjectURL(file);
                        const selectedFrame = canvasLayers.find(
                          (l): l is PhotoFrameLayer =>
                            l.id === selectedStudioLayerId && l.type === "photo_frame",
                        );
                        if (selectedFrame) {
                          setCanvasLayers(
                            canvasLayers.map((l) =>
                              l.id === selectedFrame.id
                                ? {
                                    ...selectedFrame,
                                    imageUrl: url,
                                    originalFilename: file.name,
                                    mimeType: file.type,
                                    fileSizeBytes: file.size,
                                    imageOffsetX: 0,
                                    imageOffsetY: 0,
                                    imageScale: 1,
                                  }
                                : l,
                            ),
                          );
                          return;
                        }
                        const layer: PhotoLayer = {
                          id: `photo-${Date.now()}`,
                          type: "photo",
                          name: file.name,
                          imageUrl: url,
                          x: 0.2,
                          y: 0.25,
                          width: 0.6,
                          height: 0.4,
                          sourceWidthPx: 1000,
                          sourceHeightPx: 1000,
                          rotationDeg: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          zIndex: canvasLayers.length + 1,
                        };
                        setCanvasLayers([...canvasLayers, layer]);
                        setSelectedStudioLayerId(layer.id);
                      }}
                      onAddText={(text, color) => {
                        if (!text.trim()) return;
                        const layer: TextLayer = {
                          id: `text-${Date.now()}`,
                          type: "text",
                          name: text.trim().slice(0, 20),
                          text: text.trim(),
                          fontFamily: "Playfair Display",
                          fontSizePt: 32,
                          fontWeight: "bold",
                          fillColorHex: color,
                          textAlign: "center",
                          x: 0.15,
                          y: 0.45,
                          width: 0.7,
                          height: 0.12,
                          rotationDeg: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          zIndex: canvasLayers.length + 1,
                        };
                        setCanvasLayers([...canvasLayers, layer]);
                        setSelectedStudioLayerId(layer.id);
                      }}
                      onUpdateTextLayer={(id, updates) => {
                        setCanvasLayers((prev) =>
                          prev.map((l) =>
                            l.id === id && l.type === "text"
                              ? {
                                  ...l,
                                  ...(updates.text !== undefined
                                    ? {
                                        text: updates.text,
                                        name: updates.text.trim().slice(0, 20) || l.name,
                                      }
                                    : {}),
                                  ...(updates.fillColorHex !== undefined
                                    ? { fillColorHex: updates.fillColorHex }
                                    : {}),
                                }
                              : l,
                          ),
                        );
                      }}
                      onAddShape={(shapeKind: SolidShapeKind) => {
                        const shapeOption = SOLID_SHAPE_OPTIONS.find((s) => s.id === shapeKind);
                        const baseLabel = shapeOption?.label ?? shapeKind;
                        const existingCount = canvasLayers.filter(
                          (l) => l.type === "shape" && l.shapeKind === shapeKind,
                        ).length;
                        const isOval = shapeKind === "oval";
                        const layer: ShapeLayer = {
                          id: `shape-${Date.now()}`,
                          type: "shape",
                          name: `${baseLabel} ${existingCount + 1}`,
                          shapeKind,
                          fillColorHex: "#414D43",
                          x: 0.32,
                          y: 0.36,
                          width: isOval ? 0.36 : 0.32,
                          height: isOval ? 0.16 : 0.2,
                          rotationDeg: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          zIndex: canvasLayers.length + 1,
                        };
                        setCanvasLayers([...canvasLayers, layer]);
                        setSelectedStudioLayerId(layer.id);
                      }}
                      onAddPhotoFrame={(frameKind: PhotoFrameKind) => {
                        const frameOption = PHOTO_FRAME_OPTIONS.find((f) => f.id === frameKind);
                        const existingCount = canvasLayers.filter(
                          (l) => l.type === "photo_frame",
                        ).length;
                        const isLandscape =
                          frameKind === "landscape_rect" || frameKind === "rounded_rect";
                        const isPortrait = frameKind === "portrait_rect";
                        const width = isLandscape ? 0.56 : isPortrait ? 0.36 : 0.44;
                        const height = isLandscape ? 0.24 : isPortrait ? 0.34 : 0.27;
                        const layer: PhotoFrameLayer = {
                          id: `frame-${Date.now()}`,
                          type: "photo_frame",
                          name: `Photo Frame ${existingCount + 1}${frameOption ? ` (${frameOption.label})` : ""}`,
                          frameKind,
                          imageOffsetX: 0,
                          imageOffsetY: 0,
                          imageScale: 1,
                          x: (1 - width) / 2,
                          y: 0.34,
                          width,
                          height,
                          rotationDeg: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          zIndex: canvasLayers.length + 1,
                        };
                        setCanvasLayers([...canvasLayers, layer]);
                        setSelectedStudioLayerId(layer.id);
                      }}
                      backgroundColor={studioBgColor}
                      onChangeBackground={setStudioBgColor}
                      onApplyTemplate={(tpl: FrontDoorTemplate | StudioTemplateItem | null) => {
                        if (!tpl) {
                          setCanvasLayers([]);
                          setStudioBgColor("#FFFFFF");
                          return;
                        }
                        if ("layers" in tpl) {
                          setStudioBgColor(tpl.background_color || "#FFFFFF");
                          const cloned = (tpl.layers || []).map((l, idx) => ({
                            ...l,
                            id: `tpl-${Date.now()}-${idx}`,
                          }));
                          setCanvasLayers(cloned);
                          const firstEditable = cloned.find((l) => !l.locked);
                          setSelectedStudioLayerId(firstEditable?.id ?? null);
                          return;
                        }
                        setStudioBgColor(tpl.backgroundColor);
                        const tplLayer: TextLayer = {
                          id: `tpl-text-${Date.now()}`,
                          type: "text",
                          name: tpl.name,
                          text: tpl.previewText,
                          fontFamily: "Playfair Display",
                          fontSizePt: 34,
                          fontWeight: "bold",
                          fillColorHex: tpl.textColor,
                          textAlign: "center",
                          x: 0.1,
                          y: 0.45,
                          width: 0.8,
                          height: 0.14,
                          rotationDeg: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          zIndex: 1,
                        };
                        setCanvasLayers([tplLayer]);
                        setSelectedStudioLayerId(tplLayer.id);
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0 w-full">
                    <EditorCanvas
                      surfaceWidthMm={surfaceProfile?.physical_width_mm || 380}
                      surfaceHeightMm={surfaceProfile?.physical_height_mm || 620}
                      backgroundColor={studioBgColor}
                      safeMarginsMm={surfaceProfile?.safe_margins_mm || { top: 15, bottom: 25, left: 15, right: 15, bleed: 3 }}
                      branding={surfaceProfile?.fixed_branding || {
                        enabled: true,
                        locked: true,
                        brand_text: "CALVIN",
                        position: "top_center",
                        offset_x_mm: 0,
                        offset_y_mm: 35,
                        width_mm: 120,
                        height_mm: 30,
                      }}
                      initialLayers={canvasLayers}
                      onLayersChange={setCanvasLayers}
                      selectedLayerId={selectedStudioLayerId}
                      onSelectLayer={setSelectedStudioLayerId}
                    />

                    <div className="mt-4 pt-4 border-t border-[#EAE3D8] flex justify-end">
                      <button
                        type="button"
                        data-testid="continue-to-3d-btn"
                        onClick={() => {
                          setVisualStageMode("3d");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#414D43] hover:bg-[#333D35] text-white px-5 py-3 text-sm font-semibold shadow-sm border border-[#B18D60]/40 transition cursor-pointer"
                    >
                      <span>Continue to 3D Preview</span>
                      <span className="text-[#B18D60]" aria-hidden="true">→</span>
                    </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Viewport: 3D Viewport (uses assigned modelProfile or approved DEFAULT_PERSONALISATION_MODEL) */}
              <div
                className={
                  visualStageMode === "3d"
                    ? "mt-3 block"
                    : "fixed -left-[9999px] top-0 pointer-events-none w-[640px] h-[640px] opacity-0"
                }
                aria-hidden={visualStageMode !== "3d"}
              >
                  <ViewportPreview
                    ref={viewportRef}
                    model={modelProfile}
                    surface={surfaceProfile}
                    layers={canvasLayers}
                    finish={selectedFinish}
                  />
                  {visualStageMode === "3d" && (
                    <div className="mt-4 pt-3 border-t border-[#EAE3D8] flex items-center justify-between">
                      <button
                        type="button"
                        data-testid="back-to-edit-artwork-btn"
                        onClick={() => {
                          setVisualStageMode("2d");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F2ECE1] text-[#414D43] px-4 py-2.5 text-xs sm:text-sm font-semibold border border-[#EAE3D8] hover:border-[#B18D60] transition cursor-pointer"
                      >
                        <span className="text-[#B18D60]" aria-hidden="true">←</span>
                        <span>Back to Edit Artwork</span>
                      </button>
                    </div>
                  )}
                </div>

              {/* Viewport: Machine Reference Photos */}
              {visualStageMode === "photos" && (
                <div className="mt-3 space-y-3">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-600 flex items-center gap-2">
                    <Info size={14} className="text-amber-600 shrink-0" />
                    <span className="font-medium">
                      Studio Appliance Reference Photos
                    </span>
                  </div>
                  <div className="relative flex min-h-[360px] items-center justify-center rounded-2xl bg-[#f8f5ef] p-6">
                    {product.product_images.length > 0 ? (
                      <Image
                        src={storageImageUrl(product.product_images[selectedImage]?.storage_path)}
                        alt={product.product_images[selectedImage]?.alt_text || product.name}
                        width={560}
                        height={560}
                        priority
                        className="max-h-[380px] w-auto object-contain transition-all duration-300"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-stone-400">
                        <Package size={48} strokeWidth={1.5} />
                        <span className="mt-2 text-xs">Machine reference photo</span>
                      </div>
                    )}

                    {product.product_images.length > 1 && (
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 p-1.5 rounded-xl bg-white/80 backdrop-blur-xs border border-stone-200">
                        {product.product_images.map((img, idx) => (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => setSelectedImage(idx)}
                            className={`h-10 w-10 rounded-lg overflow-hidden border transition ${selectedImage === idx ? "border-amber-600 ring-2 ring-amber-500/20" : "border-stone-200 opacity-60"
                              }`}
                          >
                            <Image
                              src={storageImageUrl(img.storage_path)}
                              alt=""
                              width={40}
                              height={40}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Live Inspection Badges (Rendered strictly from verified data) */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              {selectedFinish && (
                <div className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs flex-1 min-w-[130px]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Cabinet Finish</span>
                  <span className="text-xs font-bold text-stone-800 capitalize mt-0.5 block truncate">
                    {selectedFinish.replace("_", " ")}
                  </span>
                </div>
              )}
              {product.slug !== "customize-attamakerr-8ccf55" && formattedDimensions && (
                <div className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs flex-1 min-w-[140px]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Dimensions</span>
                  <span className="text-xs font-mono font-bold text-stone-800 mt-0.5 block">
                    {formattedDimensions}
                  </span>
                </div>
              )}
              {product.slug !== "customize-attamakerr-8ccf55" && formattedWeight && (
                <div className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-2xs flex-1 min-w-[100px]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Weight</span>
                  <span className="text-xs font-mono font-bold text-stone-800 mt-0.5 block">
                    {formattedWeight}
                  </span>
                </div>
              )}
              {/* Compact Step 01 / Step 02 Studio Switcher */}
              {product.slug !== "customize-attamakerr-8ccf55" && (
                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisualStageMode("2d")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold tracking-wide transition ${
                      visualStageMode === "2d"
                        ? "bg-[#414D43] text-white shadow-xs"
                        : "bg-[#FAF7F2] text-[#414D43] border border-[#EAE3D8] hover:border-[#B18D60]"
                    }`}
                  >
                    <span>01 — Customize Your Door</span>
                  </button>
                  <span className="text-[#B18D60] text-xs font-bold select-none" aria-hidden="true">→</span>
                  <button
                    type="button"
                    onClick={() => setVisualStageMode("3d")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold tracking-wide transition ${
                      visualStageMode === "3d"
                        ? "bg-[#414D43] text-white shadow-xs"
                        : "bg-[#FAF7F2] text-[#414D43] border border-[#EAE3D8] hover:border-[#B18D60]"
                    }`}
                  >
                    <span>02 — 3D Preview</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* ----------------------------------------------------------------------- */}
          {/* RIGHT COLUMN: GUIDED STEP-BY-STEP CUSTOMIZATION CONTROLS                */}
          {/* ----------------------------------------------------------------------- */}
          <section className="lg:col-span-5 xl:col-span-5">
            {product.slug === "customize-attamakerr-8ccf55" ? (
              <div
                style={{ fontFamily: '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif' }}
                className="rounded-2xl border border-[#E8D6B9] bg-[#FAF6F0] p-6 sm:p-7 shadow-sm"
              >
                {/* 1. Product Identity */}
                <div className="pb-5 border-b border-[#E8D6B9]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#762632]">
                      <Wheat size={13} className="text-[#B28A50]" />
                      {product.categories?.name || "Classic Flour Mill"}
                    </span>
                    <span className="text-[11px] font-mono text-[#77706A]">
                      SKU: {selectedVariant?.sku || product.sku || "CALVIN-01"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <span className="h-[1px] w-7 bg-[#B28A50]" aria-hidden="true" />
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B28A50]">
                      Bespoke Studio
                    </span>
                  </div>

                  <h1 className="mt-1.5 text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#292525] leading-[1.2]">
                    Make It Yours
                  </h1>
                  <p className="mt-1.5 text-[13px] text-[#77706A] leading-relaxed">
                    Personalise your front door with a design that tells your story.
                  </p>

                  {/* Price */}
                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#77706A]">
                        Your Total
                      </span>
                      <span className="mt-0.5 block text-[28px] font-bold tracking-[-0.02em] text-[#762632] leading-tight">
                        {formatINR(finalUnitPrice * quantity)}
                      </span>
                    </div>
                    {customizationPriceDelta > 0 ? (
                      <span className="text-[11px] font-mono font-medium text-[#762632] border-b border-[#B28A50] pb-0.5">
                        +{formatINR(customizationPriceDelta)} upgrades
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#77706A]">
                        Inclusive of all taxes
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Personalization & Artwork Status */}
                <div className="py-5 border-b border-[#E8D6B9] space-y-3">
                  <div>
                    <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#292525]">
                      Personalise Your Front Door
                    </h2>
                    <p className="mt-1 text-xs text-[#77706A] leading-relaxed">
                      Add a family crest, meaningful inscription, or favourite photograph.
                    </p>
                  </div>

                  <div className="flex items-start gap-3 pt-1">
                    <Sparkles size={15} className="text-[#762632] mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#292525]">
                          {canvasLayers.filter((l) => l.visible).length === 0
                            ? "Your design starts here"
                            : `${canvasLayers.filter((l) => l.visible).length} active artwork ${canvasLayers.filter((l) => l.visible).length === 1 ? "layer" : "layers"}`}
                        </span>
                        <span className="text-[11px] font-mono font-medium text-[#B28A50]">
                          {canvasLayers.filter((l) => l.visible).length} active
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#77706A] leading-relaxed">
                        {canvasLayers.filter((l) => l.visible).length === 0
                          ? "No custom artwork has been added yet. Use the editor to add your preferred text or photo."
                          : "Your custom artwork is live on the front door preview."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Printing & Finish Information */}
                <div className="py-4 border-b border-[#E8D6B9] flex items-start gap-3">
                  <ShieldCheck size={16} className="text-[#B28A50] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-xs font-semibold text-[#292525]">
                      Food-Grade UV Surface Printing
                    </h3>
                    <p className="mt-1 text-[11px] text-[#77706A] leading-relaxed">
                      Custom inscriptions and family photographs are precision UV-printed onto the front panel with scratch-resistant, heat-stable clear sealing.
                    </p>
                  </div>
                </div>

                {/* 4. Secondary Navigation */}
                <div className="py-4 border-b border-[#E8D6B9] flex items-center gap-6 text-xs font-medium text-[#762632]">
                  <Link
                    href={`/products/${product.slug}`}
                    className="inline-flex items-center gap-1.5 hover:text-[#551923] transition-colors group"
                  >
                    <ArrowRight size={13} className="text-[#B28A50] group-hover:translate-x-0.5 transition-transform" />
                    <span>Product Overview</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setVisualStageMode("3d")}
                    className="inline-flex items-center gap-1.5 hover:text-[#551923] transition-colors group"
                  >
                    <Rotate3d size={13} className="text-[#B28A50]" />
                    <span>Inspect in 3D</span>
                  </button>
                </div>

                {/* Validation Feedback */}
                {validationError && (
                  <div className="mt-4 rounded-lg bg-[#762632]/10 border border-[#762632]/30 px-3.5 py-2.5 text-xs text-[#551923]">
                    {validationError}
                  </div>
                )}

                {/* 5. Quantity & Purchase Area */}
                <div className="pt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#292525]">
                      Quantity
                    </span>
                    <div className="inline-flex items-center rounded-lg border border-[#E8D6B9] bg-white">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        className="h-9 w-9 inline-flex items-center justify-center text-sm font-semibold text-[#762632] disabled:opacity-35 hover:bg-[#FAF6F0] rounded-l-lg transition-colors"
                      >
                        −
                      </button>
                      <span className="min-w-[2.5rem] text-center text-xs font-mono font-semibold text-[#292525]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => {
                          const maxStock = selectedVariant?.stock_quantity ?? product.stock_quantity ?? 99;
                          setQuantity((q) => Math.min(maxStock > 0 ? maxStock : 99, q + 1));
                        }}
                        className="h-9 w-9 inline-flex items-center justify-center text-sm font-semibold text-[#762632] hover:bg-[#FAF6F0] rounded-r-lg transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => executeAddToCartOrBuyNow(false)}
                      disabled={!isAvailable || addingToCart || buyingNow}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#762632] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.1em] text-white shadow-sm hover:bg-[#551923] active:scale-[0.99] disabled:opacity-50 transition-all"
                    >
                      <ShoppingBag size={14} />
                      <span>{addingToCart ? "Adding..." : "Add to Cart"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => executeAddToCartOrBuyNow(true)}
                      disabled={!isAvailable || addingToCart || buyingNow}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B28A50] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.1em] text-[#292525] shadow-sm hover:bg-[#9E7841] active:scale-[0.99] disabled:opacity-50 transition-all"
                    >
                      <Zap size={14} />
                      <span>{buyingNow ? "Proceeding..." : "Buy Now"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
            <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
              {/* Product Header & Live Price */}
              <div className="border-b border-stone-100 pb-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                    <Wheat size={12} className="text-amber-600" />
                    {product.categories?.name || "Domestic Aatamaker"}
                  </span>
                  <span className="text-[11px] font-mono text-stone-500">
                    SKU: {selectedVariant?.sku || product.sku || "CALVIN-01"}
                  </span>
                </div>

                <h1 className="mt-2 text-xl font-bold text-stone-900">
                  {product.name}
                </h1>

                {/* Price Breakdown Summary */}
                <div className="mt-3 flex items-baseline justify-between rounded-xl bg-stone-50 p-3 border border-stone-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Current Total</span>
                    <span className="text-xl font-bold font-mono text-stone-900">{formatINR(finalUnitPrice)}</span>
                  </div>
                  {customizationPriceDelta > 0 && (
                    <span className="text-xs font-mono font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                      +{formatINR(customizationPriceDelta)} upgrades
                    </span>
                  )}
                </div>
              </div>

              {/* =================================================================== */}
              {/* STEP 1: MODEL SPECIFICATIONS & FINISH CHOICES                       */}
              {/* =================================================================== */}
              {currentStep === "options" && (
                <div className="space-y-5 animate-fade-in">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
                      1. Select Cabinet Finish & Options
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Choose handcrafted architectural finishes and operational kits.
                    </p>
                  </div>

                  {/* Variant Selector */}
                  {product.product_variants.length > 0 && (
                    <div>
                      <label htmlFor="variant-select" className="block text-xs font-bold text-stone-800 uppercase tracking-wider mb-1.5">
                        Motor & Power Rating
                      </label>
                      <div className="relative">
                        <select
                          id="variant-select"
                          value={selectedVariantId}
                          onChange={(e) => setSelectedVariantId(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-50"
                        >
                          {product.product_variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} {v.price ? `(${formatINR(Number(v.price))})` : ""}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      </div>
                    </div>
                  )}

                  {/* Customization Fields (Finish, Sieve, Engraving) */}
                  {activeConfig.fields.map((field) => (
                    <div key={field.id} className="space-y-1.5 pt-2 border-t border-stone-100">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor={field.id} className="font-bold text-stone-800">
                          {field.label}
                          {field.required && <span className="text-red-600 ml-0.5">*</span>}
                        </label>
                        {field.max_length && (
                          <span className="text-[10px] text-stone-400 font-mono">
                            {String(customValues[field.id] || "").length}/{field.max_length}
                          </span>
                        )}
                      </div>

                      {field.help_text && (
                        <p className="text-[11px] text-stone-500">{field.help_text}</p>
                      )}

                      {/* Swatch Options (Door Finish) */}
                      {field.type === "swatch" && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          {field.options?.map((opt) => {
                            const isSelected = customValues[field.id] === opt.value;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleFieldValueChange(field.id, opt.value)}
                                className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition ${isSelected
                                  ? "border-amber-600 bg-amber-50/60 ring-1 ring-amber-500/30 shadow-xs"
                                  : "border-stone-200 hover:border-stone-300 bg-white"
                                  }`}
                              >
                                <span
                                  className="h-6 w-6 rounded-lg border border-stone-300 shrink-0 shadow-2xs"
                                  style={{ backgroundColor: opt.swatch_color || "#222" }}
                                />
                                <div className="min-w-0 flex-1">
                                  <span className="block text-[11px] font-bold text-stone-800 truncate">
                                    {opt.label}
                                  </span>
                                  <span className="block text-[10px] text-stone-500 font-mono">
                                    {opt.price_delta > 0 ? `+${formatINR(opt.price_delta)}` : "Standard Finish"}
                                  </span>
                                </div>
                                {isSelected && <Check size={14} className="text-amber-600 shrink-0 ml-auto" />}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Select Options (Sieve kit) */}
                      {field.type === "select" && (
                        <div className="relative">
                          <select
                            id={field.id}
                            value={String(customValues[field.id] || "")}
                            onChange={(e) => handleFieldValueChange(field.id, e.target.value)}
                            className="w-full appearance-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-50"
                          >
                            <option value="">Select option…</option>
                            {field.options?.map((opt) => (
                              <option key={opt.id} value={opt.value}>
                                {opt.label} {opt.price_delta > 0 ? `(+${formatINR(opt.price_delta)})` : ""}
                              </option>
                            ))}
                          </select>
                          <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-stone-400" />
                        </div>
                      )}

                      {/* Text Input (Door Inscription) */}
                      {field.type === "text" && (
                        <input
                          id={field.id}
                          type="text"
                          maxLength={field.max_length || 50}
                          placeholder={field.help_text || "e.g. Shree Ganesh Kripa, The Sharma Family"}
                          value={String(customValues[field.id] || "")}
                          onChange={(e) => handleFieldValueChange(field.id, e.target.value)}
                          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-800 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-50"
                        />
                      )}
                    </div>
                  ))}

                  {/* Step Navigation Actions */}
                </div>
              )}

              {/* =================================================================== */}
              {/* STEP 2: PERSONALISE DOOR ARTWORK                                    */}
              {/* =================================================================== */}
              {currentStep === "personalise" && (
                <div className="space-y-5 animate-fade-in">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
                      2. Personalise Front Door
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Add your family crest, kitchen blessing, or custom photography.
                    </p>
                  </div>

                  <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3.5 space-y-2">
                    <div className="flex items-center gap-2 text-stone-800 text-xs font-bold">
                      <Sparkles size={14} className="text-amber-600" />
                      <span>Food-Grade UV Surface Printing</span>
                    </div>
                    <p className="text-[11px] text-stone-600 leading-relaxed">
                      Custom inscriptions and family photos are precision UV-printed onto the front panel with scratch-resistant, heat-stable clear sealing.
                    </p>
                  </div>

                  {/* Artwork Layer Summary */}
                  <div className="rounded-xl border border-stone-200 p-3.5 bg-white space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-800">Current Artwork Layers</span>
                      <span className="font-mono text-stone-500 text-[11px]">
                        {canvasLayers.filter((l) => l.visible).length} active
                      </span>
                    </div>

                    {canvasLayers.filter((l) => l.visible).length === 0 ? (
                      <p className="text-[11px] text-stone-400 italic">
                        No custom layers added yet. Use the 2D surface editor on the left to add text or photo elements.
                      </p>
                    ) : (
                      <ul className="space-y-1.5 pt-1">
                        {canvasLayers
                          .filter((l) => l.visible)
                          .map((layer) => (
                            <li
                              key={layer.id}
                              className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-stone-50 border border-stone-100"
                            >
                              <span className="flex items-center gap-1.5 text-stone-700 truncate">
                                {layer.type === "photo" ? <Camera size={12} className="text-amber-600" /> : <Type size={12} className="text-amber-600" />}
                                {layer.name || (layer.type === "text" ? "Custom Inscription" : "Photo Layer")}
                              </span>
                              <span className="text-[10px] text-stone-400 uppercase font-mono">
                                {layer.type}
                              </span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>

                  {/* Step Navigation Actions */}
                  <div className="pt-4 border-t border-stone-100 flex items-center gap-2">
                    {hasOptionsStep ? (
                      <button
                        type="button"
                        onClick={() => setCurrentStep("options")}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 py-2.5 px-3 text-xs font-semibold text-stone-700 transition"
                      >
                        <ArrowLeft size={14} />
                        <span>Back to Options</span>
                      </button>
                    ) : (
                      <Link
                        href={`/products/${product.slug}`}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 py-2.5 px-3 text-xs font-semibold text-stone-700 transition"
                      >
                        <ArrowLeft size={14} />
                        <span>Product Overview</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep("preview");
                        setVisualStageMode("3d");
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 py-2.5 px-3 text-xs font-bold text-white shadow-xs transition"
                    >
                      <span>Inspect in 3D</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* =================================================================== */}
              {/* STEP 3: 3D MODEL INSPECTION                                         */}
              {/* =================================================================== */}
              {currentStep === "preview" && (
                <div className="space-y-5 animate-fade-in">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
                      3. Inspect in 360° 3D
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Orbit, zoom, and verify your customized appliance before ordering.
                    </p>
                  </div>

                  <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3.5 space-y-2 text-xs text-amber-950">
                    <div className="flex items-center gap-2 font-bold text-amber-900">
                      <ShieldCheck size={15} className="text-amber-700 shrink-0" />
                      <span>Real CAD Prototype Inspection</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-amber-900/90">
                      Drag anywhere on the 3D machine to rotate. Use the camera presets above to inspect the front panel, side ventilation, and hopper lid.
                    </p>
                  </div>

                  {/* Summary of what is shown */}
                  <div className="rounded-xl border border-stone-200 p-3.5 space-y-2 text-xs">
                    <span className="font-bold text-stone-800 block">Applied Customization</span>
                    <div className="space-y-1 text-stone-600 text-[11px]">
                      {selectedFinish && (
                        <div className="flex justify-between">
                          <span>Cabinet Finish:</span>
                          <span className="font-semibold text-stone-900 capitalize">{selectedFinish.replace("_", " ")}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Artwork Projection:</span>
                        <span className="font-semibold text-stone-900">
                          {canvasLayers.filter((l) => l.visible).length > 0
                            ? `${canvasLayers.filter((l) => l.visible).length} Layer(s) Applied`
                            : "Standard Factory Front"}
                        </span>
                      </div>
                      {customValues.family_name_engraving && (
                        <div className="flex justify-between">
                          <span>Brass Inscription:</span>
                          <span className="font-semibold text-stone-900 italic">
                            &quot;{String(customValues.family_name_engraving)}&quot;
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step Navigation Actions */}
                  <div className="pt-4 border-t border-stone-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep("personalise");
                        setVisualStageMode("2d");
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 py-2.5 px-3 text-xs font-semibold text-stone-700 transition"
                    >
                      <ArrowLeft size={14} />
                      <span>Edit Artwork</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentStep("review")}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 py-2.5 px-3 text-xs font-bold text-white shadow-xs transition"
                    >
                      <span>Final Order Review</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* =================================================================== */}
              {/* STEP 4: FINAL ORDER REVIEW & ADD TO CART                            */}
              {/* =================================================================== */}
              {currentStep === "review" && (
                <div className="space-y-5 animate-fade-in">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
                      4. Order Review & Confirmation
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Verify your bespoke machine specifications before adding to cart.
                    </p>
                  </div>

                  {/* Specification Breakdown Card */}
                  <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-stone-200/80">
                      <span className="text-xs font-bold text-stone-900">{product.name}</span>
                      <span className="text-xs font-mono font-bold text-stone-800">{formatINR(basePrice)}</span>
                    </div>

                    <div className="space-y-1.5 text-xs text-stone-600">
                      {selectedVariant && (
                        <div className="flex justify-between">
                          <span>Motor Variant:</span>
                          <span className="font-semibold text-stone-800">{selectedVariant.name}</span>
                        </div>
                      )}
                      {selectedFinish && (
                        <div className="flex justify-between">
                          <span>Cabinet Door Finish:</span>
                          <span className="font-semibold text-stone-800 capitalize">{selectedFinish.replace("_", " ")}</span>
                        </div>
                      )}
                      {customValues.sieve_mesh_grade && (
                        <div className="flex justify-between">
                          <span>Specialized Sieve Kit:</span>
                          <span className="font-semibold text-stone-800 truncate max-w-[200px]">
                            {String(customValues.sieve_mesh_grade).replace("_", " ")}
                          </span>
                        </div>
                      )}
                      {customValues.family_name_engraving && (
                        <div className="flex justify-between">
                          <span>Door Inscription:</span>
                          <span className="font-semibold text-stone-800 italic">
                            &quot;{String(customValues.family_name_engraving)}&quot;
                          </span>
                        </div>
                      )}
                      {/* Render any additional dynamically configured fields */}
                      {activeConfig.fields
                        .filter((f) => !["front_panel_finish", "sieve_mesh_grade", "family_name_engraving"].includes(f.id) && customValues[f.id])
                        .map((f) => (
                          <div key={f.id} className="flex justify-between">
                            <span>{f.label}:</span>
                            <span className="font-semibold text-stone-800">{String(customValues[f.id])}</span>
                          </div>
                        ))}
                      <div className="flex justify-between">
                        <span>Personalised Artwork:</span>
                        <span className="font-semibold text-stone-800">
                          {canvasLayers.filter((l) => l.visible).length} custom layer(s)
                        </span>
                      </div>
                    </div>

                    {customizationPriceDelta > 0 && (
                      <div className="flex justify-between pt-2 border-t border-stone-200 text-xs text-amber-800">
                        <span>Total Customization Upgrades:</span>
                        <span className="font-mono font-semibold">+{formatINR(customizationPriceDelta)}</span>
                      </div>
                    )}
                  </div>

                  {/* Quantity Selector */}
                  <div className="flex items-center justify-between border-t border-stone-100 pt-4">
                    <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">Quantity</span>
                    <div className="flex items-center border border-stone-300 rounded-xl bg-white overflow-hidden shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-40 text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="px-3 py-1.5 text-xs font-bold font-mono min-w-8 text-center">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                        disabled={quantity >= currentStock}
                        className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-40 text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Final Price Line */}
                  <div className="rounded-xl bg-stone-900 text-white p-4 space-y-1">
                    <div className="flex justify-between text-xs text-stone-400">
                      <span>Unit Price</span>
                      <span className="font-mono">{formatINR(finalUnitPrice)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold pt-1 border-t border-stone-800">
                      <span>Total Order Amount</span>
                      <span className="font-mono text-amber-400">{formatINR(finalUnitPrice * quantity)}</span>
                    </div>
                  </div>

                  {/* Validation Feedback */}
                  {validationError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800 flex items-center gap-2">
                      <Info size={15} className="shrink-0" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  {/* Primary Cart Actions */}
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      disabled={!isAvailable || addingToCart || buyingNow}
                      onClick={() => executeAddToCartOrBuyNow(false)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-700 py-3.5 px-6 text-sm font-bold text-white shadow-sm hover:bg-red-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {addingToCart ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" />
                          <span>Saving Custom Order Snapshot…</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag size={17} />
                          <span>Add to Cart · {formatINR(finalUnitPrice * quantity)}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!isAvailable || addingToCart || buyingNow}
                      onClick={() => executeAddToCartOrBuyNow(true)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-stone-900 bg-white py-3 px-6 text-sm font-bold text-stone-900 shadow-sm hover:bg-stone-900 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {buyingNow ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" />
                          <span>Proceeding to Checkout…</span>
                        </>
                      ) : (
                        <>
                          <Zap size={17} />
                          <span>Buy Now (Instant Checkout)</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between pt-2 text-[11px] text-stone-500">
                      <button
                        type="button"
                        onClick={() => setCurrentStep("preview")}
                        className="inline-flex items-center gap-1 hover:text-stone-900 transition font-medium"
                      >
                        <ArrowLeft size={12} /> Back to 3D Inspection
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveDesign}
                        disabled={savingDesign}
                        className="hover:text-amber-800 transition font-medium"
                      >
                        Save as Draft
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {currentStep !== "review" && (
                <div className="border-t border-stone-100 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700">Quantity</span>
                    <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-3 py-1.5 text-sm font-bold text-stone-700 hover:text-stone-900"
                      >
                        −
                      </button>
                      <span className="min-w-[32px] text-center text-xs font-bold text-stone-900">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="px-3 py-1.5 text-sm font-bold text-stone-700 hover:text-stone-900"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable || addingToCart || buyingNow}
                    onClick={() => executeAddToCartOrBuyNow(false)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-700 py-3.5 px-6 text-sm font-bold text-white shadow-sm hover:bg-red-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {addingToCart ? (
                      <>
                        <LoaderCircle size={17} className="animate-spin" />
                        <span>Saving Custom Order Snapshot…</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={17} />
                        <span>Add to Cart · {formatINR(finalUnitPrice * quantity)}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!isAvailable || addingToCart || buyingNow}
                    onClick={() => executeAddToCartOrBuyNow(true)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-stone-900 bg-white py-3 px-6 text-sm font-bold text-stone-900 shadow-sm hover:bg-stone-900 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {buyingNow ? (
                      <>
                        <LoaderCircle size={17} className="animate-spin" />
                        <span>Proceeding to Checkout…</span>
                      </>
                    ) : (
                      <>
                        <Zap size={17} />
                        <span>Buy Now (Instant Checkout)</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
            )}
          </section>
        </div>
      </main>

      {/* ========================================================================= */}
      {/* MOBILE STICKY BOTTOM ACTION BAR (TOUCH-FRIENDLY QUICK ADVANCE)             */}
      {/* ========================================================================= */}
      <aside aria-label="Quick Actions" className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-4 py-3 lg:hidden shadow-xl flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Total</span>
          <span className="text-base font-bold font-mono text-stone-900">{formatINR(finalUnitPrice * quantity)}</span>
        </div>

        <div className="flex items-center gap-2">
          {currentStep === "options" && (
            <button
              type="button"
              onClick={() => {
                setCurrentStep("personalise");
                setVisualStageMode("2d");
              }}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-xs hover:bg-amber-700 transition flex items-center gap-1.5"
            >
              <span>Personalise</span>
              <ArrowRight size={13} />
            </button>
          )}

          {currentStep === "personalise" && (
            <button
              type="button"
              onClick={() => {
                setCurrentStep("preview");
                setVisualStageMode("3d");
              }}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-xs hover:bg-amber-700 transition flex items-center gap-1.5"
            >
              <span>Inspect 3D</span>
              <ArrowRight size={13} />
            </button>
          )}

          {currentStep === "preview" && (
            <button
              type="button"
              onClick={() => setCurrentStep("review")}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-xs hover:bg-amber-700 transition flex items-center gap-1.5"
            >
              <span>Review</span>
              <ArrowRight size={13} />
            </button>
          )}

          {currentStep === "review" && (
            <button
              type="button"
              disabled={!isAvailable || addingToCart || buyingNow}
              onClick={() => executeAddToCartOrBuyNow(false)}
              className="px-5 py-2.5 rounded-xl bg-red-700 text-white text-xs font-bold shadow-xs hover:bg-red-800 transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {addingToCart ? <LoaderCircle size={14} className="animate-spin" /> : <ShoppingBag size={14} />}
              <span>Add to Cart</span>
            </button>
          )}
        </div>
      </aside>

      <StorefrontFooter />
    </div>
  );
}

export default function PersonalizationStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFBF7] flex flex-col justify-between">
          <StorefrontHeader />
          <div className="flex flex-1 items-center justify-center py-24 text-stone-500">
            <LoaderCircle size={28} className="animate-spin text-[#b91f32] mr-3" />
            <span className="text-sm font-medium">Opening Personalisation Studio…</span>
          </div>
          <StorefrontFooter />
        </div>
      }
    >
      <PersonalizationStudioContent />
    </Suspense>
  );
}
