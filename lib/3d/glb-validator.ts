/**
 * CALVIN AATAMAKER — 3D GLB Binary Asset Validator & Mesh Inspector
 * 
 * Provides robust validation of binary glTF (.glb) files:
 * 1. Magic bytes verification (0x46546C67 = "glTF")
 * 2. glTF version 2 specification conformance
 * 3. Chunk header structure (JSON chunk 0x4E4F534A)
 * 4. File size budget enforcement (<= 15 MB)
 * 5. JSON manifest parsing: node hierarchy, mesh names, material slots
 * 6. Friendly appliance label heuristics (Front Door, Main Cabinet, etc.)
 */

export interface InspectedMeshInfo {
  index: number;
  name: string;
  friendlyLabel: string;
  isPrintableCandidate: boolean;
  isLogoCandidate: boolean;
  materialName?: string;
  primitiveCount: number;
  attributes: string[];
}

export interface GlbValidationResult {
  isValid: boolean;
  error?: string;
  fileSizeBytes: number;
  version?: number;
  meshCount?: number;
  materialCount?: number;
  nodeCount?: number;
  meshList?: InspectedMeshInfo[];
  materialList?: string[];
  suggestedPrintMesh?: string;
  suggestedLogoMesh?: string;
  dimensionsMm?: {
    width: number;
    height: number;
    depth: number;
  };
}

/**
 * Assigns an intuitive, non-technical label to an appliance mesh node based on naming patterns.
 */
export function getFriendlyLabelForMesh(meshName: string): {
  label: string;
  isPrintableCandidate: boolean;
  isLogoCandidate: boolean;
} {
  const lower = meshName.toLowerCase().replace(/[-_]/g, " ");

  if (lower.includes("print") || lower.includes("surface") || lower.includes("custom") || lower.includes("artwork") || lower.includes("panel front") || lower.includes("front door panel")) {
    return { label: "Customizable Surface / Front Panel", isPrintableCandidate: true, isLogoCandidate: false };
  }
  if (lower.includes("logo") || lower.includes("brand") || lower.includes("badge") || lower.includes("emblem")) {
    return { label: "Fixed Brand Logo / Badge", isPrintableCandidate: false, isLogoCandidate: true };
  }
  if (lower.includes("door") || lower.includes("front door") || lower.includes("door frame")) {
    return { label: "Front Door Frame", isPrintableCandidate: true, isLogoCandidate: false };
  }
  if (lower.includes("cabinet") || lower.includes("chassis") || lower.includes("body") || lower.includes("housing")) {
    return { label: "Main Cabinet / Chassis", isPrintableCandidate: false, isLogoCandidate: false };
  }
  if (lower.includes("side") || lower.includes("left side") || lower.includes("right side")) {
    return { label: "Side Panel", isPrintableCandidate: false, isLogoCandidate: false };
  }
  if (lower.includes("top") || lower.includes("lid") || lower.includes("hopper")) {
    return { label: "Top Lid / Hopper Inlet", isPrintableCandidate: false, isLogoCandidate: false };
  }
  if (lower.includes("handle") || lower.includes("latch") || lower.includes("knob")) {
    return { label: "Cabinet Handle / Latch", isPrintableCandidate: false, isLogoCandidate: false };
  }
  if (lower.includes("base") || lower.includes("bottom") || lower.includes("foot") || lower.includes("feet") || lower.includes("wheel")) {
    return { label: "Base Platform / Castors", isPrintableCandidate: false, isLogoCandidate: false };
  }
  if (lower.includes("grille") || lower.includes("vent") || lower.includes("motor")) {
    return { label: "Motor Chamber / Ventilation Grille", isPrintableCandidate: false, isLogoCandidate: false };
  }

  return { label: `Appliance Component (${meshName})`, isPrintableCandidate: true, isLogoCandidate: false };
}

/**
 * Validates a Buffer or Uint8Array containing binary glTF (.glb) data.
 */
export function validateGlbBuffer(
  rawBuffer: Buffer | ArrayBuffer | Uint8Array,
  maxSizeBytes = 15 * 1024 * 1024 // 15 MB default limit
): GlbValidationResult {
  const bytes = rawBuffer instanceof Uint8Array
    ? rawBuffer
    : new Uint8Array(rawBuffer);

  const fileSizeBytes = bytes.byteLength;

  if (fileSizeBytes < 20) {
    return { isValid: false, fileSizeBytes, error: "File is too small to be a valid glTF binary (.glb)." };
  }

  if (fileSizeBytes > maxSizeBytes) {
    const sizeMb = (fileSizeBytes / (1024 * 1024)).toFixed(1);
    const limitMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    return {
      isValid: false,
      fileSizeBytes,
      error: `File size (${sizeMb} MB) exceeds maximum allowed model budget of ${limitMb} MB.`
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // 1. Verify Magic Header: 0x46546C67 ("glTF" in little-endian)
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    return {
      isValid: false,
      fileSizeBytes,
      error: "Invalid file signature. The file does not start with the binary glTF magic header (0x46546C67)."
    };
  }

  // 2. Verify glTF Version: must be 2
  const version = view.getUint32(4, true);
  if (version !== 2) {
    return {
      isValid: false,
      fileSizeBytes,
      version,
      error: `Unsupported glTF version: ${version}. CALVIN 3D personalizer requires glTF 2.0.`
    };
  }

  // 3. Verify Total Length
  const headerLength = view.getUint32(8, true);
  if (headerLength !== fileSizeBytes) {
    // Some encoders pad trailing zeros up to 4-byte boundaries, permit small padding
    if (Math.abs(headerLength - fileSizeBytes) > 4) {
      return {
        isValid: false,
        fileSizeBytes,
        version,
        error: `Corrupt glTF header: declares length ${headerLength} bytes, but actual file is ${fileSizeBytes} bytes.`
      };
    }
  }

  // 4. Verify Chunk 0 (JSON Chunk)
  const chunk0Length = view.getUint32(12, true);
  const chunk0Type = view.getUint32(16, true);

  // 0x4E4F534A is "JSON" in ASCII little-endian
  if (chunk0Type !== 0x4e4f534a) {
    return {
      isValid: false,
      fileSizeBytes,
      version,
      error: "Corrupt glTF chunk 0: first chunk must be JSON chunk (0x4E4F534A)."
    };
  }

  if (20 + chunk0Length > fileSizeBytes) {
    return {
      isValid: false,
      fileSizeBytes,
      version,
      error: "Truncated JSON chunk: length extends beyond end of file."
    };
  }

  // 5. Parse JSON Manifest
  let gltfJson: {
    nodes?: Array<{ name?: string; mesh?: number; children?: number[] }>;
    meshes?: Array<{ name?: string; primitives?: Array<{ attributes?: Record<string, number>; material?: number }> }>;
    materials?: Array<{ name?: string }>;
    accessors?: Array<{ min?: number[]; max?: number[] }>;
  };

  try {
    const jsonBytes = bytes.subarray(20, 20 + chunk0Length);
    const jsonString = new TextDecoder("utf-8").decode(jsonBytes);
    gltfJson = JSON.parse(jsonString);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      isValid: false,
      fileSizeBytes,
      version,
      error: `Failed to parse glTF JSON manifest: ${msg}`
    };
  }

  const nodes = gltfJson.nodes || [];
  const meshes = gltfJson.meshes || [];
  const materials = gltfJson.materials || [];

  const meshList: InspectedMeshInfo[] = [];
  const materialList: string[] = materials.map((m, idx) => m.name || `Material_${idx}`);

  let suggestedPrintMesh: string | undefined;
  let suggestedLogoMesh: string | undefined;

  meshes.forEach((mesh, mIdx) => {
    // Find node that references this mesh to prefer node name if mesh is unnamed
    const parentNode = nodes.find((n) => n.mesh === mIdx);
    const resolvedName = mesh.name || parentNode?.name || `Mesh_${mIdx}`;

    const primitives = mesh.primitives || [];
    const primCount = primitives.length;
    const allAttributes: Set<string> = new Set();
    let matName: string | undefined;

    primitives.forEach((prim) => {
      if (prim.attributes) {
        Object.keys(prim.attributes).forEach((attr) => allAttributes.add(attr));
      }
      if (typeof prim.material === "number" && materials[prim.material]) {
        matName = materials[prim.material].name || `Material_${prim.material}`;
      }
    });

    const friendly = getFriendlyLabelForMesh(resolvedName);

    const info: InspectedMeshInfo = {
      index: mIdx,
      name: resolvedName,
      friendlyLabel: friendly.label,
      isPrintableCandidate: friendly.isPrintableCandidate && allAttributes.has("TEXCOORD_0"),
      isLogoCandidate: friendly.isLogoCandidate,
      materialName: matName,
      primitiveCount: primCount,
      attributes: Array.from(allAttributes),
    };

    meshList.push(info);

    if (info.isPrintableCandidate && !suggestedPrintMesh) {
      suggestedPrintMesh = resolvedName;
    }
    if (info.isLogoCandidate && !suggestedLogoMesh) {
      suggestedLogoMesh = resolvedName;
    }
  });

  // Fallback candidate if none matched specifically
  if (!suggestedPrintMesh && meshList.length > 0) {
    const hasUv = meshList.find((m) => m.attributes.includes("TEXCOORD_0"));
    suggestedPrintMesh = hasUv ? hasUv.name : meshList[0].name;
  }

  return {
    isValid: true,
    fileSizeBytes,
    version,
    meshCount: meshes.length,
    materialCount: materials.length,
    nodeCount: nodes.length,
    meshList,
    materialList,
    suggestedPrintMesh: suggestedPrintMesh || "Front_Print_Surface",
    suggestedLogoMesh: suggestedLogoMesh || "Calvin_Fixed_Logo",
  };
}
