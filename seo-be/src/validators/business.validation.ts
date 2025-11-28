import z from "zod";

const keywordType = z.enum(["MUST_HAVE", "NICE_TO_HAVE"]);

// Rich Website Analysis Schema for comprehensive extraction
// Moved to top so it can be referenced by CREATE_BUSINESS
export const WEBSITE_ANALYSIS = z.object({
  scrapedUrl: z.string().url(),
  domain: z.string(),
  userId: z.string(), // Added userId to the analysis schema
  brandIdentity: z.object({
    name: z.string(),
    tagline: z.string().optional(),
    platform: z.string().optional(),
    logos: z
      .array(
        z.object({
          type: z.string(),
          url: z.string().url(),
        })
      )
      .optional(),
    favicon: z.string().url().optional(),
  }),
  design: z
    .object({
      colors: z
        .array(
          z.object({
            type: z.string(),
            hex: z.string(),
            source: z.string().optional(),
          })
        )
        .optional(),
      fonts: z
        .array(
          z.object({
            type: z.string(),
            family: z.string().optional(),
            weight: z.string().optional(),
          })
        )
        .optional(),
    })
    .optional(),
  techStack: z
    .object({
      frontend: z.array(z.string()).optional(),
      backend: z.array(z.string()).optional(),
      database: z.array(z.string()).optional(),
      automation: z.array(z.string()).optional(),
    })
    .optional(),
  coreServices: z
    .object({
      topLevel: z.array(z.string()).optional(),
      subOfferings: z.array(z.string()).optional(),
      industryFocus: z.array(z.string()).optional(),
    })
    .optional(),
  recognition: z
    .object({
      awards: z.array(z.string()).optional(),
      partnerships: z.array(z.string()).optional(),
    })
    .optional(),
  seo: z
    .object({
      title: z.string().optional(),
      metaDescription: z.string().optional(),
      canonicalUrl: z.string().url().optional(),
      keywords: z.array(z.string()).optional(),
      targetKeywords: z.array(z.string()).optional(),
      // 🆕 NEW: LLM-categorized keywords with MUST_HAVE/NICE_TO_HAVE types
      targetKeywordsWithType: z
        .array(
          z.object({
            keyword: z.string(),
            keywordType: z.enum(["MUST_HAVE", "NICE_TO_HAVE"]),
          })
        )
        .optional(),
      openGraph: z.any().optional(),
      twitterCard: z.any().optional(),
      schema: z.array(z.any()).optional(),
      verification: z.any().optional(),
      analytics_tracking: z.array(z.string()).optional(),
    })
    .optional(),
  sitemap: z
    .object({
      url: z.string().url().optional(),
      note: z.string().optional(),
    })
    .optional(),
  contactInfo: z
    .object({
      phone: z.string().optional(),
      email: z.string().email().optional(),
      contactUrl: z.string().url().optional(),
      bookingUrl: z.string().url().optional(),
      locations: z
        .array(
          z.object({
            type: z.string(),
            address: z.string(),
          })
        )
        .optional(),
      hours: z.array(z.string()).optional(),
    })
    .optional(),
  socialMedia: z
    .array(
      z.object({
        name: z.string(),
        url: z.string(),
      })
    )
    .optional(),
  navigation: z
    .array(
      z.object({
        text: z.string(),
        url: z.string().url(),
      })
    )
    .optional(),
  // 🆕 NEW: LLM-extracted competitive advantages
  competitiveAdvantages: z.array(z.string()).optional(),
  // 🆕 NEW: LLM-extracted competitors
  competitors: z
    .array(
      z.object({
        name: z.string(),
        url: z.string().url().optional(),
      })
    )
    .optional(),
});

export const CREATE_BUSINESS = z
  .object({
    businessName: z.string("Name is required").min(3),
    businessType: z.string("Business Type is required").min(3),
    businessDescription: z.string("Business description is required").min(3),
    websiteURL: z.url("Website URL is required"),
    userId: z.string("User Id is required"),
    // keywords data

    // Keywords: LLM-extracted during onboarding (no DataForSEO validation for speed)
    keywords: z
      .array(
        z.object({
          keyword: z.string("keyword is required"),
          keywordType: keywordType,
        })
      )
      .min(1, "At least one keyword is required"),

    // Advantage: LLM-extracted competitive advantages
    advantage: z.array(z.string("Competitor Advantage Required")),

    // Competitor: LLM-extracted competitors (optional - may be empty if not found on website)
    competitors: z.array(
      z.object({
        name: z.string("Competitor Name is required"),
        url: z.string("Competitor URL is required"),
      })
    ), // Empty array allowed if LLM doesn't find competitors

    // Ranking
    ranking: z.string("Current Ranking is required"),
    website: z.url("Ranking Website Url Is required"),

    // Geographic Information (optional - extracted during onboarding)
    businessAddress: z.string().optional(),
    businessCity: z.string().optional(),
    businessState: z.string().optional(),
    businessCountry: z.string().optional(),
    serviceArea: z
      .enum(["local", "regional", "national", "international"])
      .optional(),

    // Target Audience & Content Preferences (optional - extracted during onboarding)
    targetAudience: z.string().optional(),
    contentTone: z
      .enum(["professional", "casual", "technical", "friendly"])
      .optional(),
    publishingFrequency: z
      .enum(["daily", "weekly", "bi-weekly", "monthly"])
      .optional(),
    preferredContentTypes: z
      .array(
        z.enum([
          "guides",
          "reviews",
          "news",
          "tutorials",
          "case-studies",
          "how-to",
        ])
      )
      .optional(),
    // Add this near the end of CREATE_BUSINESS schema, before .strict()
    designInfo: z
      .object({
        colors: z
          .array(
            z.object({
              type: z.string(),
              hex: z.string(),
              source: z.string().optional(),
            })
          )
          .optional(),
        fonts: z
          .array(
            z.object({
              type: z.string(),
              family: z.string().optional(),
              weight: z.string().optional(),
            })
          )
          .optional(),
        logos: z
          .array(
            z.object({
              type: z.string(),
              url: z.string().url(),
            })
          )
          .optional(),
        favicon: z.string().url().optional(),
      })
      .optional(),
    // 🆕 NEW: Add rawWebsiteAnalysis to accept complete LLM output
    rawWebsiteAnalysis: WEBSITE_ANALYSIS.optional(),
  })
  .strict();

export const GET_BUSINESS_INFO = z
  .object({
    userId: z.string(),
  })
  .strict();

export const GET_SITEMAP_URL = z
  .object({
    userId: z.string(),
    websiteUrl: z.string(),
  })
  .strict();
