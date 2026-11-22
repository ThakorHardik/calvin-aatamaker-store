import {
  ShieldCheck,
  Cpu,
  Home,
  Wrench,
  Sparkles,
  Zap,
  CheckCircle2,
  Leaf,
  type LucideIcon,
} from "lucide-react";

interface HomepageWhyCalvinProps {
  content?: Record<string, unknown>;
}

const ICON_MAP: Record<string, LucideIcon> = {
  ShieldCheck,
  Cpu,
  Home,
  Wrench,
  Sparkles,
  Zap,
  CheckCircle2,
  Leaf,
};

export default function HomepageWhyCalvin({
  content,
}: HomepageWhyCalvinProps = {}) {
  const heading =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Why Choose Calvin Aatamaker?";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Packaged flours often lose essential germ and bran oils during industrial high-heat grinding. Calvin preserves the complete grain nutrition.";

  const defaultPillars = [
    {
      title: "Cool Stone Grinding",
      desc: "Natural Emery Stones ensure cool grinding, locking in natural vitamins and aroma.",
      icon: "ShieldCheck",
    },
    {
      title: "Smart Sensor Automation",
      desc: "Fully automated smart sensors stop the machine when grain hopper is empty.",
      icon: "Cpu",
    },
    {
      title: "Child-Safety Protection",
      desc: "Child-safety door interlocking mechanism prevents accidental access while running.",
      icon: "Home",
    },
    {
      title: "Heavy-Duty Stainless Steel",
      desc: "Heavy-duty stainless steel chamber and sieves designed for 15+ years of daily use.",
      icon: "Wrench",
    },
  ];

  let pillars = defaultPillars;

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
      pillars = filtered.map((it, idx) => ({
        title: it.title || "Feature",
        desc: it.desc || it.description || "",
        icon: it.icon || defaultPillars[idx % defaultPillars.length].icon,
      }));
    }
  } else if (content && (content.pillar1_title || content.pillar2_title)) {
    pillars = [1, 2, 3, 4]
      .map((num, idx) => {
        const tKey = `pillar${num}_title`;
        const dKey = `pillar${num}_desc`;
        const titleVal = content[tKey];
        const descVal = content[dKey];

        return {
          title:
            typeof titleVal === "string" && titleVal.trim().length > 0
              ? titleVal.trim()
              : defaultPillars[idx]?.title || "",
          desc:
            typeof descVal === "string" && descVal.trim().length > 0
              ? descVal.trim()
              : Array.isArray(content?.points) && typeof content.points[idx] === "string"
              ? (content.points[idx] as string)
              : defaultPillars[idx]?.desc || "",
          icon: defaultPillars[idx]?.icon || "ShieldCheck",
        };
      })
      .filter((p) => Boolean(p.title));
  }

  const iconFallbackList: LucideIcon[] = [ShieldCheck, Cpu, Home, Wrench, Sparkles, Zap, CheckCircle2, Leaf];

  return (
    <section
      id="why-calvin"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#F7F3EB] px-5 py-14 sm:py-18"
      aria-labelledby="why-calvin-heading"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="text-center">
          <h2
            id="why-calvin-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl lg:text-4xl"
          >
            {heading}
          </h2>
          <p className="mx-auto mt-2.5 max-w-2xl text-xs text-[#5E5854] sm:text-sm">
            {subtitle}
          </p>
        </div>

        {/* Feature Columns Grid */}
        <div className={`mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 ${pillars.length === 3 ? "lg:grid-cols-3" : pillars.length <= 2 ? "lg:grid-cols-2" : "lg:grid-cols-4"}`}>
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon && ICON_MAP[pillar.icon] ? ICON_MAP[pillar.icon] : iconFallbackList[idx % iconFallbackList.length];

            return (
              <div
                key={`${pillar.title}-${idx}`}
                className="flex flex-col items-center rounded-2xl border border-[#EAE3D8] bg-white p-6 text-center shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-[#D9B88F] hover:shadow-md"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF7F2] text-[#BD2031] border border-[#EAE3D8] shadow-2xs">
                  <Icon size={26} strokeWidth={1.75} />
                </div>

                <h3 className="mt-4 font-display text-base font-bold text-[#141211]">
                  {pillar.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-[#5E5854]">
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
