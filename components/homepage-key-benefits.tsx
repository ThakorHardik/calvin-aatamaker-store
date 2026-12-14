import Image from "next/image";
import { Wheat, Clock, Leaf, type LucideIcon } from "lucide-react";

interface KeyBenefitsProps {
  content?: Record<string, unknown>;
}

export default function HomepageKeyBenefits({ content }: KeyBenefitsProps) {
  const heading =
    typeof content?.heading === "string" && content.heading.trim().length > 0
      ? content.heading
      : "Key Benefits";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Discover the everyday benefits of grinding fresh whole grains at home, with greater convenience and control over what goes into your family's food.";

  const bannerTitle =
    typeof content?.banner_title === "string" && content.banner_title.trim().length > 0
      ? content.banner_title
      : "Good Food";

  const bannerSubtitle =
    typeof content?.banner_subtitle === "string" && content.banner_subtitle.trim().length > 0
      ? content.banner_subtitle
      : "Good Mood";

  const bannerTagline =
    typeof content?.banner_tagline === "string" && content.banner_tagline.trim().length > 0
      ? content.banner_tagline
      : "Fresh Stone-Ground Atta";

  const imageUrl =
    typeof content?.image_url === "string" && content.image_url.trim().length > 0
      ? content.image_url
      : "/images/key-benefits-rotis.jpeg";

  const imageAlt =
    typeof content?.image_alt === "string" && content.image_alt.trim().length > 0
      ? content.image_alt
      : "Freshly made warm, puffed whole-wheat rotis";

  type BenefitItem = {
    title: string;
    desc: string;
    isEnabled?: boolean;
    is_enabled?: boolean;
  };

  const defaultBenefits: BenefitItem[] = [
    {
      title: "Fresh Atta for Every Meal",
      desc: "Freshly milled flour retains the natural whole wheat germ and dietary bran for softer rotis and authentic taste.",
    },
    {
      title: "Convenient & Automatic",
      desc: "Automatic domestic milling designed for home use. Simply load the grains and collect fresh flour in minutes.",
    },
    {
      title: "100% Wholesome Grains",
      desc: "Complete transparency and control over the grains and pulses you choose to feed your family.",
    },
  ];

  const rawBenefits: BenefitItem[] =
    Array.isArray(content?.benefits) && content.benefits.length > 0
      ? (content.benefits as BenefitItem[])
      : defaultBenefits;

  const benefits = rawBenefits.filter(
    (b) => b.isEnabled !== false && b.is_enabled !== false && Boolean(b.title?.trim())
  );

  const benefitIcons: LucideIcon[] = [Wheat, Clock, Leaf];

  return (
    <section
      id="key-benefits"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FBF8F4] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 overflow-hidden"
      aria-labelledby="benefits-heading"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading Area */}
        <div className="mx-auto max-w-2xl text-center mb-10 sm:mb-14">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
            THE CALVIN DIFFERENCE
          </p>
          <h2
            id="benefits-heading"
            className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242424]"
          >
            {heading}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-medium text-[#242424]">
            Freshness You Can Feel. Goodness in Every Grain.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#5E5854]">
            {subtitle}
          </p>
        </div>

        {/* Two-Column Editorial Composition */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-10 lg:gap-14">
          {/* Left Column — Visual Storytelling */}
          <div className="lg:col-span-6">
            <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-[#F3EDE4]">
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover"
              />
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C82026]">
                {bannerTitle.toUpperCase()}. {bannerSubtitle.toUpperCase()}.
              </span>
              <span className="text-xs font-medium text-[#5E5854]">
                {bannerTagline}
              </span>
            </div>
          </div>

          {/* Right Column — Three Customer Benefits */}
          <div className="lg:col-span-6 flex flex-col">
            {benefits.map((b, idx) => {
              const Icon = benefitIcons[idx % benefitIcons.length];
              const numberLabel = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={`${b.title}-${idx}`}
                  className="group border-t border-[#E5DDD0] py-6 first:pt-4 last:border-b transition-colors duration-200 hover:border-[#C82026]/40"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#EAE3D8] bg-white text-[#C82026] transition-transform duration-200 motion-reduce:transition-none group-hover:-translate-y-0.5">
                      <Icon size={20} strokeWidth={1.75} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] font-bold tracking-[0.18em] text-[#C82026] tabular-nums">
                          {numberLabel}
                        </span>
                        <h3 className="font-display text-lg font-bold text-[#242424] transition-colors group-hover:text-[#C82026]">
                          {b.title}
                        </h3>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#5E5854]">
                        {b.desc}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
