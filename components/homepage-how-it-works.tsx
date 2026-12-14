import {
  Wheat,
  SlidersHorizontal,
  Play,
  CheckCircle2,
  PackageCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

interface HomepageHowItWorksProps {
  content?: Record<string, unknown>;
}

type StepItem = {
  step: string;
  title: string;
  desc: string;
  isEnabled?: boolean;
  is_enabled?: boolean;
};

export default function HomepageHowItWorks({
  content,
}: HomepageHowItWorksProps = {}) {
  const heading =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Fresh Atta in 3 Easy Steps";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Grind wheat, bajra, jowar, rice, dal and spices in under 5 minutes.";

  const rawSteps = (content?.steps as StepItem[] | undefined) || [];
  const steps: StepItem[] =
    Array.isArray(rawSteps) && rawSteps.length > 0
      ? rawSteps.filter((s) => s.isEnabled !== false && s.is_enabled !== false && Boolean(s?.title?.trim()))
      : [
          {
            step: "01",
            title: "Pour Grain",
            desc: "Fill the hopper with your preferred grain or pulse.",
          },
          {
            step: "02",
            title: "Choose Fineness",
            desc: "Select from 6 included stainless-steel sieves to suit your preferred flour texture.",
          },
          {
            step: "03",
            title: "Press Start",
            desc: "Collect freshly stone-ground flour in minutes.",
          },
        ];

  const icons: LucideIcon[] = [Wheat, SlidersHorizontal, Play, CheckCircle2, PackageCheck, Sparkles];

  return (
    <section
      id="how-it-works"
      className="relative z-10 border-b border-[#EAE3D8] bg-white px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C82026]">
            SIMPLE AS 1 · 2 · 3
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242424]"
          >
            {heading}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-medium text-[#242424]">
            From whole grains to fresh flour, enjoy a simple everyday grinding experience at home.
          </p>
          <p className="mt-1.5 text-sm text-[#5E5854]">
            {subtitle}
          </p>
        </div>

        {/* Connected 3-Step Experience */}
        <div className="relative mt-12 sm:mt-14">
          {/* Desktop Horizontal Progress Line */}
          {steps.length === 3 && (
            <div
              className="hidden md:block absolute top-10 left-[16.5%] right-[16.5%] h-px bg-[#E5DDD0]"
              aria-hidden="true"
            />
          )}

          <div
            className={`grid grid-cols-1 gap-8 md:gap-10 ${
              steps.length === 3
                ? "md:grid-cols-3"
                : steps.length <= 2
                ? "md:grid-cols-2"
                : "md:grid-cols-4"
            }`}
          >
            {steps.map((step, idx) => {
              const Icon = icons[idx % icons.length];
              const stepNumber = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={`${step.title}-${idx}`}
                  className="group relative flex flex-row md:flex-col items-start md:items-center text-left md:text-center gap-4 md:gap-0"
                >
                  {/* Mobile Vertical Connector */}
                  {idx < steps.length - 1 && (
                    <div
                      className="md:hidden absolute left-7 top-16 bottom-[-2rem] w-px bg-[#E5DDD0]"
                      aria-hidden="true"
                    />
                  )}

                  {/* Step Visual Stage */}
                  <div className="relative z-10 flex h-14 w-14 md:h-20 md:w-20 shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] bg-[#FBF8F4] text-[#C82026] shadow-2xs transition-all duration-200 motion-reduce:transition-none group-hover:-translate-y-0.5 group-hover:border-[#C82026]/40">
                    <Icon className="h-6 w-6 md:h-7 md:w-7" strokeWidth={1.75} />
                    <span className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#C82026] text-[10px] font-bold text-white tabular-nums">
                      {stepNumber}
                    </span>
                  </div>

                  {/* Step Content */}
                  <div className="md:mt-5 flex-1 min-w-0">
                    <h3 className="font-display text-lg font-bold text-[#242424] transition-colors group-hover:text-[#C82026]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5E5854]">
                      {step.desc}
                    </p>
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
