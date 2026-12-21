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
  context: { params: Promise<{ id: string }> }
) {
  const adminUser = await authenticateAdmin();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Category ID is required." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: existing, error: fetchErr } = await admin
    .from("categories")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  const { count: childCount, error: childErr } = await admin
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", id);

  if (childErr) {
    return NextResponse.json(
      { error: "Could not verify subcategory references." },
      { status: 500 }
    );
  }

  if ((childCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete "${existing.name}" because it has ${childCount} subcategory(ies). Move or delete them first.`,
      },
      { status: 409 }
    );
  }

  const { count: productCount, error: prodErr } = await admin
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if (prodErr) {
    return NextResponse.json(
      { error: "Could not verify assigned products." },
      { status: 500 }
    );
  }

  if ((productCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete "${existing.name}" because ${productCount} product(s) are assigned to it. Reassign or remove those products first.`,
      },
      { status: 409 }
    );
  }

  const { error: deleteErr } = await admin
    .from("categories")
    .delete()
    .eq("id", id);

  if (deleteErr) {
    return NextResponse.json(
      { error: deleteErr.message || "Failed to delete category." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    deleted: true,
    message: `Category "${existing.name}" deleted.`,
  });
}
