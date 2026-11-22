"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Twitter,
  Youtube,
  ShieldCheck,
} from "lucide-react";

interface StorefrontFooterProps {
  settings?: Record<string, unknown>;
}

export default function StorefrontFooter({ settings }: StorefrontFooterProps) {
  const year = new Date().getFullYear();
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [socialLinks, setSocialLinks] = useState({
    facebook: "https://facebook.com/calvinaatamaker",
    instagram: "https://instagram.com/calvinaatamaker",
    youtube: "https://youtube.com/@calvinaatamaker",
    whatsapp: "https://wa.me/919876543210",
  });

  useEffect(() => {
    function loadSocials() {
      try {
        const rawNav = localStorage.getItem("calvin-nav-menus");
        if (rawNav) {
          const parsed = JSON.parse(rawNav);
          if (parsed.socials || parsed.socialLinks) {
            const s = parsed.socials || parsed.socialLinks;
            setSocialLinks((prev) => ({ ...prev, ...s }));
          }
        }
      } catch {}
    }
    loadSocials();
    window.addEventListener("calvin-nav-updated", loadSocials);
    window.addEventListener("storage", loadSocials);
    return () => {
      window.removeEventListener("calvin-nav-updated", loadSocials);
      window.removeEventListener("storage", loadSocials);
    };
  }, []);

  const contactPhone = (settings?.contactPhone as string) || "+91 98765 43210";
  const contactEmail = (settings?.contactEmail as string) || "care@calvinaatamaker.com";
  const contactAddress = (settings?.address as string) || "Plot 42, GIDC Engineering Zone, Ahmedabad, Gujarat 382445, India";
  const supportHours = (settings?.supportHours as string) || "Mon – Sat: 9 AM – 7 PM";
  const tagline = (settings?.tagline as string) || "Healthy Home. Happy Family.";

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail("");
  }

  return (
    <footer className="w-full bg-[#141211] text-[#FAF7F2]" aria-label="Site footer">
      {/* ------------------------------------------------------------------
          1. MAIN FOOTER CONTENT (Dark Charcoal #141211)
         ------------------------------------------------------------------ */}
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 lg:gap-8">
          {/* Column 1: Brand & Logo */}
          <div className="flex flex-col gap-3">
            <Link href="/" className="inline-block" aria-label="Calvin Aatamaker home">
              <div className="inline-flex items-center rounded-lg bg-white p-2">
                <Image
                  src="/images/calvin-aatamaker-logo.png"
                  alt="Calvin Aatamaker"
                  width={140}
                  height={55}
                  className="h-9 w-auto object-contain"
                />
              </div>
            </Link>

            <p className="mt-2 text-xs font-medium tracking-wide text-[#EAE3D8]">
              {tagline}
            </p>

            <p className="text-[11px] leading-relaxed text-[#A8A29E]">
              Fresh stone-ground flour at your convenience. Pure, unadulterated, and nutritious for Indian households.
            </p>

            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#D9B88F]">
              <ShieldCheck size={14} className="text-[#D9B88F]" />
              <span>Engineered for Indian Kitchens</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D9B88F]">
              Quick Links
            </h4>
            <ul className="flex flex-col gap-2 text-xs text-[#EDE0CF]">
              <li>
                <Link href="/" className="transition-colors hover:text-[#BD2031]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/products" className="transition-colors hover:text-[#BD2031]">
                  Shop Aatamakers
                </Link>
              </li>
              <li>
                <Link href="/pages/about" className="transition-colors hover:text-[#BD2031]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/#why-calvin" className="transition-colors hover:text-[#BD2031]">
                  Why CALVIN
                </Link>
              </li>
              <li>
                <Link href="/#reviews" className="transition-colors hover:text-[#BD2031]">
                  Customer Reviews
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition-colors hover:text-[#BD2031]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/pages/contact" className="transition-colors hover:text-[#BD2031]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Support */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D9B88F]">
              Customer Support
            </h4>
            <div className="flex flex-col gap-2.5 text-xs text-[#EDE0CF]">
              <a
                href={`tel:${contactPhone.replace(/\s+/g, "")}`}
                className="flex items-center gap-2 transition-colors hover:text-[#BD2031]"
              >
                <Phone size={14} className="text-[#BD2031]" />
                <span>{contactPhone}</span>
              </a>

              <a
                href={`mailto:${contactEmail}`}
                className="flex items-center gap-2 transition-colors hover:text-[#BD2031]"
              >
                <Mail size={14} className="text-[#BD2031]" />
                <span>{contactEmail}</span>
              </a>

              <div className="flex items-center gap-2 text-[11px] text-[#A8A29E]">
                <Clock size={14} className="text-[#D9B88F]" />
                <span>{supportHours}</span>
              </div>

              <div className="flex items-start gap-2 text-[11px] text-[#A8A29E]">
                <MapPin size={14} className="text-[#D9B88F] shrink-0 mt-0.5" />
                <span>{contactAddress}</span>
              </div>
            </div>
          </div>

          {/* Column 4: Follow Us Social Media */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D9B88F]">
              Follow Us
            </h4>
            <p className="text-[11px] text-[#A8A29E]">
              Join our community for flour recipes, healthy living tips, and product updates.
            </p>
            <div className="mt-1 flex items-center gap-2">
              <a
                href={socialLinks.facebook || "https://facebook.com/calvinaatamaker"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:border-[#BD2031] hover:bg-[#BD2031]"
                aria-label="Facebook"
              >
                <Facebook size={15} />
              </a>
              <a
                href={socialLinks.instagram || "https://instagram.com/calvinaatamaker"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:border-[#BD2031] hover:bg-[#BD2031]"
                aria-label="Instagram"
              >
                <Instagram size={15} />
              </a>
              <a
                href={socialLinks.youtube || "https://youtube.com/@calvinaatamaker"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:border-[#BD2031] hover:bg-[#BD2031]"
                aria-label="YouTube"
              >
                <Youtube size={15} />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:border-[#BD2031] hover:bg-[#BD2031]"
                aria-label="Twitter"
              >
                <Twitter size={15} />
              </a>
            </div>
          </div>

          {/* Column 5: Subscribe for Updates */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D9B88F]">
              Subscribe for Updates
            </h4>
            <p className="text-[11px] text-[#A8A29E]">
              Receive seasonal grain insights and special product offers.
            </p>

            {subscribed ? (
              <p className="rounded-lg bg-emerald-950/60 border border-emerald-600/40 p-2.5 text-xs text-emerald-300">
                Thank you for subscribing!
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-1 flex flex-col gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-9 w-full rounded-lg border border-white/20 bg-white/10 px-3 text-xs text-white placeholder:text-[#A8A29E] focus:border-[#BD2031] focus:bg-white/15 focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="flex h-9 w-full items-center justify-center rounded-lg bg-[#BD2031] text-xs font-bold text-white transition-colors hover:bg-[#991B2B]"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------
          2. SOLID CALVIN CRIMSON BOTTOM BAR (#BD2031)
         ------------------------------------------------------------------ */}
      <div className="border-t border-[#991B2B] bg-[#BD2031] px-5 py-3.5 text-[11px] font-medium text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <span>© {year} CALVIN Aatamaker. All Rights Reserved.</span>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-white/90">
            <Link href="/pages/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <span>|</span>
            <Link href="/pages/terms" className="hover:underline">
              Terms &amp; Conditions
            </Link>
            <span>|</span>
            <Link href="/pages/returns" className="hover:underline">
              Return Policy
            </Link>
            <span>|</span>
            <Link href="/admin" className="text-white/70 hover:text-white">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
