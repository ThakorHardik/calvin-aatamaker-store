import {
  ShieldCheck,
  Cpu,
  Home,
  Wrench,
  Sparkles,
  Zap,
  CheckCircle2,
  Leaf,
  Snowflake,
  SlidersHorizontal,
  Lock,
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
  Snowflake,
  SlidersHorizontal,
  Lock,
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
      : "From grinding technology to carefully considered materials and family-focused safety, every detail is designed around the everyday needs of your kitchen.";

  const defaultPillars = [
    {
      title: "Cold Grinding Technology",
      desc: "Keeps flour cool to help preserve sensitive vitamins and natural grain components.",
      icon: "Snowflake",
    },
    {
      title: "100% Food-Grade Chamber",
      desc: "Corrosion-resistant stainless steel with hygienic seals for everyday food handling.",
      icon: "ShieldCheck",
    },
    {
      title: "Micro-Adjustment Fineness",
      desc: "Adjust the fineness from coarse multigrain daliya to super-fine maida.",
      icon: "SlidersHorizontal",
    },
    {
      title: "Child Safety Interlock",
      desc: "An automatic safety interlock designed to help protect children and pets.",
      icon: "Lock",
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
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FBF8F4] px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      aria-labelledby="why-calvin-heading"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column — Editorial Introduction */}
          <div className="lg:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
              WHY CALVIN
            </p>
            <h2
              id="why-calvin-heading"
              className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242424]"
            >
              {heading}
            </h2>
            <p className="mt-3 text-base sm:text-lg font-medium text-[#242424]">
              Thoughtful engineering for fresh flour at home.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5E5854]">
              {subtitle}
            </p>
            <div className="mt-6 h-1 w-12 rounded-full bg-[#C82026]" aria-hidden="true" />
          </div>

          {/* Right Column — 2x2 Editorial Feature Highlights */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
            {pillars.map((pillar, idx) => {
              const Icon =
                pillar.icon && ICON_MAP[pillar.icon]
                  ? ICON_MAP[pillar.icon]
                  : iconFallbackList[idx % iconFallbackList.length];
              const numberLabel = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={`${pillar.title}-${idx}`}
                  className="group border-t border-[#E5DDD0] pt-5 transition-colors duration-200 hover:border-[#C82026]/50"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#C82026] border border-[#EAE3D8] transition-transform duration-200 motion-reduce:transition-none group-hover:-translate-y-0.5">
                      <Icon size={20} strokeWidth={1.75} />
                    </div>
                    <span className="text-[11px] font-bold tracking-[0.18em] text-[#C82026] tabular-nums">
                      {numberLabel}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-base sm:text-lg font-bold text-[#242424] transition-colors group-hover:text-[#C82026]">
                    {pillar.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#5E5854]">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
