export interface EngineeringHighlight {
  id: string;
  iconName: string;
  title: string;
  description: string;
  tag?: string;
  sortOrder: number;
  isActive: boolean;
  backgroundImage?: string;
}

export interface GrindingCapability {
  id: string;
  name: string;
  category: "Grains" | "Millets" | "Pulses" | "Spices" | "General";
  description: string;
  imageUrl?: string;
  iconName?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface IncludedAccessory {
  id: string;
  title: string;
  description: string;
  quantityBadge?: string;
  imageUrl?: string;
  iconName?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface TechnicalSpecField {
  id: string;
  label: string;
  value: string;
  unit?: string;
  category: "Physical" | "Electrical" | "Milling" | "General";
  sortOrder: number;
  isActive: boolean;
  isHighlighted?: boolean;
  badgeText?: string;
}

export interface WarrantyCoveredItem {
  id: string;
  name: string;
  duration: string;
  description?: string;
  isEnabled: boolean;
  sortOrder: number;
}

export interface WarrantyExcludedItem {
  id: string;
  name: string;
  explanation?: string;
  isEnabled: boolean;
  sortOrder: number;
}

export interface WarrantyNoteItem {
  id: string;
  text: string;
  isEnabled: boolean;
  sortOrder: number;
}

export interface WarrantyCoverageConfig {
  coveredItems: WarrantyCoveredItem[];
  excludedItems: WarrantyExcludedItem[];
  additionalNotes: WarrantyNoteItem[];
  serviceResponseTimeline?: string;
  visitCharges?: string;
  sparePartsConditions?: string;
  remoteAreaPolicy?: string;
  serviceRequestUrl?: string;
  proofOfPurchaseRequired?: boolean;
}

export interface ProductFaqItem {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ConfidenceItem {
  id: string;
  iconName: string;
  title: string;
  description: string;
  badge?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductStudioSectionConfig {
  key: string;
  title: string;
  subtitle: string;
  isEnabled: boolean;
  sortOrder: number;
}

export interface ExternalContactConfig {
  whatsappEnabled: boolean;
  whatsappNumber: string;
  whatsappMessage?: string;
  amazonEnabled: boolean;
  amazonUrl?: string;
}

export interface BladeOptionConfig {
  id: string;
  name: string;
  bladeCount: number;
  description?: string;
  priceAdjustment: number;
  isDefault?: boolean;
  isEnabled?: boolean;
}

export interface BladeConfiguration {
  enabled: boolean;
  options: BladeOptionConfig[];
}

export interface ProductKeyFeature {
  id: string;
  title: string;
  description: string;
  iconName?: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface DescriptionSubsection {
  id: string;
  heading: string;
  body: string;
  isEnabled: boolean;
  sortOrder: number;
}

export interface ProductDescriptionContent {
  title?: string;
  introduction?: string;
  subsections?: DescriptionSubsection[];
  isDraft?: boolean;
}

export interface ProductStudioConfig {
  productId: string;
  badgeText?: string;
  customTitle?: string | null;
  customSubtitle?: string | null;
  externalContact?: ExternalContactConfig;
  bladeConfig?: BladeConfiguration;
  sections: {
    hero: ProductStudioSectionConfig;
    highlights: ProductStudioSectionConfig;
    capabilities: ProductStudioSectionConfig;
    accessories: ProductStudioSectionConfig;
    specifications: ProductStudioSectionConfig;
    confidence: ProductStudioSectionConfig;
    faqs: ProductStudioSectionConfig;
  };
  highlights: EngineeringHighlight[];
  capabilities: GrindingCapability[];
  accessories: IncludedAccessory[];
  customSpecs: TechnicalSpecField[];
  faqs: ProductFaqItem[];
  confidence: ConfidenceItem[];
  warrantyNotice: string;
  shippingNotice: string;
  warrantyCoverage?: WarrantyCoverageConfig;
  keyFeatures?: ProductKeyFeature[];
  descriptionContent?: ProductDescriptionContent;
  updatedAt?: string;
}

export function getDefaultProductStudioConfig(product?: {
  id?: string;
  name?: string;
  dimensions_cm?: Record<string, string | null>;
  weight_kg?: number | null;
  sku?: string | null;
}): ProductStudioConfig {
  const prodId = product?.id || "default";
  const isCompactTarget =
    prodId === "327d5d70-ec43-4d28-9aff-cd1de77a23c5" ||
    (product?.name && product.name.toLowerCase().includes("compact domestic"));

  // If this is specifically the verified Compact Domestic Aatamaker, provide its verified facts
  if (isCompactTarget) {
    return getVerifiedCompactAatamakerStudioConfig(prodId);
  }

  // For any other generic or new product, provide clean reusable layout defaults.
  // Factual content cards remain hidden until confirmed and configured for that specific model!
  return {
    productId: prodId,
    badgeText: "PREMIUM DOMESTIC APPLIANCE",
    customTitle: null,
    customSubtitle: null,
    sections: {
      hero: {
        key: "hero",
        title: "Product Showcase & Buy Box",
        subtitle: "High-resolution architectural gallery, variant selector, and purchase panel",
        isEnabled: true,
        sortOrder: 1,
      },
      highlights: {
        key: "highlights",
        title: "Engineering & Craftsmanship",
        subtitle: "Precision engineering designed for generational longevity and zero nutrient loss",
        isEnabled: false, // Disabled until admin confirms model-specific highlights
        sortOrder: 2,
      },
      capabilities: {
        key: "capabilities",
        title: "Milling Capabilities",
        subtitle: "Tested and verified stone-ground output across wholesome Indian grains and spices",
        isEnabled: false, // Disabled until admin confirms model-specific capabilities
        sortOrder: 3,
      },
      accessories: {
        key: "accessories",
        title: "What's Included in the Box",
        subtitle: "Everything required for daily fresh milling right from day one",
        isEnabled: false, // Disabled until admin confirms model-specific accessories
        sortOrder: 4,
      },
      specifications: {
        key: "specifications",
        title: "Technical Specifications",
        subtitle: "Accurate physical, electrical, and dimensional engineering metrics",
        isEnabled: true, // Shows only verified canonical database dimensions and SKU
        sortOrder: 5,
      },
      confidence: {
        key: "confidence",
        title: "Quality & Ownership Assurances",
        subtitle: "Backed by direct manufacturer warranty and verified doorstep service across India",
        isEnabled: false, // Disabled until verified documentation is provided
        sortOrder: 6,
      },
      faqs: {
        key: "faqs",
        title: "Frequently Asked Questions",
        subtitle: "Common questions regarding operation, maintenance, and grain processing",
        isEnabled: false, // Disabled until admin confirms model-specific FAQs
        sortOrder: 7,
      },
    },
    highlights: [],
    capabilities: [],
    accessories: [],
    customSpecs: [],
    faqs: [],
    confidence: [
      {
        id: "conf-1",
        iconName: "ShieldCheck",
        title: "Official Domestic Warranty",
        description: "Direct manufacturer warranty coverage covering mechanical and motor operation.",
        badge: "Manufacturer Direct",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "conf-2",
        iconName: "Truck",
        title: "Free Doorstep Delivery",
        description: "Reliable insured freight transport across India directly to your home address.",
        badge: "Pan-India Free",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "conf-3",
        iconName: "Headphones",
        title: "Dedicated Customer Care",
        description: "Direct support for grain guidance and operational assistance.",
        badge: "Direct Support",
        sortOrder: 3,
        isActive: true,
      },
    ],
    warrantyNotice: "Official Domestic Manufacturer Warranty across India.",
    shippingNotice: "Free doorstep delivery across India in reinforced multi-layer protective packaging.",
    updatedAt: new Date().toISOString(),
  };
}

export function getVerifiedCompactAatamakerStudioConfig(productId: string): ProductStudioConfig {
  return {
    productId,
    badgeText: "COMPACT RANGE",
    customTitle: null,
    customSubtitle: null,
    sections: {
      hero: {
        key: "hero",
        title: "Product Showcase & Buy Box",
        subtitle: "High-resolution architectural gallery, variant selector, and purchase panel",
        isEnabled: true,
        sortOrder: 1,
      },
      highlights: {
        key: "highlights",
        title: "Engineering & Craftsmanship",
        subtitle: "Precision engineering designed for generational longevity and authentic stone-ground nutrition",
        isEnabled: false, // Disabled by default: requires verified physical documentary evidence
        sortOrder: 2,
      },
      capabilities: {
        key: "capabilities",
        title: "Milling Capabilities",
        subtitle: "Tested and verified stone-ground output across wholesome Indian grains and spices",
        isEnabled: false, // Disabled by default: requires verified grain/spice capability confirmation
        sortOrder: 3,
      },
      accessories: {
        key: "accessories",
        title: "What's Included in the Box",
        subtitle: "Everything required for daily fresh milling right from day one",
        isEnabled: false, // Disabled by default: requires verified accessory package confirmation
        sortOrder: 4,
      },
      specifications: {
        key: "specifications",
        title: "Technical Specifications",
        subtitle: "Accurate physical, electrical, and dimensional engineering metrics",
        isEnabled: true, // Shows canonical database dimensions
        sortOrder: 5,
      },
      confidence: {
        key: "confidence",
        title: "Quality & Ownership Assurances",
        subtitle: "Backed by direct manufacturer warranty and verified doorstep service across India",
        isEnabled: false, // Disabled by default: requires verified warranty & delivery documentation
        sortOrder: 6,
      },
      faqs: {
        key: "faqs",
        title: "Frequently Asked Questions",
        subtitle: "Common questions regarding operation, maintenance, and grain processing",
        isEnabled: false, // Disabled by default: requires verified client documentation
        sortOrder: 7,
      },
    },
    highlights: [
      {
        id: "hl-1",
        iconName: "Disc",
        title: "Authentic Stone Chakki",
        description:
          "Traditional food-grade stone chakki mechanism operating at low RPM for cold milling without heating or degrading dietary fiber.",
        tag: "Cold Grinding",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "hl-2",
        iconName: "Zap",
        title: "Heavy-Duty 1 HP Motor",
        description:
          "High-torque domestic electric motor engineered for continuous household grinding with thermal overload protection.",
        tag: "1 HP Electric Motor",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "hl-3",
        iconName: "ShieldCheck",
        title: "Auto-Stop Safety Sensor",
        description:
          "Micro-switch safety protection automatically halts the grinding chamber immediately whenever the front cabinet door is opened.",
        tag: "Auto-Stop",
        sortOrder: 3,
        isActive: true,
      },
      {
        id: "hl-4",
        iconName: "Box",
        title: "Laminated Cabinet with Castors",
        description:
          "Furniture-grade composite laminated cabinet with vibration-dampening acoustic lining and smooth castor wheels for kitchen mobility.",
        tag: "Acoustic Dampening",
        sortOrder: 4,
        isActive: true,
      },
    ],
    capabilities: [
      {
        id: "cap-1",
        name: "Whole Wheat (Sharbati & Khapli)",
        category: "Grains",
        description: "Produces soft, nutrient-dense whole wheat flour with natural bran and wheatgerm retained.",
        iconName: "Wheat",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "cap-2",
        name: "Pearl Millet (Bajra)",
        category: "Millets",
        description: "Traditional rustic texture ideal for traditional Indian rotlas.",
        iconName: "Sparkles",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "cap-3",
        name: "Sorghum (Jowar)",
        category: "Millets",
        description: "Even gluten-free flour ground without moisture loss, ensuring smooth dough consistency.",
        iconName: "Sparkles",
        sortOrder: 3,
        isActive: true,
      },
      {
        id: "cap-4",
        name: "Chana Dal (Pure Besan)",
        category: "Pulses",
        description: "Freshly pulverized unadulterated chickpea flour without bitter commercial heating.",
        iconName: "Package",
        sortOrder: 4,
        isActive: true,
      },
      {
        id: "cap-5",
        name: "Rice & Ragi (Finger Millet)",
        category: "Grains",
        description: "Velvety multi-grain flours suitable for idli, dosa, and wholesome porridge preparations.",
        iconName: "Wheat",
        sortOrder: 5,
        isActive: true,
      },
      {
        id: "cap-6",
        name: "Dry Spices (Coriander & Cumin)",
        category: "Spices",
        description: "Dry spice grinding preserving natural essential oils. (Whole hard turmeric must be crushed first).",
        iconName: "Flame",
        sortOrder: 6,
        isActive: true,
      },
    ],
    accessories: [
      {
        id: "acc-1",
        title: "Complete 7-Sieve Domestic Kit",
        description: "Set of 7 numbered food-grade stainless steel sieves for fine roti, medium, coarse, and multi-grain flour.",
        quantityBadge: "Complete 7-Sieve Set",
        iconName: "Grid",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "acc-2",
        title: "Food-Grade Flour Collection Container",
        description: "Sanitary anti-static inner storage container with secure locking ring to collect fresh flour cleanly.",
        quantityBadge: "1 Unit",
        iconName: "Archive",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "acc-3",
        title: "Chamber Cleaning Brush",
        description: "High-density nylon-bristle detailing brush designed to sweep residual grain dusting effortlessly.",
        quantityBadge: "1 Unit",
        iconName: "Brush",
        sortOrder: 3,
        isActive: true,
      },
      {
        id: "acc-4",
        title: "Hopper Cover Lid",
        description: "Clear top cover that keeps ambient kitchen steam and dust away from fresh grains during milling.",
        quantityBadge: "1 Unit",
        iconName: "Shield",
        sortOrder: 4,
        isActive: true,
      },
      {
        id: "acc-5",
        title: "Grounded Electrical Power Cord",
        description: "Heavy 3-pin electrical power cord rated for sustained household kitchen usage.",
        quantityBadge: "1 Unit",
        iconName: "Zap",
        sortOrder: 5,
        isActive: true,
      },
      {
        id: "acc-6",
        title: "Operating Guide & Warranty Card",
        description: "Operating instructions, sieve selection chart, maintenance guidelines, and official warranty card.",
        quantityBadge: "1 Booklet",
        iconName: "BookOpen",
        sortOrder: 6,
        isActive: true,
      },
    ],
    customSpecs: [
      {
        id: "spec-1",
        label: "Grinding Mechanism",
        value: "Food-Grade Stone Chakki",
        category: "Milling",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "spec-2",
        label: "Motor Rating",
        value: "1 HP Heavy-Duty Domestic Electric Motor",
        category: "Electrical",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "spec-3",
        label: "Operating Voltage",
        value: "220V - 240V AC, 50 Hz Single Phase",
        category: "Electrical",
        sortOrder: 3,
        isActive: true,
      },
      {
        id: "spec-4",
        label: "Safety Mechanism",
        value: "Cabinet Door-Open Auto-Stop Switch, Thermal Protection",
        category: "General",
        sortOrder: 4,
        isActive: true,
      },
      {
        id: "spec-5",
        label: "Mobility",
        value: "Concealed Heavy-Duty Castor Wheels Fitted",
        category: "Physical",
        sortOrder: 5,
        isActive: true,
      },
    ],
    faqs: [
      {
        id: "faq-1",
        question: "How does natural stone grinding preserve grain nutrition compared to high-speed cutter mills?",
        answer:
          "Traditional stone chakki grinding works at low rotation speed without generating high friction heat. This preserves heat-sensitive vitamins (B-complex, vitamin E) and natural dietary fiber, producing authentic rotis that stay soft for hours.",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "faq-2",
        question: "Does this domestic aatamaker require professional installation?",
        answer:
          "No installation is required. It is an immediate plug-and-play appliance. Simply place it on a level kitchen floor, plug into a standard grounded electrical outlet, and begin milling.",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "faq-3",
        question: "How do I switch between different flour textures like fine wheat and coarse bajra?",
        answer:
          "The machine includes a complete set of 7 stainless steel sieves (jalies). Use Sieve #1 or #2 for fine roti or paratha flour, Sieve #3 for poori, and Sieve #4 or #5 for coarse bajra and multi-grain rotla.",
        sortOrder: 3,
        isActive: true,
      },
      {
        id: "faq-4",
        question: "How frequently should the grinding chamber and stone be cleaned?",
        answer:
          "After every milling session, simply use the included nylon brush to sweep residual grain dust into the collection chamber. Water should never be poured inside the grinding chamber.",
        sortOrder: 4,
        isActive: true,
      },
    ],
    confidence: [
      {
        id: "conf-1",
        iconName: "ShieldCheck",
        title: "1-Year Official Warranty",
        description: "Direct manufacturer warranty coverage covering mechanical and motor operation.",
        badge: "Official Cover",
        sortOrder: 1,
        isActive: true,
      },
      {
        id: "conf-2",
        iconName: "Truck",
        title: "Free Doorstep Delivery",
        description: "Reliable insured freight transport across India directly to your home address.",
        badge: "Pan-India Free",
        sortOrder: 2,
        isActive: true,
      },
      {
        id: "conf-3",
        iconName: "Headphones",
        title: "Dedicated Customer Care",
        description: "Direct phone and WhatsApp support for grain guidance and operational assistance.",
        badge: "Direct Support",
        sortOrder: 3,
        isActive: true,
      },
    ],
    warrantyNotice: "1 Year Official Comprehensive Domestic Warranty across India.",
    shippingNotice: "Free doorstep delivery across India. Carefully packed in reinforced protective packaging.",
    updatedAt: new Date().toISOString(),
  };
}
