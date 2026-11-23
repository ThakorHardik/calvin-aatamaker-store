import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  type ProductStudioConfig,
  getDefaultProductStudioConfig,
} from "@/types/product-studio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function verifyAdminCaller(request: Request) {
  // 1. Check Cookie-based session
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some(
        (cookie) =>
          cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token")
      );

    if (hasAuthCookie) {
      const cookieClient = await createClient();
      const {
        data: { user },
        error,
      } = await cookieClient.auth.getUser();

      if (!error && user) {
        const { data: profile } = await cookieClient
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.role === "admin") {
          return { authorized: true, user };
        }
      }
    }
  } catch {
    // Proceed to header fallback
  }

  // 2. Fallback: Authorization header Bearer token
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "").trim();
    const adminClient = createAdminClient();
    const {
      data: { user },
      error,
    } = await adminClient.auth.getUser(token);

    if (!error && user) {
      const { data: profile } = await adminClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "admin") {
        return { authorized: true, user };
      }
    }
  }

  return { authorized: false, user: null };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json(
        { error: "productId parameter is required" },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();

    // 1. Fetch product record to provide canonical context
    const { data: product } = await adminClient
      .from("products")
      .select("id, name, slug, dimensions_cm, weight_kg, sku")
      .eq("id", productId)
      .maybeSingle();

    // 2. Fetch product-specific Studio config from store_settings
    const settingKey = `product_studio_${productId}`;
    const { data: settingRow } = await adminClient
      .from("store_settings")
      .select("value, setting_value")
      .eq("setting_key", settingKey)
      .maybeSingle();

    if (settingRow) {
      const rawConfig = settingRow.value ?? settingRow.setting_value;
      if (rawConfig && typeof rawConfig === "object") {
        return NextResponse.json({
          success: true,
          isCustom: true,
          config: rawConfig as ProductStudioConfig,
        });
      }
    }

    // 3. Fallback to global default config if product-specific does not exist
    const { data: defaultRow } = await adminClient
      .from("store_settings")
      .select("value, setting_value")
      .eq("setting_key", "product_studio_default")
      .maybeSingle();

    if (defaultRow) {
      const rawDefault = defaultRow.value ?? defaultRow.setting_value;
      if (rawDefault && typeof rawDefault === "object") {
        const config = {
          ...(rawDefault as ProductStudioConfig),
          productId,
        };
        return NextResponse.json({
          success: true,
          isCustom: false,
          config,
        });
      }
    }

    // 4. In-memory standard baseline defaults
    const fallbackConfig = getDefaultProductStudioConfig(product ?? { id: productId });
    return NextResponse.json({
      success: true,
      isCustom: false,
      config: fallbackConfig,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function validateProductStudioConfigPayload(data: unknown): { valid: boolean; error?: string } {
  if (!data || typeof data !== "object") {
    return { valid: false, error: "Configuration payload must be a non-null object." };
  }

  const cfg = data as Record<string, unknown>;

  if (
    typeof cfg.productId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cfg.productId)
  ) {
    return { valid: false, error: "Invalid productId: must be a valid UUID string format." };
  }

  if (!cfg.sections || typeof cfg.sections !== "object") {
    return { valid: false, error: "Missing 'sections' object in configuration payload." };
  }

  const requiredSections = [
    "hero",
    "highlights",
    "capabilities",
    "accessories",
    "specifications",
    "confidence",
    "faqs",
  ];

  const sections = cfg.sections as Record<string, unknown>;
  for (const sKey of requiredSections) {
    const sec = sections[sKey] as Record<string, unknown> | undefined;
    if (!sec || typeof sec !== "object") {
      return { valid: false, error: `Section '${sKey}' is missing or not an object.` };
    }
    if (
      typeof sec.key !== "string" ||
      typeof sec.title !== "string" ||
      typeof sec.isEnabled !== "boolean" ||
      typeof sec.sortOrder !== "number"
    ) {
      return {
        valid: false,
        error: `Section '${sKey}' must include key (string), title (string), isEnabled (boolean), and sortOrder (number).`,
      };
    }
  }

  const arrayFields = [
    "highlights",
    "capabilities",
    "accessories",
    "customSpecs",
    "faqs",
    "confidence",
  ];

  for (const aField of arrayFields) {
    if (!Array.isArray(cfg[aField])) {
      return { valid: false, error: `Field '${aField}' must be an array.` };
    }
  }

  return { valid: true };
}

export async function POST(request: Request) {
  try {
    // 1. Enforce admin authentication
    const auth = await verifyAdminCaller(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Unauthorized: administrator privileges required" },
        { status: 403 }
      );
    }

    // 2. Parse payload
    const body = await request.json();
    const { productId, config } = body as {
      productId?: string;
      config?: ProductStudioConfig;
    };

    if (!productId || !config) {
      return NextResponse.json(
        { error: "Invalid payload: productId and config are required" },
        { status: 400 }
      );
    }

    // 3. Strict runtime payload schema validation
    const validation = validateProductStudioConfigPayload(config);
    if (!validation.valid) {
      return NextResponse.json(
        { error: `Payload validation failed: ${validation.error}` },
        { status: 400 }
      );
    }

    if (config.productId !== productId) {
      return NextResponse.json(
        { error: "Mismatched productId between payload root and config object." },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();

    // 4. Verify product exists
    const { data: product, error: prodErr } = await adminClient
      .from("products")
      .select("id, name, customization_config")
      .eq("id", productId)
      .maybeSingle();

    if (prodErr || !product) {
      return NextResponse.json(
        { error: "Target product not found in database" },
        { status: 404 }
      );
    }

    // 5. Update configuration timestamp
    config.productId = productId;
    config.updatedAt = new Date().toISOString();

    // 6. Authoritative persistence in store_settings
    const settingKey = `product_studio_${productId}`;
    const { error: upsertErr } = await adminClient.from("store_settings").upsert(
      {
        setting_key: settingKey,
        category: "product_page_studio",
        description: `Product Page Studio CMS configuration for ${product.name} (${productId})`,
        is_public: true,
        value: config,
        setting_value: config,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "setting_key" }
    );

    if (upsertErr) {
      return NextResponse.json(
        { error: `Database persistence error: ${upsertErr.message}` },
        { status: 500 }
      );
    }

    // 7. Mirror to products.customization_config for dual consistency
    try {
      const existingConfig =
        product.customization_config && typeof product.customization_config === "object"
          ? (product.customization_config as Record<string, unknown>)
          : {};
      const mergedConfig = {
        ...existingConfig,
        product_page_studio: config,
      };

      await adminClient
        .from("products")
        .update({ customization_config: mergedConfig })
        .eq("id", productId);
    } catch (mirrorErr) {
      console.warn("Product customization_config mirror warning:", mirrorErr);
    }

    return NextResponse.json({
      success: true,
      message: `Product Page Studio configuration saved for ${product.name}`,
      config,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
