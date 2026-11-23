import { supabase } from "@/lib/supabase/client";
import {
  type ProductStudioConfig,
  getDefaultProductStudioConfig,
} from "@/types/product-studio";

export async function loadProductStudioConfig(
  productId: string,
  productContext?: {
    id?: string;
    name?: string;
    dimensions_cm?: Record<string, string | null>;
    weight_kg?: number | null;
    sku?: string | null;
    customization_config?: Record<string, unknown> | null;
  }
): Promise<ProductStudioConfig> {
  try {
    // 1. Primary Authoritative Store: store_settings by product-specific key
    const settingKey = `product_studio_${productId}`;
    const { data: settingRow, error } = await supabase
      .from("store_settings")
      .select("value, setting_value")
      .eq("setting_key", settingKey)
      .maybeSingle();

    if (!error && settingRow) {
      const raw = settingRow.value ?? settingRow.setting_value;
      if (raw && typeof raw === "object") {
        return raw as ProductStudioConfig;
      }
    }

    // 2. Secondary Synchronized Store: products.customization_config.product_page_studio
    if (
      productContext?.customization_config &&
      typeof productContext.customization_config === "object" &&
      "product_page_studio" in productContext.customization_config
    ) {
      const mirrored = (productContext.customization_config as Record<string, unknown>).product_page_studio;
      if (mirrored && typeof mirrored === "object") {
        return mirrored as ProductStudioConfig;
      }
    }
  } catch (err) {
    console.warn("Could not load product studio config from Supabase:", err);
  }

  // 3. Fallback to clean, unpolluted default config with all unverified factual sections disabled
  return getDefaultProductStudioConfig(productContext);
}

export async function saveProductStudioConfig(
  productId: string,
  config: ProductStudioConfig
): Promise<{ success: boolean; error?: string; config?: ProductStudioConfig }> {
  try {
    const response = await fetch("/api/admin/product-studio", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId, config }),
    });

    const data = await response.json();
    if (!response.ok) {
      return { success: false, error: data.error || "Failed to save configuration" };
    }

    return { success: true, config: data.config };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Network error";
    return { success: false, error: message };
  }
}
