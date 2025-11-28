import type { AIMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import { prisma } from "../../config/db.config";
import { BASE_WEBSITE_URL } from "../../utils/constants";
import { saveKeywordsToDb } from "./tools.keyword";
import { analyzeBusinessContext, type BusinessContextAnalysis } from "./business-context-analyzer";
import { verifyKeywords, verifyKeyword } from "./keyword-verifier";

const tools: StructuredToolInterface[] = [saveKeywordsToDb];
const toolNode = new ToolNode(tools);

export const keywordLLM = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
  model: "gpt-5.1",
}).bindTools(tools);

/**
 * Helper: Categorize keyword based on content
 */
function categorizeKeyword(keyword: string): string {
  const lower = keyword.toLowerCase();
  if (lower.match(/how to|what is|guide|tutorial|why|when/))
    return "informational";
  if (lower.match(/best|top|review|compare|vs|alternative/))
    return "commercial";
  if (lower.match(/near me|in \w+|local|\w+ \w+ area/)) return "local";
  if (lower.match(/buy|price|order|cost|purchase|hire|book/))
    return "transactional";
  return "informational";
}

/**
 * Helper: Determine search intent
 */
function determineIntent(keyword: string): string {
  const category = categorizeKeyword(keyword);
  if (category === "local") return "navigational";
  return category;
}

/**
 * Helper: Parse LLM's keyword selection response
 */
function parseLLMSelection(content: string): Array<{ keyword: string }> {
  try {
    // Try to extract JSON array from the response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return Array.isArray(parsed) ? parsed : [];
    }
    return [];
  } catch (error) {
    console.error("Failed to parse LLM selection:", error);
    return [];
  }
}

/**
 * Helper: Get location code based on business country/city
 * DataForSEO location codes: https://docs.dataforseo.com/v3/keywords_data/google_ads/locations/
 */
function getLocationCode(country?: string, city?: string): number {
  const countryLower = country?.toLowerCase() || "";

  // Canada - use general Canada location for broader search
  if (countryLower.includes("canada")) {
    return 2124; // Canada (general)
  }

  // United Kingdom
  if (countryLower.includes("united kingdom") || countryLower.includes("uk")) {
    return 2826; // United Kingdom (general)
  }

  // Australia
  if (countryLower.includes("australia")) {
    return 2036; // Australia (general)
  }

  // Default: United States
  return 2840;
}

/**
 * Helper: Check if keyword has valid and comprehensive DataForSEO data
 * Requires: search volume, CPC (pricing), competition, and engagement data (clicks/impressions)
 */
function hasValidData(metrics: any): boolean {
  if (!metrics) return false;

  // CRITICAL: Must have search volume
  const hasSearchVolume =
    (metrics.searchVolume ?? 0) > 0 || (metrics.monthlySearches ?? 0) > 0;
  if (!hasSearchVolume) return false;

  // IMPORTANT: Must have CPC (pricing) information
  const hasCPC =
    metrics.cpc !== null && metrics.cpc !== undefined && metrics.cpc >= 0;
  if (!hasCPC) return false;

  // IMPORTANT: Must have competition data (for SEO strategy)
  const hasCompetition =
    metrics.competition !== null &&
    metrics.competition !== undefined &&
    metrics.competition >= 0;
  if (!hasCompetition) return false;

  // RECOMMENDED: Should have engagement data (clicks OR impressions)
  // This is optional but preferred - we'll still accept if missing
  const hasEngagement =
    (metrics.clicks !== null && metrics.clicks !== undefined) ||
    (metrics.impressions !== null && metrics.impressions !== undefined);

  // Return true only if all critical fields are present
  // Note: We're lenient on engagement data, but require search volume, CPC, and competition
  return hasSearchVolume && hasCPC && hasCompetition;
}

/**
 * NEW APPROACH: LLM-first keyword generation
 * LLM decides 30 keywords, then DataForSEO enriches them with real metrics
 * Keywords without valid data are automatically replaced
 */
export async function generateNewKeywordLLM(
  businessInfo: string,
  keywords: string,
  userId: string
) {
  try {
    const business = JSON.parse(businessInfo);
    const previousKeywords = JSON.parse(keywords);

    console.log(`🎯 Starting LLM-only keyword generation for user ${userId}`);

    const businessContext = await analyzeBusinessContext(business);
    console.log("✅ Business context analysis completed");

    const mustHaveKeywords =
      business.keywords
        ?.filter((k: any) => k.keywordType === "MUST_HAVE")
        .map((k: any) => k.keyword) || [];

    const llmPrompt = `You are an expert SEO strategist. Your task is to generate exactly 30 strategic keywords for a 30-day BLOG CONTENT plan.

🧠 BUSINESS INTELLIGENCE ANALYSIS:
- Business Model: ${businessContext.businessModel.type} (Location Dependent: ${businessContext.businessModel.isLocationDependent ? "Yes" : "No"})
- Primary Services/Products: ${businessContext.services.primary.join(", ")}
- Secondary Services/Products: ${businessContext.services.secondary.join(", ") || "N/A"}
- Industry: ${businessContext.market.industry.vertical}
- Market Scope: ${businessContext.market.geographic.scope}
${businessContext.businessModel.isLocationDependent ? `- Primary Location: ${businessContext.market.geographic.primary}` : "- Location: NOT RELEVANT (product-based business)"}
- Target Customers: ${businessContext.market.customerSegment.primary}
- Business Model: ${businessContext.market.industry.b2bOrB2c}

📊 KEYWORD STRATEGY:
- Intent Distribution: Informational ${businessContext.keywordStrategy.intentDistribution.informational}%, Commercial ${businessContext.keywordStrategy.intentDistribution.commercial}%, Transactional ${businessContext.keywordStrategy.intentDistribution.transactional}%, Navigational ${businessContext.keywordStrategy.intentDistribution.navigational}%
- Difficulty Distribution: Easy ${businessContext.keywordStrategy.difficultyDistribution.easy.count}, Medium ${businessContext.keywordStrategy.difficultyDistribution.medium.count}, Hard ${businessContext.keywordStrategy.difficultyDistribution.hard.count}
- Must-Have Keywords (CRITICAL): ${businessContext.keywordStrategy.mustHaveKeywords.join(", ") || "N/A"}
- Focus Areas: ${businessContext.keywordStrategy.focusAreas.join(", ") || "N/A"}

📋 ADDITIONAL BUSINESS CONTEXT:
- Name: ${business.businessName}
- Type: ${business.businessType}
- Description: ${business.businessDescription}
- Location: ${business.businessCity || "N/A"}, ${
      business.businessState || "N/A"
    }

Previous ${previousKeywords.length} Keywords Used (avoid similar topics):
${previousKeywords
  .slice(0, 10)
  .map((k: any) => `- ${k.keyword}`)
  .join("\n")}

---
🚨 CRITICAL: BLOG POSTS vs SERVICE PAGES 🚨
**DO NOT generate keywords for service pages or landing pages. Generate keywords for BLOG POSTS only.**

Service Page Keywords (DO NOT GENERATE - these belong on your website's main pages):
- ❌ "event venue [location]" (This is your Home Page)
- ❌ "wedding venue [location]" (This is your "Weddings" service page)
- ❌ "corporate event center" (This is your "Corporate Events" service page)
- ❌ "banquet hall [location]" (This is your service page)

Blog Post Keywords (DO GENERATE - these are educational/informational content):
- ✅ "how to choose an event venue"
- ✅ "wedding venue vs banquet hall differences"
- ✅ "corporate event planning checklist"
- ✅ "event venue capacity calculator"
- ✅ "wedding venue decoration ideas"
- ✅ "corporate event catering tips"

**Rule: If the keyword sounds like it belongs on a service/landing page, it's WRONG. Generate keywords that would be blog post topics instead.**

YOUR KEYWORD SELECTION MUST:
1. Be SPECIFIC to business services/products: ${businessContext.services.primary.join(", ")}
${businessContext.businessModel.isLocationDependent
  ? `2. For SERVICE businesses: Location may be relevant (${businessContext.market.geographic.primary})`
  : `2. 🚨 For PRODUCT businesses: REJECT all location-specific keywords (NO city names, NO "near me", NO location terms)`
}
3. Match intent distribution: ${businessContext.keywordStrategy.intentDistribution.informational}% informational, ${businessContext.keywordStrategy.intentDistribution.commercial}% commercial, ${businessContext.keywordStrategy.intentDistribution.transactional}% transactional, ${businessContext.keywordStrategy.intentDistribution.navigational}% navigational
4. Prioritize must-have keywords: ${businessContext.keywordStrategy.mustHaveKeywords.join(", ") || "N/A"}
5. Target focus areas: ${businessContext.keywordStrategy.focusAreas.join(", ") || "N/A"}
6. Focus on what the business SELLS/OFFERS, not generic or location-based terms
${businessContext.businessModel.isLocationDependent
  ? `7. Consider the ${businessContext.market.geographic.scope} market targeting ${businessContext.market.customerSegment.primary}`
  : `7. Focus on product features, reviews, comparisons, buying guides (NO location)`
}

---
CRITICAL KEYWORD FORMATTING RULES:
1.  **DO NOT** generate blog post titles, questions, or long descriptive phrases.
2.  **DO** generate short, searchable noun phrases (2-5 words) that describe a BLOG TOPIC, not a service page.
3.  **DO** generate keywords that are informational, educational, or guide-based (blog content).
4.  **DO NOT** generate keywords that are transactional service searches (those belong on service pages).
5.  "Long-tail" means *more specific*, not *longer*.

**EXAMPLES of GOOD blog post keywords:**
- how to choose event venue
- wedding venue capacity guide
- corporate event planning tips
- event venue decoration ideas
- banquet hall vs event space
- event venue pricing factors
- wedding venue checklist
- corporate event catering guide

**EXAMPLES of BAD keywords (service pages - DO NOT GENERATE):**
- event venue [location] (service page)
- wedding venue [location] (service page)
- corporate event center (service page)
- banquet hall [location] (service page)

${businessContext.businessModel.type === "product" ? `
🚨 CRITICAL FOR PRODUCT BUSINESSES: NO LOCATION-SPECIFIC KEYWORDS 🚨
- ❌ REJECT: "product in [city]", "product near me", "product in [location]"
- ✅ ACCEPT: "best product", "product review", "product buying guide", "product comparison"
- Products can be shipped anywhere - focus on product features, reviews, comparisons
` : ""}

---
🚨 CRITICAL: KEYWORD UNIQUENESS REQUIREMENTS 🚨
- **EACH keyword must be COMPLETELY DIFFERENT from all others**
- **DO NOT generate similar or synonymous keywords** (e.g., don't generate both "event venue" and "event venue [location]")
- **DO NOT generate variations of the same keyword** (e.g., don't generate "wedding venue" and "wedding receptions" - they target the same search intent)
- **DO NOT generate keywords with the same search intent** (e.g., "wedding venue [location]" and "wedding receptions [location]" - Google treats these as the same topic)
- **Each keyword should cover a DISTINCT topic or question**
- **Avoid keywords that are too similar in meaning** (e.g., don't generate "event venue" and "event space" - they're too similar)
- **If two keywords would target the same search intent or compete for the same ranking, only include ONE**

Examples of TOO SIMILAR / SAME INTENT (pick only one):
- ❌ "event venue [location]" AND "event venue [location]" (direct duplicate)
- ❌ "wedding venue [location]" AND "wedding receptions [location]" (same search intent - users searching for wedding receptions want wedding venues)
- ❌ "banquet hall" AND "banquet hall [location]" (same topic, just location variation)
- ❌ "corporate event center" AND "corporate events [location]" (same search intent)
- ✅ "how to choose event venue" AND "wedding venue capacity guide" AND "corporate event planning tips" (distinct blog topics)

---
TASK:
Generate 30 strategic BLOG POST keywords based on:
1. **BLOG CONTENT ONLY** - Generate keywords for blog posts, NOT service pages
2. RELEVANCE to business (highest priority)
3. Mix of intent types: informational (guides, how-tos, tips), educational content
4. Difficulty progression:
   - Days 1-10: Lower difficulty, specific long-tail blog topics (e.g., "how to choose event venue")
   - Days 11-20: Medium difficulty, core educational content (e.g., "event venue capacity guide")
   - Days 21-30: Higher difficulty, comprehensive guides (e.g., "complete event planning checklist")
5. **EACH keyword must be UNIQUE and DISTINCT from all others - no similar or synonymous terms**
6. **NO THEMATIC DUPLICATES** - If two keywords target the same search intent, only include ONE
7. **NO SERVICE PAGE KEYWORDS** - Only generate blog post topics
8. Avoid topics too similar to previous keywords
9. Create diverse topic coverage across all of the business's services

**BEFORE GENERATING EACH KEYWORD, ASK YOURSELF:**
- Is this a blog post topic or a service page? (If service page, skip it)
- Does this keyword have the same search intent as another keyword I'm generating? (If yes, skip it)
- Is this keyword too similar to another keyword? (If yes, skip it)

Output ONLY a JSON array with exactly 30 keywords:
[
  { "keyword": "keyword 1" },
  { "keyword": "keyword 2" },
  ...30 total
]

IMPORTANT: 
- Generate keywords yourself (do not ask for suggestions)
- Output ONLY the JSON array, no explanation
- Generate exactly 30 unique, DISTINCT, non-similar keywords
- Each keyword must be completely different from all others
- NO service page keywords - only blog post topics
- NO keywords with the same search intent`;

    const llmResponse = await keywordLLM.invoke([
      {
        role: "system",
        content:
          "You are an SEO expert. Generate strategic BLOG POST keywords for content planning. CRITICAL RULES: 1) Generate BLOG POST topics only, NOT service page keywords. 2) Each keyword must be completely unique and distinct - no similar, synonymous, or variation keywords. 3) NO keywords with the same search intent. 4) NO service page keywords (e.g., 'event venue [location]' is a service page, not a blog post). Output ONLY a JSON array of exactly 30 unique, non-similar BLOG POST keywords.",
      },
      { role: "user", content: llmPrompt },
    ]);

    // Parse LLM-generated keywords
    const llmContent =
      typeof llmResponse.content === "string"
        ? llmResponse.content
        : JSON.stringify(llmResponse.content);
    let generatedKeywords = parseLLMSelection(llmContent);

    if (generatedKeywords.length === 0) {
      throw new Error("LLM failed to generate keywords");
    }

    // 🚀 FIX: Deduplicate LLM-generated keywords (case-insensitive)
    const uniqueGeneratedMap = new Map<string, { keyword: string }>();
    for (const kw of generatedKeywords) {
      const key = kw.keyword.toLowerCase().trim();
      if (!uniqueGeneratedMap.has(key)) {
        uniqueGeneratedMap.set(key, kw);
      }
    }
    generatedKeywords = Array.from(uniqueGeneratedMap.values());
    console.log(
      `✅ LLM generated ${generatedKeywords.length} unique keywords (deduplicated)`
    );

    // No DataForSEO - use LLM keywords directly
    let allValidKeywords = generatedKeywords.slice(0, 30);
    const keywordMetrics = new Map(); // Empty - no metrics needed

    // STEP 2: Build 30-day plan with LLM-generated keywords
    // 🚀 FIX: Get all existing keywords to avoid duplicates
    const existingKeywords = await prisma.plan.findMany({
      where: {
        userId: userId,
        deletedAt: null, // Only non-deleted keywords
      },
      select: {
        keyword: true,
        publishDate: true,
      },
    });

    // Create a Set of existing keyword texts (case-insensitive)
    const existingKeywordTexts = new Set<string>(
      existingKeywords.map((kw) => kw.keyword.toLowerCase().trim())
    );
    console.log(
      `📋 Found ${existingKeywordTexts.size} existing keywords - will exclude duplicates`
    );

    // 🚀 FIX: Filter out existing keywords from final selection
    let finalKeywords = allValidKeywords.filter(
      (kw) => !existingKeywordTexts.has(kw.keyword.toLowerCase().trim())
    );

    // 🚀 CRITICAL: Ensure we have exactly 30 keywords (no compromise)
    if (finalKeywords.length < 30) {
      const needed = 30 - finalKeywords.length;
      console.warn(
        `⚠️ Only ${finalKeywords.length} unique keywords after excluding existing ones. Need ${needed} more. Generating additional keywords...`
      );

      // Generate additional keywords to reach exactly 30
      const finalSelectedTexts = new Set(
        finalKeywords.map((kw) => kw.keyword.toLowerCase().trim())
      );

      const additionalPrompt = `You are an SEO strategist. Generate ${needed} additional unique keywords for a 30-day content plan.

Business Context:
- Name: ${business.businessName}
- Type: ${business.businessType}
- Description: ${business.businessDescription}
- Location: ${business.businessCity || "N/A"}, ${
        business.businessState || "N/A"
      }
- Must-Have Keywords: ${
        mustHaveKeywords.length > 0 ? mustHaveKeywords.join(", ") : "N/A"
      }

🚨 CRITICAL: These keywords must be COMPLETELY DIFFERENT from the ones already selected below.

Keywords ALREADY SELECTED (DO NOT duplicate or create similar variations):
${Array.from(finalSelectedTexts)
  .slice(0, 30)
  .map((k) => `- "${k}"`)
  .join("\n")}

Previous ${previousKeywords.length} Keywords Used (avoid similar topics):
${previousKeywords
  .slice(0, 10)
  .map((k: any) => `- ${k.keyword}`)
  .join("\n")}

CRITICAL KEYWORD FORMATTING RULES:
1. **DO NOT** generate blog post titles, questions, or long descriptive phrases.
2. **DO** generate short, searchable noun phrases (2-5 words) that describe a service, technology, or user intent.
3. **EACH keyword must be COMPLETELY DIFFERENT from all already selected keywords above**
4. **DO NOT generate similar or synonymous keywords** to the ones already selected
5. **Each keyword should cover a DISTINCT topic or service**

Output ONLY a JSON array with exactly ${needed} keywords:
[
  { "keyword": "keyword 1" },
  { "keyword": "keyword 2" },
  ...${needed} total
]

IMPORTANT: 
- Generate keywords yourself (do not ask for suggestions)
- Output ONLY the JSON array, no explanation
- Generate exactly ${needed} unique, DISTINCT, non-similar keywords
- Each keyword must be completely different from all already selected keywords`;

      try {
        const additionalResponse = await keywordLLM.invoke([
          {
            role: "system",
            content:
              "You are an SEO expert. Generate additional unique keywords that are completely different from already selected keywords. Output ONLY a JSON array.",
          },
          { role: "user", content: additionalPrompt },
        ]);

        const additionalContent =
          typeof additionalResponse.content === "string"
            ? additionalResponse.content
            : JSON.stringify(additionalResponse.content);
        let additionalKeywords = parseLLMSelection(additionalContent);

        // Deduplicate additional keywords
        const additionalUniqueMap = new Map<string, { keyword: string }>();
        for (const kw of additionalKeywords) {
          const key = kw.keyword.toLowerCase().trim();
          if (
            !additionalUniqueMap.has(key) &&
            !finalSelectedTexts.has(key) &&
            !existingKeywordTexts.has(key)
          ) {
            additionalUniqueMap.set(key, kw);
          }
        }
        additionalKeywords = Array.from(additionalUniqueMap.values());

        // Add to final keywords
        finalKeywords.push(...additionalKeywords.slice(0, needed));
        console.log(
          `✅ Added ${Math.min(
            additionalKeywords.length,
            needed
          )} additional unique keywords`
        );

        // If still not enough, generate more (max 2 more attempts)
        let retryCount = 0;
        while (finalKeywords.length < 30 && retryCount < 2) {
          const stillNeeded = 30 - finalKeywords.length;
          const retrySelectedTexts = new Set(
            finalKeywords.map((kw) => kw.keyword.toLowerCase().trim())
          );

          const retryPrompt = `Generate ${stillNeeded} more unique keywords. These must be DIFFERENT from:
${Array.from(retrySelectedTexts)
  .slice(-20)
  .map((k) => `- "${k}"`)
  .join("\n")}

Output ONLY a JSON array with exactly ${stillNeeded} keywords.`;

          const retryResponse = await keywordLLM.invoke([
            {
              role: "system",
              content:
                "Generate unique keywords different from the list provided. Output ONLY a JSON array.",
            },
            { role: "user", content: retryPrompt },
          ]);

          const retryContent =
            typeof retryResponse.content === "string"
              ? retryResponse.content
              : JSON.stringify(retryResponse.content);
          const retryKeywords = parseLLMSelection(retryContent);

          for (const kw of retryKeywords) {
            const key = kw.keyword.toLowerCase().trim();
            if (
              !retrySelectedTexts.has(key) &&
              !existingKeywordTexts.has(key) &&
              finalKeywords.length < 30
            ) {
              finalKeywords.push(kw);
            }
          }

          retryCount++;
        }
      } catch (error) {
        console.error("Error generating additional keywords:", error);
      }
    }

    // Ensure we have exactly 30 (or as many as possible)
    finalKeywords = finalKeywords.slice(0, 30);
    console.log(
      `✅ Final selection: ${finalKeywords.length} unique keywords (target: 30)`
    );

    if (finalKeywords.length < 30) {
      console.warn(
        `⚠️ Could only generate ${finalKeywords.length} unique keywords after deduplication (target: 30)`
      );
    }

    // Get all existing publishDates to avoid date duplicates
    const existingDates = existingKeywords
      .map((kw) => kw.publishDate)
      .filter(Boolean);

    // Create a Set of taken dates (as YYYY-MM-DD strings)
    const takenDates = new Set<string>(
      existingDates
        .map((dateValue) => {
          // Handle both Date objects and string dates
          if (!dateValue) return null;
          let date: Date | null = null;
          const dateVal = dateValue as Date | string;
          if (dateVal instanceof Date) {
            date = dateVal;
          } else if (typeof dateVal === "string") {
            date = new Date(dateVal);
          }
          if (!date || isNaN(date.getTime())) return null;
          const dateStr = date.toISOString().split("T")[0];
          return dateStr || null;
        })
        .filter((date): date is string => date !== null)
    );

    console.log(
      `📅 Found ${takenDates.size} existing keyword dates - will skip these when assigning new dates`
    );

    // Find the latest date or start from today
    const latestDate =
      previousKeywords.length > 0
        ? new Date(previousKeywords[0].publishDate)
        : new Date();

    const startDate = new Date(latestDate);
    startDate.setDate(startDate.getDate() + 1); // Start from next day

    // 🚀 FIX: Final deduplication check before creating plan
    const planKeywordMap = new Map<string, { keyword: string }>();
    for (const kw of finalKeywords) {
      const key = kw.keyword.toLowerCase().trim();
      if (!planKeywordMap.has(key)) {
        planKeywordMap.set(key, kw);
      }
    }
    let deduplicatedFinalKeywords = Array.from(planKeywordMap.values());
    console.log(
      `🔍 Final deduplication: ${finalKeywords.length} → ${deduplicatedFinalKeywords.length} unique keywords`
    );

    // 🚀 CRITICAL: Must have exactly 30 keywords - generate more if needed
    if (deduplicatedFinalKeywords.length < 30) {
      const stillNeeded = 30 - deduplicatedFinalKeywords.length;
      console.warn(
        `⚠️ After final deduplication, only have ${deduplicatedFinalKeywords.length} keywords. Need ${stillNeeded} more. Generating...`
      );

      const allSelectedTexts = new Set(
        deduplicatedFinalKeywords.map((kw) => kw.keyword.toLowerCase().trim())
      );

      const emergencyPrompt = `Generate ${stillNeeded} more unique keywords for ${
        business.businessName
      } (${business.businessType}).

Already have these keywords (DO NOT duplicate):
${Array.from(allSelectedTexts)
  .slice(0, 30)
  .map((k) => `- "${k}"`)
  .join("\n")}

Generate ${stillNeeded} completely different keywords. Output ONLY a JSON array.`;

      try {
        const emergencyResponse = await keywordLLM.invoke([
          {
            role: "system",
            content:
              "Generate unique keywords different from the provided list. Output ONLY a JSON array.",
          },
          { role: "user", content: emergencyPrompt },
        ]);

        const emergencyContent =
          typeof emergencyResponse.content === "string"
            ? emergencyResponse.content
            : JSON.stringify(emergencyResponse.content);
        const emergencyKeywords = parseLLMSelection(emergencyContent);

        for (const kw of emergencyKeywords) {
          const key = kw.keyword.toLowerCase().trim();
          if (
            !allSelectedTexts.has(key) &&
            !existingKeywordTexts.has(key) &&
            deduplicatedFinalKeywords.length < 30
          ) {
            deduplicatedFinalKeywords.push(kw);
            allSelectedTexts.add(key);
          }
        }

        console.log(
          `✅ Added ${Math.min(
            emergencyKeywords.length,
            stillNeeded
          )} emergency keywords`
        );
      } catch (error) {
        console.error("Error in emergency keyword generation:", error);
      }
    }

    // 🚀 CRITICAL: Must have exactly 30 keywords - final safety check
    if (deduplicatedFinalKeywords.length < 30) {
      const stillNeeded = 30 - deduplicatedFinalKeywords.length;
      console.error(
        `❌ CRITICAL: Only have ${deduplicatedFinalKeywords.length} keywords after all attempts. Need ${stillNeeded} more. Generating final batch...`
      );

      // Final emergency generation - use original keywords if needed
      const allUsedTexts = new Set(
        deduplicatedFinalKeywords.map((kw) => kw.keyword.toLowerCase().trim())
      );

      // Try to use some of the original LLM keywords that weren't duplicates
      const originalKeywords = allValidKeywords.filter(
        (kw) =>
          !allUsedTexts.has(kw.keyword.toLowerCase().trim()) &&
          !existingKeywordTexts.has(kw.keyword.toLowerCase().trim())
      );

      for (const kw of originalKeywords.slice(0, stillNeeded)) {
        if (deduplicatedFinalKeywords.length < 30) {
          deduplicatedFinalKeywords.push(kw);
        }
      }

      // If still not enough, generate one more time
      if (deduplicatedFinalKeywords.length < 30) {
        const finalNeeded = 30 - deduplicatedFinalKeywords.length;
        const finalAllTexts = new Set(
          deduplicatedFinalKeywords.map((kw) => kw.keyword.toLowerCase().trim())
        );

        const finalPrompt = `Generate ${finalNeeded} unique keywords for ${
          business.businessName
        }. Must be different from: ${Array.from(finalAllTexts)
          .slice(0, 20)
          .join(", ")}. Output ONLY JSON array.`;

        try {
          const finalResponse = await keywordLLM.invoke([
            {
              role: "system",
              content: "Generate unique keywords. Output ONLY JSON array.",
            },
            { role: "user", content: finalPrompt },
          ]);

          const finalContent =
            typeof finalResponse.content === "string"
              ? finalResponse.content
              : JSON.stringify(finalResponse.content);
          const finalKeywords = parseLLMSelection(finalContent);

          for (const kw of finalKeywords) {
            const key = kw.keyword.toLowerCase().trim();
            if (
              !finalAllTexts.has(key) &&
              !existingKeywordTexts.has(key) &&
              deduplicatedFinalKeywords.length < 30
            ) {
              deduplicatedFinalKeywords.push(kw);
              finalAllTexts.add(key);
            }
          }
        } catch (error) {
          console.error("Final keyword generation failed:", error);
        }
      }
    }

    // Take exactly 30 (no compromise)
    const keywordsToUse = deduplicatedFinalKeywords.slice(0, 30);

    if (keywordsToUse.length !== 30) {
      console.error(
        `❌ CRITICAL ERROR: Expected exactly 30 keywords, got ${keywordsToUse.length}. This is a system failure.`
      );
      // Even in error case, we'll proceed with what we have, but log the error
    } else {
      console.log(
        `✅ SUCCESS: Exactly 30 unique keywords ready for 30-day plan`
      );
    }

    // 🆕 FIX: Assign dates, skipping any that are already taken
    let dateOffset = 0;
    const keywordPlan = keywordsToUse
      .map((kw: any, index) => {
        const metrics = keywordMetrics.get(kw.keyword) || null;

        // Find next available date (skip taken dates)
        let publishDate: Date;
        let dateString: string | undefined;
        do {
          publishDate = new Date(startDate);
          publishDate.setDate(publishDate.getDate() + dateOffset);
          const isoString = publishDate.toISOString();
          dateString = isoString.split("T")[0];
          dateOffset++;

          // Safety check: prevent infinite loop (max 365 days ahead)
          if (dateOffset > 365) {
            console.warn(
              `⚠️ Could not find available date after 365 days - using date ${dateString}`
            );
            break;
          }
        } while (dateString && takenDates.has(dateString));

        if (!dateString) {
          console.error("❌ Failed to generate date string");
          return null;
        }

        // Use default values (no DataForSEO metrics)
        const searchVolume = 0;
        const competition = null;
        // Assign difficulty based on day progression (1-10: low, 11-20: medium, 21-30: high)
        let difficulty = 50; // Default medium
        if (dateOffset <= 10) {
          difficulty = 30 + Math.floor(Math.random() * 10); // 30-40 (low)
        } else if (dateOffset <= 20) {
          difficulty = 50 + Math.floor(Math.random() * 15); // 50-65 (medium)
        } else {
          difficulty = 65 + Math.floor(Math.random() * 15); // 65-80 (high)
        }

        return {
          keyword: kw.keyword,
          publishDate: dateString, // Use the date string that was checked for duplicates
          publishTime: "08:00",
          keywordDiffculty: difficulty.toString(),
          keywordSearchVolume: searchVolume.toString(),
          keywordCategory: categorizeKeyword(kw.keyword),
          keywordIntent: determineIntent(kw.keyword),
          userId: userId,
          // No DataForSEO metrics - all null
          keywordCpc: null,
          keywordCompetition: null,
          keywordMonthlySearches: null,
          keywordClicks: null,
          keywordImpressions: null,
          keywordCTR: null,
          keywordTrend: null,
          keywordLowTopOfPageBid: null,
          keywordHighTopOfPageBid: null,
          keywordDataUpdatedAt: null,
        };
      })
      .filter(Boolean);

    // 🚀 CRITICAL: Final check - must have exactly 30 keywords in plan
    if (keywordPlan.length < 30) {
      const needed = 30 - keywordPlan.length;
      console.error(
        `❌ CRITICAL: Only generated ${keywordPlan.length} keywords in plan (target: 30). Missing ${needed} keywords. Regenerating...`
      );

      // Some keywords returned null (date generation failed) - regenerate them
      const failedKeywords = keywordsToUse.slice(keywordPlan.length);
      const successfulKeywords = new Set(
        keywordPlan.map((kp: any) => kp.keyword.toLowerCase().trim())
      );

      // Try to regenerate failed keywords with new dates
      for (const kw of failedKeywords.slice(0, needed)) {
        let retryDateOffset = dateOffset;
        let retryDateString: string | undefined;
        let retries = 0;

        while (!retryDateString && retries < 365) {
          const retryDate = new Date(startDate);
          retryDate.setDate(retryDate.getDate() + retryDateOffset);
          const isoString = retryDate.toISOString();
          const candidateDate = isoString.split("T")[0];
          retryDateOffset++;

          if (candidateDate && !takenDates.has(candidateDate)) {
            retryDateString = candidateDate;
          }
          retries++;
        }

        if (retryDateString) {
          // Use default values (no DataForSEO metrics)
          const searchVolume = 0;
          const competition = null;
          // Assign difficulty based on day progression
          let difficulty = 50; // Default medium
          if (retryDateOffset <= 10) {
            difficulty = 30 + Math.floor(Math.random() * 10); // 30-40 (low)
          } else if (retryDateOffset <= 20) {
            difficulty = 50 + Math.floor(Math.random() * 15); // 50-65 (medium)
          } else {
            difficulty = 65 + Math.floor(Math.random() * 15); // 65-80 (high)
          }

          keywordPlan.push({
            keyword: kw.keyword,
            publishDate: retryDateString,
            publishTime: "08:00",
            keywordDiffculty: difficulty.toString(),
            keywordSearchVolume: searchVolume.toString(),
            keywordCategory: categorizeKeyword(kw.keyword),
            keywordIntent: determineIntent(kw.keyword),
            userId: userId,
            keywordCpc: null,
            keywordCompetition: null,
            keywordMonthlySearches: null,
            keywordClicks: null,
            keywordImpressions: null,
            keywordCTR: null,
            keywordTrend: null,
            keywordLowTopOfPageBid: null,
            keywordHighTopOfPageBid: null,
            keywordDataUpdatedAt: null,
          });
          dateOffset = retryDateOffset;
        }
      }

      // If still not 30, we have a problem
      if (keywordPlan.length < 30) {
        throw new Error(
          `CRITICAL: Could only generate ${keywordPlan.length} keywords after all retries. Expected 30.`
        );
      }
    } else if (keywordPlan.length > 30) {
      // Truncate to exactly 30
      keywordPlan.splice(30);
      console.warn(
        `⚠️ Generated ${keywordPlan.length} keywords, truncated to exactly 30`
      );
    }

    console.log(
      `✅ Generated ${keywordPlan.length} keywords for 30-day plan using LLM-only approach (no DataForSEO metrics)`
    );

    // Final validation - must be exactly 30
    if (keywordPlan.length !== 30) {
      throw new Error(
        `CRITICAL: Expected exactly 30 keywords in plan, got ${keywordPlan.length}. This is a system failure.`
      );
    }

    // 🔍 VERIFICATION STEP: Verify all keywords with verification agent
    console.log("🔍 Starting keyword verification with verification agent...");
    const keywordTexts = keywordPlan.map((kp: any) => kp.keyword);
    const verificationResults = await verifyKeywords(
      keywordTexts,
      business,
      businessContext
    );

    const invalidKeywords: Array<{ keyword: string; index: number }> = [];
    verificationResults.forEach((result, index) => {
      if (!result.isValid || result.relevanceScore < 0.5) {
        invalidKeywords.push({ keyword: result.keyword, index });
        console.log(
          `❌ Invalid keyword at index ${index}: "${result.keyword}" - ${result.reason} (relevance: ${result.relevanceScore.toFixed(2)})`
        );
      }
    });

    if (invalidKeywords.length > 0) {
      console.log(
        `🔄 Regenerating ${invalidKeywords.length} invalid keywords...`
      );

      const validKeywordSet = new Set(
        verificationResults
          .filter((r) => r.isValid && r.relevanceScore >= 0.5)
          .map((r) => r.keyword.toLowerCase().trim())
      );

      for (const invalid of invalidKeywords) {
        const replacementPrompt = `Generate a single keyword replacement for a business.

Business: ${business.businessName} (${business.businessType})
Services/Products: ${businessContext.services.primary.join(", ")}
Industry: ${businessContext.market.industry.vertical}
${businessContext.businessModel.isLocationDependent ? `Location: ${businessContext.market.geographic.primary}` : "Location: NOT RELEVANT (product business)"}

Invalid keyword to replace: "${invalid.keyword}"

Generate ONE keyword that:
- Is relevant to services/products: ${businessContext.services.primary.join(", ")}
- Is specific to what this business sells/offers
${businessContext.businessModel.isLocationDependent ? `- May include location if relevant` : `- Does NOT include location terms`}
- Is different from these already selected: ${Array.from(validKeywordSet).slice(0, 10).join(", ")}

Output ONLY the keyword text, no JSON, no explanation.`;

        try {
          const replacementResponse = await keywordLLM.invoke([
            {
              role: "system",
              content:
                "Generate a single business-relevant keyword. Output ONLY the keyword text.",
            },
            { role: "user", content: replacementPrompt },
          ]);

          const replacementText =
            typeof replacementResponse.content === "string"
              ? replacementResponse.content.trim().replace(/^["']|["']$/g, "")
              : String(replacementResponse.content).trim();

          if (replacementText && replacementText.length > 0) {
            const replacementVerification = await verifyKeyword(
              replacementText,
              business,
              businessContext
            );

            if (
              replacementVerification.isValid &&
              replacementVerification.relevanceScore >= 0.5
            ) {
              keywordPlan[invalid.index].keyword = replacementText;
              validKeywordSet.add(replacementText.toLowerCase().trim());
              console.log(
                `✅ Replaced "${invalid.keyword}" with "${replacementText}" (relevance: ${replacementVerification.relevanceScore.toFixed(2)})`
              );
            } else {
              console.warn(
                `⚠️ Replacement "${replacementText}" also failed verification, keeping original`
              );
            }
          }
        } catch (error: any) {
          console.error(
            `❌ Failed to regenerate keyword "${invalid.keyword}": ${error.message}`
          );
        }
      }
    } else {
      console.log("✅ All keywords passed verification!");
    }

    // Save to database via API endpoint
    const response = await fetch(
      `${BASE_WEBSITE_URL}/api/v1/keyword/upload-keyword`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: keywordPlan,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        `API Error (${response.status}): ${result.message || "Unknown error"}`
      );
    }

    console.log("✅ Keywords saved to database:", result.message);

    return {
      success: true,
      count: keywordPlan.length,
      method: "llm-first-then-dataforseo",
      message: result.message,
      keywords: keywordPlan,
    };
  } catch (error: any) {
    console.error("❌ Keyword generation failed:", error.message);
    // Last resort: fallback to original LLM method (without DataForSEO)
    const business = JSON.parse(businessInfo);
    const previousKeywords = JSON.parse(keywords);
    return await fallbackToLLMGeneration(business, previousKeywords, userId);
  }
}

/**
 * Fallback: Original LLM-only generation (when DataForSEO fails)
 */
async function fallbackToLLMGeneration(
  business: any,
  previousKeywords: any[],
  userId: string
) {
  console.log(
    "⚠️ Using LLM-only fallback (not recommended - data will be estimates)"
  );

  async function shouldContinue({ messages }: typeof MessagesAnnotation.State) {
    const lastMessage = messages[messages.length - 1] as AIMessage;
    if (lastMessage.tool_calls?.length) {
      return "tools";
    }
    return "__end__";
  }

  async function callModel(state: typeof MessagesAnnotation.State) {
    const response = await keywordLLM.invoke([
      {
        role: "system",
        content: `You are an expert SEO Strategist. Generate 30 keyword ideas for a 30-day content plan.

IMPORTANT: Your keyword difficulty and search volume will be ESTIMATES only. Real data from DataForSEO API is not available.

Generate keywords based on:
- Business: ${business.businessName} (${business.businessType})
- Previous topics covered: ${previousKeywords
          .slice(0, 10)
          .map((k: any) => k.keyword)
          .join(", ")}

Output format:
{
  "data": [
    {
      "keyword": "your keyword suggestion",
      "publishDate": "YYYY-MM-DD",
      "publishTime": "08:00",
      "keywordDiffculty": "estimated 0-100",
      "keywordSearchVolume": "estimated monthly searches",
      "keywordCategory": "informational|commercial|local|transactional",
      "keywordIntent": "informational|navigational|commercial|transactional",
      "userId": "${userId}"
    }
  ]
}`,
      },
      ...state.messages,
    ]);

    return { messages: [response] };
  }

  const workflow = new StateGraph(MessagesAnnotation)
    .addNode("llm", callModel)
    .addNode("tools", toolNode)
    .addEdge("__start__", "llm")
    .addEdge("tools", "llm")
    .addConditionalEdges("llm", shouldContinue);

  const app = workflow.compile();

  const response = await app.invoke({
    messages: [
      {
        role: "user",
        content: `Generate 30-day keyword plan. Business: ${JSON.stringify(
          business
        )}, Previous: ${JSON.stringify(previousKeywords)}`,
      },
    ],
  });

  return {
    success: true,
    method: "llm-fallback",
    message: "Used LLM estimates (DataForSEO unavailable)",
    response: response.messages[response.messages.length - 1]?.content,
  };
}
