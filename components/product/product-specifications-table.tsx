import { Box, Ruler } from "lucide-react";
import type { TechnicalSpecField } from "@/types/product-studio";

interface ProductSpecificationsTableProps {
  title?: string;
  subtitle?: string;
  dimensions?: {
    height?: string | null;
    width?: string | null;
    depth?: string | null;
  };
  weightKg?: number | null;
  sku?: string | null;
  customSpecs?: TechnicalSpecField[];
}

export function ProductSpecificationsTable({
  title = "Technical Specifications",
  subtitle = "Authoritative dimensional and electrical engineering parameters verified from direct manufacturing data.",
  dimensions,
  weightKg,
  sku,
  customSpecs = [],
}: ProductSpecificationsTableProps) {
  // Built-in verified physical rows
  const physicalRows: Array<{ label: string; value: string }> = [];

  if (dimensions?.height) {
    physicalRows.push({ label: "Cabinet Height", value: `${dimensions.height} cm` });
  }
  if (dimensions?.width) {
    physicalRows.push({ label: "Cabinet Width", value: `${dimensions.width} cm` });
  }
  if (dimensions?.depth) {
    physicalRows.push({ label: "Cabinet Depth", value: `${dimensions.depth} cm` });
  }
  // Weight is only shown if confirmed non-null in DB!
  if (weightKg !== null && weightKg !== undefined) {
    physicalRows.push({ label: "Machine Net Weight", value: `${weightKg} kg` });
  }
  if (sku) {
    physicalRows.push({ label: "Model SKU Code", value: sku });
  }

  // Active custom specs
  const activeCustomSpecs = customSpecs
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section className="mt-14 pt-10 border-t border-[#EAE3D8]">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-widest text-red-700">
          ENGINEERING METRICS
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm text-stone-600 sm:text-base leading-relaxed">
          {subtitle}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Specifications Sheet */}
        <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-[#EAE3D8] bg-white shadow-xs">
          <table className="w-full text-left text-xs sm:text-sm">
            <tbody className="divide-y divide-stone-100">
              {physicalRows.map((row, idx) => (
                <tr
                  key={row.label}
                  className={idx % 2 === 0 ? "bg-[#FAF7F2]/50" : "bg-white"}
                >
                  <td className="w-1/2 px-5 py-3.5 font-bold text-stone-700">
                    {row.label}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-stone-900">
                    {row.value}
                  </td>
                </tr>
              ))}

              {activeCustomSpecs.map((spec, idx) => (
                <tr
                  key={spec.id}
                  className={
                    (physicalRows.length + idx) % 2 === 0
                      ? "bg-[#FAF7F2]/50"
                      : "bg-white"
                  }
                >
                  <td className="w-1/2 px-5 py-3.5 font-bold text-stone-700">
                    {spec.label}
                  </td>
                  <td className="px-5 py-3.5 font-medium text-stone-900">
                    {spec.value} {spec.unit ? spec.unit : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right 1 Col: Dimensional Schematic Box */}
        <div className="rounded-2xl border border-[#EAE3D8] bg-[#FAF7F2] p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-800">
              <Ruler size={16} />
              <span>Cabinet Footprint</span>
            </div>

            <p className="mt-2 text-xs text-stone-600 leading-relaxed">
              Engineered with a streamlined vertical profile to integrate seamlessly beside contemporary Indian kitchen cabinetry and countertops.
            </p>

            <div className="mt-6 space-y-3">
              {dimensions?.height && (
                <div className="flex items-center justify-between border-b border-stone-200 pb-2 text-xs">
                  <span className="text-stone-500">Height:</span>
                  <span className="font-bold text-stone-900">
                    {dimensions.height} cm
                  </span>
                </div>
              )}
              {dimensions?.width && (
                <div className="flex items-center justify-between border-b border-stone-200 pb-2 text-xs">
                  <span className="text-stone-500">Width:</span>
                  <span className="font-bold text-stone-900">
                    {dimensions.width} cm
                  </span>
                </div>
              )}
              {dimensions?.depth && (
                <div className="flex items-center justify-between border-b border-stone-200 pb-2 text-xs">
                  <span className="text-stone-500">Depth:</span>
                  <span className="font-bold text-stone-900">
                    {dimensions.depth} cm
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-stone-200">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-700 bg-stone-100/80 px-2.5 py-1 rounded-full border border-stone-200">
              <Box size={13} className="text-red-700" /> Verified Manufacturing Dimensions
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
