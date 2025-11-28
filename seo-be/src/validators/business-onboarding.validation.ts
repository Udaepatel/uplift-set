import { z } from "zod";

export const UPDATE_BUSINESS_LOCATION = z.object({
  userId: z.string().min(1, "User ID is required"),
  businessAddress: z.string().optional(),
  businessCity: z.string().optional(),
  businessState: z.string().optional(),
  businessCountry: z.string().optional(),
  serviceArea: z.string().optional(),
});

export const UPDATE_BUSINESS_PREFERENCES = z.object({
  userId: z.string().min(1, "User ID is required"),
  targetAudience: z.string().optional(),
  contentTone: z.string().optional(),
  publishingFrequency: z.string().optional(),
  preferredContentTypes: z.array(z.string()).optional(),
  // 🆕 NEW: Locale preference
  defaultLocale: z.string().optional(), // Locale code (e.g., "en-CA", "fr-CA", "en-US")
});
