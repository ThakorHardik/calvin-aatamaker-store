import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { ProductCustomizationConfig } from "@/types/customization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function verifyAdminUser(request: Request) {
  // 1. Cookie session
  try {
    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some(
        (c) => c.name.startsWith("sb-") && c.name.includes("-auth-token")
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
  } catch { }

  // 2. Bearer token fallback
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "").trim();
    const admin = createAdminClient();
    const {
      data: { user },
      error,
    } = await admin.auth.getUser(token);

    if (!error && user) {
      const { data: profile } = await admin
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

/**
 * GET: Retrieves complete customization studio overview:
 * - All products with their current customization_config, model_id, and category
 * - All 3D models with their printable surfaces
 */
export async function GET(request: Request) {
  try {
    const auth = await verifyAdminUser(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Administrator privileges required." },
        { status: 403 }
      );
    }

    const admin = createAdminClient();

    // 1. Fetch products
    const { data: products, error: prodErr } = await admin
      .from("products")
      .select(`
        id,
        name,
        slug,
        sku,
        price,
        is_customisable,
        is_active,
        customization_config,
        categories(name)
      `)
      .order("sort_order", { ascending: true });

    if (prodErr) {
      return NextResponse.json({ error: prodErr.message }, { status: 500 });
    }

    // 2. Fetch 3D models
    const { data: models, error: modErr } = await admin
      .from("product_3d_models")
      .select("*")
      .order("created_at", { ascending: false });

    if (modErr) {
      return NextResponse.json({ error: modErr.message }, { status: 500 });
    }

    // 3. Fetch printable surfaces
    const { data: surfaces, error: surfErr } = await admin
      .from("product_printable_surfaces")
      .select("*")
      .order("created_at", { ascending: true });

    if (surfErr) {
      return NextResponse.json({ error: surfErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      products: products || [],
      models: models || [],
      surfaces: surfaces || [],
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/**
 * POST: Saves draft or publishes a product's customization configuration
 * Payload:
 * {
 *   productId: string,
 *   customizationConfig: ProductCustomizationConfig,
 *   isCustomisable?: boolean,
 *   action?: "save_draft" | "publish" | "discard_draft"
 * }
 */
export async function POST(request: Request) {
  try {
    const auth = await verifyAdminUser(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Administrator privileges required." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      productId?: string;
      customizationConfig?: ProductCustomizationConfig;
      isCustomisable?: boolean;
      action?: "save_draft" | "publish" | "discard_draft";
    };

    const { productId, customizationConfig, isCustomisable, action = "publish" } = body;

    if (!productId || typeof productId !== "string") {
      return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Verify product exists
    const { data: existingProd, error: fetchErr } = await admin
      .from("products")
      .select("id, name, slug, customization_config, is_customisable")
      .eq("id", productId)
      .maybeSingle();

    if (fetchErr || !existingProd) {
      return NextResponse.json({ error: "Target product not found." }, { status: 404 });
    }

    const existingConfig = (existingProd.customization_config as ProductCustomizationConfig) || {
      enabled: false,
      fields: [],
    };

    // 2. Action: Discard Draft
    if (action === "discard_draft") {
      const cleanedConfig = { ...existingConfig };
      delete cleanedConfig.draft_config;

      const { data: updatedProd, error: discardErr } = await admin
        .from("products")
        .update({
          customization_config: cleanedConfig,
          updated_at: new Date().toISOString(),
        })
        .eq("id", productId)
        .select("id, name, slug, is_customisable, customization_config")
        .single();

      if (discardErr) {
        return NextResponse.json({ error: discardErr.message }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        product: updatedProd,
        message: `Staging draft discarded for "${existingProd.name}".`,
      });
    }

    if (!customizationConfig || typeof customizationConfig !== "object") {
      return NextResponse.json({ error: "Invalid customization configuration payload." }, { status: 400 });
    }

    // 3. Validation
    // For both draft and publish, sanitize and ensure basic field structure
    const fields = Array.isArray(customizationConfig.fields) ? customizationConfig.fields : [];
    for (const field of fields) {
      if (!field.id || typeof field.id !== "string") {
        return NextResponse.json({ error: `Field ID is required for all fields.` }, { status: 400 });
      }
      if (!field.label || typeof field.label !== "string") {
        return NextResponse.json({ error: `Field "${field.id}" is missing a customer label.` }, { status: 400 });
      }

      if (field.type === "select" || field.type === "swatch") {
        const options = Array.isArray(field.options) ? field.options : [];
        if (action === "publish" && options.length === 0) {
          return NextResponse.json({ error: `Field "${field.label}" must contain at least one option to publish.` }, { status: 400 });
        }
        for (const opt of options) {
          if (!opt.value || typeof opt.value !== "string") {
            return NextResponse.json({ error: `Option in field "${field.label}" has invalid value.` }, { status: 400 });
          }
          if (typeof opt.price_delta !== "number" || !Number.isFinite(opt.price_delta) || opt.price_delta < 0) {
            return NextResponse.json({ error: `Option "${opt.label || opt.value}" has invalid price difference.` }, { status: 400 });
          }
        }
      }
    }

    // 4. Persistence based on action
    let finalCustomizationConfig: ProductCustomizationConfig;
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (action === "save_draft") {
      // Save Draft: Keep published configuration untouched!
      // Store the new work-in-progress under existingConfig.draft_config
      const draftPayload = { ...customizationConfig };
      delete draftPayload.draft_config;

      finalCustomizationConfig = {
        ...existingConfig,
        draft_config: draftPayload,
      };
      updatePayload.customization_config = finalCustomizationConfig;
      // Do NOT modify is_customisable in live store when saving a draft!
    } else {
      // Publish: Promotes configuration to live customer store!
      // Clear draft_config since it is now published
      const publishedPayload = { ...customizationConfig };
      delete publishedPayload.draft_config;

      finalCustomizationConfig = publishedPayload;
      updatePayload.customization_config = finalCustomizationConfig;
      if (typeof isCustomisable === "boolean") {
        updatePayload.is_customisable = isCustomisable;
      }
    }

    const { data: updatedProd, error: updateErr } = await admin
      .from("products")
      .update(updatePayload)
      .eq("id", productId)
      .select("id, name, slug, is_customisable, customization_config")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    const message = action === "save_draft"
      ? `Draft saved for "${existingProd.name}". Live customer customizer remains unchanged.`
      : `Customization configuration successfully published for "${existingProd.name}".`;

    return NextResponse.json({
      success: true,
      product: updatedProd,
      action,
      message,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
