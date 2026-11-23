import { Archive, BookOpen, Brush, Grid, Package, Shield, Zap } from "lucide-react";
import type { IncludedAccessory } from "@/types/product-studio";

interface ProductIncludedAccessoriesProps {
  title?: string;
  subtitle?: string;
  accessories: IncludedAccessory[];
}

function getAccessoryIcon(name?: string) {
  switch (name) {
    case "Grid":
      return <Grid size={20} className="text-stone-700" />;
    case "Archive":
      return <Archive size={20} className="text-stone-700" />;
    case "Brush":
      return <Brush size={20} className="text-stone-700" />;
    case "Shield":
      return <Shield size={20} className="text-stone-700" />;
    case "Zap":
      return <Zap size={20} className="text-stone-700" />;
    case "BookOpen":
      return <BookOpen size={20} className="text-stone-700" />;
    case "Package":
    default:
      return <Package size={20} className="text-stone-700" />;
  }
}

export function ProductIncludedAccessories({
  title = "What's Included in the Box",
  subtitle = "Complete food-grade accessories and cleaning equipment shipped securely alongside your machine.",
  accessories,
}: ProductIncludedAccessoriesProps) {
  const activeAccessories = accessories
    .filter((a) => a.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (activeAccessories.length === 0) return null;

  return (
    <section className="mt-14 pt-10 border-t border-[#EAE3D8]">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-widest text-red-700">
          UNBOXING INTEGRITY
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm text-stone-600 sm:text-base leading-relaxed">
          {subtitle}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeAccessories.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-4 rounded-2xl border border-[#EAE3D8] bg-white p-5 shadow-xs"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 border border-stone-200">
              {getAccessoryIcon(item.iconName)}
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-stone-900">
                  {item.title}
                </h3>
                {item.quantityBadge && (
                  <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 border border-red-100">
                    {item.quantityBadge}
                  </span>
                )}
              </div>

              <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
