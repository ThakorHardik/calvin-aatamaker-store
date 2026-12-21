"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import {
  ImagePlus,
  LoaderCircle,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  Sparkles,
  Layers,
  ExternalLink,
  Palette,
  Send,
} from "lucide-react";
import HeroStudioEditor from "@/components/admin/hero-studio-editor";
import CarouselSlideDesignEditor from "@/components/admin/carousel-slide-design-editor";
import {
  type BannerSlideDesign,
  getDefaultSlideDesign,
} from "@/types/banner-design";

type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  media_type: "image" | "video";
  media_path: string;
  alt_text: string | null;
  button_label: string | null;
  button_href: string | null;
  sort_order: number;
  display_seconds: number;
  is_active: boolean;
  created_at: string;
  design?: BannerSlideDesign | null;
};

type FormState = {
  title: string;
  subtitle: string;
  media_type: "image" | "video";
  alt_text: string;
  button_label: string;
  button_href: string;
  sort_order: number;
  display_seconds: number;
  is_active: boolean;
};

const blankForm: FormState = {
  title: "",
  subtitle: "",
  media_type: "image",
  alt_text: "",
  button_label: "",
  button_href: "/products",
  sort_order: 0,
  display_seconds: 5,
  is_active: false,
};

const DEFAULT_HERO_STUDIO_CONTENT: Record<string, unknown> = {
  mode: "carousel", // Default to carousel to preserve existing promotional banners
  layout: "text-left-image-right",
  height: "default",
  maxWidth: "standard",
  verticalAlign: "center",
  autoplaySeconds: 5,
  badge: {
    text: "FRESHNESS • CONVENIENCE • HEALTH",
    fontSize: "xs",
    fontWeight: "semibold",
    color: "#bd2031",
    alignment: "left",
    maxWidth: "100%",
    lineHeight: "1.2",
    isVisible: true,
    glass: {
      enabled: true,
      bgOpacity: 0.88,
      blurStrength: "md",
      borderColor: "#eae3d8",
      borderOpacity: 0.8,
      borderRadius: "9999px",
      padding: "6px 16px",
      shadowStrength: "sm",
    },
  },
  brandLockup: {
    title: "CALVIN",
    subtitle: "Aatamaker",
    isVisible: true,
    color: "#141211",
    accentColor: "#bd2031",
    glass: {
      enabled: false,
      bgOpacity: 0.88,
      blurStrength: "md",
      borderColor: "#eae3d8",
      borderOpacity: 0.8,
      borderRadius: "16px",
      padding: "8px 16px",
      shadowStrength: "none",
    },
  },
  headline: {
    line1: "Wholesome, Fresh Atta,",
    line2: "Milled Pure at Home",
    fontSize: "4xl",
    fontWeight: "bold",
    color: "#141211",
    alignment: "left",
    maxWidth: "38rem",
    lineHeight: "1.15",
    isVisible: true,
    glass: {
      enabled: true,
      bgOpacity: 0.9,
      blurStrength: "md",
      borderColor: "#eae3d8",
      borderOpacity: 0.8,
      borderRadius: "20px",
      padding: "16px 24px",
      shadowStrength: "sm",
    },
  },
  subtitle: {
    text: "Experience 100% natural nutrition with heavy-duty cold grinding technology. Preserve vital bran and germ for genuinely healthier, softer rotis.",
    fontSize: "base",
    fontWeight: "normal",
    color: "#57534e",
    alignment: "left",
    maxWidth: "34rem",
    lineHeight: "1.6",
    isVisible: true,
    glass: {
      enabled: true,
      bgOpacity: 0.88,
      blurStrength: "md",
      borderColor: "#eae3d8",
      borderOpacity: 0.8,
      borderRadius: "16px",
      padding: "14px 22px",
      shadowStrength: "sm",
    },
  },
  ctaGroup: {
    primaryText: "Shop Atta Chakki",
    primaryUrl: "/products",
    primaryBgColor: "#bd2031",
    primaryTextColor: "#ffffff",
    secondaryText: "Why CALVIN",
    secondaryUrl: "/#why-calvin",
    secondaryBgColor: "#ffffff",
    secondaryTextColor: "#141211",
    alignment: "left",
    isVisible: true,
    glass: {
      enabled: true,
      bgOpacity: 0.88,
      blurStrength: "md",
      borderColor: "#eae3d8",
      borderOpacity: 0.8,
      borderRadius: "16px",
      padding: "10px 16px",
      shadowStrength: "sm",
    },
  },
  image: {
    desktopUrl: "",
    mobileUrl: "",
    altText: "CALVIN Domestic Flour Mill in modern Indian kitchen",
    focalPoint: "center",
    displayMode: "contain",
    floatingAnimation: true,
    pedestalGlow: true,
    backgroundColor: "#fdfbf7",
    selectedProductId: "",
  },
};

const fieldClass =
  "mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100";

export default function BannerManagerPage() {
  const [checking, setChecking] = useState(true);
  const [userId, setUserId] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  // View mode: studio vs slides
  const [activeView, setActiveView] = useState<"studio" | "slides">("slides");

  // Slides State
  const [banners, setBanners] = useState<Banner[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(blankForm);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [currentMediaPath, setCurrentMediaPath] = useState("");
  const [mobileFile, setMobileFile] = useState<File | null>(null);
  const [mobileImageUrl, setMobileImageUrl] = useState("");
  const [desktopDims, setDesktopDims] = useState<{ w: number; h: number } | null>(null);
  const [mobileDims, setMobileDims] = useState<{ w: number; h: number } | null>(null);
  const [showTextOverlay, setShowTextOverlay] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Per-Slide Carousel Design Studio State
  const [slideDesignsMap, setSlideDesignsMap] = useState<Record<string, BannerSlideDesign>>({});
  const [designingBanner, setDesigningBanner] = useState<Banner | null>(null);
  const [currentSlideDesign, setCurrentSlideDesign] = useState<BannerSlideDesign | null>(null);
  const [isSavingSlideDesign, setIsSavingSlideDesign] = useState(false);

  // Studio State
  const [heroContent, setHeroContent] = useState<Record<string, unknown>>(DEFAULT_HERO_STUDIO_CONTENT);
  const [dbProducts, setDbProducts] = useState<Array<{ id: string; name: string; image: string; price: number }>>([]);
  const [isSavingHero, setIsSavingHero] = useState(false);

  useEffect(() => {
    if (!mediaFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(mediaFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [mediaFile]);

  // Load database banner slides and per-slide design dictionary
  const loadBanners = useCallback(async () => {
    try {
      const { data: bannerData, error: bannerErr } = await supabase
        .from("banners")
        .select("*")
        .order("sort_order", { ascending: true });

      if (bannerErr) {
        setMessage(`Could not load banners: ${bannerErr.message}`);
        return;
      }

      // Load per-slide design settings from store_settings
      const { data: settingData } = await supabase
        .from("store_settings")
        .select("value")
        .eq("setting_key", "carousel_slides_design")
        .maybeSingle();

      const designs = (settingData?.value || {}) as Record<string, BannerSlideDesign>;
      setSlideDesignsMap(designs);

      const mergedBanners = ((bannerData ?? []) as Banner[]).map((b) => ({
        ...b,
        design: b.design || designs[b.id] || null,
      }));

      setBanners(mergedBanners);
    } catch (err: unknown) {
      console.warn("Error loading banners and designs:", err);
    }
  }, []);

  // Open Carousel Slide Design Studio
  const openSlideDesignStudio = (banner: Banner) => {
    const existing = banner.design || slideDesignsMap[banner.id] || getDefaultSlideDesign(banner);
    setCurrentSlideDesign(existing);
    setDesigningBanner(banner);
  };

  // Save Per-Slide Design to Supabase
  const handleSaveSlideDesign = async () => {
    if (!designingBanner || !currentSlideDesign) return;
    setIsSavingSlideDesign(true);
    setToastMessage(null);

    try {
      const updatedMap = {
        ...slideDesignsMap,
        [designingBanner.id]: currentSlideDesign,
      };
      setSlideDesignsMap(updatedMap);

      // Persist to store_settings
      const { error: setErr } = await supabase.from("store_settings").upsert(
        {
          setting_key: "carousel_slides_design",
          category: "homepage",
          description:
            "Per-slide layout, typography, glass containers, and responsive design for promotional carousel slides",
          is_public: true,
          value: updatedMap,
          setting_value: updatedMap,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "setting_key" }
      );

      if (setErr) throw setErr;

      // Update local banner list state
      setBanners((prev) =>
        prev.map((b) =>
          b.id === designingBanner.id ? { ...b, design: currentSlideDesign } : b
        )
      );

      setToastMessage({
        text: `Custom slide design for “${designingBanner.title}” saved live!`,
        type: "success",
      });
      setDesigningBanner(null);
    } catch (err: unknown) {
      setToastMessage({
        text: `Failed to save slide design: ${err instanceof Error ? err.message : String(err)}`,
        type: "error",
      });
    } finally {
      setIsSavingSlideDesign(false);
    }
  };

  // Publish Carousel live to storefront & save all designs
  const [isPublishingCarousel, setIsPublishingCarousel] = useState(false);

  const handlePublishCarousel = async () => {
    setIsPublishingCarousel(true);
    setToastMessage(null);

    try {
      // 1. Persist current slideDesignsMap to store_settings
      const { error: setErr } = await supabase.from("store_settings").upsert(
        {
          setting_key: "carousel_slides_design",
          category: "homepage",
          description:
            "Per-slide layout, typography, glass containers, and responsive design for promotional carousel slides",
          is_public: true,
          value: slideDesignsMap,
          setting_value: slideDesignsMap,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "setting_key" }
      );
      if (setErr) throw new Error(`Could not persist carousel slide designs: ${setErr.message}`);

      // 2. Fetch current homepage_sections row for hero_carousel to preserve all studio settings
      const { data: secData, error: fetchErr } = await supabase
        .from("homepage_sections")
        .select("content")
        .eq("section_key", "hero_carousel")
        .maybeSingle();

      if (fetchErr) throw new Error(`Could not fetch hero section: ${fetchErr.message}`);

      const baseContent = (secData?.content || heroContent || {}) as Record<string, unknown>;
      const updatedHeroContent = {
        ...baseContent,
        mode: "carousel", // Set presentation mode to carousel
      };

      // 3. Update homepage_sections with mode = carousel
      const { error: updateSecErr } = await supabase.from("homepage_sections").upsert(
        {
          section_key: "hero_carousel",
          title: "Hero Banner Carousel",
          description:
            "Primary visual showcase with moving promotional banners, lifestyle photography, and primary CTAs.",
          is_enabled: true,
          sort_order: 1,
          content: updatedHeroContent,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "section_key" }
      );
      if (updateSecErr) throw new Error(`Could not update homepage hero section: ${updateSecErr.message}`);

      // 4. Update store_settings.homepage_sections_config if present
      const { data: configData } = await supabase
        .from("store_settings")
        .select("value")
        .eq("setting_key", "homepage_sections_config")
        .maybeSingle();

      if (configData?.value && typeof configData.value === "object") {
        const configVal = configData.value as Record<string, { content?: Record<string, unknown> }>;
        if (configVal.hero_carousel) {
          configVal.hero_carousel.content = {
            ...(configVal.hero_carousel.content || {}),
            mode: "carousel",
          };
          await supabase.from("store_settings").upsert(
            {
              setting_key: "homepage_sections_config",
              category: "homepage",
              description: "Homepage Studio sections schema, visibility, sort order and content",
              is_public: true,
              value: configVal,
              setting_value: configVal,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "setting_key" }
          );
        }
      }

      // 5. Update local state
      setHeroContent(updatedHeroContent);

      setToastMessage({
        text: "Promotional Banner Carousel successfully published and activated live on the storefront!",
        type: "success",
      });
    } catch (err: unknown) {
      setToastMessage({
        text: `Publishing failed: ${err instanceof Error ? err.message : String(err)}`,
        type: "error",
      });
    } finally {
      setIsPublishingCarousel(false);
    }
  };

  // Load Hero Studio content from homepage_sections
  const loadHeroStudioData = useCallback(async () => {
    try {
      // 1. Fetch hero_carousel section
      const { data: sectionData } = await supabase
        .from("homepage_sections")
        .select("content")
        .eq("section_key", "hero_carousel")
        .maybeSingle();

      if (sectionData?.content && typeof sectionData.content === "object") {
        setHeroContent((prev) => ({
          ...prev,
          ...(sectionData.content as Record<string, unknown>),
        }));
      }

      // 2. Fetch products for appliance picker
      const { data: prods } = await supabase
        .from("products")
        .select("id, name, price, product_images(storage_path, is_primary)")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(8);

      if (prods) {
        const mapped = prods.map((p) => {
          const imgList = (p.product_images || []) as Array<{ storage_path: string; is_primary: boolean }>;
          const primaryImg = imgList.find((i) => i.is_primary) || imgList[0];
          const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://jxveftfkpmzevjimxzce.supabase.co";
          const imgUrl = primaryImg?.storage_path
            ? `${supabaseUrl}/storage/v1/object/public/product-media/${primaryImg.storage_path.replace(/^\/+/, "").replace(/^product-media\//, "")}`
            : "/images/compact-atta-chakki.jpeg";

          return {
            id: p.id,
            name: p.name,
            price: Number(p.price) || 0,
            image: imgUrl,
          };
        });
        setDbProducts(mapped);
      }
    } catch (e) {
      console.warn("Could not load hero studio data:", e);
    }
  }, []);

  // Save Hero Studio Configuration to Supabase
  const handleSaveHeroStudio = async () => {
    setIsSavingHero(true);
    setToastMessage(null);
    try {
      // 1. Update homepage_sections
      const { error: secErr } = await supabase.from("homepage_sections").upsert(
        {
          section_key: "hero_carousel",
          title: "Hero Banner Carousel",
          description: "Primary visual showcase with moving promotional banners, lifestyle photography, and primary CTAs.",
          is_enabled: true,
          sort_order: 1,
          content: heroContent,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "section_key" }
      );

      if (secErr) throw secErr;

      // 2. Update store_settings.homepage_sections_config if exists
      const { data: currSetting } = await supabase
        .from("store_settings")
        .select("value")
        .eq("setting_key", "homepage_sections_config")
        .maybeSingle();

      if (currSetting && Array.isArray(currSetting.value)) {
        const updatedList = currSetting.value.map((s: Record<string, unknown>) => {
          if (s.key === "hero_carousel" || s.section_key === "hero_carousel") {
            return { ...s, content: heroContent, isEnabled: true };
          }
          return s;
        });

        await supabase.from("store_settings").upsert({
          setting_key: "homepage_sections_config",
          category: "catalogue",
          value: updatedList,
          setting_value: updatedList,
          updated_at: new Date().toISOString(),
        });
      }

      setToastMessage({
        text: `Hero Studio configuration saved live! Storefront is in "${heroContent.mode === "studio" ? "Hero Studio" : "Rotating Banner Carousel"}" presentation mode.`,
        type: "success",
      });
    } catch (err: unknown) {
      setToastMessage({
        text: `Failed to save Hero Studio: ${err instanceof Error ? err.message : String(err)}`,
        type: "error",
      });
    } finally {
      setIsSavingHero(false);
    }
  };

  const verifyAdmin = useCallback(
    async (id: string, userEmail = "") => {
      setUserId(id);

      const { data, error } = await supabase
        .from("profiles")
        .select("role, email")
        .eq("id", id)
        .maybeSingle();

      if (error || data?.role !== "admin") {
        setIsAdmin(false);
        setMessage(
          error?.message ?? "This account does not have administrator access.",
        );
        setChecking(false);
        return;
      }

      setEmail(data.email ?? userEmail);
      setIsAdmin(true);
      setMessage("");

      setChecking(false);
      void loadBanners();
      void loadHeroStudioData();
    },
    [loadBanners, loadHeroStudioData],
  );

  useEffect(() => {
    let mounted = true;
    async function initialise() {
      const { data, error } = await supabase.auth.getSession();
      if (!mounted) return;
      if (error) {
        setMessage(error.message);
        setChecking(false);
        return;
      }
      if (data.session)
        await verifyAdmin(data.session.user.id, data.session.user.email ?? "");
      else setChecking(false);
    }
    void initialise();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT" || !session) {
        setUserId("");
        setIsAdmin(false);
        setBanners([]);
        setChecking(false);
        return;
      }
      if (event === "SIGNED_IN") {
        window.setTimeout(() => {
          if (mounted)
            void verifyAdmin(session.user.id, session.user.email ?? "");
        }, 0);
      }
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [verifyAdmin]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    setPassword("");
    if (error) setMessage(error.message);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(error.message);
  }

  function chooseMedia(file: File | null) {
    if (!file) return;
    const supported = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
      "video/mp4",
      "video/webm",
    ];
    if (!supported.includes(file.type)) {
      setMessage("Choose a JPG, PNG, WebP, AVIF, MP4 or WebM file.");
      return;
    }
    const maxFileSize = file.type.startsWith("video/")
      ? 30 * 1024 * 1024
      : 10 * 1024 * 1024;
    if (file.size > maxFileSize) {
      setMessage(
        file.type.startsWith("video/")
          ? "Video files must be 30 MB or smaller."
          : "Image files must be 10 MB or smaller."
      );
      return;
    }
    setMediaFile(file);
    setForm((current) => ({
      ...current,
      media_type: file.type.startsWith("video/") ? "video" : "image",
    }));
    setMessage("");
  }

  function resetForm() {
    setEditingId(null);
    setMediaFile(null);
    setCurrentMediaPath("");
    setMobileFile(null);
    setMobileImageUrl("");
    setDesktopDims(null);
    setMobileDims(null);
    setShowTextOverlay(false);
    setForm({ ...blankForm, sort_order: banners.length });
    setMessage("");
  }

  function startEditing(banner: Banner) {
    setEditingId(banner.id);
    setMediaFile(null);
    setCurrentMediaPath(banner.media_path);
    setMobileFile(null);
    const existingDesign = slideDesignsMap[banner.id] as
      | { mobileImageUrl?: string; image?: { mobileUrl?: string }; showTextOverlay?: boolean }
      | undefined;
    setMobileImageUrl(existingDesign?.mobileImageUrl || existingDesign?.image?.mobileUrl || "");
    setShowTextOverlay(Boolean(existingDesign?.showTextOverlay));
    setForm({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      media_type: banner.media_type,
      alt_text: banner.alt_text ?? "",
      button_label: banner.button_label ?? "",
      button_href: banner.button_href ?? "",
      sort_order: banner.sort_order,
      display_seconds: banner.display_seconds,
      is_active: banner.is_active,
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function publicMediaUrl(path: string) {
    if (!path) return "";
    const trimmed = path.trim();
    if (
      /^https?:\/\//i.test(trimmed) ||
      trimmed.startsWith("/") ||
      trimmed.startsWith("blob:")
    ) {
      return trimmed;
    }
    const clean = trimmed.replace(/^banner-media\//, "").replace(/^\/+/, "");
    return supabase.storage.from("banner-media").getPublicUrl(clean).data
      .publicUrl;
  }

  async function saveBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) {
      setMessage("Please sign in again.");
      return;
    }
    if (!mediaFile && !currentMediaPath) {
      setMessage("Choose an image or video for this banner.");
      return;
    }
    if (form.display_seconds < 2 || form.display_seconds > 30) {
      setMessage("Display duration must be between 2 and 30 seconds.");
      return;
    }
    setBusy(true);
    setMessage("");
    let uploadedPath = "";
    try {
      let mediaPath = currentMediaPath;
      if (mediaFile) {
        const ext = mediaFile.name.split(".").pop()?.toLowerCase() || "bin";
        uploadedPath = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("banner-media")
          .upload(uploadedPath, mediaFile, {
            contentType: mediaFile.type,
            upsert: false,
          });
        if (error) throw error;
        mediaPath = uploadedPath;
      }
      const payload = {
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || null,
        media_type: form.media_type,
        media_path: mediaPath,
        alt_text: form.alt_text.trim() || null,
        button_label: form.button_label.trim() || null,
        button_href: form.button_href.trim() || null,
        sort_order: Number(form.sort_order),
        display_seconds: Number(form.display_seconds),
        is_active: form.is_active,
        updated_at: new Date().toISOString(),
      };
      const result = editingId
        ? await supabase.from("banners").update(payload).eq("id", editingId).select("id").single()
        : await supabase
          .from("banners")
          .insert({ ...payload, created_by: userId })
          .select("id")
          .single();
      if (result.error) throw result.error;

      const savedId = result.data?.id || editingId;
      let finalMobileUrl = mobileImageUrl.trim();
      if (mobileFile) {
        const ext = mobileFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const mobilePath = `${userId}/mobile-${crypto.randomUUID()}.${ext}`;
        const { error: mobErr } = await supabase.storage
          .from("banner-media")
          .upload(mobilePath, mobileFile, {
            contentType: mobileFile.type,
            upsert: false,
          });
        if (mobErr) throw mobErr;
        finalMobileUrl = supabase.storage.from("banner-media").getPublicUrl(mobilePath).data.publicUrl;
      }

      if (savedId) {
        const baseDesign = {
          ...getDefaultSlideDesign({}),
          ...(slideDesignsMap[savedId] || {}),
        };
        const nextDesigns = {
          ...slideDesignsMap,
          [savedId]: {
            ...baseDesign,
            mobileImageUrl: finalMobileUrl || undefined,
            showTextOverlay,
            image: {
              ...(baseDesign.image || {}),
              mobileUrl: finalMobileUrl || undefined,
            },
          },
        };
        setSlideDesignsMap(nextDesigns);
        await supabase.from("store_settings").upsert(
          {
            setting_key: "carousel_slides_design",
            value: nextDesigns,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "setting_key" }
        );
      }

      void fetch("/api/admin/revalidate", { method: "POST" }).catch(() => {});
      const successMessage = editingId
        ? "Banner updated successfully."
        : "Banner created successfully.";
      resetForm();
      setMessage(successMessage);
      await loadBanners();
    } catch (error) {
      if (uploadedPath)
        await supabase.storage.from("banner-media").remove([uploadedPath]);
      setMessage(
        error instanceof Error ? error.message : "Unable to save the banner.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteBanner(banner: Banner) {
    if (!window.confirm(`Delete “${banner.title}”? This cannot be undone.`))
      return;
    setBusy(true);
    setMessage("");
    const { error } = await supabase
      .from("banners")
      .delete()
      .eq("id", banner.id);
    if (error) setMessage(error.message);
    else {
      await supabase.storage.from("banner-media").remove([banner.media_path]);
      if (editingId === banner.id) resetForm();
      setMessage("Banner deleted.");
      await loadBanners();
    }
    setBusy(false);
  }

  if (checking)
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm text-stone-500">
        <LoaderCircle className="mr-2 animate-spin" size={18} /> Checking
        administrator access…
      </div>
    );

  if (!isAdmin)
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-5">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md space-y-5 rounded-2xl border border-stone-200 bg-white p-8 shadow-sm"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-700">
            Calvin Aatamaker
          </p>
          <h1 className="text-2xl font-bold">Admin sign in</h1>
          <p className="text-sm text-stone-500">
            Sign in with the authorised administrator account.
          </p>
          <label className="block text-sm font-medium">
            Email
            <input
              className={fieldClass}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              className={fieldClass}
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {message && (
            <p role="alert" className="break-words text-sm text-red-700">
              {message}
            </p>
          )}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-red-700 px-4 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    );

  const isStorefrontStudioMode = heroContent.mode === "studio";

  return (
    <main className="min-h-screen bg-[#f7f7f5]">
      {/* Top Header */}
      <header className="border-b border-stone-200 bg-white px-5 py-6 sm:px-8">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-700">
                Storefront Management
              </p>
              <span className="text-stone-300">•</span>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isStorefrontStudioMode
                ? "bg-purple-50 text-purple-700 border border-purple-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}>
                {isStorefrontStudioMode ? "Storefront: Hero Studio Active" : "Storefront: Banner Carousel Active"}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-stone-900">Hero Studio & Banners</h1>
            <p className="mt-1 text-sm text-stone-500">
              Customize typography, individual glass containers, and appliance staging, or manage promotional carousel slides.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
            >
              <span>View Storefront</span>
              <ExternalLink size={13} />
            </Link>
            <button
              onClick={() => {
                void loadBanners();
                void loadHeroStudioData();
              }}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
            >
              <RefreshCw size={13} />
              <span>Refresh</span>
            </button>
            <button
              onClick={handleLogout}
              className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="mx-auto max-w-[1500px] mt-6 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={() => setActiveView("slides")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-2xs ${activeView === "slides"
              ? "bg-stone-900 text-white shadow-xs"
              : "bg-white text-stone-700 border border-stone-200 hover:bg-stone-50"
              }`}
          >
            <Layers size={14} className={activeView === "slides" ? "text-amber-300" : "text-stone-500"} />
            <span>1. Promotional Carousel Slides ({banners.length})</span>
            {!isStorefrontStudioMode && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active on live storefront" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveView("studio")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-2xs ${activeView === "studio"
              ? "bg-stone-900 text-white shadow-xs"
              : "bg-white text-stone-700 border border-stone-200 hover:bg-stone-50"
              }`}
          >
            <Sparkles size={14} className={activeView === "studio" ? "text-amber-300" : "text-[#BD2031]"} />
            <span>2. Hero Studio (Appliance Showcase)</span>
            {isStorefrontStudioMode && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active on live storefront" />
            )}
          </button>
        </div>
      </header>

      {/* Toast Alert Notification */}
      {toastMessage && (
        <div className="mx-auto max-w-[1500px] px-5 sm:px-8 pt-4">
          <div className={`p-4 rounded-xl border flex items-center justify-between text-xs font-semibold ${toastMessage.type === "success"
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : toastMessage.type === "error"
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-blue-50 border-blue-200 text-blue-800"
            }`}>
            <span>{toastMessage.text}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-stone-400 hover:text-stone-700 ml-4 font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Content Body */}
      <div className="mx-auto max-w-[1500px] p-5 sm:p-8">
        {/* ===================================================================
            VIEW 1: UPGRADED HERO STUDIO (Appliance Showcase & Glass Containers)
           =================================================================== */}
        {activeView === "studio" && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm">
            <HeroStudioEditor
              content={heroContent}
              onChange={(updated) => setHeroContent(updated)}
              products={dbProducts}
              banners={banners}
              onSave={handleSaveHeroStudio}
              isSaving={isSavingHero}
              standalone={true}
            />
          </div>
        )}

        {/* ===================================================================
            VIEW 2: PROMOTIONAL CAROUSEL SLIDES (Database Banners Manager)
           =================================================================== */}
        {activeView === "slides" && (
          <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
            <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="mb-5">
                <h2 className="text-xl font-bold">
                  {editingId ? "Edit banner" : "Create a banner"}
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Add a message, choose media and control the rotation.
                </p>
              </div>

              <form onSubmit={saveBanner} className="space-y-4">
                <label className="block text-sm font-medium">
                  Banner title *
                  <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                    className={fieldClass}
                    required
                    maxLength={150}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Subtitle / description
                  <textarea
                    className={fieldClass}
                    rows={3}
                    maxLength={500}
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  />
                </label>
                <div
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                    e.dataTransfer.dropEffect = "copy";
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                      setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    chooseMedia(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-5 transition ${isDragging ? "border-red-600 bg-red-50" : "border-stone-300 bg-stone-50 hover:border-red-400"}`}
                >
                  <label className="flex cursor-pointer flex-col items-center text-center">
                    <Upload size={24} className="text-red-700" />
                    <span className="mt-2 text-sm font-semibold">
                      {isDragging
                        ? "Drop media here"
                        : mediaFile
                          ? mediaFile.name
                          : currentMediaPath
                            ? "Replace current media or keep it"
                            : "Drag an image or video here"}
                    </span>
                    <span className="mt-1 text-xs text-stone-500">
                      Or browse · Images up to 10 MB · videos up to 30 MB (MP4/WebM)
                    </span>
                    <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                      type="file"
                      className="sr-only"
                      accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        chooseMedia(e.target.files?.[0] ?? null);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {previewUrl && (
                    <div className="mt-4 border-t border-stone-200 pt-4">
                      {form.media_type === "video" ? (
                        <video
                          src={previewUrl}
                          controls
                          className="max-h-56 w-full rounded-xl bg-stone-900 object-contain"
                        />
                      ) : (
                        <Image
                          src={previewUrl}
                          alt="Selected banner preview"
                          width={400}
                          height={220}
                          unoptimized
                          className="max-h-56 w-full rounded-xl object-contain"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setMediaFile(null)}
                        className="mt-2 text-sm font-semibold text-red-700"
                      >
                        Remove selected file
                      </button>
                    </div>
                  )}
                  {!previewUrl && currentMediaPath && (
                    <div className="mt-4 border-t border-stone-200 pt-4">
                      {form.media_type === "video" ? (
                        <video
                          src={publicMediaUrl(currentMediaPath)}
                          controls
                          className="max-h-56 w-full rounded-xl bg-stone-900 object-contain"
                        />
                      ) : (
                        <Image
                          src={publicMediaUrl(currentMediaPath)}
                          alt={form.alt_text || form.title}
                          width={400}
                          height={220}
                          unoptimized
                          className="max-h-56 w-full rounded-xl object-contain"
                        />
                      )}
                    </div>
                  )}
                </div>
                <label className="block text-sm font-medium">
                  Image description (alt text)
                  <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                    className={fieldClass}
                    value={form.alt_text}
                    onChange={(e) => setForm({ ...form, alt_text: e.target.value })}
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium">
                    Button label
                    <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                      className={fieldClass}
                      value={form.button_label}
                      onChange={(e) =>
                        setForm({ ...form, button_label: e.target.value })
                      }
                      placeholder="Shop now"
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Button destination
                    <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                      className={fieldClass}
                      value={form.button_href}
                      onChange={(e) =>
                        setForm({ ...form, button_href: e.target.value })
                      }
                      placeholder="/products"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium">
                    Display order
                    <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                      className={fieldClass}
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={(e) =>
                        setForm({ ...form, sort_order: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Seconds per banner
                    <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                      className={fieldClass}
                      type="number"
                      min="2"
                      max="30"
                      value={form.display_seconds}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          display_seconds: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                </div>
                {/* MOBILE BANNER IMAGE & DEVICE PREVIEW */}
                <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                  <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-[11px] text-stone-600 space-y-0.5">
                    <p className="font-semibold text-stone-800">DESKTOP BANNER IMAGE — Recommended: 1920 × 700 px (2.74:1 wide)</p>
                    <p>Format: WebP / JPG / PNG · Max size: 10 MB {desktopDims ? `· Actual: ${desktopDims.w} × ${desktopDims.h} px (${(desktopDims.w / desktopDims.h).toFixed(2)}:1)` : ""}</p>
                    {desktopDims && desktopDims.w / desktopDims.h < 1.5 && (
                      <p className="text-amber-700 font-medium">Warning: Desktop image looks narrow/portrait; wide landscape artwork (e.g. 1920 × 700 px) works best.</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                        MOBILE BANNER IMAGE
                      </span>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        Recommended: 800 × 1000 px (4:5 portrait) · WebP / JPG / PNG · Max 10 MB
                        {mobileDims ? ` · Actual: ${mobileDims.w} × ${mobileDims.h} px (${(mobileDims.w / mobileDims.h).toFixed(2)}:1)` : ""}
                      </p>
                      {mobileDims && mobileDims.w / mobileDims.h > 1.3 && (
                        <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                          Warning: Mobile image is wide landscape; portrait artwork (e.g. 800 × 1000 px) fits mobile screens best.
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-white p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("desktop")}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          previewDevice === "desktop"
                            ? "bg-stone-900 text-white"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        Desktop Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("tablet")}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          previewDevice === "tablet"
                            ? "bg-stone-900 text-white"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        Tablet Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("mobile")}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          previewDevice === "mobile"
                            ? "bg-stone-900 text-white"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        Mobile Preview
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      if (!f) return;
                      if (f.size > 10 * 1024 * 1024) {
                        setMessage("Mobile banner image must be under 10 MB.");
                        return;
                      }
                      setMobileFile(f);
                    }}
                    className="block w-full text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-stone-800"
                  />

                  {!mobileFile && !mobileImageUrl && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      No mobile image uploaded. The desktop image will be used as a fallback on mobile screens.
                    </p>
                  )}

                  {previewDevice === "mobile" && (
                    <div className="mx-auto w-[210px] rounded-2xl border-4 border-stone-800 bg-white p-1.5 shadow-sm">
                      {mobileFile ? (
                        <img
                          src={URL.createObjectURL(mobileFile)}
                          alt="Mobile banner preview"
                          onLoad={(e) => setMobileDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                          className="w-full h-auto rounded-xl object-contain"
                        />
                      ) : mobileImageUrl ? (
                        <img
                          src={mobileImageUrl}
                          alt="Mobile banner preview"
                          onLoad={(e) => setMobileDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                          className="w-full h-auto rounded-xl object-contain"
                        />
                      ) : currentMediaPath ? (
                        <img
                          src={publicMediaUrl(currentMediaPath)}
                          alt="Mobile fallback preview"
                          className="w-full h-auto rounded-xl object-contain"
                        />
                      ) : (
                        <div className="py-10 text-center text-[11px] text-stone-400">
                          No mobile image
                        </div>
                      )}
                    </div>
                  )}

                  {(previewDevice === "desktop" || previewDevice === "tablet") && (previewUrl || currentMediaPath) && (
                    <div className="rounded-xl border border-stone-200 bg-white p-2">
                      <img
                        src={previewUrl || publicMediaUrl(currentMediaPath)}
                        alt="Desktop banner preview"
                        onLoad={(e) => setDesktopDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                        className="w-full max-h-44 object-contain rounded-lg"
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-3 rounded-xl bg-stone-50 p-3 text-sm font-medium">
                  <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                    type="checkbox"
                    checked={showTextOverlay}
                    onChange={(e) => setShowTextOverlay(e.target.checked)}
                    className="h-4 w-4 accent-red-700"
                  />{" "}
                  Enable text and button overlay (OFF by default)
                </label>

                <label className="flex items-center gap-3 rounded-xl bg-stone-50 p-3 text-sm font-medium">
                  <p className="text-[11px] text-stone-500">
                    Recommended: <span className="font-semibold text-stone-700">750 × 1000 px</span> (3:4 portrait) · JPG, PNG, WebP, or AVIF under 10 MB.
                  </p>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm({ ...form, is_active: e.target.checked })
                    }
                    className="h-4 w-4 accent-red-700"
                  />{" "}
                  Publish on public homepage
                </label>
                {message && (
                  <p role="status" className="break-words text-sm text-red-700">
                    {message}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    disabled={busy}
                    className="flex-1 rounded-xl bg-red-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 hover:bg-red-800 transition"
                  >
                    {busy
                      ? "Saving…"
                      : editingId
                        ? "Save changes"
                        : "Create banner"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-xl border border-stone-300 px-4 py-3 text-sm font-semibold hover:bg-stone-100 transition"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="space-y-4">
              {/* Promotional Carousel Management & Publish Control Card */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-stone-200 shadow-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-bold text-stone-900">Your Promotional Carousel Slides</h2>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        !isStorefrontStudioMode
                          ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                          : "bg-amber-100 text-amber-900 border border-amber-300"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          !isStorefrontStudioMode ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
                        }`}
                      />
                      <span>
                        {!isStorefrontStudioMode
                          ? "Published & Active on Storefront"
                          : "Draft / Hero Studio Active"}
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-500 max-w-xl leading-relaxed">
                    {banners.length} saved slides · {banners.filter((b) => b.is_active).length} active on rotation.{" "}
                    {!isStorefrontStudioMode
                      ? "Banner Carousel is live on the public storefront. Click 'Publish Carousel' to re-sync any newly customized slides."
                      : "Storefront is currently displaying Hero Studio. Click 'Publish Carousel' below to set this carousel live on the homepage."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePublishCarousel()}
                    disabled={isPublishingCarousel}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition shadow-sm disabled:opacity-50"
                  >
                    {isPublishingCarousel ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <Send size={15} />
                    )}
                    <span>{isPublishingCarousel ? "Publishing Carousel…" : "Publish Carousel"}</span>
                  </button>
                  <button
                    onClick={() => void loadBanners()}
                    disabled={busy}
                    className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition"
                  >
                    Refresh list
                  </button>
                </div>
              </div>

              {banners.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
                  <ImagePlus size={32} className="mx-auto text-stone-300" />
                  <h3 className="mt-3 font-semibold">No banners yet</h3>
                  <p className="mt-1 text-sm text-stone-500">
                    Create your first homepage banner using the form.
                  </p>
                </div>
              ) : (
                banners.map((banner) => (
                  <article
                    key={banner.id}
                    className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
                  >
                    <div className="grid md:grid-cols-[230px_1fr]">
                      <div className="bg-stone-100 relative min-h-[160px]">
                        {banner.media_type === "video" ? (
                          <video
                            src={publicMediaUrl(banner.media_path)}
                            controls
                            className="h-full max-h-56 min-h-40 w-full object-contain"
                          />
                        ) : (
                          <Image
                            src={publicMediaUrl(banner.media_path)}
                            alt={banner.alt_text ?? banner.title}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold">{banner.title}</h3>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${banner.is_active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}
                            >
                              {banner.is_active ? "Published" : "Draft"}
                            </span>
                            {banner.design && (
                              <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                <Sparkles size={10} />
                                <span>Custom Layout &amp; Glass</span>
                              </span>
                            )}
                          </div>
                          {banner.subtitle && (
                            <p className="mt-2 text-sm leading-6 text-stone-600">
                              {banner.subtitle}
                            </p>
                          )}
                          <p className="mt-3 text-xs text-stone-500">
                            Order {banner.sort_order} · {banner.display_seconds}s ·{" "}
                            {banner.media_type}
                            {banner.design && ` · ${banner.design.layout} (${banner.design.direction})`}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openSlideDesignStudio(banner)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700 hover:bg-purple-100 transition shadow-2xs"
                            title="Open Carousel Design Studio for this slide"
                          >
                            <Palette size={13} className="text-purple-600" />
                            <span>Edit Design</span>
                          </button>
                          <button
                            onClick={() => startEditing(banner)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold hover:bg-stone-50 transition"
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => void deleteBanner(banner)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50 hover:bg-red-50 transition"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </section>
          </div>
        )}
      </div>

      {/* Per-Slide Carousel Design Studio Modal */}
      {designingBanner && currentSlideDesign && (
        <CarouselSlideDesignEditor
          banner={designingBanner}
          design={currentSlideDesign}
          onChange={(updated) => setCurrentSlideDesign(updated)}
          onSave={handleSaveSlideDesign}
          onClose={() => {
            setDesigningBanner(null);
            setCurrentSlideDesign(null);
          }}
          isSaving={isSavingSlideDesign}
        />
      )}
    </main>
  );
}
