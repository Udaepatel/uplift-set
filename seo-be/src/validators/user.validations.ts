import z from "zod";

export const CREATE_USER = z.object({
  username: z.string("Username is required").min(5),
  email: z.email("Email is required"),
  password: z.string("Password is required"),
});

export const GET_USER = z.object({
  userId: z.string(),
});

export const LOGIN_USER = z
  .object({
    email: z.string(),
    password: z.string(),
  })
  .strict();

export const ONBOARDING = z
  .object({
    userId: z.string(),
  })
  .strict();

export const ONBOARDING_WITH_WEBSITE = z
  .object({
    userId: z.string().min(1, "User ID is required"),
    websiteUrl: z.string().url("Valid website URL is required"),
  })
  .strict();
