import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, ShieldCheck, Sparkles } from "lucide-react";

interface HomepageBrandIntroProps {
  content?: Record<string, unknown>;
}

export default function HomepageBrandIntro({ content }: HomepageBrandIntroProps) {
  const eyebrow =
    typeof content?.eyebrow === "string" && content.eyebrow.trim().length > 0
      ? content.eyebrow
      : "Heritage & Craftsmanship";

  const headline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Precision German Engineering Meets Traditional Stone-Ground Purity";

  const story1 =
    typeof content?.story1 === "string" && content.story1.trim().length > 0
      ? content.story1
      : "Manufactured in Gujarat, CALVIN AATAMAKER was born from a singular mission: to bring authentic, unadulterated whole-grain nutrition back to modern Indian households.";

  const story2 =
    typeof content?.story2 === "string" && content.story2.trim().length > 0
      ? content.story2
      : "Unlike commercial roller flours that endure temperatures exceeding 90°C and strip vital germ oils, our precision-balanced natural emery stones preserve 100% natural bran, dietary fiber, and authentic golden aroma from grain hopper to your flour container.";

  const imageUrl =
    typeof content?.image_url === "string" && content.image_url.trim().length > 0
      ? content.image_url
      : "/images/hero-lifestyle-kitchen.jpeg";

  const imageAlt =
    typeof content?.image_alt === "string" && content.image_alt.trim().length > 0
      ? content.image_alt
      : "CALVIN Aatamaker in Indian Kitchen";

  const defaultStats = [
    { number: (content?.stat1_number as string) || "100%", label: (content?.stat1_label as string) || "Copper Motor" },
    { number: (content?.stat2_number as string) || "Zero", label: (content?.stat2_label as string) || "Flour Heating" },
    { number: (content?.stat3_number as string) || "15+ Yrs", label: (content?.stat3_label as string) || "Chassis Life" },
  ];

  let stats = defaultStats;
  if (content && Array.isArray(content.stats) && content.stats.length > 0) {
    const rawStats = content.stats as Array<{
      number?: string;
      label?: string;
      isEnabled?: boolean;
      is_enabled?: boolean;
    }>;
    const filtered = rawStats.filter(
      (s) => s.isEnabled !== false && s.is_enabled !== false && Boolean(s?.number?.trim())
    );
    if (filtered.length > 0) {
      stats = filtered.map((s) => ({
        number: s.number || "",
        label: s.label || "",
      }));
    }
  }

  const ctaText =
    typeof content?.cta_text === "string" && content.cta_text.trim().length > 0
      ? content.cta_text
      : "Read Our Full Story";

  const ctaLink =
    typeof content?.cta_link === "string" && content.cta_link.trim().length > 0
      ? content.cta_link
      : "/pages/about";

  const statColors = ["text-[#BD2031]", "text-[#141211]", "text-[#8C6D46]", "text-[#BD2031]"];

  return (
    <section
      id="brand-intro"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#F7F3EB] px-5 py-14 sm:py-20 overflow-hidden"
      aria-labelledby="brand-intro-heading"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Visual Photography & Trust Pill */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="relative aspect-[4/5] md:aspect-[16/9] w-full max-w-lg md:max-w-xl overflow-hidden rounded-3xl border border-[#EAE3D8] bg-white shadow-md">
              <picture>
                <source media="(min-width: 768px)" srcSet="/images/heritage-desktop.jpg" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/heritage-mobile.jpg"
                  alt={imageAlt}
                  className="h-full w-full object-cover object-center"
                />
              </picture>
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-white/90 backdrop-blur-md px-4 py-3 border border-[#EAE3D8] shadow-xs">
                <div className="flex items-center gap-2">
                  <Award size={18} className="text-[#BD2031]" />
                  <span className="text-xs font-bold text-[#141211]">Engineered in Gujarat</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-semibold text-[#8C6D46]">
                  <ShieldCheck size={14} />
                  <span>ISO Certified Purity</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Narrative & Stats */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B88F] bg-[#FAF7F2] px-3.5 py-1 text-xs font-semibold text-[#8C6D46] w-fit">
              <Sparkles size={13} />
              <span>{eyebrow}</span>
            </div>

            <h2
              id="brand-intro-heading"
              className="mt-4 font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl lg:text-4xl"
            >
              {headline}
            </h2>

            <p className="mt-4 text-xs leading-relaxed text-[#5E5854] sm:text-sm">
              {story1}
            </p>

            <p className="mt-3 text-xs leading-relaxed text-[#5E5854] sm:text-sm">
              {story2}
            </p>

            {/* Metric Badges */}
            <div className={`mt-6 grid grid-cols-2 sm:grid-cols-${Math.min(stats.length, 4)} gap-3 border-y border-[#EAE3D8] py-4`}>
              {stats.map((s, idx) => (
                <div key={`${s.label}-${idx}`}>
                  <span className={`font-display text-lg sm:text-2xl font-bold ${statColors[idx % statColors.length]}`}>
                    {s.number}
                  </span>
                  <p className="text-[10px] sm:text-xs text-[#5E5854] font-medium">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <Link
                href={ctaLink}
                className="inline-flex items-center gap-2 rounded-full bg-[#BD2031] px-5 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-[#991B2B] transition"
              >
                <span>{ctaText}</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
