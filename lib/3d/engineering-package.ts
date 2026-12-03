/**
 * CALVIN AATAMAKER — Order Engineering Review Package Generator (Phase 2.4.3)
 * 
 * Packages frozen customer customization orders into an organized, memory-safe ZIP archive
 * containing:
 * - 01-Transparent-Artwork/ (300 DPI transparent alpha-channel proof)
 * - 02-Composite-Preview/ (300 DPI composite finish proof)
 * - 03-Original-Customer-Artwork/ (Exact customer photographs or missing asset markers)
 * - 04-Design-Manifest/ (Frozen customization snapshot JSON & summary)
 * - 05-Quality-Inspection/ (Preflight resolution audit, effective DPI, prototype & provisional warnings)
 * - README.txt (Prominently watermarked: ENGINEERING REVIEW PACKAGE — NOT APPROVED FOR MANUFACTURING)
 * 
 * Strict Guardrails:
 * - Uses frozen order snapshot; NEVER mutates or depends on live product config drafts.
 * - Manufacturing approval gate remains strictly locked (isProductionApproved: false).
 * - Sequential generation to release canvas buffers and avoid retaining multiple 30-130MB bitmaps in memory.
 */

import { SimpleZipBuilder } from "./zip-archive";
import {
  computePrintDimensions,
  inspectDesignPreflight,
  DEFAULT_SURFACE_WIDTH_MM,
  DEFAULT_SURFACE_HEIGHT_MM,
  TARGET_MANUFACTURING_DPI,
  type DesignPreflightReport,
} from "./image-resolution";
import {
  renderCanonicalFlatArtworkBlob,
  renderCanonicalFlatArtworkDataUrl,
} from "./canonical-artwork";
import type { CanvasLayer, PhotoLayer, TextLayer } from "@/types/3d-model";

export interface PackageGenerationProgress {
  step: string;
  percent: number;
}

export interface OriginalAssetFetchResult {
  data: Uint8Array;
  mimeType: string;
  filename: string;
}

export interface EngineeringPackageItem {
  id: string;
  product_name: string;
  sku?: string;
  customisation_details?: unknown;
}

export interface EngineeringPackageOptions {
  orderNumber: string;
  orderId?: string;
  customerName?: string;
  item: EngineeringPackageItem;
  onProgress?: (progress: PackageGenerationProgress) => void;
  /**
   * Pre-rendered blobs from UI state to avoid redundant rendering computations.
   */
  preRenderedProofs?: {
    transparentProofBlob?: Blob | null;
    compositeProofBlob?: Blob | null;
  };
  /**
   * Custom asset fetcher for original photos (injectable for synthetic unit tests).
   */
  fetchOriginalAsset?: (
    storagePath: string
  ) => Promise<OriginalAssetFetchResult | null>;
}

export interface PackageGenerationResult {
  success: boolean;
  zipBlob?: Blob;
  zipBytes?: Uint8Array;
  filename: string;
  packageRoot: string;
  totalAssetsIncluded: number;
  missingOriginalAssetsCount: number;
  hasLowResolutionAssets: boolean;
  status: "complete" | "complete_with_missing_assets" | "failed";
  warnings: string[];
  preflightReport: DesignPreflightReport;
  error?: string;
}

/**
 * Normalizes layers from an order line snapshot without touching live database settings.
 */
function extractSnapshotData(item: EngineeringPackageItem): {
  normalizedLayers: CanvasLayer[];
  surfaceDimensions: { width: number; height: number };
  cabinetFinish: string;
  designId: string;
  designFingerprint: string;
  modelId: string;
  modelCode: string;
  modelStatus: string;
  surfaceId: string;
  surfaceKey: string;
  snapshotVersion: number;
  snapshotCreatedAt: string;
  originalAssets: Array<{
    storagePath: string;
    filename?: string;
    mimeType?: string;
    sizeBytes?: number;
  }>;
  rawSnapshot: Record<string, unknown>;
} {
  const details = (item.customisation_details || {}) as Record<string, unknown>;
  const snapshot = (details.snapshot || details) as Record<string, unknown>;

  // 1. Dimensions
  const dimsRaw = (snapshot.physical_dimensions ||
    snapshot.surface_dimensions ||
    details.surfaceDimensions ||
    details.dimensions ||
    {}) as Record<string, unknown>;

  const widthMm = Number(dimsRaw.width_mm || dimsRaw.width || DEFAULT_SURFACE_WIDTH_MM);
  const heightMm = Number(dimsRaw.height_mm || dimsRaw.height || DEFAULT_SURFACE_HEIGHT_MM);

  // 2. Finish
  const finish = String(
    details.cabinet_finish ||
      details.finish ||
      snapshot.finish ||
      "walnut"
  ).toLowerCase();

  // 3. Identifiers
  const designId = String(snapshot.design_id || details.design_id || "unspecified-design");
  const designFingerprint = String(
    snapshot.design_fingerprint || details.design_fingerprint || "unspecified-fingerprint"
  );
  const modelId = String(snapshot.model_id || details.model_id || "CALVIN-COMPACT-01-PROTOTYPE");
  const modelCode = String(snapshot.model_code || details.model_code || "CALVIN-COMPACT-01");
  const modelStatus = String(snapshot.model_status || "draft (prototype)");
  const surfaceId = String(snapshot.surface_id || details.surface_id || "surface-door-01");
  const surfaceKey = String(snapshot.surface_key || details.surface_key || "front_door");
  const snapshotVersion = Number(snapshot.snapshot_version || 1);
  const snapshotCreatedAt = String(snapshot.snapshot_created_at || new Date().toISOString());

  // 4. Layers
  const rawLayers = (Array.isArray(snapshot.layers)
    ? snapshot.layers
    : Array.isArray(details.layers)
    ? details.layers
    : []) as Array<Record<string, unknown>>;

  const normalizedLayers: CanvasLayer[] = rawLayers.map((l, idx) => {
    const isPhoto = l.type === "photo" || Boolean(l.storagePath) || Boolean(l.imageUrl);
    const order = typeof l.order === "number" ? l.order : idx;
    const rotationDeg =
      typeof l.rotationDeg === "number"
        ? l.rotationDeg
        : typeof l.rotation === "number"
        ? l.rotation
        : 0;

    if (isPhoto) {
      const photoLayer: PhotoLayer = {
        id: String(l.id || `photo-layer-${idx}`),
        type: "photo",
        name: String(l.name || `Photo ${idx + 1}`),
        x: typeof l.x === "number" ? (l.x > 1 ? l.x / 1024 : l.x) : 0.15,
        y: typeof l.y === "number" ? (l.y > 1 ? l.y / 1670 : l.y) : 0.25,
        width: typeof l.width === "number" ? (l.width > 1 ? l.width / 1024 : l.width) : 0.7,
        height: typeof l.height === "number" ? (l.height > 1 ? l.height / 1670 : l.height) : 0.45,
        rotationDeg,
        opacity: typeof l.opacity === "number" ? l.opacity : 1,
        visible: l.visible !== false,
        locked: false,
        zIndex: order,
        storagePath: (l.storagePath as string) || (l.url as string) || (l.imageUrl as string),
        imageUrl: (l.imageUrl as string) || (l.storagePath as string),
        sourceWidthPx: Number(l.sourceWidthPx) || Number(l.source_width) || 1200,
        sourceHeightPx: Number(l.sourceHeightPx) || Number(l.source_height) || 1600,
        crop: l.crop
          ? (l.crop as { x: number; y: number; width: number; height: number })
          : undefined,
      };
      return photoLayer;
    }

    const textLayer: TextLayer = {
      id: String(l.id || `text-layer-${idx}`),
      type: "text",
      name: String(l.name || `Text ${idx + 1}`),
      x: typeof l.x === "number" ? (l.x > 1 ? l.x / 1024 : l.x) : 0.1,
      y: typeof l.y === "number" ? (l.y > 1 ? l.y / 1670 : l.y) : 0.18,
      width: typeof l.width === "number" ? (l.width > 1 ? l.width / 1024 : l.width) : 0.8,
      height: typeof l.height === "number" ? (l.height > 1 ? l.height / 1670 : l.height) : 0.1,
      rotationDeg,
      opacity: typeof l.opacity === "number" ? l.opacity : 1,
      visible: l.visible !== false,
      locked: false,
      zIndex: order,
      text: String(l.text || ""),
      fontFamily: String(l.fontFamily || "Cinzel, serif"),
      fontSizePt: Number(l.fontSizePt) || Number(l.fontSize) || 28,
      fillColorHex: String(l.fillColorHex || l.fill || l.color || "#b45309"),
      textAlign: (String(l.textAlign || l.align || "center").toLowerCase() as "left" | "center" | "right"),
      fontWeight: (String(l.fontWeight || "bold").toLowerCase() as "normal" | "bold"),
    };
    return textLayer;
  });

  // 5. Original assets list
  const originalAssets = (Array.isArray(snapshot.original_assets)
    ? snapshot.original_assets
    : Array.isArray(details.original_assets)
    ? details.original_assets
    : []) as Array<{
    storagePath: string;
    filename?: string;
    mimeType?: string;
    sizeBytes?: number;
  }>;

  // If original_assets was empty, collect from photo layers
  if (originalAssets.length === 0) {
    for (const pl of normalizedLayers) {
      if (pl.type === "photo" && pl.storagePath) {
        originalAssets.push({
          storagePath: pl.storagePath,
          filename: pl.storagePath.split("/").pop() || "customer-photo.jpg",
          mimeType: "image/jpeg",
        });
      }
    }
  }

  return {
    normalizedLayers,
    surfaceDimensions: { width: widthMm, height: heightMm },
    cabinetFinish: finish,
    designId,
    designFingerprint,
    modelId,
    modelCode,
    modelStatus,
    surfaceId,
    surfaceKey,
    snapshotVersion,
    snapshotCreatedAt,
    originalAssets,
    rawSnapshot: details,
  };
}

/**
 * Converts a Blob to a Uint8Array across browser and Node.js environments.
 */
async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === "function") {
    const buffer = await blob.arrayBuffer();
    return new Uint8Array(buffer);
  }
  // Fallback for older FileReader
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(new Uint8Array(reader.result as ArrayBuffer));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

/**
 * Converts a base64 Data URL to Uint8Array.
 */
function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Default browser fetcher for private storage assets via the authorized admin upload route.
 */
async function defaultBrowserAssetFetcher(
  storagePath: string
): Promise<OriginalAssetFetchResult | null> {
  try {
    const cleanPath = storagePath.replace(/^\/+/, "");
    // Query format=json to get signed URL
    const metaRes = await fetch(
      `/api/customizations/upload?path=${encodeURIComponent(cleanPath)}&format=json`
    );
    if (!metaRes.ok) {
      console.warn(`Asset meta fetch returned status ${metaRes.status} for ${cleanPath}`);
      return null;
    }
    const metaData = await metaRes.json();
    const downloadUrl = metaData.url;
    if (!downloadUrl) return null;

    // Fetch the actual raw file
    const fileRes = await fetch(downloadUrl);
    if (!fileRes.ok) return null;

    const contentType = fileRes.headers.get("content-type") || "image/jpeg";
    // If the server returned the fallback SVG, treat as missing
    if (contentType.includes("image/svg+xml")) {
      return null;
    }

    const arrayBuf = await fileRes.arrayBuffer();
    const filename = cleanPath.split("/").pop() || "customer-photo.jpg";

    return {
      data: new Uint8Array(arrayBuf),
      mimeType: contentType,
      filename,
    };
  } catch (err) {
    console.warn(`Failed to fetch original asset ${storagePath}:`, err);
    return null;
  }
}

/**
 * Builds the complete Order Engineering Review Package ZIP.
 */
export async function generateEngineeringReviewPackage(
  options: EngineeringPackageOptions
): Promise<PackageGenerationResult> {
  const {
    orderNumber,
    orderId = "unknown-order",
    customerName = "Valued Customer",
    item,
    onProgress,
    preRenderedProofs,
    fetchOriginalAsset = defaultBrowserAssetFetcher,
  } = options;

  const updateProgress = (step: string, percent: number) => {
    if (onProgress) {
      try {
        onProgress({ step, percent });
      } catch {}
    }
  };

  const warnings: string[] = [];
  let missingOriginalAssetsCount = 0;
  let totalAssetsIncluded = 0;

  try {
    updateProgress("Extracting frozen order snapshot...", 5);
    const snapshotData = extractSnapshotData(item);
    const {
      normalizedLayers,
      surfaceDimensions,
      cabinetFinish,
      designId,
      designFingerprint,
      modelCode,
      modelStatus,
      surfaceKey,
      originalAssets,
    } = snapshotData;

    const printDims = computePrintDimensions({
      surfaceWidthMm: surfaceDimensions.width,
      surfaceHeightMm: surfaceDimensions.height,
      dpi: TARGET_MANUFACTURING_DPI,
    });

    // 0. Preflight Quality Inspection
    updateProgress("Conducting pre-flight resolution audit...", 15);
    const preflightReport = inspectDesignPreflight(
      normalizedLayers,
      surfaceDimensions.width,
      surfaceDimensions.height,
      TARGET_MANUFACTURING_DPI
    );

    const zip = new SimpleZipBuilder();
    const packageRoot = `CALVIN-ORDER-${orderNumber}-ENGINEERING-PROOF`;

    // 1. 01-Transparent-Artwork/
    updateProgress("Generating 300 DPI Transparent Artwork Proof...", 30);
    let transparentBytes: Uint8Array | null = null;
    if (preRenderedProofs?.transparentProofBlob) {
      transparentBytes = await blobToUint8Array(preRenderedProofs.transparentProofBlob);
    } else {
      try {
        const blob = await renderCanonicalFlatArtworkBlob(normalizedLayers, {
          dpi: TARGET_MANUFACTURING_DPI,
          surfaceWidthMm: surfaceDimensions.width,
          surfaceHeightMm: surfaceDimensions.height,
          includeBranding: true,
          exportType: "transparent_artwork_proof",
        });
        if (blob) {
          transparentBytes = await blobToUint8Array(blob);
        }
      } catch (err) {
        console.warn("Transparent proof blob generation failed, attempting dataUrl fallback:", err);
      }

      if (!transparentBytes) {
        const dataUrl = await renderCanonicalFlatArtworkDataUrl(normalizedLayers, {
          dpi: TARGET_MANUFACTURING_DPI,
          surfaceWidthMm: surfaceDimensions.width,
          surfaceHeightMm: surfaceDimensions.height,
          includeBranding: true,
          exportType: "transparent_artwork_proof",
        });
        if (dataUrl) {
          transparentBytes = dataUrlToUint8Array(dataUrl);
        }
      }
    }

    if (transparentBytes) {
      const transparentFilename = `${packageRoot}/01-Transparent-Artwork/CALVIN-ORDER-${orderNumber}-01-TRANSPARENT-PROOF-300DPI-${printDims.width}x${printDims.height}px.png`;
      zip.addFile(transparentFilename, transparentBytes);
      totalAssetsIncluded++;
    } else {
      warnings.push("Transparent proof rendering failed; placeholder marker written.");
      zip.addFile(
        `${packageRoot}/01-Transparent-Artwork/TRANSPARENT_PROOF_RENDER_FAILED.txt`,
        "Rendering transparent proof failed due to canvas memory constraints on host."
      );
    }

    // 2. 02-Composite-Preview/
    updateProgress("Generating 300 DPI Composite Finish Engineering Proof...", 50);
    let compositeBytes: Uint8Array | null = null;
    if (preRenderedProofs?.compositeProofBlob) {
      compositeBytes = await blobToUint8Array(preRenderedProofs.compositeProofBlob);
    } else {
      try {
        const blob = await renderCanonicalFlatArtworkBlob(normalizedLayers, {
          dpi: TARGET_MANUFACTURING_DPI,
          surfaceWidthMm: surfaceDimensions.width,
          surfaceHeightMm: surfaceDimensions.height,
          finish: cabinetFinish,
          includeBranding: true,
          exportType: "engineering_proof",
        });
        if (blob) {
          compositeBytes = await blobToUint8Array(blob);
        }
      } catch (err) {
        console.warn("Composite proof blob generation failed, attempting dataUrl fallback:", err);
      }

      if (!compositeBytes) {
        const dataUrl = await renderCanonicalFlatArtworkDataUrl(normalizedLayers, {
          dpi: TARGET_MANUFACTURING_DPI,
          surfaceWidthMm: surfaceDimensions.width,
          surfaceHeightMm: surfaceDimensions.height,
          finish: cabinetFinish,
          includeBranding: true,
          exportType: "engineering_proof",
        });
        if (dataUrl) {
          compositeBytes = dataUrlToUint8Array(dataUrl);
        }
      }
    }

    if (compositeBytes) {
      const compositeFilename = `${packageRoot}/02-Composite-Preview/CALVIN-ORDER-${orderNumber}-02-COMPOSITE-PROOF-300DPI-${cabinetFinish.toUpperCase()}-${printDims.width}x${printDims.height}px.png`;
      zip.addFile(compositeFilename, compositeBytes);
      totalAssetsIncluded++;
    } else {
      warnings.push("Composite proof rendering failed; placeholder marker written.");
      zip.addFile(
        `${packageRoot}/02-Composite-Preview/COMPOSITE_PROOF_RENDER_FAILED.txt`,
        "Rendering composite proof failed due to canvas memory constraints on host."
      );
    }

    // 3. 03-Original-Customer-Artwork/
    updateProgress("Collecting original customer photographs...", 70);
    if (originalAssets.length === 0) {
      zip.addFile(
        `${packageRoot}/03-Original-Customer-Artwork/NO_PHOTOGRAPHIC_ASSETS.txt`,
        "Design does not contain customer-uploaded photo assets. Layout is resolution-independent typography and branding."
      );
    } else {
      for (let i = 0; i < originalAssets.length; i++) {
        const asset = originalAssets[i];
        const safeBaseName = (asset.filename || `customer-photo-${i + 1}.jpg`).replace(
          /[^a-zA-Z0-9_.-]/g,
          "_"
        );

        if (!asset.storagePath) {
          missingOriginalAssetsCount++;
          zip.addFile(
            `${packageRoot}/03-Original-Customer-Artwork/MISSING_ORIGINAL_ASSET_${safeBaseName}.txt`,
            `Original asset reference was empty in order snapshot.\nAsset index: ${i}\nFilename: ${safeBaseName}`
          );
          continue;
        }

        try {
          const fetched = await fetchOriginalAsset(asset.storagePath);
          if (fetched && fetched.data && fetched.data.length > 0) {
            zip.addFile(
              `${packageRoot}/03-Original-Customer-Artwork/${safeBaseName}`,
              fetched.data
            );
            totalAssetsIncluded++;
          } else {
            missingOriginalAssetsCount++;
            zip.addFile(
              `${packageRoot}/03-Original-Customer-Artwork/MISSING_ORIGINAL_ASSET_${safeBaseName}.txt`,
              `Original photograph could not be retrieved from private customer-customizations bucket.\nStorage Path: ${asset.storagePath}\nStatus: Unavailable or purged.`
            );
            warnings.push(`Original artwork asset ${safeBaseName} could not be retrieved.`);
          }
        } catch (fetchErr) {
          missingOriginalAssetsCount++;
          zip.addFile(
            `${packageRoot}/03-Original-Customer-Artwork/MISSING_ORIGINAL_ASSET_${safeBaseName}.txt`,
            `Error retrieving original photograph: ${fetchErr instanceof Error ? fetchErr.message : String(fetchErr)}\nStorage Path: ${asset.storagePath}`
          );
          warnings.push(`Failed to fetch original asset ${safeBaseName}.`);
        }
      }
    }

    // 4. 04-Design-Manifest/
    updateProgress("Writing immutable design manifest...", 85);

    // Sanitize snapshot data to ensure no bearer tokens, session tokens, or sensitive query strings are included
    const sanitizeForManifest = (val: unknown): unknown => {
      if (!val || typeof val !== "object") return val;
      if (Array.isArray(val)) return val.map(sanitizeForManifest);

      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        const lowerK = k.toLowerCase();
        if (
          lowerK.includes("guesttoken") ||
          lowerK.includes("guest_token") ||
          lowerK.includes("bearer") ||
          lowerK.includes("secret") ||
          lowerK.includes("password") ||
          lowerK.includes("session")
        ) {
          continue;
        }
        if (typeof v === "string" && (v.startsWith("http://") || v.startsWith("https://") || v.startsWith("/"))) {
          clean[k] = v.split("?")[0];
        } else {
          clean[k] = sanitizeForManifest(v);
        }
      }
      return clean;
    };

    const sanitizedLayers = sanitizeForManifest(normalizedLayers);
    const sanitizedOriginalAssets = sanitizeForManifest(originalAssets);
    const sanitizedRawSnapshot = sanitizeForManifest(snapshotData.rawSnapshot);

    const designManifestJson = JSON.stringify(
      {
        manifest_version: "2.4.3",
        order_reference: orderNumber,
        order_id: orderId,
        item_id: item.id,
        product_name: item.product_name,
        product_sku: item.sku,
        customer_name: customerName,
        export_date: new Date().toISOString(),
        design_id: designId,
        design_fingerprint: designFingerprint,
        snapshot_version: snapshotData.snapshotVersion,
        snapshot_created_at: snapshotData.snapshotCreatedAt,
        model: {
          id: snapshotData.modelId,
          code: modelCode,
          status: modelStatus,
          is_production_approved: false,
          warning: "DEVELOPMENT PROTOTYPE ONLY — NOT FACTORY APPROVED",
        },
        printable_surface: {
          id: snapshotData.surfaceId,
          surface_key: surfaceKey,
          physical_dimensions_mm: {
            width: surfaceDimensions.width,
            height: surfaceDimensions.height,
          },
          warning: "PROVISIONAL SURFACE DIMENSIONS — MUST BE VERIFIED AGAINST PHYSICAL TOOLING",
        },
        cabinet_finish: cabinetFinish,
        layers: sanitizedLayers,
        original_assets: sanitizedOriginalAssets,
        raw_order_snapshot: sanitizedRawSnapshot,
      },
      null,
      2
    );
    zip.addFile(`${packageRoot}/04-Design-Manifest/design-manifest.json`, designManifestJson);

    const designManifestSummary = `CALVIN AATAMAKER — DESIGN MANIFEST SUMMARY
Order Reference:     ${orderNumber}
Product:             ${item.product_name} (${item.sku || "N/A"})
Customer:            ${customerName}
Design ID:           ${designId}
Design Fingerprint:  ${designFingerprint}
Snapshot Version:    ${snapshotData.snapshotVersion}
Snapshot Created:    ${snapshotData.snapshotCreatedAt}

3D Appliance Model:  ${modelCode} (Status: ${modelStatus})
[!] PROTOTYPE WARNING: Model has not received factory caliper approval.

Printable Surface:   ${surfaceKey}
Physical Dimensions: ${surfaceDimensions.width} mm (W) × ${surfaceDimensions.height} mm (H)
[!] PROVISIONAL WARNING: Dimensions are development estimates.

Cabinet Finish:      ${cabinetFinish.toUpperCase()}
Total Design Layers: ${normalizedLayers.length}
Photographic Layers: ${normalizedLayers.filter((l) => l.type === "photo").length}
Typography Layers:   ${normalizedLayers.filter((l) => l.type === "text").length}
`;
    zip.addFile(
      `${packageRoot}/04-Design-Manifest/design-manifest-summary.txt`,
      designManifestSummary
    );
    totalAssetsIncluded += 2;

    // 5. 05-Quality-Inspection/
    updateProgress("Compiling quality inspection report...", 90);
    const qualityReportJson = JSON.stringify(
      {
        report_version: "2.4.3",
        order_reference: orderNumber,
        design_id: designId,
        target_print_dpi: TARGET_MANUFACTURING_DPI,
        physical_dimensions_mm: surfaceDimensions,
        calculated_300dpi_pixels: {
          width: printDims.width,
          height: printDims.height,
          megapixels: printDims.totalMegapixels,
        },
        preflight_summary: [preflightReport.summary, ...(preflightReport.warnings || [])],
        photo_inspections: preflightReport.photoInspections,
        prototype_model_warning: {
          model_code: modelCode,
          status: modelStatus,
          message: "The assigned 3D model is in draft/prototype status and is NOT factory-approved.",
        },
        provisional_surface_warning: {
          surface_key: surfaceKey,
          width_mm: surfaceDimensions.width,
          height_mm: surfaceDimensions.height,
          message: "Dimensions are provisional development measurements. Factory caliper verification required.",
        },
        manufacturing_master_status: {
          is_production_approved: false,
          gate_status: "LOCKED",
          reason: "Production manufacturing export remains strictly disabled until factory printing technology and substrate tolerances are formally approved.",
        },
      },
      null,
      2
    );
    zip.addFile(
      `${packageRoot}/05-Quality-Inspection/quality-inspection-report.json`,
      qualityReportJson
    );

    let inspectionSummaryText = `================================================================================
CALVIN AATAMAKER — PRE-FLIGHT QUALITY INSPECTION REPORT
================================================================================
Order Number:            ${orderNumber}
Design Identifier:       ${designId}
Print Target Resolution: ${TARGET_MANUFACTURING_DPI} DPI
Physical Dimensions:     ${surfaceDimensions.width} mm × ${surfaceDimensions.height} mm
300 DPI Pixel Canvas:    ${printDims.width} × ${printDims.height} px (~${printDims.totalMegapixels} MP)

OVERALL QUALITY SUMMARY:
• ${preflightReport.summary}
${preflightReport.warnings.map((w) => `• Warning: ${w}`).join("\n")}

PHOTOGRAPHIC LAYER AUDIT:
`;

    if (preflightReport.photoInspections.length === 0) {
      inspectionSummaryText += `• No photographic layers detected. Typography is 100% resolution-independent.\n`;
    } else {
      for (const ins of preflightReport.photoInspections) {
        inspectionSummaryText += `
--------------------------------------------------------------------------------
Layer: "${ins.layerName}" (${ins.layerId})
• Source Image:       ${ins.sourceDimensionsPx.width} × ${ins.sourceDimensionsPx.height} px
• Applied Crop:       ${ins.isCropped ? `Cropped to ${ins.utilizedPixels.width} × ${ins.utilizedPixels.height} px` : "Uncropped (100% frame)"}
• Displayed Physical: ${ins.displayedPhysicalMm.width} × ${ins.displayedPhysicalMm.height} mm (${ins.displayedPhysicalInches.width}″ × ${ins.displayedPhysicalInches.height}″)
• Effective DPI:      ${ins.effectiveDpi.minimum} DPI (H: ${ins.effectiveDpi.horizontal}, V: ${ins.effectiveDpi.vertical})
• Quality Rating:     ${ins.rating.toUpperCase()} ${ins.rating === "optimal" ? "✓ [Optimal for 300 DPI Print]" : ins.rating === "acceptable" ? "▲ [Acceptable for normal distance]" : "⚠️ [LOW RESOLUTION WARNING]"}
${ins.warning ? `• WARNING:           ${ins.warning}\n` : ""}`;
      }
    }

    inspectionSummaryText += `
================================================================================
MANUFACTURING GATE & TOLERANCE WARNINGS:
1. PROTOTYPE MODEL:
   The assigned 3D model (${modelCode}) is in draft status and NOT approved for production.
2. PROVISIONAL DIMENSIONS:
   Surface measurements (${surfaceDimensions.width} × ${surfaceDimensions.height} mm) are development estimates.
3. MANUFACTURING GATE STATUS:
   LOCKED (isProductionApproved = false). White-ink masks, spot channels, and
   cut paths are strictly omitted.
================================================================================
`;
    zip.addFile(
      `${packageRoot}/05-Quality-Inspection/quality-inspection-summary.txt`,
      inspectionSummaryText
    );
    totalAssetsIncluded += 2;

    // 6. README.txt
    updateProgress("Assembling root README documentation...", 95);
    const hasLowResolutionAssets =
      preflightReport.overallRating === "insufficient" || preflightReport.hasWarnings;

    const readmeContent = `================================================================================
CALVIN AATAMAKER — ENGINEERING REVIEW PACKAGE
STATUS: NOT APPROVED FOR MANUFACTURING
================================================================================

ORDER SPECIFICATIONS:
• Order Number:       ${orderNumber}
• Order ID:           ${orderId}
• Product:            ${item.product_name} (${item.sku || "N/A"})
• Customer Name:      ${customerName}
• Design ID:          ${designId}
• Design Fingerprint: ${designFingerprint}
• Export Date:        ${new Date().toISOString()}
• Operator Role:      Authorized Administrator

PACKAGE CONTENTS:
01-Transparent-Artwork/
  • Transparent PNG engineering proof (${printDims.width} × ${printDims.height} px @ 300 DPI)
  • Alpha channel preserved, cabinet finish and outer bevels omitted
  • Stamped with mandatory engineering proof watermark

02-Composite-Preview/
  • Full appliance composite engineering proof (${printDims.width} × ${printDims.height} px @ 300 DPI)
  • Customer-selected cabinet finish: ${cabinetFinish.toUpperCase()}
  • Stamped with mandatory engineering proof watermark

03-Original-Customer-Artwork/
  • Exact original customer photographs at native resolution (unrecompressed)
  • Missing or purged assets are explicitly flagged with missing-asset markers

04-Design-Manifest/
  • Immutable design manifest JSON and human-readable specification summary
  • Preserves frozen order snapshot without reliance on live product drafts

05-Quality-Inspection/
  • Machine-readable preflight report and detailed effective DPI analysis
  • Includes prototype model warnings and provisional surface dimension alerts

================================================================================
QUALITY & ASSET AUDIT NOTICE:
• Total Assets Included:      ${totalAssetsIncluded}
• Missing Original Assets:    ${missingOriginalAssetsCount}
${missingOriginalAssetsCount > 0 ? `⚠️ WARNING: ${missingOriginalAssetsCount} original photo asset(s) were unavailable in storage and are flagged.\n` : "✓ All original photographic assets successfully retrieved from storage.\n"}
${hasLowResolutionAssets ? `⚠️ QUALITY WARNING: One or more customer photos fall below recommended 300 DPI resolution.\n` : "✓ All customer photos meet or exceed commercial print resolution requirements.\n"}

================================================================================
CRITICAL MANUFACTURING RESTRICTIONS (NOT APPROVED FOR PRODUCTION):
1. This package is an engineering review and pre-production proofing archive only.
2. It is NOT approved for factory manufacturing, CNC fabrication, or printing.
3. The assigned 3D model (${modelCode}) is a development prototype.
4. Saved surface dimensions (${surfaceDimensions.width} × ${surfaceDimensions.height} mm) are provisional development targets.
5. Colors are RGB screen representations; no CMYK ICC profile separation,
   spot white-ink masks, or toolpaths are included.
6. Final production requires factory sign-off, color calibration, and physical caliper verification.
================================================================================
`;
    zip.addFile(`${packageRoot}/README.txt`, readmeContent);
    totalAssetsIncluded++;

    // 7. Compile ZIP
    updateProgress("Compiling memory-safe ZIP archive...", 98);
    const zipBytes = zip.build();
    const zipBlob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
    const zipFilename = `CALVIN-ORDER-${orderNumber}-ENGINEERING-PROOF.zip`;

    // Clear internal builder references to immediately release memory
    zip.clear();

    updateProgress("Package generation complete.", 100);

    const status: "complete" | "complete_with_missing_assets" | "failed" =
      missingOriginalAssetsCount > 0 ? "complete_with_missing_assets" : "complete";

    return {
      success: true,
      zipBlob,
      zipBytes,
      filename: zipFilename,
      packageRoot,
      totalAssetsIncluded,
      missingOriginalAssetsCount,
      hasLowResolutionAssets,
      status,
      warnings,
      preflightReport,
    };
  } catch (err) {
    console.error("Engineering package generation encountered an unhandled error:", err);
    return {
      success: false,
      filename: `CALVIN-ORDER-${orderNumber}-FAILED.zip`,
      packageRoot: `CALVIN-ORDER-${orderNumber}`,
      totalAssetsIncluded: 0,
      missingOriginalAssetsCount: 0,
      hasLowResolutionAssets: false,
      status: "failed",
      warnings: [err instanceof Error ? err.message : String(err)],
      preflightReport: {
        surfaceDimensionsMm: { width: 380, height: 620 },
        targetPrintDpi: 300,
        targetPrintPixels: { width: 4488, height: 7323 },
        totalPhotoLayers: 0,
        photoInspections: [],
        hasWarnings: true,
        warnings: [err instanceof Error ? err.message : String(err)],
        lowestEffectiveDpi: null,
        overallRating: "optimal",
        summary: "Package generation failed.",
      },
      error: err instanceof Error ? err.message : "Failed to compile engineering package.",
    };
  }
}
