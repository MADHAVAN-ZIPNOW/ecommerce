import { z } from "zod";

/** Shared by the browser forms and the server APIs, so both apply exactly the same rules. */
export const PHONE_RE = /^(\+?91[\s-]?)?[6-9]\d{9}$/;
export const PIN_RE = /^[1-9]\d{5}$/;

export const addressSchema = z.object({
  name: z.string().trim().min(2, "Enter the full name.").max(80),
  phone: z.string().trim().regex(PHONE_RE, "Enter a valid 10-digit mobile number."),
  line1: z.string().trim().min(3, "Enter the house, flat or street.").max(120),
  line2: z.string().trim().max(120).default(""),
  city: z.string().trim().min(2, "Enter the city.").max(60),
  state: z.string().trim().min(2, "Choose the state."),
  pincode: z.string().trim().regex(PIN_RE, "Enter a valid 6-digit PIN code."),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const cartLineSchema = z.object({ id: z.string().min(1).max(40), qty: z.number().int("Quantity must be a whole number.").min(1, "Quantity must be at least 1.").max(20, "You can order up to 20 of one item.") });

export const checkoutSchema = z.object({
  lines: z.array(cartLineSchema).min(1, "Your cart is empty.").max(50),
  coupon: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().email("Enter a valid email."),
  phone: z.string().trim().regex(PHONE_RE, "Enter a valid 10-digit mobile number."),
  address: addressSchema,
  saveAddress: z.boolean().optional().default(false),
  paymentMethod: z.enum(["COD", "ONLINE"]),
  note: z.string().trim().max(300).optional().default(""),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];
