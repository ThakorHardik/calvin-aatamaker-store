import {
  ArrowRight,
  ClipboardList,
  Sliders,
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
      : "Grind wheat, bajra, jowar, rice, dal, and spices in under 5 minutes.";

  const rawSteps = (content?.steps as StepItem[] | undefined) || [];
  const steps: StepItem[] =
    Array.isArray(rawSteps) && rawSteps.length > 0
      ? rawSteps.filter((s) => s.isEnabled !== false && s.is_enabled !== false && Boolean(s?.title?.trim()))
      : [
          {
            step: "1",
            title: "Pour Grain",
            desc: "Fill hopper with your preferred grain or pulse.",
          },
          {
            step: "2",
            title: "Choose Fineness",
            desc: "Select from included stainless-steel sieves.",
          },
          {
            step: "3",
            title: "Press Start",
            desc: "Collect stone-ground unadulterated flour in minutes.",
          },
        ];

  const icons: LucideIcon[] = [ClipboardList, Sliders, Play, CheckCircle2, PackageCheck, Sparkles];

  return (
    <section
      id="how-it-works"
      className="relative z-10 border-b border-[#EAE3D8] bg-white px-5 py-14 sm:py-20"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Heading */}
        <div className="text-center">
          <h2
            id="how-it-works-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl lg:text-4xl"
          >
            {heading}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-xs text-[#5E5854] sm:text-sm">
            {subtitle}
          </p>
        </div>

        {/* Dynamic Process Steps */}
        <div className={`mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 ${steps.length === 3 ? "lg:grid-cols-3" : steps.length <= 2 ? "lg:grid-cols-2" : "lg:grid-cols-4"} justify-center`}>
          {steps.map((step, idx) => {
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={`${step.title}-${idx}`}
                className="relative flex flex-col items-center text-center p-4 rounded-2xl transition-all hover:bg-[#FAF7F2]"
              >
                {/* Connecting arrow indicator for desktop */}
                {idx < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-3 top-10 text-[#D9D2C7]">
                    <ArrowRight size={20} strokeWidth={1.5} />
                  </div>
                )}

                {/* Circular Icon in Soft Pink/Red Container */}
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FCE8EA] text-[#BD2031] shadow-2xs">
                  <Icon size={24} strokeWidth={2} />
                </div>

                <div className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[#BD2031]">
                  Step {step.step || idx + 1}
                </div>

                <h3 className="mt-1 font-display text-base font-bold text-[#141211]">
                  {step.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-[#5E5854]">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
