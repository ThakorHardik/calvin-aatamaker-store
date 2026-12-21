"use client";

type FeatureIconProps = {
  title: string;
  theme?: string;
};

function resolveGifSrc(title: string, theme?: string): string | null {
  const key = `${theme || ""} ${title}`.toLowerCase();

  if (key.includes("motor") || key.includes("rotor") || key.includes("power")) {
    return "/images/standard-features/new/engine.gif";
  }
  if (key.includes("overload") || key.includes("protect")) {
    return "/images/standard-features/new/shield.gif";
  }
  if (
    key.includes("hopper") ||
    key.includes("food") ||
    key.includes("steel") ||
    key.includes("grind")
  ) {
    return "/images/standard-features/new/singing-bowl.gif";
  }
  if (key.includes("led") || key.includes("light") || key.includes("lamp")) {
    return "/images/standard-features/new/light-bulb.gif";
  }
  if (key.includes("child") || key.includes("lock") || key.includes("safety")) {
    return "/images/standard-features/new/child-lock.gif";
  }
  if (key.includes("brush") || key.includes("clean") || key.includes("vacuum")) {
    return "/images/standard-features/new/brush.gif";
  }

  return null;
}

export function StandardFeatureIcon({ title, theme }: FeatureIconProps) {
  const gifSrc = resolveGifSrc(title, theme);

  if (!gifSrc) {
    return null;
  }

  return (
    <div className="flex h-16 w-16 sm:h-18 sm:w-18 shrink-0 items-center justify-center overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={gifSrc}
        alt=""
        aria-hidden="true"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
