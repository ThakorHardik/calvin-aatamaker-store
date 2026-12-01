import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { validateGlbBuffer } from "@/lib/3d/glb-validator";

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
    // Fallback to bearer token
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

export async function POST(request: Request) {
  try {
    const auth = await verifyAdminCaller(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Unauthorized: Administrator access required to upload 3D models." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const modelCode = (formData.get("model_code") as string | null) || "CALVIN-MODEL";
    const version = (formData.get("version") as string | null) || "1";

    if (!file) {
      return NextResponse.json({ error: "No file was provided in the upload request." }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith(".glb")) {
      return NextResponse.json(
        { error: "Invalid file extension. Only binary glTF (.glb) files are accepted." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate GLB binary integrity & inspect meshes
    const validation = validateGlbBuffer(buffer);
    if (!validation.isValid) {
      return NextResponse.json(
        { error: validation.error || "The uploaded file is not a valid glTF 2.0 binary asset." },
        { status: 422 }
      );
    }

    // Sanitize file path
    const sanitizedCode = modelCode.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");
    const timestamp = Date.now();
    const storagePath = `models/${sanitizedCode}-v${version}-${timestamp}-${sanitizedName}`;

    // Upload to product-3d-models bucket via admin client
    const adminClient = createAdminClient();
    const { error: uploadError } = await adminClient.storage
      .from("product-3d-models")
      .upload(storagePath, buffer, {
        contentType: "model/gltf-binary",
        cacheControl: "3600",
        upsert: true,
      });

    if (uploadError) {
      console.error("Supabase storage upload error:", uploadError);
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = adminClient.storage
      .from("product-3d-models")
      .getPublicUrl(storagePath);

    return NextResponse.json({
      success: true,
      storagePath,
      publicUrl: publicUrlData.publicUrl,
      fileSizeBytes: validation.fileSizeBytes,
      meshCount: validation.meshCount,
      materialCount: validation.materialCount,
      meshList: validation.meshList,
      materialList: validation.materialList,
      suggestedPrintMesh: validation.suggestedPrintMesh,
      suggestedLogoMesh: validation.suggestedLogoMesh,
    });
  } catch (err: unknown) {
    console.error("Model upload route exception:", err);
    const msg = err instanceof Error ? err.message : "Unexpected internal error during model upload.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
