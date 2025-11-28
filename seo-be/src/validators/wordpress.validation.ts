import z from "zod";

export const addWordPressCredentialsValidation = z.object({
  websiteUrl: z.string(),
  username: z.string(),
  app_password: z.string(),
  userId: z.string(),
});
