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

  return (
    <section
      id="key-benefits"
      aria-labelledby="key-benefits-heading"
      className="relative border-y border-[#E9E2D6] bg-[#FAF7F2] px-4 sm:px-6 lg:px-8 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl">
        {/* Editorial Heading Area */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#5C6650]">
            THE CALVIN DIFFERENCE
          </p>
          <h2
            id="key-benefits-heading"
            className="mt-2.5 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#242424]"
          >
            {heading}
          </h2>
          <p className="mt-3 text-lg sm:text-xl font-medium text-[#242424]">
            Freshness You Can Feel. Goodness in Every Grain.
          </p>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#5E5854]">
            {subtitle}
          </p>
        </div>

        {/* Hero Technical Infographic */}
        <div className="mt-10 sm:mt-14 mx-auto max-w-6xl overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#F6F2EA] shadow-[0_14px_38px_-16px_rgba(36,36,36,0.12)]">
          <picture>
            <source
              media="(min-width: 768px)"
              srcSet="/images/benefits/key-benefits-desktop.jpg"
            />
            <img
              src="/images/benefits/key-benefits-mobile.jpg"
              alt="CALVIN Aatamaker Key Benefits — Stainless Steel Hopper, Child Lock, LED Light, Fresh Whole Grain Grinding, Powerful Motor, Overload Protection, and Cleaning Brush"
              className="block w-full h-auto object-contain"
              loading="lazy"
            />
          </picture>
        </div>
      </div>
    </section>
  );
}
