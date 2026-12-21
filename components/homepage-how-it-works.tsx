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

type StepMedia = {
  type: "video" | "image";
  src: string;
};

const STEP_MEDIA: StepMedia[] = [
  { type: "video", src: "/videos/step-02-fill-it.mp4" },
  { type: "video", src: "/videos/step-03-get-it.mp4" },
  { type: "video", src: "/videos/step-01-plug-in.mp4" },
];

const FIXED_STEP_TITLES = ["PLUG IT", "FILL IT", "GET IT"] as const;

const DEFAULT_STEPS: StepItem[] = [
  {
    step: "01",
    title: "PLUG IT",
    desc: "Plug in your CALVIN Aatamaker and place the collection container inside.",
  },
  {
    step: "02",
    title: "FILL IT",
    desc: "Fill the stainless-steel hopper with your preferred whole grain or pulse.",
  },
  {
    step: "03",
    title: "GET IT",
    desc: "Collect fresh, warm, nutrient-rich stone-ground atta in minutes.",
  },
];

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
  const filteredSteps =
    Array.isArray(rawSteps) && rawSteps.length > 0
      ? rawSteps.filter(
          (s) => s.isEnabled !== false && s.is_enabled !== false && Boolean(s?.title?.trim())
        )
      : DEFAULT_STEPS;
  const steps: StepItem[] = filteredSteps.slice(0, 3).map((s, idx) => ({
    ...s,
    title: FIXED_STEP_TITLES[idx] ?? s.title,
  }));

  return (
    <section
      id="how-it-works"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF7F2] px-4 sm:px-6 lg:px-8 py-16 sm:py-22"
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
            className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#242424] uppercase"
          >
            {heading}
          </h2>
          <p className="mt-3 text-base sm:text-lg font-medium text-[#242424]">
            From whole grains to fresh flour, enjoy a simple everyday grinding experience at home.
          </p>
          <p className="mt-1.5 text-sm text-[#5E5854]">{subtitle}</p>
        </div>

        {/* Connected 3-Step Visual Experience */}
        <div className="relative mt-12 sm:mt-16">
          {/* Desktop / Tablet Horizontal Progress Line */}
          {steps.length === 3 && (
            <div
              className="hidden md:block absolute top-4 left-[16.5%] right-[16.5%] h-px bg-[#DFD7CA]"
              aria-hidden="true"
            />
          )}

          <div
            className={`grid grid-cols-1 gap-8 md:gap-8 lg:gap-10 ${
              steps.length === 3
                ? "md:grid-cols-3"
                : steps.length <= 2
                ? "md:grid-cols-2"
                : "md:grid-cols-4"
            }`}
          >
            {steps.map((step, idx) => {
              const stepNumber = String(idx + 1).padStart(2, "0");
              const media = STEP_MEDIA[idx % STEP_MEDIA.length];

              return (
                <article
                  key={`${step.title}-${idx}`}
                  className="group relative flex flex-col items-center text-center rounded-2xl border border-[#EAE3D8] bg-white px-6 py-8 sm:px-7 sm:py-9 shadow-[0_8px_24px_-12px_rgba(36,36,36,0.08)] transition-all duration-300 hover:border-[#D5CBB8] hover:shadow-[0_14px_32px_-12px_rgba(36,36,36,0.12)]"
                >
                  {/* Step Number */}
                  <div className="relative z-10 inline-flex items-center justify-center rounded-full border border-[#E5DDD0] bg-[#FAF7F2] px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-[#C82026] tabular-nums">
                    STEP {stepNumber}
                  </div>

                  {/* Prominent Media */}
                  <div className="mt-6 mb-5 flex h-48 sm:h-52 w-full items-center justify-center">
                    {media.type === "video" ? (
                      <video
                        src={media.src}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="auto"
                        aria-label={`${step.title} animation`}
                        className="h-full w-full max-w-[260px] object-contain rounded-xl pointer-events-none"
                      />
                    ) : (
                      <img
                        src={media.src}
                        alt={step.title}
                        className="h-full w-full max-w-[260px] object-contain"
                      />
                    )}
                  </div>

                  {/* Step Title & Description */}
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#242424]">
                    {step.title}
                  </h3>

                  {step.desc && (
                    <p className="mt-2.5 max-w-[28ch] text-sm leading-relaxed text-[#5E5854]">
                      {step.desc}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
