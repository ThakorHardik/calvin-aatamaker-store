import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

async function authenticateAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") return null;
  return user;
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const adminUser = await authenticateAdmin();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: existing, error: fetchErr } = await admin
    .from("products")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  // Check historical order_items references before deleting
  const { count: orderItemCount, error: refErr } = await admin
    .from("order_items")
    .select("id", { count: "exact", head: true })
    .eq("product_id", id);

  if (refErr) {
    return NextResponse.json(
      { error: "Could not verify order history references." },
      { status: 500 },
    );
  }

  if ((orderItemCount ?? 0) > 0) {
    const { error: archiveErr } = await admin
      .from("products")
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (archiveErr) {
      return NextResponse.json(
        { error: archiveErr.message },
        { status: 500 },
      );
    }

    return NextResponse.json({
      archived: true,
      deleted: false,
      message: `"${existing.name}" is referenced by historical orders, so it was archived (hidden from the storefront) to preserve order history.`,
    });
  }

  await admin.from("product_images").delete().eq("product_id", id);
  await admin.from("product_variants").delete().eq("product_id", id);

  const { error: deleteErr } = await admin
    .from("products")
    .delete()
    .eq("id", id);

  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 500 });
  }

  return NextResponse.json({
    archived: false,
    deleted: true,
    message: `"${existing.name}" has been deleted.`,
  });
}
