export const MAX_ORANGE_QTY = 50;
export const MAX_PINK_QTY = 60;
export const TOTAL_FLEET_QTY = MAX_ORANGE_QTY + MAX_PINK_QTY; // 110

export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919483123288";

export const GOOGLE_FORM_EMBED_URL =
  process.env.NEXT_PUBLIC_GOOGLE_FORM_EMBED_URL || "YOUR_GOOGLE_FORM_EMBED_URL";

export const GOOGLE_FORM_URL =
  process.env.NEXT_PUBLIC_GOOGLE_FORM_URL || "https://docs.google.com/forms";

export type EventType =
  | "Wedding Baraat"
  | "Haldi"
  | "Festival"
  | "College Fest";

export type DeliveryOption = "Self-Pickup (Hubballi-Dharwad)" | "Venue Delivery & Pickup (+₹400)";

export interface RentalPackage {
  id: string;
  name: string;
  pieces: number;
  price: number;
  perPieceLabel: string;
  deposit: number;
  badge?: string;
  description: string;
  defaultOrange: number;
  defaultPink: number;
}

export const RENTAL_PACKAGES: RentalPackage[] = [
  {
    id: "family-pack",
    name: "Family Pack",
    pieces: 25,
    price: 1750,
    perPieceLabel: "~₹70/pc",
    deposit: 500,
    description: "Intimate ceremonies, Haldi mornings, and close family baraat.",
    defaultOrange: 15,
    defaultPink: 10,
  },
  {
    id: "mini-baraat",
    name: "Mini Baraat",
    pieces: 50,
    price: 3000,
    perPieceLabel: "~₹60/pc",
    deposit: 1000,
    badge: "Popular Choice",
    description: "Ideal for medium-sized wedding processions and coordinated themes.",
    defaultOrange: 25,
    defaultPink: 25,
  },
  {
    id: "grand-baraat",
    name: "Grand Baraat",
    pieces: 100,
    price: 5000,
    perPieceLabel: "~₹50/pc",
    deposit: 1500,
    description: "Best per-piece value for grand wedding baraats and cultural fests.",
    defaultOrange: 50,
    defaultPink: 50,
  },
  {
    id: "full-fleet",
    name: "Full Fleet",
    pieces: 110,
    price: 5500,
    perPieceLabel: "~₹50/pc",
    deposit: 2000,
    badge: "Complete Stock",
    description: "Reserve our entire 50 Orange + 60 Pink collection exclusively.",
    defaultOrange: 50,
    defaultPink: 60,
  },
];

export interface PhetaColorInfo {
  id: "orange" | "pink";
  name: string;
  subtitle: string;
  available: number;
  image: string;
  swatchHex: string;
  description: string;
  highlights: string[];
}

export const PHETA_COLORS: PhetaColorInfo[] = [
  {
    id: "orange",
    name: "Royal Orange",
    subtitle: "Kesariya",
    available: MAX_ORANGE_QTY,
    image: "/images/model-orange.png",
    swatchHex: "#D96B27",
    description:
      "Structured lightweight foam base covered in a striped saree-design fabric in Royal Orange, finished with gold zari border, pleated fan turra, and maroon-gold medallion.",
    highlights: ["50 Phetas Available", "Cushioned Foam Core", "Saree-Fabric Drape"],
  },
  {
    id: "pink",
    name: "Classic Pink",
    subtitle: "Rani",
    available: MAX_PINK_QTY,
    image: "/images/model-pink.png",
    swatchHex: "#C73866",
    description:
      "Structured lightweight foam base covered in a matching striped saree-design fabric in Classic Pink, finished with gold zari border, pleated fan turra, and maroon-gold medallion.",
    highlights: ["60 Phetas Available", "Cushioned Foam Core", "Saree-Fabric Drape"],
  },
];

export function clampOrange(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(MAX_ORANGE_QTY, Math.round(val)));
}

export function clampPink(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(MAX_PINK_QTY, Math.round(val)));
}

export function suggestPackageForCount(total: number): RentalPackage {
  if (total <= 25) return RENTAL_PACKAGES[0];
  if (total <= 50) return RENTAL_PACKAGES[1];
  if (total <= 100) return RENTAL_PACKAGES[2];
  return RENTAL_PACKAGES[3];
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
