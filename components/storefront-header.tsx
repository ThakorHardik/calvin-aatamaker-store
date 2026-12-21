"use client";

import Image from "next/image";
import Link from "next/link";
import {
  buildTelHref,
  buildWhatsAppHref,
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Headphones,
  MessageCircle,
  ArrowLeftRight,
  Phone,
  ShieldCheck,
  Truck,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCompare } from "@/components/compare/compare-provider";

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

  const { compareCount } = useCompare();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerTop, setDrawerTop] = useState(76);
  const headerRef = useRef<HTMLElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const updateDrawerTop = () => {
      if (headerRef.current) {
        setDrawerTop(Math.max(0, Math.round(headerRef.current.getBoundingClientRect().bottom)));
      }
    };
    updateDrawerTop();
    window.addEventListener("resize", updateDrawerTop);
    window.addEventListener("scroll", updateDrawerTop, { passive: true });
    return () => {
      window.removeEventListener("resize", updateDrawerTop);
      window.removeEventListener("scroll", updateDrawerTop);
    };
  }, [mobileMenuOpen, searchOpen]);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [activeMegaCatId, setActiveMegaCatId] = useState<string | null>(null);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [expandedMobileCatId, setExpandedMobileCatId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string; imageUrl: string | null; parent_id?: string | null }>>([]);
  const [localSearch, setLocalSearch] = useState("");
  const [storedCartCount, setStoredCartCount] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    (async () => {
      let res = await supabase
        .from("categories")
        .select("id, name, slug, image_path, parent_id")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (res.error) {
        const fallback = await supabase
          .from("categories")
          .select("id, name, slug, image_path")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });
        res = fallback as typeof res;
      }
      const data = res.data;
      if (!active || !Array.isArray(data)) return;
      const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
      const resolveUrl = (path: string | null | undefined) => {
        if (!path) return null;
        if (path.startsWith("http") || path.startsWith("/")) return path;
        return baseUrl ? `${baseUrl}/storage/v1/object/public/product-media/${path}` : null;
      };
      const mapped = await Promise.all(
        data.map(async (cat: { id: string; name: string; slug: string; image_path?: string | null; parent_id?: string | null }) => {
          let imageUrl = resolveUrl(cat.image_path);
          if (!imageUrl) {
            const { data: prod } = await supabase
              .from("products")
              .select("product_images(storage_path, is_primary, sort_order)")
              .eq("category_id", cat.id)
              .eq("is_active", true)
              .limit(1)
              .maybeSingle();
            const imgs = (prod as { product_images?: Array<{ storage_path: string; is_primary: boolean; sort_order: number }> } | null)?.product_images;
            if (Array.isArray(imgs) && imgs.length > 0) {
              const sorted = [...imgs].sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.sort_order - b.sort_order);
              imageUrl = resolveUrl(sorted[0]?.storage_path);
            }
          }
          return { id: cat.id, name: cat.name, slug: cat.slug, imageUrl, parent_id: cat.parent_id ?? null };
        })
      );
      if (active) setCategories(mapped);
    })();
    return () => {
      active = false;
    };
  }, []);

  const controlledSearch =
    typeof searchValue === "string" && Boolean(onSearchValueChange);

  const currentSearch = controlledSearch ? searchValue! : localSearch;
  const displayedCartCount = cartCount ?? storedCartCount;
  const homePrefix = pathname === "/" ? "" : "/";

  const [globalSettings, setGlobalSettings] = useState<GlobalSiteSettings>(
    DEFAULT_GLOBAL_SITE_SETTINGS
  );

  useEffect(() => {
    void getGlobalSiteSettings().then(setGlobalSettings);
    const onSettingsUpdated = () => {
      void getGlobalSiteSettings().then(setGlobalSettings);
    };
    window.addEventListener("calvin-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener("calvin-settings-updated", onSettingsUpdated);
    };
  }, []);

  const contactPhone = globalSettings.supportPhone;
  const whatsappHref = buildWhatsAppHref(
    globalSettings.whatsappNumber,
    globalSettings.supportPhone,
    globalSettings.whatsappDefaultMessage
  );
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

    async function loadNavFromSupabase() {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("store_settings")
          .select("value, setting_value")
          .eq("setting_key", "store_navigation_menus")
          .eq("is_public", true)
          .maybeSingle();
        const payload = (data?.value || data?.setting_value) as Record<string, unknown> | null;
        if (payload && Array.isArray(payload.headerLinks) && payload.headerLinks.length > 0) {
          setCustomNavLinks(payload.headerLinks as Parameters<typeof setCustomNavLinks>[0]);
        }
      } catch {
        // Fallback to local/default
      }
    }

    loadCMS();
    void loadNavFromSupabase();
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
      <header ref={headerRef} className="sticky top-0 z-40 w-full border-b border-[#EEEEEE] bg-white shadow-xs">
        {/* TOP ROW: Brand, Wide Search, Support (80-90px desktop) */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8 min-h-[76px] lg:min-h-[86px]">
          {/* Left: Larger CALVIN Logo */}
          <Link
            className="flex shrink-0 items-center transition-opacity hover:opacity-90"
            href="/"
            aria-label="Calvin Aatamaker home"
            onClick={closeMenu}
          >
            <Image
              src="/images/calvin-aatamaker-logo.png"
              alt="Calvin Aatamaker"
              width={175}
              height={66}
              priority
              className="h-[40px] w-auto max-w-[145px] object-contain sm:h-[46px] sm:max-w-[175px]"
            />
          </Link>

          {/* Center: Wide Product Search Bar (Desktop & Tablet) */}
          <form
            onSubmit={submitSearch}
            className="hidden md:flex flex-1 max-w-2xl h-[48px] items-center rounded-lg border border-[#EEEEEE] bg-[#FFF8F7] px-4 focus-within:border-[#C82026] focus-within:bg-white transition-colors"
            role="search"
          >
            <input
              type="search"
              value={currentSearch}
              onChange={(e) => {
                if (controlledSearch && onSearchValueChange) {
                  onSearchValueChange(e.target.value);
                } else {
                  setLocalSearch(e.target.value);
                }
              }}
              placeholder="Search products, models and accessories..."
              aria-label="Search products, models and accessories"
              className="w-full bg-transparent text-sm text-[#252525] placeholder:text-[#737373] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="ml-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#C82026] text-white hover:bg-[#A6191E] transition-colors cursor-pointer"
            >
              <Search size={16} />
            </button>
          </form>

          {/* Right: Account, Cart + Mobile Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <Link
                href={isAuthenticated ? "/account" : "/login"}
                aria-label={isAuthenticated ? "My Account" : "Sign In"}
                title={isAuthenticated ? "My Account" : "Sign In"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#EEEEEE] bg-white text-[#252525] hover:border-[#C82026]/40 hover:bg-[#FFF8F7] hover:text-[#C82026] transition-colors"
              >
                <User size={18} />
              </Link>

              {onOpenCart ? (
                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label="Open shopping cart"
                  title="Shopping Cart"
                  className="relative inline-flex h-10 items-center gap-1.5 rounded-full border border-[#EEEEEE] bg-white px-3 text-xs font-semibold text-[#252525] hover:border-[#C82026]/40 hover:bg-[#FFF8F7] hover:text-[#C82026] transition-colors cursor-pointer"
                >
                  <ShoppingBag size={17} />
                  <span className="rounded-full bg-[#C82026] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                    {displayedCartCount}
                  </span>
                </button>
              ) : (
                <Link
                  href="/cart"
                  aria-label="Shopping cart"
                  title="Shopping Cart"
                  className="relative inline-flex h-10 items-center gap-1.5 rounded-full border border-[#EEEEEE] bg-white px-3 text-xs font-semibold text-[#252525] hover:border-[#C82026]/40 hover:bg-[#FFF8F7] hover:text-[#C82026] transition-colors"
                >
                  <ShoppingBag size={17} />
                  <span className="rounded-full bg-[#C82026] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                    {displayedCartCount}
                  </span>
                </Link>
              )}
            </div>

            {/* Mobile/Tablet Search Toggle */}
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search"
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#EEEEEE] bg-[#FFF8F7] text-[#252525] hover:border-[#C82026] transition-colors"
            >
              {searchOpen ? <X size={18} /> : <Search size={18} />}
            </button>

            {/* Mobile/Tablet Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#EEEEEE] bg-[#FFF8F7] text-[#252525] hover:border-[#C82026] transition-colors"
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {/* Mobile Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#EEEEEE] bg-[#FFF8F7] px-4 py-3 md:hidden">
            <form onSubmit={submitSearch} className="flex items-center gap-2">
              <input
                type="search"
                value={currentSearch}
                onChange={(e) => {
                  if (controlledSearch && onSearchValueChange) {
                    onSearchValueChange(e.target.value);
                  } else {
                    setLocalSearch(e.target.value);
                  }
                }}
                placeholder="Search products, models and accessories..."
                aria-label="Search products, models and accessories"
                className="flex-1 rounded-lg border border-[#EEEEEE] bg-white px-3 py-2 text-xs text-[#252525] placeholder:text-[#737373] focus:border-[#C82026] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#C82026] px-4 py-2 text-xs font-semibold text-white"
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* SECOND ROW: Red Navigation Bar + Account & Cart (Desktop) */}
        <div className="hidden lg:block bg-[#C82026] text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-3 lg:px-4 xl:px-8 h-12">
            <nav
              id="storefront-main-navigation"
              className="flex w-full items-center justify-between gap-2 lg:gap-4 xl:gap-7 text-xs xl:text-[13px]"
              aria-label="Main navigation"
            >
              <Link
                href="/"
                className={`whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-white/80 ${
                  pathname === "/" ? "underline decoration-white decoration-2 underline-offset-4" : "text-white"
                }`}
              >
                Home
              </Link>

              {/* Categories Mega Menu Trigger (Hover + Keyboard/Click Fallback) */}
              <div
                className="relative"
                onMouseEnter={() => setCategoriesOpen(true)}
                onMouseLeave={() => setCategoriesOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setCategoriesOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setCategoriesOpen(false);
                  }}
                  aria-expanded={categoriesOpen}
                  aria-haspopup="true"
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    pathname.startsWith("/categories/") || categoriesOpen
                      ? "bg-white text-[#C82026]"
                      : "bg-white/15 text-white hover:bg-white/25"
                  }`}
                >
                  <span>Categories</span>
                  <ChevronDown size={14} className={`transition-transform ${categoriesOpen ? "rotate-180" : ""}`} />
                </button>

                {categoriesOpen && (
                  <div className="fixed left-1/2 -translate-x-1/2 top-[116px] z-50 w-[min(94vw,1000px)] max-h-[min(78vh,580px)] overflow-hidden rounded-2xl border border-[#E5E0D8] bg-white shadow-2xl flex flex-col">
                    {(() => {
                      const mainCats = categories.filter((c) => !c.parent_id);
                      const selectedMain =
                        mainCats.find((c) => c.id === activeMegaCatId) || mainCats[0] || null;
                      const subCats = selectedMain
                        ? categories.filter((s) => s.parent_id === selectedMain.id)
                        : [];

                      if (mainCats.length === 0) {
                        return (
                          <div className="p-6 w-full text-center">
                            <Link
                              href="/products"
                              onClick={() => setCategoriesOpen(false)}
                              className="text-sm font-semibold text-[#C82026] hover:underline"
                            >
                              View All Products →
                            </Link>
                          </div>
                        );
                      }

                      return (
                        <>
                          <div className="flex flex-1 min-h-0 overflow-hidden">
                          {/* LEFT PANE: Main Category Showcase Panels */}
                          <div className="w-[300px] xl:w-[340px] shrink-0 border-r border-[#EAE4DC] bg-[#FAF8F4] p-4 overflow-y-auto space-y-3">
                            <p className="px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E6F4E]">
                              Main Categories
                            </p>
                            <div className="grid grid-cols-1 gap-3">
                              {mainCats.map((cat) => {
                                const isSelected = selectedMain?.id === cat.id;
                                const hasChildren = categories.some((s) => s.parent_id === cat.id);
                                return (
                                  <Link
                                    key={cat.id}
                                    href={`/categories/${cat.slug}`}
                                    onMouseEnter={() => setActiveMegaCatId(cat.id)}
                                    onFocus={() => setActiveMegaCatId(cat.id)}
                                    onClick={() => setCategoriesOpen(false)}
                                    className={`group flex flex-col overflow-hidden rounded-xl border transition-all duration-200 ${
                                      isSelected
                                        ? "border-[#C82026]/40 bg-white shadow-sm ring-1 ring-[#C82026]/15"
                                        : "border-[#E8E2D9] bg-white/80 hover:border-[#C82026]/30 hover:bg-white hover:shadow-sm"
                                    }`}
                                  >
                                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4EFE7] p-3 flex items-center justify-center">
                                      {cat.imageUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={cat.imageUrl}
                                          alt={cat.name}
                                          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                                        />
                                      ) : (
                                        <span className="text-xs font-bold tracking-widest text-[#8E6F4E]">
                                          {cat.name.slice(0, 2).toUpperCase()}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-t border-[#F0EAE1]">
                                      <span
                                        className={`text-xs font-bold tracking-wide transition-colors ${
                                          isSelected
                                            ? "text-[#C82026]"
                                            : "text-[#1E2420] group-hover:text-[#C82026]"
                                        }`}
                                      >
                                        {cat.name}
                                      </span>
                                      {hasChildren && (
                                        <ChevronDown
                                          size={14}
                                          className={`-rotate-90 shrink-0 transition-transform duration-200 ${
                                            isSelected
                                              ? "text-[#C82026] translate-x-0.5"
                                              : "text-[#8E6F4E] group-hover:text-[#C82026] group-hover:translate-x-0.5"
                                          }`}
                                        />
                                      )}
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>

                          {/* RIGHT PANE: Subcategories with Images */}
                          <div className="flex-1 p-6 overflow-y-auto bg-white flex flex-col">
                            {selectedMain && (
                              <>
                                <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#EAE4DC]">
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E6F4E]">
                                      Collection
                                    </p>
                                    <h3 className="text-base font-semibold tracking-tight text-[#1E2420] mt-0.5">
                                      {selectedMain.name}
                                    </h3>
                                  </div>
                                  <Link
                                    href={`/categories/${selectedMain.slug}`}
                                    onClick={() => setCategoriesOpen(false)}
                                    className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#C82026]/25 bg-[#FFF5F5] px-4 py-1.5 text-xs font-semibold text-[#C82026] transition-colors hover:bg-[#C82026] hover:text-white"
                                  >
                                    <span>View All</span>
                                    <span aria-hidden="true">→</span>
                                  </Link>
                                </div>

                                {subCats.length > 0 ? (
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
                                    {subCats.map((sub) => {
                                      const nestedCount = categories.filter((n) => n.parent_id === sub.id).length;
                                      return (
                                        <Link
                                          key={sub.id}
                                          href={`/categories/${sub.slug}`}
                                          onClick={() => setCategoriesOpen(false)}
                                          className="group flex flex-col rounded-xl p-2 transition-colors duration-200 hover:bg-[#FAF8F4]"
                                        >
                                          <div className="aspect-[4/3] w-full flex items-center justify-center overflow-hidden rounded-lg bg-[#FAF8F4] p-2.5">
                                            {sub.imageUrl ? (
                                              // eslint-disable-next-line @next/next/no-img-element
                                              <img
                                                src={sub.imageUrl}
                                                alt={sub.name}
                                                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                                              />
                                            ) : (
                                              <span className="text-[11px] font-bold tracking-wider text-[#8E6F4E]">
                                                CALVIN
                                              </span>
                                            )}
                                          </div>
                                          <div className="pt-2.5 flex items-center justify-center gap-1 text-center">
                                            <span className="text-xs font-semibold text-[#1E2420] group-hover:text-[#C82026] leading-snug transition-colors">
                                              {sub.name}
                                            </span>
                                            {nestedCount > 0 && (
                                              <ChevronDown size={12} className="-rotate-90 shrink-0 text-[#8E6F4E] group-hover:text-[#C82026]" />
                                            )}
                                          </div>
                                        </Link>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="rounded-xl bg-[#FAF8F4] p-8 text-center my-auto">
                                    <p className="text-xs text-[#5A5A5A] mb-4">
                                      Browse all products in {selectedMain.name}.
                                    </p>
                                    <Link
                                      href={`/categories/${selectedMain.slug}`}
                                      onClick={() => setCategoriesOpen(false)}
                                      className="inline-flex items-center gap-1.5 rounded-full bg-[#C82026] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#a9191e]"
                                    >
                                      Explore {selectedMain.name} →
                                    </Link>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                          </div>
                          <div className="shrink-0 border-t border-[#EAE4DC] bg-[#FAF8F4] px-6 py-3 flex items-center justify-between">
                            <span className="text-xs text-[#6D746F]">
                              Browse our complete domestic flour mill collection
                            </span>
                            <Link
                              href="/categories/aatamaker"
                              onClick={() => setCategoriesOpen(false)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#C49A50] bg-white px-4 py-1.5 text-xs font-semibold text-[#242424] transition hover:bg-[#C49A50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C49A50]"
                            >
                              <span>View All</span>
                              <span aria-hidden="true">→</span>
                            </Link>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>

              <Link
                href="/products"
                className={`whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-white/80 ${
                  isLinkActive("/products") ? "underline decoration-white decoration-2 underline-offset-4" : "text-white"
                }`}
              >
                Shop
              </Link>

              <Link
                href="/blogs"
                className={`whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-white/80 ${
                  isLinkActive("/blogs") ? "underline decoration-white decoration-2 underline-offset-4" : "text-white"
                }`}
              >
                Blogs
              </Link>

              <Link
                href="/pages/about"
                className={`whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-white/80 ${
                  isLinkActive("/pages/about") ? "underline decoration-white decoration-2 underline-offset-4" : "text-white"
                }`}
              >
                About Us
              </Link>

              <Link
                href="/pages/contact"
                className={`whitespace-nowrap font-semibold tracking-wide transition-colors hover:text-white/80 ${
                  isLinkActive("/pages/contact") ? "underline decoration-white decoration-2 underline-offset-4" : "text-white"
                }`}
              >
                Contact Us
              </Link>

              <Link
                href="/warranty-registration"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 xl:px-3 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap ${
                  isLinkActive("/warranty-registration")
                    ? "bg-white/20 text-white"
                    : "text-white/95 hover:bg-white/10"
                }`}
              >
                <ShieldCheck size={14} className="shrink-0" />
                <span>Warranty Registration</span>
              </Link>

              <Link
                href="/track-order"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 xl:px-3 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap ${
                  isLinkActive("/track-order")
                    ? "bg-white/20 text-white"
                    : "text-white/95 hover:bg-white/10"
                }`}
              >
                <Truck size={14} className="shrink-0" />
                <span>Track Order</span>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div
          style={{ top: `${drawerTop}px` }}
          className="lg:hidden fixed inset-x-0 bottom-0 z-50 overflow-y-auto bg-white border-t border-[#EEEEEE] px-4 py-5"
        >
          <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
            <Link
              href="/"
              onClick={closeMenu}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                pathname === "/" ? "bg-[#FFF8F7] text-[#C82026]" : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              Home
            </Link>

            {/* Tap-to-Expand Categories */}
            <div className="rounded-lg border border-[#EEEEEE] bg-[#FFF8F7]/50">
              <button
                type="button"
                onClick={() => setMobileCategoriesOpen((prev) => !prev)}
                aria-expanded={mobileCategoriesOpen}
                className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-semibold text-[#252525]"
              >
                <span>Categories</span>
                <ChevronDown
                  size={16}
                  className={`text-[#C82026] transition-transform ${mobileCategoriesOpen ? "rotate-180" : ""}`}
                />
              </button>

              {mobileCategoriesOpen && (
                <div className="border-t border-[#EEEEEE] bg-white p-2 space-y-1">
                  {categories
                    .filter((cat) => !cat.parent_id)
                    .map((cat) => {
                      const subs = categories.filter((s) => s.parent_id === cat.id);
                      const isExpanded = expandedMobileCatId === cat.id;
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/categories/${cat.slug}`}
                              onClick={() => {
                                setMobileCategoriesOpen(false);
                                closeMenu();
                              }}
                              className="flex-1 flex items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#252525] hover:bg-[#FFF8F7] hover:text-[#C82026]"
                            >
                              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md border border-[#EEEEEE] bg-[#FFF8F7] flex items-center justify-center">
                                {cat.imageUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover" />
                                ) : (
                                  <span className="text-[9px] font-bold text-[#C82026]">CALVIN</span>
                                )}
                              </div>
                              <span>{cat.name}</span>
                            </Link>
                            {subs.length > 0 && (
                              <button
                                type="button"
                                aria-label={`Toggle ${cat.name} subcategories`}
                                onClick={() =>
                                  setExpandedMobileCatId(isExpanded ? null : cat.id)
                                }
                                className="rounded-lg p-2 text-[#C82026] hover:bg-[#FFF8F7]"
                              >
                                <ChevronDown
                                  size={14}
                                  className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                                />
                              </button>
                            )}
                          </div>
                          {subs.length > 0 && isExpanded && (
                            <div className="pl-4 space-y-0.5 border-l border-[#EEEEEE] ml-4">
                              {subs.map((sub) => (
                                <Link
                                  key={sub.id}
                                  href={`/categories/${sub.slug}`}
                                  onClick={() => {
                                    setMobileCategoriesOpen(false);
                                    closeMenu();
                                  }}
                                  className="block rounded-lg px-3 py-1.5 text-xs font-medium text-[#5A5A5A] hover:bg-[#FFF8F7] hover:text-[#C82026]"
                                >
                                  {sub.name}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  <div className="border-t border-[#EAE4DC] pt-1.5 mt-1.5">
                    <Link
                      href="/categories/aatamaker"
                      onClick={() => {
                        setMobileCategoriesOpen(false);
                        closeMenu();
                      }}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-bold text-[#242424] hover:bg-[#FAF8F4] hover:text-[#C49A50]"
                    >
                      <span>View All</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/products"
              onClick={closeMenu}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                isLinkActive("/products") ? "bg-[#FFF8F7] text-[#C82026]" : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              Shop
            </Link>

            <Link
              href="/blogs"
              onClick={closeMenu}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                isLinkActive("/blogs") ? "bg-[#FFF8F7] text-[#C82026]" : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              Blogs
            </Link>

            <Link
              href="/pages/about"
              onClick={closeMenu}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                isLinkActive("/pages/about") ? "bg-[#FFF8F7] text-[#C82026]" : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              About Us
            </Link>

            <Link
              href="/pages/contact"
              onClick={closeMenu}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                isLinkActive("/pages/contact") ? "bg-[#FFF8F7] text-[#C82026]" : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              Contact Us
            </Link>

            <div className="my-2 border-t border-[#EEEEEE]" />

            <Link
              href="/warranty-registration"
              onClick={closeMenu}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                isLinkActive("/warranty-registration")
                  ? "bg-[#FFF8F7] text-[#C82026]"
                  : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              <ShieldCheck size={16} className="text-[#C82026]" />
              <span>Warranty Registration</span>
            </Link>

            <Link
              href="/track-order"
              onClick={closeMenu}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                isLinkActive("/track-order")
                  ? "bg-[#FFF8F7] text-[#C82026]"
                  : "text-[#252525] hover:bg-[#FFF8F7]"
              }`}
            >
              <Truck size={16} className="text-[#C82026]" />
              <span>Track Order</span>
            </Link>

            <Link
              href={isAuthenticated ? "/account" : "/login"}
              onClick={closeMenu}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#252525] hover:bg-[#FFF8F7]"
            >
              <User size={16} className="text-[#C82026]" />
              <span>{isAuthenticated ? "Account" : "Sign In"}</span>
            </Link>

            <div className="mt-2 rounded-xl border border-[#EEEEEE] bg-[#FFF8F7] p-3 text-xs text-[#252525]">
              <p className="font-bold text-[#C82026]">Customer Support</p>
              <p className="mt-0.5 font-medium">{contactPhone}</p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
