import { z } from "zod";
import { addressSchema } from "@/features/checkout/schema";

export const addressBody = addressSchema.extend({ isDefault: z.boolean().optional().default(false) });
