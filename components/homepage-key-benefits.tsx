import Image from "next/image";
import { CheckCircle2 } from "lucide-react";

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
      : "Discover the everyday benefits of grinding fresh whole grains at home.";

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

  return (
    <section
      id="key-benefits"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF7F2] py-12 sm:py-16 overflow-hidden"
      aria-labelledby="benefits-heading"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* 1. Left Image: Fresh Rotis & Grains */}
          <div className="lg:col-span-4 flex justify-center">
            <div className="relative aspect-4/3 w-full max-w-sm overflow-hidden rounded-3xl border border-[#EAE3D8] shadow-md bg-white">
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                sizes="(max-width: 768px) 100vw, 350px"
                className="object-cover"
              />
            </div>
          </div>

          {/* 2. Middle Column: Key Benefits Checklist */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h2
              id="benefits-heading"
              className="font-display text-2xl font-bold tracking-tight text-[#BD2031] sm:text-3xl"
            >
              {heading}
            </h2>
            <p className="mt-1 text-xs text-[#5E5854] sm:text-sm">
              {subtitle}
            </p>

            <div className="mt-6 flex flex-col gap-4">
              {benefits.map((b) => (
                <div key={b.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E5A93C] text-white">
                    <CheckCircle2 size={14} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#141211] sm:text-base">
                      {b.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5E5854]">
                      {b.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Right Graphic Card: "Good Food Good Mood" */}
          <div className="lg:col-span-3 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-xs overflow-hidden rounded-3xl bg-[#BD2031] p-8 text-white shadow-xl rotate-0 lg:-rotate-2 transition-transform duration-300 hover:rotate-0">
              <div className="flex flex-col items-center justify-center text-center">
                <span className="font-editorial text-3xl font-extrabold italic tracking-tight sm:text-4xl">
                  {bannerTitle}
                </span>
                <span className="font-editorial text-3xl font-extrabold italic tracking-tight sm:text-4xl text-[#FFD77A]">
                  {bannerSubtitle}
                </span>

                <svg
                  className="mt-3 h-5 w-28 text-white/90"
                  viewBox="0 0 100 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                >
                  <path d="M 5 5 Q 50 25 95 5" />
                </svg>

                <p className="mt-4 text-[11px] font-medium tracking-wider uppercase text-white/85">
                  {bannerTagline}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
