import {
  BadgeCheck,
  Heart,
  SlidersHorizontal,
  Truck,
  ShieldCheck,
  Sparkles,
  Wrench,
  Award,
  type LucideIcon,
} from "lucide-react";

interface HomepageTrustStripProps {
  content?: Record<string, unknown>;
}

type TrustItem = {
  icon: LucideIcon;
  title: string;
  description: string;
  isEnabled?: boolean;
};

const ICON_MAP: Record<string, LucideIcon> = {
  BadgeCheck,
  Heart,
  SlidersHorizontal,
  Truck,
  ShieldCheck,
  Sparkles,
  Wrench,
  Award,
};

const defaultHighlights: TrustItem[] = [
  {
    icon: ShieldCheck,
    title: "5-Year Motor Warranty",
    description: "100% heavy-duty copper-wound motor",
  },
  {
    icon: Truck,
    title: "Free Nationwide Shipping",
    description: "Safely delivered to your doorstep",
  },
  {
    icon: Sparkles,
    title: "Zero Adulteration",
    description: "Fresh, wholesome ghar ka atta daily",
  },
  {
    icon: Wrench,
    title: "Doorstep Service",
    description: "Pan-India support and genuine spares",
  },
];

export default function HomepageTrustStrip({ content }: HomepageTrustStripProps = {}) {
  // If content with custom badges is supplied from CMS, render dynamic highlights
  let items: TrustItem[] = defaultHighlights;

  if (content && Array.isArray(content.items) && content.items.length > 0) {
    const rawItems = content.items as Array<{
      title?: string;
      desc?: string;
      description?: string;
      icon?: string;
      isEnabled?: boolean;
      is_enabled?: boolean;
    }>;

    const filtered = rawItems.filter(
      (it) => it.isEnabled !== false && it.is_enabled !== false && Boolean(it.title?.trim())
    );

    if (filtered.length > 0) {
      const defaultIconList: LucideIcon[] = [ShieldCheck, Truck, Sparkles, Wrench, BadgeCheck, SlidersHorizontal, Heart, Award];
      items = filtered.map((it, idx) => {
        const mappedIcon = it.icon && ICON_MAP[it.icon] ? ICON_MAP[it.icon] : defaultIconList[idx % defaultIconList.length];
        return {
          icon: mappedIcon,
          title: it.title || "Feature",
          description: it.desc || it.description || "",
        };
      });
    }
  } else if (content && (content.badge1 || content.badge2 || content.badge3 || content.badge4)) {
    const icons: LucideIcon[] = [ShieldCheck, Truck, Sparkles, Wrench];
    const customBadges: Array<{ title: string; description: string }> = [];

    for (let i = 1; i <= 4; i++) {
      const bKey = `badge${i}`;
      const descKey = `badge${i}_desc`;
      const badgeVal = content[bKey];
      const descVal = content[descKey];
      if (typeof badgeVal === "string" && badgeVal.trim().length > 0) {
        customBadges.push({
          title: badgeVal.trim(),
          description:
            typeof descVal === "string" && descVal.trim().length > 0
              ? descVal.trim()
              : i === 1
              ? "Traditional stone milling"
              : i === 2
              ? "High-torque copper motor"
              : i === 3
              ? "Pan-India delivery"
              : "Official warranty",
        });
      }
    }

    if (customBadges.length > 0) {
      items = customBadges.map((badge, idx) => ({
        icon: icons[idx % icons.length],
        title: badge.title,
        description: badge.description,
      }));
    }
  }

  return (
    <section
      id="trust-strip"
      className="relative z-10 border-y border-[#EAE3D8] bg-[#FAF7F2] py-6 sm:py-8"
      aria-label="Store highlights"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className={`grid grid-cols-2 gap-4 sm:gap-6 ${items.length === 3 ? "md:grid-cols-3" : items.length <= 2 ? "md:grid-cols-2" : "md:grid-cols-4"} lg:gap-8`}>
          {items.map((item, idx) => {
            const Icon = item.icon;

            return (
              <div
                key={`${item.title}-${idx}`}
                className="group flex items-center gap-3.5 rounded-xl border border-transparent p-2 transition-all duration-200 hover:border-[#EAE3D8] hover:bg-white/60 sm:p-3"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EAE3D8] bg-white text-[#BD2031] shadow-[0_1px_3px_rgba(20,18,17,0.04)] transition-colors duration-200 group-hover:border-[#D9B88F] group-hover:text-[#BD2031] sm:h-11 sm:w-11"
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>

                <div className="min-w-0 flex-1">
                  <strong className="block truncate font-display text-xs font-bold tracking-tight text-[#141211] sm:text-sm">
                    {item.title}
                  </strong>
                  <span className="mt-0.5 block truncate text-[11px] leading-snug text-[#5E5854] sm:text-xs">
                    {item.description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
