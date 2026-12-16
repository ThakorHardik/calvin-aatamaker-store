import { Star } from "lucide-react";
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

interface DisplaySpecRow {
  id: string;
  label: string;
  value: string;
  isHighlighted?: boolean;
  badgeText?: string;
}

export function ProductSpecificationsTable({
  title = "Technical Specifications",
  subtitle = "Authoritative dimensional and electrical engineering parameters verified from direct manufacturing data.",
  dimensions,
  weightKg,
  sku,
  customSpecs = [],
}: ProductSpecificationsTableProps) {
  const rows: DisplaySpecRow[] = [];

  if (dimensions?.height) {
    rows.push({ id: "dim-h", label: "Cabinet Height", value: `${dimensions.height} cm` });
  }
  if (dimensions?.width) {
    rows.push({ id: "dim-w", label: "Cabinet Width", value: `${dimensions.width} cm` });
  }
  if (dimensions?.depth) {
    rows.push({ id: "dim-d", label: "Cabinet Depth", value: `${dimensions.depth} cm` });
  }
  if (weightKg !== null && weightKg !== undefined) {
    rows.push({ id: "weight", label: "Machine Net Weight", value: `${weightKg} kg` });
  }
  if (sku) {
    rows.push({ id: "sku", label: "Model SKU Code", value: sku });
  }

  const activeCustomSpecs = customSpecs
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const spec of activeCustomSpecs) {
    rows.push({
      id: spec.id,
      label: spec.label,
      value: `${spec.value}${spec.unit ? ` ${spec.unit}` : ""}`,
      isHighlighted: Boolean(spec.isHighlighted),
      badgeText: spec.badgeText?.trim() || undefined,
    });
  }

  return (
    <section className="max-w-[960px] mx-auto">
      <div className="mb-8 text-center">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C82026]">
          ENGINEERING METRICS
        </span>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#242424] sm:text-3xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1.5 text-sm text-[#77716B] leading-relaxed max-w-2xl mx-auto">
            {subtitle}
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-[#E8E2D9] bg-[#FBF8F4] px-5 py-6 text-sm text-[#77716B]">
          Detailed technical specifications for this model are being updated.
        </div>
      ) : (
        <div className="divide-y divide-[#E8E2D9] border-t border-b border-[#E8E2D9]">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <div className="text-sm font-semibold text-[#242424] sm:w-[35%] sm:shrink-0">
                {row.label}
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2 sm:w-[65%] sm:justify-end sm:text-right">
                {row.isHighlighted ? (
                  <span className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-[#EAF6EF] px-2.5 py-1 text-sm font-medium text-[#14532D]">
                    <span>{row.value}</span>
                    {row.badgeText && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#15803D] px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Star size={10} className="fill-current" />
                        <span>{row.badgeText}</span>
                      </span>
                    )}
                  </span>
                ) : (
                  <>
                    <span className="text-sm text-[#5E5854]">{row.value}</span>
                    {row.badgeText && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF8F4] border border-[#E8E2D9] px-2 py-0.5 text-[11px] font-semibold text-[#242424]">
                        {row.badgeText}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
