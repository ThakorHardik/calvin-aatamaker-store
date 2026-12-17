import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import type { FrontDoorTemplate } from "@/types/3d-model";

const FALLBACK_SETTINGS_KEY = "front_door_templates";

export async function GET() {
  const supabase = await createSupabaseServerClient();

  const { data, error: dbErr } = await supabase
    .from("front_door_templates")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("updated_at", { ascending: false });

  if (!dbErr) {
    return NextResponse.json({ templates: data ?? [] });
  }

  const { data: fallbackData } = await supabase
    .from("store_settings")
    .select("value")
    .eq("key", FALLBACK_SETTINGS_KEY)
    .maybeSingle();

  const all = ((fallbackData?.value as { templates?: FrontDoorTemplate[] } | null)?.templates ??
    []) as FrontDoorTemplate[];
  const published = all
    .filter((t) => t.status === "published")
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return NextResponse.json({ templates: published });
}
