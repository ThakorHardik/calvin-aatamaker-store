import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import type { FrontDoorTemplate } from "@/types/3d-model";

const FALLBACK_SETTINGS_KEY = "front_door_templates";

async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { supabase, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") {
    return { supabase, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { supabase, error: null };
}

async function readFallbackTemplates(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
): Promise<FrontDoorTemplate[]> {
  const { data } = await supabase
    .from("store_settings")
    .select("value")
    .eq("key", FALLBACK_SETTINGS_KEY)
    .maybeSingle();
  const list = (data?.value as { templates?: FrontDoorTemplate[] } | null)?.templates;
  return Array.isArray(list) ? list : [];
}

async function writeFallbackTemplates(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  templates: FrontDoorTemplate[],
) {
  const { error } = await supabase.from("store_settings").upsert(
    {
      key: FALLBACK_SETTINGS_KEY,
      value: { templates },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  return error;
}

export async function GET() {
  const { supabase, error } = await requireAdmin();
  if (error) return error;

  const { data, error: dbErr } = await supabase
    .from("front_door_templates")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("updated_at", { ascending: false });

  if (!dbErr) {
    return NextResponse.json({ templates: data ?? [] });
  }

  const fallback = await readFallbackTemplates(supabase);
  return NextResponse.json({ templates: fallback, storageMode: "store_settings" });
}

export async function POST(req: Request) {
  const { supabase, error } = await requireAdmin();
  if (error) return error;

  const body = (await req.json()) as Partial<FrontDoorTemplate>;
  if (!body.name || !body.name.trim()) {
    return NextResponse.json({ error: "Template name is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const payload = {
    name: body.name.trim(),
    description: (body.description ?? "").trim(),
    category: (body.category ?? "Floral").trim() || "Floral",
    thumbnail_url: body.thumbnail_url ?? null,
    status: (body.status === "published" ? "published" : "draft") as "draft" | "published",
    sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0,
    background_color: body.background_color || "#FFFFFF",
    layers: Array.isArray(body.layers) ? body.layers : [],
    updated_at: now,
  };

  const { data, error: dbErr } = await supabase
    .from("front_door_templates")
    .insert({ ...payload, created_at: now })
    .select("*")
    .single();

  if (!dbErr && data) {
    return NextResponse.json({ template: data });
  }

  const existing = await readFallbackTemplates(supabase);
  const created: FrontDoorTemplate = {
    id: crypto.randomUUID(),
    ...payload,
    created_at: now,
  };
  const writeErr = await writeFallbackTemplates(supabase, [created, ...existing]);
  if (writeErr) {
    return NextResponse.json({ error: writeErr.message }, { status: 500 });
  }
  return NextResponse.json({ template: created, storageMode: "store_settings" });
}

export async function PATCH(req: Request) {
  const { supabase, error } = await requireAdmin();
  if (error) return error;

  const body = (await req.json()) as Partial<FrontDoorTemplate> & { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: "Template id is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = { updated_at: now };
  if (body.name !== undefined) updates.name = body.name.trim();
  if (body.description !== undefined) updates.description = body.description.trim();
  if (body.category !== undefined) updates.category = body.category.trim();
  if (body.thumbnail_url !== undefined) updates.thumbnail_url = body.thumbnail_url;
  if (body.status !== undefined) updates.status = body.status === "published" ? "published" : "draft";
  if (body.sort_order !== undefined) updates.sort_order = Number(body.sort_order) || 0;
  if (body.background_color !== undefined) updates.background_color = body.background_color;
  if (body.layers !== undefined) updates.layers = body.layers;

  const { data, error: dbErr } = await supabase
    .from("front_door_templates")
    .update(updates)
    .eq("id", body.id)
    .select("*")
    .single();

  if (!dbErr && data) {
    return NextResponse.json({ template: data });
  }

  const existing = await readFallbackTemplates(supabase);
  const idx = existing.findIndex((t) => t.id === body.id);
  if (idx === -1) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }
  const updated: FrontDoorTemplate = {
    ...existing[idx],
    ...(updates as Partial<FrontDoorTemplate>),
  };
  const next = [...existing];
  next[idx] = updated;
  const writeErr = await writeFallbackTemplates(supabase, next);
  if (writeErr) {
    return NextResponse.json({ error: writeErr.message }, { status: 500 });
  }
  return NextResponse.json({ template: updated, storageMode: "store_settings" });
}

export async function DELETE(req: Request) {
  const { supabase, error } = await requireAdmin();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Template id is required" }, { status: 400 });
  }

  const { error: dbErr } = await supabase.from("front_door_templates").delete().eq("id", id);
  if (!dbErr) {
    return NextResponse.json({ ok: true });
  }

  const existing = await readFallbackTemplates(supabase);
  const next = existing.filter((t) => t.id !== id);
  const writeErr = await writeFallbackTemplates(supabase, next);
  if (writeErr) {
    return NextResponse.json({ error: writeErr.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, storageMode: "store_settings" });
}
