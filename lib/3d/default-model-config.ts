import doorSpec from "@/public/door-master/calvin-door-print-spec-v2-refined.json";

export const DEFAULT_PERSONALISATION_MODEL = {
  glbPath: "/models/calvin-aatamaker-product-v2-door-refined.glb?v=graphite1",
  blendSourcePath: "/models/blender/calvin-aatamaker-product-v2-door-refined.blend",
  frontMeshName: "Front_Print_Surface",
  fixedLogoMeshName: "CALVIN_Fixed_Logo",
  printableWidthMm: Number(doorSpec?.printableAreaMm?.width ?? 360),
  printableHeightMm: Number(doorSpec?.printableAreaMm?.height ?? 725),
  defaultPrintDpi: Number(doorSpec?.defaultPrintDpi ?? 300),
  displayName: "CALVIN White Aatamaker (Approved Default)",
} as const;
