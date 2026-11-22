"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  Headphones,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  X,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type StorefrontHeaderProps = {
  cartCount?: number;
  onOpenCart?: () => void;
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
  onSearchSubmit?: () => void;
  settings?: Record<string, unknown>;
};

const CART_KEY = "calvin-aatamaker-cart";

type StoredCartItem = {
  quantity?: unknown;
};

export default function StorefrontHeader({
  cartCount,
  onOpenCart,
  searchValue,
  onSearchValueChange,
  onSearchSubmit,
  settings,
}: StorefrontHeaderProps) {
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [storedCartCount, setStoredCartCount] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  const controlledSearch =
    typeof searchValue === "string" && Boolean(onSearchValueChange);

  const currentSearch = controlledSearch ? searchValue! : localSearch;
  const displayedCartCount = cartCount ?? storedCartCount;
  const homePrefix = pathname === "/" ? "" : "/";

  const contactPhone = (settings?.contactPhone as string) || "+91 98765 43210";
  const contactEmail = (settings?.contactEmail as string) || "care@calvinaatamaker.com";

  const [announcement, setAnnouncement] = useState({
    enabled: settings?.announcementEnabled !== false,
    text:
      (settings?.announcementText as string) ||
      "Free Delivery Across India · 1 Year Warranty · Dedicated Customer Support",
    link: (settings?.announcementLink as string) || "/products",
  });
  const [isAcceptingOrders, setIsAcceptingOrders] = useState(true);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [customNavLinks, setCustomNavLinks] = useState<
    Array<{
      id: string;
      label: string;
      href: string;
      isExternal?: boolean;
      isEnabled?: boolean;
      children?: Array<{
        id: string;
        label: string;
        href: string;
        isExternal?: boolean;
        isEnabled?: boolean;
      }>;
    }> | null
  >(null);

  useEffect(() => {
    function loadCMS() {
      try {
        const rawSettings = localStorage.getItem("calvin-store-settings");
        if (rawSettings) {
          const s = JSON.parse(rawSettings);
          setAnnouncement({
            enabled: s.announcementEnabled !== false,
            text:
              s.announcementText ||
              "Free Delivery Across India · 1 Year Warranty · Dedicated Customer Support",
            link: s.announcementLink || "/products",
          });
          setIsAcceptingOrders(s.isAcceptingOrders !== false);
          setMaintenanceMessage(s.maintenanceMessage || "");
        }

        const rawNav = localStorage.getItem("calvin-nav-menus");
        if (rawNav) {
          const n = JSON.parse(rawNav);
          if (Array.isArray(n.headerLinks) && n.headerLinks.length > 0) {
            setCustomNavLinks(n.headerLinks);
          }
        }
      } catch {
        // Fallback to default
      }
    }

    loadCMS();
    window.addEventListener("storage", loadCMS);
    window.addEventListener("calvin-settings-updated", loadCMS);
    window.addEventListener("calvin-nav-updated", loadCMS);

    return () => {
      window.removeEventListener("storage", loadCMS);
      window.removeEventListener("calvin-settings-updated", loadCMS);
      window.removeEventListener("calvin-nav-updated", loadCMS);
    };
  }, []);

  // Check customer session state
  useEffect(() => {
    let isMounted = true;
    try {
      const supabase = createClient();
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (isMounted) {
          setIsAuthenticated(Boolean(session?.user));
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (isMounted) {
          setIsAuthenticated(Boolean(session?.user));
        }
      });

      return () => {
        isMounted = false;
        subscription.unsubscribe();
      };
    } catch {
      if (isMounted) {
        setIsAuthenticated(false);
      }
    }
  }, []);

  // Read a search query when the visitor opens the catalogue.
  useEffect(() => {
    if (pathname !== "/products") {
      if (!controlledSearch) {
        setLocalSearch("");
      }
      return;
    }

    if (!controlledSearch) {
      setLocalSearch(
        new URLSearchParams(window.location.search).get("search") ?? ""
      );
    }
  }, [pathname, controlledSearch]);

  // Close the mobile menu with Escape and prevent background scrolling.
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [mobileMenuOpen]);

  // Read cart quantity from the existing localStorage cart.
  useEffect(() => {
    if (cartCount !== undefined || onOpenCart) return;

    const updateCount = () => {
      try {
        const raw = window.localStorage.getItem(CART_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];

        if (!Array.isArray(parsed)) {
          setStoredCartCount(0);
          return;
        }

        const total = (parsed as StoredCartItem[]).reduce((sum, item) => {
          const quantity = Number(item?.quantity ?? 0);
          return (
            sum + (Number.isInteger(quantity) && quantity > 0 ? quantity : 0)
          );
        }, 0);

        setStoredCartCount(total);
      } catch {
        setStoredCartCount(0);
      }
    };

    updateCount();
    window.addEventListener("storage", updateCount);
    window.addEventListener("calvin-cart-updated", updateCount);

    return () => {
      window.removeEventListener("storage", updateCount);
      window.removeEventListener("calvin-cart-updated", updateCount);
    };
  }, [cartCount, onOpenCart]);

  function closeMenu() {
    setMobileMenuOpen(false);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchOpen(false);
    closeMenu();

    if (onSearchSubmit) {
      onSearchSubmit();
      return;
    }

    const value = currentSearch.trim();
    if (value) {
      window.location.assign(`/products?search=${encodeURIComponent(value)}`);
    } else if (pathname !== "/products") {
      window.location.assign("/products");
    }
  }

  function isLinkActive(href: string): boolean {
    if (!href) return false;
    if (href === "/pages/contact") {
      return pathname.startsWith("/pages/contact");
    }
    if (href === "/pages/about") {
      return pathname.startsWith("/pages/about");
    }
    if (href === "/account") {
      return pathname.startsWith("/account");
    }
    if (href === "/login") {
      return pathname.startsWith("/login");
    }
    if (href === "/cart") {
      return pathname.startsWith("/cart");
    }
    if (
      href.endsWith("#shop") &&
      (pathname === "/products" || pathname.startsWith("/products/"))
    ) {
      return true;
    }
    if (
      href === "/products" &&
      (pathname === "/products" || pathname.startsWith("/products/"))
    ) {
      return true;
    }
    if (href === "/" && pathname === "/") {
      return true;
    }
    return pathname === href;
  }

  return (
    <>
      {/* ------------------------------------------------------------------
          1. TOP ANNOUNCEMENT BAR (Rich CALVIN Crimson with Trust Markers)
         ------------------------------------------------------------------ */}
      {announcement.enabled && (
        <div className="relative z-41 flex min-h-[36px] items-center justify-between border-b border-[#991B2B] bg-[#BD2031] px-4 py-1.5 text-xs font-medium text-white sm:px-8">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
            {/* Desktop 3 Trust Markers */}
            <div className="hidden w-full items-center justify-between text-[11px] font-medium tracking-wide sm:flex">
              <span className="flex items-center gap-1.5">
                <Truck size={14} className="text-white/90" />
                <span>Free Delivery Across India</span>
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-white/90" />
                <span>1 Year Official Warranty</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Headphones size={14} className="text-white/90" />
                <span>Dedicated Customer Support</span>
              </span>
            </div>

            {/* Mobile Compact Announcement */}
            <div className="flex w-full items-center justify-center gap-2 text-center text-[11px] font-medium sm:hidden">
              <Truck size={13} className="shrink-0" />
              <Link
                href={announcement.link || "/products"}
                className="hover:underline"
              >
                <span>Free Doorstep Delivery Across India</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {!isAcceptingOrders && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-bold tracking-wide text-stone-950">
          ⚠️ NOTICE:{" "}
          {maintenanceMessage ||
            "Storefront is temporarily not accepting orders. Please check back shortly."}
        </div>
      )}

      {/* ------------------------------------------------------------------
          2. SITE HEADER (Ivory Glass Navbar with Inline Search & Actions)
         ------------------------------------------------------------------ */}
      <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between gap-4 border-b border-[#EAE3D8] bg-white/95 px-4 backdrop-blur-md transition-colors sm:px-8 lg:px-12">
        {/* Brand Lockup */}
        <Link
          className="flex shrink-0 items-center transition-opacity hover:opacity-90"
          href="/"
          aria-label="Calvin Aatamaker home"
          onClick={closeMenu}
        >
          <div className="flex items-center rounded-lg border border-[#EAE3D8]/60 bg-white p-1 shadow-xs">
            <Image
              src="/images/calvin-aatamaker-logo.png"
              alt="Calvin Aatamaker"
              width={145}
              height={55}
              priority
              className="h-[36px] w-auto max-w-[130px] object-contain sm:h-[40px] sm:max-w-[145px]"
            />
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          id="storefront-main-navigation"
          className="hidden items-center gap-5 xl:gap-7 lg:flex"
          aria-label="Main navigation"
        >
          {customNavLinks && customNavLinks.length > 0 ? (
            customNavLinks
              .filter((link) => link.isEnabled !== false)
              .map((link) => {
                const activeChildren = (link.children || []).filter(
                  (c) => c.isEnabled !== false
                );

                if (activeChildren.length > 0) {
                  return (
                    <div key={link.id} className="relative group py-2">
                      <Link
                        href={link.href}
                        className={`inline-flex items-center gap-1 text-xs font-semibold tracking-wide transition-colors hover:text-[#BD2031] xl:text-[13px] ${
                          isLinkActive(link.href)
                            ? "font-bold text-[#BD2031]"
                            : "text-[#141211]"
                        }`}
                        target={link.isExternal ? "_blank" : undefined}
                        rel={link.isExternal ? "noopener noreferrer" : undefined}
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          size={12}
                          className="transition-transform group-hover:rotate-180 text-stone-500"
                        />
                      </Link>
                      <div className="absolute left-0 top-full pt-1.5 hidden group-hover:block z-50 min-w-[210px]">
                        <div className="rounded-xl border border-[#EAE3D8] bg-white p-2 shadow-lg backdrop-blur-md">
                          {activeChildren.map((child) => (
                            <Link
                              key={child.id}
                              href={child.href}
                              target={child.isExternal ? "_blank" : undefined}
                              rel={child.isExternal ? "noopener noreferrer" : undefined}
                              className="block rounded-lg px-3 py-2 text-xs font-medium text-stone-800 hover:bg-[#FAF8F5] hover:text-[#BD2031] transition"
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.id}
                    href={link.href}
                    className={`text-xs font-semibold tracking-wide transition-colors hover:text-[#BD2031] xl:text-[13px] ${
                      isLinkActive(link.href)
                        ? "font-bold text-[#BD2031]"
                        : "text-[#141211]"
                    }`}
                    target={link.isExternal ? "_blank" : undefined}
                    rel={link.isExternal ? "noopener noreferrer" : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })
          ) : (
            <>
              <Link
                href="/"
                className={`text-xs font-semibold tracking-wide transition-colors hover:text-[#BD2031] xl:text-[13px] ${
                  pathname === "/" ? "font-bold text-[#BD2031]" : "text-[#141211]"
                }`}
              >
                Home
              </Link>

              <Link
                href="/products"
                className={`text-xs font-semibold tracking-wide transition-colors hover:text-[#BD2031] xl:text-[13px] ${
                  pathname.startsWith("/products")
                    ? "font-bold text-[#BD2031]"
                    : "text-[#141211]"
                }`}
              >
                Shop
              </Link>

              <Link
                href="/pages/about"
                className={`text-xs font-semibold tracking-wide transition-colors hover:text-[#BD2031] xl:text-[13px] ${
                  pathname === "/pages/about"
                    ? "font-bold text-[#BD2031]"
                    : "text-[#141211]"
                }`}
              >
                About Us
              </Link>

              <Link
                href={`${homePrefix}#why-calvin`}
                className="text-xs font-semibold tracking-wide text-[#141211] transition-colors hover:text-[#BD2031] xl:text-[13px]"
              >
                Why CALVIN
              </Link>

              <Link
                href={`${homePrefix}#reviews`}
                className="text-xs font-semibold tracking-wide text-[#141211] transition-colors hover:text-[#BD2031] xl:text-[13px]"
              >
                Reviews
              </Link>

              <Link
                href={`${homePrefix}#faq`}
                className="text-xs font-semibold tracking-wide text-[#141211] transition-colors hover:text-[#BD2031] xl:text-[13px]"
              >
                FAQ
              </Link>

              <Link
                href="/pages/contact"
                className={`text-xs font-semibold tracking-wide transition-colors hover:text-[#BD2031] xl:text-[13px] ${
                  pathname.startsWith("/pages/contact")
                    ? "font-bold text-[#BD2031]"
                    : "text-[#141211]"
                }`}
              >
                Contact
              </Link>
            </>
          )}
        </nav>

        {/* Right Actions: Search Box + Account + Cart + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Inline Search Bar */}
          <form
            onSubmit={submitSearch}
            className="hidden items-center md:flex"
            role="search"
          >
            <div className="relative flex items-center">
              <input
                type="text"
                value={currentSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  if (controlledSearch) {
                    onSearchValueChange?.(val);
                  } else {
                    setLocalSearch(val);
                  }
                }}
                placeholder="Search products..."
                className="h-9 w-44 rounded-full border border-[#D9D2C7] bg-[#FAF8F5] pl-3.5 pr-8 text-xs text-[#141211] transition-all placeholder:text-[#8A827D] focus:w-56 focus:border-[#BD2031] focus:bg-white focus:outline-hidden lg:w-48 xl:w-56"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2.5 text-[#8A827D] transition-colors hover:text-[#BD2031]"
              >
                <Search size={15} />
              </button>
            </div>
          </form>

          {/* Mobile Search Button */}
          <button
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE3D8] text-[#141211] transition-colors hover:bg-stone-50 md:hidden"
            aria-label={searchOpen ? "Close search" : "Open search"}
            aria-expanded={searchOpen}
            onClick={() => {
              setMobileMenuOpen(false);
              setSearchOpen((v) => !v);
            }}
            type="button"
          >
            {searchOpen ? <X size={18} /> : <Search size={18} />}
          </button>

          {/* User Account Link */}
          <Link
            href={isAuthenticated ? "/account" : "/login"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE3D8] text-[#141211] transition-colors hover:border-[#D9B88F] hover:bg-stone-50"
            aria-label={
              isAuthenticated ? "Open my account" : "Customer sign in"
            }
            title={isAuthenticated ? "My Account" : "Sign In"}
          >
            <User size={18} />
          </Link>

          {/* Cart Button */}
          {onOpenCart ? (
            <button
              className="relative flex h-9 items-center gap-1.5 rounded-full border border-[#EAE3D8] bg-white px-3 text-xs font-semibold text-[#141211] transition-colors hover:border-[#D9B88F] hover:bg-stone-50"
              onClick={onOpenCart}
              aria-label={`Open cart, ${displayedCartCount} items`}
              type="button"
            >
              <ShoppingBag size={17} />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#BD2031] px-1 text-[11px] font-bold text-white">
                {displayedCartCount}
              </span>
            </button>
          ) : (
            <Link
              className="relative flex h-9 items-center gap-1.5 rounded-full border border-[#EAE3D8] bg-white px-3 text-xs font-semibold text-[#141211] transition-colors hover:border-[#D9B88F] hover:bg-stone-50"
              href="/cart"
              aria-label={`Open cart, ${displayedCartCount} items`}
            >
              <ShoppingBag size={17} />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#BD2031] px-1 text-[11px] font-bold text-white">
                {displayedCartCount}
              </span>
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE3D8] text-[#141211] transition-colors hover:bg-stone-50 lg:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="storefront-mobile-drawer"
            onClick={() => {
              setSearchOpen(false);
              setMobileMenuOpen((v) => !v);
            }}
            type="button"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Search Dropdown Bar */}
        {searchOpen && (
          <div className="absolute inset-x-0 top-[72px] z-50 border-b border-[#EAE3D8] bg-white p-3 shadow-lg md:hidden">
            <form onSubmit={submitSearch} className="flex items-center gap-2">
              <div className="relative flex flex-1 items-center">
                <input
                  autoFocus
                  value={currentSearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (controlledSearch) {
                      onSearchValueChange?.(val);
                    } else {
                      setLocalSearch(val);
                    }
                  }}
                  placeholder="Search products..."
                  className="h-10 w-full rounded-lg border border-[#D9D2C7] bg-[#FAF8F5] pl-3 pr-8 text-sm focus:border-[#BD2031] focus:bg-white focus:outline-hidden"
                />
                <button
                  type="submit"
                  aria-label="Submit mobile search"
                  className="absolute right-2.5 text-[#8A827D]"
                >
                  <Search size={16} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg border border-[#EAE3D8] px-3 py-2 text-xs font-semibold text-[#5E5854]"
              >
                Cancel
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div
          id="storefront-mobile-drawer"
          className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden"
        >
          <div className="flex h-[72px] items-center justify-between border-b border-[#EAE3D8] px-5">
            <Image
              src="/images/calvin-aatamaker-logo.png"
              alt="Calvin Aatamaker"
              width={130}
              height={50}
              className="h-[36px] w-auto object-contain"
            />
            <button
              onClick={closeMenu}
              aria-label="Close navigation"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAE3D8] text-[#141211]"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <nav className="flex flex-col gap-4 text-base font-semibold text-[#141211]">
              {customNavLinks && customNavLinks.length > 0 ? (
                customNavLinks
                  .filter((link) => link.isEnabled !== false)
                  .map((link) => {
                    const activeChildren = (link.children || []).filter(
                      (c) => c.isEnabled !== false
                    );

                    return (
                      <div key={link.id} className="border-b border-[#F5EFE6] pb-3">
                        <Link
                          href={link.href}
                          onClick={closeMenu}
                          className="hover:text-[#BD2031] transition"
                        >
                          {link.label}
                        </Link>
                        {activeChildren.length > 0 && (
                          <div className="mt-2 ml-2 flex flex-col gap-2 pl-3 border-l-2 border-[#EAE3D8]">
                            {activeChildren.map((child) => (
                              <Link
                                key={child.id}
                                href={child.href}
                                onClick={closeMenu}
                                className="text-sm font-medium text-[#5E5854] hover:text-[#BD2031] transition"
                              >
                                {child.label}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
              ) : (
                <>
                  <Link
                    href="/"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    Home
                  </Link>
                  <Link
                    href="/products"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    Shop All Products
                  </Link>
                  <Link
                    href="/pages/about"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    About Us
                  </Link>
                  <Link
                    href="/#why-calvin"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    Why CALVIN
                  </Link>
                  <Link
                    href="/#reviews"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    Customer Reviews
                  </Link>
                  <Link
                    href="/#faq"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    FAQ
                  </Link>
                  <Link
                    href="/pages/contact"
                    onClick={closeMenu}
                    className="border-b border-[#F5EFE6] pb-3"
                  >
                    Contact Us
                  </Link>
                </>
              )}
              <Link
                href={isAuthenticated ? "/account" : "/login"}
                onClick={closeMenu}
                className="pt-2 text-[#BD2031]"
              >
                {isAuthenticated ? "My Account" : "Sign In"}
              </Link>
            </nav>
          </div>

          <div className="border-t border-[#EAE3D8] bg-[#FAF8F5] p-5 text-center text-xs text-[#5E5854]">
            <p className="font-semibold text-[#141211]">
              CALVIN Aatamaker Customer Care
            </p>
            <p className="mt-1">{contactPhone} · {contactEmail}</p>
          </div>
        </div>
      )}
    </>
  );
}
