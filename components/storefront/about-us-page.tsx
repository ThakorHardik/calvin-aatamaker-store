import Image from "next/image";
import Link from "next/link";
import HomepageBrandIntro from "@/components/homepage-brand-intro";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Truck,
  Wheat,
  Zap,
} from "lucide-react";

export type AboutProductCard = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  imageUrl: string | null;
  categoryName?: string | null;
};

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

const BENEFITS = [
  {
    num: "01",
    title: "Efficient Grinding",
    description:
      "Designed to support convenient and consistent grinding for everyday grains.",
    icon: Zap,
  },
  {
    num: "02",
    title: "Thoughtful Engineering",
    description:
      "Carefully designed components and engineering focused on reliable everyday performance.",
    icon: Cpu,
  },
  {
    num: "03",
    title: "Easy to Use",
    description:
      "A user-friendly experience that fits naturally into daily household routines.",
    icon: Sparkles,
  },
  {
    num: "04",
    title: "Designed for Convenience",
    description:
      "Practical features that make everyday operation and maintenance easier.",
    icon: CheckCircle2,
  },
  {
    num: "05",
    title: "Freshness and Hygiene",
    description:
      "Enjoy the convenience of freshly ground flour at home.",
    icon: Wheat,
  },
  {
    num: "06",
    title: "Safety-Focused Design",
    description:
      "Relevant safety features designed to support responsible everyday use.",
    icon: ShieldCheck,
  },
];

const HIGHLIGHTS = [
  {
    num: "01",
    title: "Thoughtful Engineering",
    subtitle:
      "Carefully considered engineering for reliable performance and everyday flour milling.",
    icon: Cpu,
  },
  {
    num: "02",
    title: "Modern Design",
    subtitle:
      "A refined design that feels right at home in contemporary Indian kitchens.",
    icon: Sparkles,
  },
  {
    num: "03",
    title: "Everyday Convenience",
    subtitle:
      "Practical features and simple operation designed to make daily use easier.",
    icon: CheckCircle2,
  },
  {
    num: "04",
    title: "Customer-Focused Support",
    subtitle:
      "Helpful customer assistance and dependable guidance whenever you need it.",
    icon: HeartHandshake,
  },
];

const PRODUCT_FEATURES = [
  {
    num: "01",
    title: "Electric Motor",
    description:
      "Engineered for smooth, dependable grinding performance across everyday household grains.",
    image: "/images/standard-features/new/engine.gif",
    alt: "CALVIN Aatamaker electric motor animation",
  },
  {
    num: "02",
    title: "Stainless Steel Hopper",
    description:
      "Food-grade stainless steel hopper designed for hygienic grain storage and clean feeding.",
    image: "/images/standard-features/new/singing-bowl.gif",
    alt: "Food-grade stainless steel hopper animation",
  },
  {
    num: "03",
    title: "LED Grinding Chamber",
    description:
      "Illuminated internal chamber for clear visibility during operation and maintenance.",
    image: "/images/standard-features/new/light-bulb.gif",
    alt: "LED grinding chamber lighting animation",
  },
  {
    num: "04",
    title: "Overload Protection",
    description:
      "Built-in overload protection designed to help safeguard the motor during demanding use.",
    image: "/images/standard-features/new/shield.gif",
    alt: "Motor overload protection animation",
  },
  {
    num: "05",
    title: "Child Safety Lock",
    description:
      "Door safety lock mechanism designed to support responsible everyday household operation.",
    image: "/images/standard-features/new/child-lock.gif",
    alt: "Child safety door lock animation",
  },
  {
    num: "06",
    title: "Easy Cleaning & Maintenance",
    description:
      "Includes a dedicated cleaning brush and accessible chamber layout for effortless upkeep.",
    image: "/images/standard-features/new/brush.gif",
    alt: "Cleaning brush for easy maintenance animation",
  },
];

export default function AboutUsPage({
  products,
}: {
  products: AboutProductCard[];
}) {
  return (
    <div className="bg-white text-[#242424]">
      {/* SECTION 01: Premium About Hero */}
      <section className="relative overflow-hidden border-b border-[#EAE3D7] bg-[#FFF9F2]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
                ABOUT CALVIN
              </p>
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.1] tracking-tight text-[#242424]">
                Crafting Healthier Homes Through Innovation
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-[#4A4A4A] max-w-xl">
                At CALVIN, we believe that healthier living begins at home. Our
                Aatamaker solutions bring the freshness of traditionally ground
                flour together with thoughtful engineering, modern technology
                and everyday convenience.
              </p>
              <p className="text-sm font-semibold tracking-wide text-[#7A927E]">
                Fresh Flour. Better Living. The CALVIN Promise.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-full bg-[#C49A50] px-6 py-3 text-sm font-semibold text-[#242424] shadow-sm transition hover:bg-[#d4ab62]"
                >
                  <span>Explore Our Products</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pages/contact"
                  className="inline-flex items-center gap-2 rounded-full border border-[#D8CFC0] bg-white px-6 py-3 text-sm font-semibold text-[#242424] transition hover:border-[#C49A50] hover:bg-[#FFF9F2]"
                >
                  <span>Contact Us</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl overflow-hidden rounded-2xl border border-[#EAE3D7] bg-white p-4 sm:p-6 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/animations/step-get-it.png"
                  alt="CALVIN Aatamaker domestic flour mill with fresh homemade flour"
                  className="w-full h-auto max-h-[420px] object-contain mx-auto"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: Our Story */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] shadow-sm">
                <Image
                  src="/images/about-our-story.jpg"
                  alt="CALVIN Aatamaker domestic flour mill in a modern Indian kitchen"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
                OUR STORY
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-[#242424]">
                Designed Around the Heart of Every Home
              </h2>
              <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
                <p>
                  CALVIN was created with a clear purpose: bringing fresh
                  homemade flour to modern households without compromising on
                  convenience, hygiene, or kitchen aesthetics.
                </p>
                <p>
                  By combining traditional food habits with thoughtful modern
                  engineering, our Aatamaker range makes everyday grinding
                  convenient, dependable, and effortless—fitting naturally into
                  contemporary Indian homes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02B: Brand Introduction & Heritage (Moved from Homepage) */}
      <HomepageBrandIntro />

      {/* SECTION 03: Why Choose CALVIN */}
      <section className="py-14 sm:py-20 bg-[#FFF9F2] border-y border-[#EAE3D7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
              THE CALVIN DIFFERENCE
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#242424]">
              Made for Better Everyday Living
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="group rounded-2xl border border-[#EAE3D7] bg-white p-6 transition-all duration-200 hover:border-[#C49A50]/60 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold tracking-widest text-[#C49A50]">
                      {item.num}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF9F2] text-[#7A927E] transition-colors group-hover:bg-[#7A927E] group-hover:text-white">
                      <Icon className="h-5 w-5" strokeWidth={1.7} />
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#242424]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A5A5A]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 04: Brand Values */}
      <section className="py-14 sm:py-16 bg-white border-b border-[#EAE3D7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="group flex flex-col justify-between rounded-xl border border-[#EAE3D7] bg-[#FFF9F2]/60 p-6 transition-all duration-200 hover:border-[#C49A50]/60 hover:bg-white hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="text-[11px] font-bold tracking-[0.18em] text-[#C49A50]">
                        {item.num}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#EAE3D7] bg-white text-[#242424] transition-colors group-hover:border-[#C49A50]/50 group-hover:text-[#C49A50]">
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#242424] leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5A5A5A]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 05: Why CALVIN (3 Editorial Blocks) */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
              WHY CALVIN
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#242424]">
              More Than a Flour Mill. A Better Everyday Experience.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6">
              <div>
                <span className="text-xs font-bold tracking-widest text-[#C49A50]">
                  01
                </span>
                <h3 className="mt-3 text-xl font-semibold text-[#242424]">
                  Quality That Matters
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A5A5A]">
                  Focused on durable materials, food-grade contact surfaces, and
                  dependable construction built for daily household milling.
                </p>
              </div>
              <Link
                href="/products"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#242424] hover:text-[#C49A50]"
              >
                <span>Explore Models</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6">
              <div>
                <span className="text-xs font-bold tracking-widest text-[#C49A50]">
                  02
                </span>
                <h3 className="mt-3 text-xl font-semibold text-[#242424]">
                  Designed for Modern Homes
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A5A5A]">
                  Thoughtful proportions, clean finishes, and practical
                  automation that blend seamlessly into contemporary kitchens.
                </p>
              </div>
              <Link
                href="/products"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#242424] hover:text-[#C49A50]"
              >
                <span>View Collection</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6">
              <div>
                <span className="text-xs font-bold tracking-widest text-[#C49A50]">
                  03
                </span>
                <h3 className="mt-3 text-xl font-semibold text-[#242424]">
                  Support You Can Rely On
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A5A5A]">
                  Responsive customer assistance, product guidance, and
                  warranty registration support whenever your family needs help.
                </p>
              </div>
              <Link
                href="/pages/contact"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#242424] hover:text-[#C49A50]"
              >
                <span>Contact Support</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 06: Our Product Features */}
      <section className="py-14 sm:py-20 bg-[#FFF9F2] border-y border-[#EAE3D7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
              ENGINEERED FOR EVERYDAY LIFE
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#242424]">
              Thoughtful Features. Meaningful Performance.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {PRODUCT_FEATURES.map((feat) => (
              <div
                key={feat.num}
                className="group flex items-start gap-4 rounded-xl border border-[#EAE3D7] bg-white p-5 transition-all duration-200 hover:border-[#C49A50]/60 hover:shadow-sm"
              >
                <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-xl border border-[#EAE3D7] bg-[#FAF6EE] p-2 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={feat.image}
                    alt={feat.alt}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold tracking-[0.16em] text-[#C49A50]">
                    {feat.num}
                  </span>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-[#242424] leading-snug">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5A5A5A]">
                    {feat.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 07: Explore CALVIN Products (Dynamic) */}
      {products.length > 0 && (
        <section className="py-14 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
                  OUR COLLECTION
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#242424]">
                  Find the Right Aatamaker for Your Home
                </h2>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full border border-[#C49A50] bg-[#FFF9F2] px-5 py-2.5 text-xs font-semibold text-[#242424] transition hover:bg-[#C49A50] self-start sm:self-auto"
              >
                <span>Explore All Products</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2]/50 transition hover:border-[#C49A50] hover:shadow-md"
                >
                  <div className="aspect-[4/3] w-full bg-white p-4 flex items-center justify-center overflow-hidden">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <Wheat className="h-10 w-10 text-[#C49A50]" />
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between bg-white border-t border-[#F0EAE1]">
                    <div>
                      {product.categoryName && (
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A927E]">
                          {product.categoryName}
                        </p>
                      )}
                      <h3 className="mt-1 text-base font-semibold text-[#242424] group-hover:text-[#C49A50] transition-colors">
                        {product.name}
                      </h3>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-base font-bold text-[#242424]">
                        {formatINR(product.price)}
                      </span>
                      {product.compare_at_price &&
                        product.compare_at_price > product.price && (
                          <span className="text-xs text-[#8A8A8A] line-through">
                            {formatINR(product.compare_at_price)}
                          </span>
                        )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 08: Why Customers Choose Us */}
      <section className="py-14 sm:py-16 bg-[#FFF9F2] border-t border-[#EAE3D7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
              THE CALVIN PROMISE
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#242424]">
              Thoughtful Quality. Dependable Service.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#EAE3D7] bg-white p-6">
              <ShieldCheck className="h-6 w-6 text-[#7A927E] mb-3" />
              <h3 className="text-base font-semibold text-[#242424]">
                Product Quality
              </h3>
              <p className="mt-2 text-sm text-[#5A5A5A] leading-relaxed">
                Covered by our domestic warranty terms for peace of mind in
                everyday household use.
              </p>
              <Link
                href="/pages/returns"
                className="mt-4 inline-block text-xs font-semibold text-[#C49A50] hover:underline"
              >
                Warranty & Returns Policy →
              </Link>
            </div>

            <div className="rounded-2xl border border-[#EAE3D7] bg-white p-6">
              <Truck className="h-6 w-6 text-[#7A927E] mb-3" />
              <h3 className="text-base font-semibold text-[#242424]">
                Reliable Delivery
              </h3>
              <p className="mt-2 text-sm text-[#5A5A5A] leading-relaxed">
                Securely crated dispatch and insured doorstep delivery across
                India.
              </p>
              <Link
                href="/pages/shipping"
                className="mt-4 inline-block text-xs font-semibold text-[#C49A50] hover:underline"
              >
                Shipping Policy →
              </Link>
            </div>

            <div className="rounded-2xl border border-[#EAE3D7] bg-white p-6">
              <HeartHandshake className="h-6 w-6 text-[#7A927E] mb-3" />
              <h3 className="text-base font-semibold text-[#242424]">
                Customer Support
              </h3>
              <p className="mt-2 text-sm text-[#5A5A5A] leading-relaxed">
                Dedicated guidance for product selection, warranty registration,
                and after-sales care.
              </p>
              <Link
                href="/pages/contact"
                className="mt-4 inline-block text-xs font-semibold text-[#C49A50] hover:underline"
              >
                Talk to Support →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 09: Final CTA */}
      <section className="py-16 sm:py-24 bg-[#FFF9F2] border-t border-[#EAE3D7]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#EAE3D7] bg-white px-6 py-12 sm:px-12 sm:py-16 text-center shadow-sm">
            <div className="mx-auto mb-6 h-0.5 w-12 bg-[#C49A50]" />
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-[#242424]">
              Bring the Freshness of Homemade Flour to Your Home.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#5A5A5A] max-w-2xl mx-auto leading-relaxed">
              Discover thoughtfully designed Aatamaker solutions made for modern
              everyday living.
            </p>
            <blockquote className="mt-7 mx-auto max-w-xl border-y border-[#F0EAE1] py-4 text-sm sm:text-base italic text-[#4A4A4A] leading-relaxed">
              Because the moments that bring families together deserve the
              comfort and freshness of homemade flour.
            </blockquote>
            <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
              <Link
                href="/products"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#C49A50] px-7 py-3 text-sm font-semibold text-[#242424] shadow-sm transition hover:bg-[#d4ab62] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C49A50]"
              >
                <span>Explore Our Products</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pages/contact"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#D8CFC0] bg-white px-7 py-3 text-sm font-semibold text-[#242424] transition hover:border-[#C49A50] hover:bg-[#FFF9F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242424]"
              >
                <span>Talk to Our Team</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
