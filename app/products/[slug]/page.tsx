"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  LoaderCircle,
  Package,
} from "lucide-react";

import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { supabase } from "@/lib/supabase/client";
import { generateCartItemId, readSavedCart, saveCart } from "@/lib/cart";
import type { CartItem } from "@/types/cart";
import { initialProducts } from "@/lib/mock-data";
import {
  type ProductStudioConfig,
  getDefaultProductStudioConfig,
} from "@/types/product-studio";
import { loadProductStudioConfig } from "@/lib/product-studio-client";

// Modular Product Sections
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductBuyPanel } from "@/components/product/product-buy-panel";
import { ProductEngineeringHighlights } from "@/components/product/product-engineering-highlights";
import { ProductGrainCapabilities } from "@/components/product/product-grain-capabilities";
import { ProductIncludedAccessories } from "@/components/product/product-included-accessories";
import { ProductSpecificationsTable } from "@/components/product/product-specifications-table";
import { ProductConfidenceFaq } from "@/components/product/product-confidence-faq";
import { MobileStickyPurchaseBar } from "@/components/product/mobile-sticky-purchase-bar";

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
  dimensions_cm: Record<string, string | null>;
  weight_kg: number | null;
  customization_config?: Record<string, unknown> | null;
  is_customisable: boolean;
  is_featured: boolean;
  categories: { name: string } | null;
  product_images: ProductImage[];
  product_variants: ProductVariant[];
};

function storageImageUrl(path: string) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return supabase.storage.from("product-media").getPublicUrl(path).data
    .publicUrl;
}

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [product, setProduct] = useState<Product | null>(null);
  const [studioConfig, setStudioConfig] = useState<ProductStudioConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [cartMessage, setCartMessage] = useState<string>("");

  const loadProduct = useCallback(async () => {
    if (!slug) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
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
          customization_config,
          is_customisable,
          is_featured,
          categories (
            name
          ),
          product_images (
            id,
            storage_path,
            alt_text,
            sort_order,
            is_primary
          ),
          product_variants (
            id,
            name,
            sku,
            price,
            stock_quantity,
            options,
            is_active,
            sort_order
          )
        `
        )
        .eq("slug", slug)
        .maybeSingle();

      const isLocalDev =
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1" ||
          process.env.NODE_ENV === "development");
      const isDemoSlug =
        slug === "compact-domestic-aatamaker" || slug === "calvin-compact-01";

      if (queryError) {
        if (isLocalDev && isDemoSlug) {
          console.warn("Local dev fallback for demo slug:", slug, queryError.message);
        } else {
          setError(`Unable to load product: ${queryError.message}`);
          return;
        }
      }

      if (!data) {
        if (isLocalDev && isDemoSlug) {
          const fallback = initialProducts.find((p) => p.slug === slug) || initialProducts[0];
          if (fallback) {
            const item: Product = {
              id: fallback.id,
              category_id: null,
              name: fallback.name,
              slug: fallback.slug,
              sku: "CALVIN-COMPACT-01",
              short_description: fallback.description,
              description: fallback.description,
              price: fallback.price,
              compare_at_price: null,
              stock_quantity: fallback.stock,
              dimensions_cm: { height: "88", width: "48", depth: "34" },
              weight_kg: null,
              is_customisable: true,
              is_featured: true,
              categories: { name: fallback.category },
              product_images: [{ id: "img-1", storage_path: fallback.image, alt_text: fallback.name, is_primary: true, sort_order: 1 }],
              product_variants: [],
            };
            setProduct(item);
            const cfg = await loadProductStudioConfig(item.id, item);
            setStudioConfig(cfg);
            return;
          }
        }
        setError("This product is unavailable or could not be found.");
        return;
      }

      const item = data as unknown as Product;

      item.product_images = (item.product_images ?? []).sort((a, b) => {
        if (a.is_primary !== b.is_primary) {
          return a.is_primary ? -1 : 1;
        }
        return a.sort_order - b.sort_order;
      });

      item.product_variants = (item.product_variants ?? [])
        .filter((variant) => variant.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);

      setProduct(item);

      // Load custom Product Studio CMS configuration
      const cfg = await loadProductStudioConfig(item.id, item);
      setStudioConfig(cfg);
    } catch (err) {
      console.error("Error loading product:", err);
      setError("Something went wrong while loading this product. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  // Gallery image transformations
  const images = useMemo(() => {
    if (!product) return [];
    return product.product_images.map((image) => ({
      id: image.id,
      url: storageImageUrl(image.storage_path),
      alt: image.alt_text || product.name,
    }));
  }, [product]);

  const selectedVariant =
    product?.product_variants.find((variant) => variant.id === selectedVariantId) ?? null;

  const currentPrice = selectedVariant?.price ?? product?.price ?? 0;
  const currentStock = selectedVariant
    ? selectedVariant.stock_quantity
    : (product?.stock_quantity ?? 0);
  const isAvailable = currentStock > 0;

  // Add to Cart
  function addToCart() {
    if (!product || !isAvailable || adding) return;

    setAdding(true);
    setCartMessage("");

    try {
      const cart = readSavedCart();
      const itemId = generateCartItemId(product.id, selectedVariant?.id ?? null, null);
      const existingIndex = cart.findIndex((item) => item.id === itemId);
      const currentQuantity =
        existingIndex >= 0 ? Number(cart[existingIndex].quantity) || 0 : 0;

      if (currentQuantity + quantity > currentStock) {
        setCartMessage(`Only ${currentStock} unit(s) are currently available.`);
        return;
      }

      const cartItem: CartItem = {
        id: itemId,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: images[0]?.url ?? null,
        unitPrice: Number(currentPrice),
        quantity: currentQuantity + quantity,
        variantId: selectedVariant?.id ?? null,
        variantName: selectedVariant?.name ?? null,
        sku: selectedVariant?.sku ?? product.sku,
        customisationDetails: null,
      };

      if (existingIndex >= 0) {
        cart[existingIndex] = cartItem;
      } else {
        cart.push({ ...cartItem, quantity });
      }

      saveCart(cart);
      setCartMessage(`${product.name} added to your cart.`);
    } catch (err) {
      console.error("Unable to update cart:", err);
      setCartMessage("We couldn't update your cart. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  // Buy Now direct checkout
  function buyNow() {
    if (!product || !isAvailable || adding) return;
    addToCart();
    router.push("/checkout");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF7F2]">
        <StorefrontHeader />
        <div className="flex min-h-[50vh] items-center justify-center px-5">
          <div className="text-center">
            <LoaderCircle size={32} className="mx-auto animate-spin text-red-700" />
            <p className="mt-4 text-xs font-semibold text-stone-500 uppercase tracking-widest">
              Loading Product Details…
            </p>
          </div>
        </div>
        <StorefrontFooter />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-[#FAF7F2]">
        <StorefrontHeader />
        <div className="flex min-h-[50vh] items-center justify-center px-5 py-12">
          <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-xs">
            <Package size={40} className="mx-auto text-stone-300" />
            <h1 className="mt-4 text-2xl font-bold text-stone-900">Product Unavailable</h1>
            <p className="mt-2 text-xs leading-relaxed text-stone-500">
              {error || "This product is not currently available in our catalogue."}
            </p>
            <Link
              href="/products"
              className="mt-6 inline-flex rounded-xl bg-red-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-800 transition"
            >
              Back to All Products
            </Link>
          </div>
        </div>
        <StorefrontFooter />
      </main>
    );
  }

  const effectiveConfig = studioConfig ?? getDefaultProductStudioConfig(product);

  return (
    <main className="min-h-screen bg-[#FAF7F2] text-[#1A1715]">
      <StorefrontHeader />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between pb-6">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-500 hover:text-red-700 transition"
          >
            <ArrowLeft size={14} />
            <span>All Domestic Flour Mills</span>
          </Link>

          <span className="text-xs text-stone-400 font-medium">
            SKU: {product.sku ?? "CALVIN-DOMESTIC"}
          </span>
        </div>

        {/* ZONE 1: PRIMARY APPLIANCE SHOWCASE & BUY PANEL */}
        {effectiveConfig.sections.hero.isEnabled && (
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left: Interactive Image Gallery */}
            <div className="lg:col-span-7">
              <ProductGallery images={images} productName={product.name} />
            </div>

            {/* Right: Sticky Buy Box & Purchasing Panel */}
            <div id="main-buy-panel" className="lg:col-span-5 lg:sticky lg:top-8">
              <ProductBuyPanel
                product={product}
                variants={product.product_variants}
                selectedVariantId={selectedVariantId}
                onSelectVariant={(id) => setSelectedVariantId(id)}
                quantity={quantity}
                onQuantityChange={(qty) => setQuantity(qty)}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                isAdding={adding}
                cartMessage={cartMessage}
                badgeText={effectiveConfig.badgeText}
              />
            </div>
          </div>
        )}

        {/* ZONE 2: TECHNICAL ANATOMY & ENGINEERING HIGHLIGHTS */}
        {effectiveConfig.sections.highlights.isEnabled && (
          <ProductEngineeringHighlights
            title={effectiveConfig.sections.highlights.title}
            subtitle={effectiveConfig.sections.highlights.subtitle}
            highlights={effectiveConfig.highlights}
          />
        )}

        {/* ZONE 3: GRAIN AND SPICE MILLING CAPABILITIES */}
        {effectiveConfig.sections.capabilities.isEnabled && (
          <ProductGrainCapabilities
            title={effectiveConfig.sections.capabilities.title}
            subtitle={effectiveConfig.sections.capabilities.subtitle}
            capabilities={effectiveConfig.capabilities}
          />
        )}

        {/* ZONE 4: WHAT'S INCLUDED IN THE BOX ACCESORIES */}
        {effectiveConfig.sections.accessories.isEnabled && (
          <ProductIncludedAccessories
            title={effectiveConfig.sections.accessories.title}
            subtitle={effectiveConfig.sections.accessories.subtitle}
            accessories={effectiveConfig.accessories}
          />
        )}

        {/* ZONE 5: AUTHORITATIVE TECHNICAL SPECIFICATIONS TABLE */}
        {effectiveConfig.sections.specifications.isEnabled && (
          <ProductSpecificationsTable
            title={effectiveConfig.sections.specifications.title}
            subtitle={effectiveConfig.sections.specifications.subtitle}
            dimensions={product.dimensions_cm}
            weightKg={product.weight_kg}
            sku={selectedVariant?.sku ?? product.sku}
            customSpecs={effectiveConfig.customSpecs}
          />
        )}

        {/* ZONE 6: CONFIDENCE, WARRANTIES & PRODUCT FAQS */}
        {(effectiveConfig.sections.confidence.isEnabled ||
          effectiveConfig.sections.faqs.isEnabled) && (
          <ProductConfidenceFaq
            confidenceItems={
              effectiveConfig.sections.confidence.isEnabled
                ? effectiveConfig.confidence
                : []
            }
            faqs={
              effectiveConfig.sections.faqs.isEnabled
                ? effectiveConfig.faqs
                : []
            }
            warrantyNotice={effectiveConfig.warrantyNotice}
            shippingNotice={effectiveConfig.shippingNotice}
          />
        )}
      </div>

      {/* MOBILE STICKY PURCHASE ACTION BAR */}
      <MobileStickyPurchaseBar
        product={product}
        thumbnailUrl={images[0]?.url}
        currentPrice={currentPrice}
        isAvailable={isAvailable}
        isAdding={adding}
        onAddToCart={addToCart}
        selectedVariantId={selectedVariantId}
        quantity={quantity}
        targetBuyPanelId="main-buy-panel"
      />

      <StorefrontFooter />
    </main>
  );
}
