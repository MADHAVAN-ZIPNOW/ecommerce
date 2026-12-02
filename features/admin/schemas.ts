import { z } from "zod";

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter the product name.").max(160),
  slug: z.string().trim().max(100).optional().default(""),
  description: z.string().max(10000).default(""),
  brand: z.string().trim().max(80).default(""),
  sku: z.string().trim().max(60).optional().default(""),
  price: z.number().int("Price must be a whole number of paise.").min(100, "Price must be at least ₹1.").max(100_000_000),
  comparePrice: z.number().int().nullable().default(null),
  stock: z.number().int("Stock must be a whole number.").min(0, "Stock cannot be negative.").max(1_000_000),
  categoryId: z.string().min(1, "Choose a category."),
  featured: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
  active: z.boolean().default(true),
  images: z.array(z.string()).max(12, "Up to 12 pictures.").default([]),
  specs: z.array(z.object({ label: z.string().trim().max(60), value: z.string().trim().max(200) })).max(40).default([]),
}).refine((d) => d.comparePrice == null || d.comparePrice > d.price, { path: ["comparePrice"], message: "Compare-at price must be higher than the price." });
export type ProductInput = z.infer<typeof productSchema>;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #D4A03A.");
export const appearanceSchema = z.object({
  preset: z.string().max(40).default("custom"),
  primary: hex, onPrimary: hex, dark: hex, onDark: hex, bg: hex, soft: hex, text: hex,
  name: z.string().trim().min(1, "Enter the store name.").max(60),
  tagline: z.string().trim().max(140).default(""),
  announcement: z.string().trim().max(160).default(""),
  logoAsset: z.string().max(60).default(""),
});

const url = z.string().trim().max(300).refine((v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), "Enter a full link starting with https://");
export const settingsSchema = z.object({
  email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email."),
  phone: z.string().trim().max(30),
  address: z.string().trim().max(300),
  instagram: url, facebook: url, x: url, youtube: url,
  freeAbove: z.number().int().min(0, "Cannot be negative.").max(100_000_000),
  fee: z.number().int().min(0, "Cannot be negative.").max(100_000_000),
  cod: z.boolean(),
  returnDays: z.number().int().min(0, "Cannot be negative.").max(365),
  categoriesTitle: z.string().trim().min(1, "Enter a title.").max(60),
  bestSellersTitle: z.string().trim().min(1, "Enter a title.").max(60),
});

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,24}$/, "3 to 24 letters, numbers, - or _."),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.number().int().min(1, "Enter a value."),
  minOrder: z.number().int().min(0).default(0),
  maxUses: z.number().int().min(0).default(0),
  expiresAt: z.string().nullable().default(null),
  active: z.boolean().default(true),
  note: z.string().trim().max(200).default(""),
}).refine((c) => c.type !== "PERCENT" || (c.value >= 1 && c.value <= 100), { path: ["value"], message: "A percentage must be between 1 and 100." });

export const bannerSchema = z.object({
  kind: z.enum(["hero", "offer"]),
  title: z.string().trim().min(2, "Enter a title.").max(120),
  subtitle: z.string().trim().max(240).default(""),
  cta: z.string().trim().max(40).default("Shop Now"),
  href: z.string().trim().max(300).refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), "Use /shop or a full https:// link.").default("/shop"),
  assetId: z.string().nullable().default(null),
  sortOrder: z.number().int().default(0),
  active: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter the category name.").max(60),
  imageId: z.string().nullable().default(null),
  active: z.boolean().default(true),
});
