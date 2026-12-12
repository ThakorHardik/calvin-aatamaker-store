import { Box, Disc, ShieldCheck, Sparkles, Wheat, Zap } from "lucide-react";
import type { EngineeringHighlight } from "@/types/product-studio";

interface ProductEngineeringHighlightsProps {
  title?: string;
  subtitle?: string;
  highlights: EngineeringHighlight[];
}

function getHighlightIcon(name: string) {
  switch (name) {
    case "Zap":
      return <Zap size={22} className="text-red-700" />;
    case "ShieldCheck":
      return <ShieldCheck size={22} className="text-red-700" />;
    case "Box":
      return <Box size={22} className="text-red-700" />;
    case "Wheat":
      return <Wheat size={22} className="text-red-700" />;
    case "Sparkles":
      return <Sparkles size={22} className="text-red-700" />;
    case "Disc":
    default:
      return <Disc size={22} className="text-red-700" />;
  }
}

export function ProductEngineeringHighlights({
  title = "Engineering & Craftsmanship",
  subtitle = "Precision engineering designed for generational longevity and authentic stone-ground nutrition.",
  highlights,
}: ProductEngineeringHighlightsProps) {
  const activeHighlights = highlights
    .filter((h) => h.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (activeHighlights.length === 0) return null;

  return (
    <section className="mt-14 pt-10 border-t border-[#EAE3D8]">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-widest text-red-700">
          PROPRIETARY CRAFTSMANSHIP
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm text-stone-600 sm:text-base leading-relaxed">
          {subtitle}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {activeHighlights.map((item) => {
          const hasBg = Boolean(item.backgroundImage && item.backgroundImage.trim().length > 0);
          const showIcon = item.iconName !== "none";

          if (hasBg) {
            return (
              <div
                key={item.id}
                className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#EAE3D8] min-h-[260px] p-6 shadow-xs hover:shadow-md transition duration-200 bg-cover bg-center"
                style={{ backgroundImage: `url("${item.backgroundImage}")` }}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25"
                />
                {(showIcon || item.tag) && (
                  <div className="relative z-10 flex items-center justify-between">
                    {showIcon ? (
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 border border-white/40 backdrop-blur-xs">
                        {getHighlightIcon(item.iconName)}
                      </div>
                    ) : (
                      <span />
                    )}
                    {item.tag && (
                      <span className="rounded-full bg-[#B18D60]/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {item.tag}
                      </span>
                    )}
                  </div>
                )}

                <div className="relative z-10 mt-6">
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  {item.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-200 sm:text-sm">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#EAE3D8] bg-white p-6 shadow-xs hover:shadow-md hover:border-stone-300 transition duration-200"
            >
              <div>
                {(showIcon || item.tag) && (
                  <div className="flex items-center justify-between">
                    {showIcon ? (
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 border border-red-100">
                        {getHighlightIcon(item.iconName)}
                      </div>
                    ) : (
                      <span />
                    )}

                    {item.tag && (
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-700">
                        {item.tag}
                      </span>
                    )}
                  </div>
                )}

                <h3 className={`${showIcon || item.tag ? "mt-4" : ""} text-base font-bold text-stone-900`}>
                  {item.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
