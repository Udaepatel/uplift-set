import { z } from "zod";

// Connect GMB validation
export const CONNECT_GMB = z.object({
  userId: z.string().min(1, "User ID is required"),
  code: z.string().min(1, "Authorization code is required"),
});

// Get GMB accounts validation
export const GET_GMB_ACCOUNTS = z.object({
  userId: z.string().min(1, "User ID is required"),
});

// Get GMB locations validation
export const GET_GMB_LOCATIONS = z.object({
  userId: z.string().min(1, "User ID is required"),
  accountId: z.string().min(1, "Account ID is required"),
});

// Create GMB post validation
export const CREATE_GMB_POST = z.object({
  userId: z.string().min(1, "User ID is required"),
  locationId: z.string().min(1, "Location ID is required"),
  postType: z.enum(["UPDATE", "EVENT", "OFFER", "PRODUCT"]),
  summary: z
    .string()
    .min(1, "Post summary is required")
    .max(1500, "Summary must be less than 1500 characters"),
  title: z.string().optional(),
  callToAction: z.string().url("Call to action must be a valid URL").optional(),
  mediaUrls: z.array(z.string().url("Media URL must be valid")).optional(),
});

// Get GMB reviews validation
export const GET_GMB_REVIEWS = z.object({
  userId: z.string().min(1, "User ID is required"),
  locationId: z.string().min(1, "Location ID is required"),
});

// Respond to review validation
export const RESPOND_TO_REVIEW = z.object({
  userId: z.string().min(1, "User ID is required"),
  reviewId: z.string().min(1, "Review ID is required"),
  response: z
    .string()
    .min(1, "Response is required")
    .max(3500, "Response must be less than 3500 characters"),
});

// Get GMB insights validation
export const GET_GMB_INSIGHTS = z.object({
  userId: z.string().min(1, "User ID is required"),
  locationId: z.string().min(1, "Location ID is required"),
});

// Update business info validation
export const UPDATE_BUSINESS_INFO = z.object({
  userId: z.string().min(1, "User ID is required"),
  locationId: z.string().min(1, "Location ID is required"),
  businessData: z.object({
    name: z.string().optional(),
    address: z.string().optional(),
    phoneNumber: z.string().optional(),
    websiteUrl: z.string().url().optional(),
    businessHours: z
      .object({
        dayOfWeek: z.enum([
          "MONDAY",
          "TUESDAY",
          "WEDNESDAY",
          "THURSDAY",
          "FRIDAY",
          "SATURDAY",
          "SUNDAY",
        ]),
        openTime: z.string().optional(),
        closeTime: z.string().optional(),
        isClosed: z.boolean().optional(),
      })
      .array()
      .optional(),
    description: z.string().optional(),
  }),
});

// Get posts validation
export const GET_GMB_POSTS = z.object({
  userId: z.string().min(1, "User ID is required"),
  locationId: z.string().min(1, "Location ID is required"),
});

// Disconnect GMB validation
export const DISCONNECT_GMB = z.object({
  userId: z.string().min(1, "User ID is required"),
});
