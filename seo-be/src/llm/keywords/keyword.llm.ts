import type { AIMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import { prisma } from "../../config/db.config";
import { BASE_WEBSITE_URL } from "../../utils/constants";
import {
  getKeywordSuggestionsWithMetrics,
  getKeywordsForDomainFromDataForSEO,
  getRelatedKeywordsWithDifficulty,
} from "../../utils/dataforseo.utils";
import {
  analyzeBusinessContext,
  type BusinessContextAnalysis,
} from "./business-context-analyzer";
import { verifyKeyword, verifyKeywords } from "./keyword-verifier";
import { saveKeywordsToDb } from "./tools.keyword";

const tools: StructuredToolInterface[] = [saveKeywordsToDb];
const toolNode = new ToolNode(tools);

export const keywordLLM = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
  model: "gpt-5.1",
}).bindTools(tools);

/**
 * Helper: Calculate trend growth from trend data
 */
function calculateTrendGrowth(
  trend: Array<{ year: number; month: number; searchVolume: number }>
): number {
  if (!trend || trend.length < 2) return 1.0;

  const sorted = [...trend].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });

  const first = sorted[0]?.searchVolume || 0;
  const last = sorted[sorted.length - 1]?.searchVolume || 0;

  if (first === 0) return 1.0;
  return last / first;
}

/**
 * Helper: Calculate enhanced relevance score for keyword
 */
function calculateRelevanceScore(
  keyword: string,
  business: any,
  coreServices?: any
): number {
  const keywordLower = keyword.toLowerCase();
  const keywordWords = keywordLower.split(/\s+/).filter((w) => w.length > 2);

  const businessTerms: string[] = [];

  if (business.businessName) {
    const nameWords = business.businessName.toLowerCase().split(/\s+/);
    businessTerms.push(...nameWords);
    businessTerms.push(business.businessName.toLowerCase());
  }

  if (business.businessType) {
    businessTerms.push(business.businessType.toLowerCase());
    const typeWords = business.businessType.toLowerCase().split(/\s+/);
    businessTerms.push(...typeWords.filter((w: string) => w.length > 3));
  }

  if (business.businessDescription) {
    const descWords = business.businessDescription
      .toLowerCase()
      .split(/\s+/)
      .filter(
        (w: string) =>
          w.length > 4 &&
          ![
            "the",
            "and",
            "with",
            "that",
            "this",
            "from",
            "your",
            "their",
            "for",
            "are",
            "has",
            "have",
          ].includes(w)
      );
    businessTerms.push(...descWords.slice(0, 20));
  }

  if (coreServices?.topLevel && Array.isArray(coreServices.topLevel)) {
    coreServices.topLevel.forEach((service: string) => {
      const serviceLower = service.toLowerCase();
      businessTerms.push(serviceLower);
      serviceLower.split(/\s+/).forEach((word: string) => {
        if (word.length > 3) businessTerms.push(word);
      });
    });
  }

  if (coreServices?.subOfferings && Array.isArray(coreServices.subOfferings)) {
    coreServices.subOfferings.forEach((offering: string) => {
      const offeringLower = offering.toLowerCase();
      businessTerms.push(offeringLower);
      offeringLower.split(/\s+/).forEach((word: string) => {
        if (word.length > 3) businessTerms.push(word);
      });
    });
  }

  if (business.keywords && Array.isArray(business.keywords)) {
    business.keywords.forEach((kw: any) => {
      if (kw.keyword) {
        businessTerms.push(kw.keyword.toLowerCase());
        kw.keyword
          .toLowerCase()
          .split(/\s+/)
          .forEach((word: string) => {
            if (word.length > 3) businessTerms.push(word);
          });
      }
    });
  }

  const uniqueTerms = Array.from(new Set(businessTerms));

  let relevanceScore = 0;

  for (const term of uniqueTerms) {
    if (term.length > 4 && keywordLower.includes(term)) {
      relevanceScore += 3.0;
    }
  }

  for (const keywordWord of keywordWords) {
    if (uniqueTerms.includes(keywordWord)) {
      relevanceScore += 1.5;
    }
  }

  for (const keywordWord of keywordWords) {
    for (const term of uniqueTerms) {
      if (
        term.length > 4 &&
        (keywordWord.includes(term) || term.includes(keywordWord))
      ) {
        relevanceScore += 0.5;
      }
    }
  }

  const normalizedScore = Math.min(
    2.5,
    1.0 + relevanceScore / Math.max(1, keywordWords.length * 2)
  );

  return normalizedScore;
}

/**
 * Helper: Calculate composite keyword score for ranking
 */
function calculateKeywordScore(
  keyword: any,
  business: any,
  trendGrowth: number = 1.0,
  coreServices?: any
): number {
  const searchVolume = keyword.searchVolume || 0;
  const difficulty = keyword.difficulty || 50;
  const cpc = keyword.cpc || 0;

  const relevanceScore = calculateRelevanceScore(
    keyword.keyword,
    business,
    coreServices
  );

  const wordCount = keyword.keyword.split(" ").length;
  const lengthScore = wordCount >= 2 && wordCount <= 5 ? 1.2 : 0.8;

  const trendMultiplier =
    trendGrowth > 1.0 ? 1.3 : trendGrowth < 0.8 ? 0.7 : 1.0;

  const baseScore =
    (searchVolume *
      trendMultiplier *
      Math.pow(relevanceScore, 1.3) *
      lengthScore) /
    Math.pow(difficulty, 1.5);
  const cpcBonus = cpc > 0 ? Math.log(cpc + 1) * 0.1 : 0;

  return baseScore + cpcBonus;
}

/**
 * Helper: Calculate relevance to business context
 */
function calculateRelevanceToBusiness(
  keyword: any,
  businessContext: BusinessContextAnalysis
): number {
  const keywordLower = keyword.keyword.toLowerCase();
  let relevanceScore = 0;

  for (const service of businessContext.services.primary) {
    if (keywordLower.includes(service.toLowerCase())) {
      relevanceScore += 0.3;
    }
  }

  if (
    keywordLower.includes(
      businessContext.market.industry.vertical.toLowerCase()
    )
  ) {
    relevanceScore += 0.2;
  }

  if (
    businessContext.market.geographic.scope === "local" ||
    businessContext.market.geographic.scope === "regional"
  ) {
    if (
      keywordLower.includes(
        businessContext.market.geographic.primary.toLowerCase()
      )
    ) {
      relevanceScore += 0.2;
    }
  }

  if (
    keywordLower.includes(
      businessContext.market.customerSegment.primary.toLowerCase()
    )
  ) {
    relevanceScore += 0.1;
  }

  for (const mustHave of businessContext.keywordStrategy.mustHaveKeywords) {
    if (keywordLower.includes(mustHave.toLowerCase())) {
      relevanceScore += 0.2;
    }
  }

  return Math.min(1.0, relevanceScore);
}

/**
 * Helper: Check if keyword matches intent strategy
 */
function matchesIntentStrategy(
  keyword: any,
  strategy: BusinessContextAnalysis["keywordStrategy"]
): number {
  const keywordLower = keyword.keyword.toLowerCase();
  let intent = "informational";

  if (keywordLower.match(/best|top|review|compare|vs|alternative|rating/)) {
    intent = "commercial";
  } else if (
    keywordLower.match(/buy|price|order|cost|purchase|hire|book|quote/)
  ) {
    intent = "transactional";
  } else if (keywordLower.match(/near me|in \w+|local|\w+ \w+ area/)) {
    intent = "navigational";
  }

  const targetDistribution = strategy.intentDistribution;
  const targetPercent =
    intent === "informational"
      ? targetDistribution.informational
      : intent === "commercial"
      ? targetDistribution.commercial
      : intent === "transactional"
      ? targetDistribution.transactional
      : targetDistribution.navigational;

  return targetPercent / 100;
}

/**
 * Helper: Check if keyword matches market context
 */
function matchesMarketContext(
  keyword: any,
  market: BusinessContextAnalysis["market"]
): number {
  const keywordLower = keyword.keyword.toLowerCase();
  let matchScore = 0;

  if (
    market.geographic.scope === "local" ||
    market.geographic.scope === "regional"
  ) {
    if (keywordLower.includes(market.geographic.primary.toLowerCase())) {
      matchScore += 0.5;
    }
  }

  if (keywordLower.includes(market.industry.vertical.toLowerCase())) {
    matchScore += 0.3;
  }

  if (keywordLower.includes(market.customerSegment.primary.toLowerCase())) {
    matchScore += 0.2;
  }

  return Math.min(1.0, matchScore);
}

/**
 * Helper: Calculate traffic potential score for keyword
 */
function calculateTrafficPotential(
  keyword: any,
  businessContext: BusinessContextAnalysis
): number {
  const relevanceScore = calculateRelevanceToBusiness(keyword, businessContext);
  const volumeScore = Math.min(1.0, (keyword.searchVolume || 0) / 1000);
  const difficultyScore = (100 - (keyword.difficulty || 50)) / 100;
  const intentMatch = matchesIntentStrategy(
    keyword,
    businessContext.keywordStrategy
  );
  const marketMatch = matchesMarketContext(keyword, businessContext.market);

  return (
    relevanceScore * 0.3 +
    volumeScore * 0.25 +
    difficultyScore * 0.2 +
    intentMatch * 0.15 +
    marketMatch * 0.1
  );
}

/**
 * Helper: Enhanced keyword categorization with content type
 */
function categorizeKeywordAdvanced(
  keyword: string,
  business: any
): {
  category: string;
  intent: string;
  contentType: string;
} {
  const lower = keyword.toLowerCase();
  const businessName = business.businessName?.toLowerCase() || "";

  // Intent detection
  let intent = "informational";
  if (lower.match(/best|top|review|compare|vs|alternative|rating/)) {
    intent = "commercial";
  } else if (lower.match(/buy|price|order|cost|purchase|hire|book|quote/)) {
    intent = "transactional";
  } else if (
    lower.match(/near me|in \w+|local|\w+ \w+ area/) ||
    lower.includes(businessName)
  ) {
    intent = "navigational";
  }

  // Content type detection
  let contentType = "blog";
  if (lower.match(/how to|how-to|tutorial|step by step|guide to/)) {
    contentType = "how-to";
  } else if (lower.match(/best|top \d+|list of|\d+ ways|\d+ tips/)) {
    contentType = "list";
  } else if (
    lower.match(/complete guide|ultimate guide|comprehensive|everything about/)
  ) {
    contentType = "guide";
  } else if (lower.match(/review|rating|vs |comparison/)) {
    contentType = "review";
  }

  // Category (for keywordCategory field)
  const category = intent === "navigational" ? "local" : intent;

  return { category, intent, contentType };
}

/**
 * Helper: Categorize keyword based on content (backward compatibility)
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
 * Helper: Determine search intent (backward compatibility)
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
 */
function getLocationCode(country?: string, city?: string): number {
  const countryLower = country?.toLowerCase() || "";

  // Canada - use general Canada location for broader search
  if (countryLower.includes("canada")) {
    return 2124; // Canada (general)
  }

  // United Kingdom
  if (countryLower.includes("united kingdom") || countryLower.includes("uk")) {
    return 2826;
  }

  // Australia
  if (countryLower.includes("australia")) {
    return 2036;
  }

  // Default: United States
  return 2840;
}

/**
 * Verify keywords and regenerate invalid ones
 */
async function verifyAndRegenerateKeywords(
  selectedKeywords: Array<{ keyword: string }>,
  availableKeywords: any[],
  business: any,
  businessContext: BusinessContextAnalysis,
  existingKeywordTexts: Set<string>
): Promise<Array<{ keyword: string }>> {
  const keywordTexts = selectedKeywords.map((kw) => kw.keyword);

  console.log("🔍 Starting keyword verification with verification agent...");
  const verificationResults = await verifyKeywords(
    keywordTexts,
    business,
    businessContext
  );

  const validKeywords: Array<{ keyword: string }> = [];
  const invalidKeywords: string[] = [];

  verificationResults.forEach((result) => {
    if (result.isValid && result.relevanceScore >= 0.5) {
      validKeywords.push({ keyword: result.keyword });
    } else {
      invalidKeywords.push(result.keyword);
      console.log(
        `❌ Invalid keyword: "${result.keyword}" - ${
          result.reason
        } (relevance: ${result.relevanceScore.toFixed(2)})`
      );
    }
  });

  if (invalidKeywords.length === 0) {
    console.log("✅ All keywords passed verification!");
    return validKeywords;
  }

  console.log(`🔄 Regenerating ${invalidKeywords.length} invalid keywords...`);

  const selectedSet = new Set(
    validKeywords.map((kw) => kw.keyword.toLowerCase().trim())
  );

  const replacementKeywords: Array<{ keyword: string }> = [];

  for (const invalidKeyword of invalidKeywords) {
    const availablePool = availableKeywords
      .filter(
        (kw) =>
          !selectedSet.has(kw.keyword.toLowerCase().trim()) &&
          !existingKeywordTexts.has(kw.keyword.toLowerCase().trim()) &&
          kw.keyword.toLowerCase().trim() !==
            invalidKeyword.toLowerCase().trim()
      )
      .sort((a, b) => {
        const aPotential = calculateTrafficPotential(a, businessContext);
        const bPotential = calculateTrafficPotential(b, businessContext);
        return bPotential - aPotential;
      });

    let replacementFound = false;

    for (const candidate of availablePool.slice(0, 50)) {
      const candidateVerification = await verifyKeyword(
        candidate.keyword,
        business,
        businessContext
      );

      if (
        candidateVerification.isValid &&
        candidateVerification.relevanceScore >= 0.4
      ) {
        replacementKeywords.push({ keyword: candidate.keyword });
        selectedSet.add(candidate.keyword.toLowerCase().trim());
        console.log(
          `✅ Replaced "${invalidKeyword}" with "${
            candidate.keyword
          }" (relevance: ${candidateVerification.relevanceScore.toFixed(2)})`
        );
        replacementFound = true;
        break;
      }
    }

    if (!replacementFound) {
      const bestAvailable = availablePool.filter((kw) => {
        const kwLower = kw.keyword.toLowerCase();
        return (
          !kwLower.includes("jimmy") &&
          !kwLower.includes("mr greek") &&
          !kwLower.includes("mr. greek") &&
          !kwLower.includes("competitor")
        );
      })[0];

      if (bestAvailable) {
        replacementKeywords.push({ keyword: bestAvailable.keyword });
        selectedSet.add(bestAvailable.keyword.toLowerCase().trim());
        console.log(
          `⚠️ Using best available replacement for "${invalidKeyword}": "${bestAvailable.keyword}"`
        );
      } else {
        console.warn(
          `⚠️ No replacement found for "${invalidKeyword}", will generate new keyword`
        );
      }
    }
  }

  const finalKeywords = [...validKeywords, ...replacementKeywords].slice(0, 30);

  if (finalKeywords.length < 30) {
    console.warn(
      `⚠️ Only ${finalKeywords.length} keywords after verification, filling remaining slots...`
    );
    const finalSet = new Set(
      finalKeywords.map((kw) => kw.keyword.toLowerCase().trim())
    );
    const remaining = availableKeywords
      .filter(
        (kw) =>
          !finalSet.has(kw.keyword.toLowerCase().trim()) &&
          !existingKeywordTexts.has(kw.keyword.toLowerCase().trim())
      )
      .slice(0, 30 - finalKeywords.length)
      .map((kw) => ({ keyword: kw.keyword }));
    finalKeywords.push(...remaining);
  }

  console.log(
    `✅ Verification complete: ${finalKeywords.length} verified keywords ready for 30-day plan`
  );

  return finalKeywords.slice(0, 30);
}

/**
 * Validate and refine keywords against strategy
 */
async function validateAndRefineKeywords(
  selectedKeywords: Array<{ keyword: string }>,
  availableKeywords: any[],
  businessContext: BusinessContextAnalysis,
  locationCode: number
): Promise<Array<{ keyword: string }>> {
  const validated: Array<{ keyword: string }> = [];
  const keywordMap = new Map<string, any>();

  for (const kw of availableKeywords) {
    keywordMap.set(kw.keyword.toLowerCase().trim(), kw);
  }

  const selectedMap = new Map<string, { keyword: string }>();
  for (const kw of selectedKeywords) {
    selectedMap.set(kw.keyword.toLowerCase().trim(), kw);
  }

  const mustHaveSet = new Set(
    businessContext.keywordStrategy.mustHaveKeywords.map((k) => k.toLowerCase())
  );

  const intentCounts = {
    informational: 0,
    commercial: 0,
    transactional: 0,
    navigational: 0,
  };

  const difficultyCounts = {
    easy: 0,
    medium: 0,
    hard: 0,
  };

  const lowTrafficKeywords: Array<{
    keyword: string;
    trafficPotential: number;
  }> = [];

  for (const selected of selectedKeywords) {
    const keywordLower = selected.keyword.toLowerCase().trim();
    const realData = keywordMap.get(keywordLower);

    if (!realData) {
      continue;
    }

    const trafficPotential = calculateTrafficPotential(
      realData,
      businessContext
    );

    if (trafficPotential < 0.2) {
      lowTrafficKeywords.push({ keyword: selected.keyword, trafficPotential });
      continue;
    }

    const difficulty = realData.difficulty || 50;
    if (
      difficulty <
      businessContext.keywordStrategy.difficultyDistribution.easy.max
    ) {
      difficultyCounts.easy++;
    } else if (
      difficulty <
      businessContext.keywordStrategy.difficultyDistribution.medium.max
    ) {
      difficultyCounts.medium++;
    } else {
      difficultyCounts.hard++;
    }

    const keywordLower2 = selected.keyword.toLowerCase();
    if (keywordLower2.match(/best|top|review|compare|vs|alternative|rating/)) {
      intentCounts.commercial++;
    } else if (
      keywordLower2.match(/buy|price|order|cost|purchase|hire|book|quote/)
    ) {
      intentCounts.transactional++;
    } else if (keywordLower2.match(/near me|in \w+|local|\w+ \w+ area/)) {
      intentCounts.navigational++;
    } else {
      intentCounts.informational++;
    }

    validated.push(selected);
  }

  const targetEasy =
    businessContext.keywordStrategy.difficultyDistribution.easy.count;
  const targetMedium =
    businessContext.keywordStrategy.difficultyDistribution.medium.count;
  const targetHard =
    businessContext.keywordStrategy.difficultyDistribution.hard.count;

  const targetInformational = Math.round(
    30 *
      (businessContext.keywordStrategy.intentDistribution.informational / 100)
  );
  const targetCommercial = Math.round(
    30 * (businessContext.keywordStrategy.intentDistribution.commercial / 100)
  );
  const targetTransactional = Math.round(
    30 *
      (businessContext.keywordStrategy.intentDistribution.transactional / 100)
  );
  const targetNavigational = Math.round(
    30 * (businessContext.keywordStrategy.intentDistribution.navigational / 100)
  );

  console.log(`📊 Strategy validation:`);
  console.log(
    `   Difficulty: Easy ${difficultyCounts.easy}/${targetEasy}, Medium ${difficultyCounts.medium}/${targetMedium}, Hard ${difficultyCounts.hard}/${targetHard}`
  );
  console.log(
    `   Intent: Informational ${intentCounts.informational}/${targetInformational}, Commercial ${intentCounts.commercial}/${targetCommercial}, Transactional ${intentCounts.transactional}/${targetTransactional}, Navigational ${intentCounts.navigational}/${targetNavigational}`
  );

  if (lowTrafficKeywords.length > 0 && validated.length < 30) {
    console.log(
      `🔄 Fetching related keywords for ${lowTrafficKeywords.length} low-traffic keywords...`
    );

    const relatedKeywords = await getRelatedKeywordsWithDifficulty(
      lowTrafficKeywords.slice(0, 5).map((k) => k.keyword),
      locationCode,
      "en",
      20
    );

    for (const related of relatedKeywords) {
      if (validated.length >= 30) break;

      const relatedLower = related.keyword.toLowerCase().trim();
      if (selectedMap.has(relatedLower)) continue;

      const relatedTrafficPotential = calculateTrafficPotential(
        {
          keyword: related.keyword,
          searchVolume: related.searchVolume,
          difficulty: related.difficulty,
          cpc: related.metrics.cpc || 0,
          trend: related.metrics.trend || [],
        },
        businessContext
      );

      if (relatedTrafficPotential > 0.4) {
        validated.push({ keyword: related.keyword });
        selectedMap.set(relatedLower, { keyword: related.keyword });
        console.log(
          `✅ Replaced low-traffic keyword with related: "${
            related.keyword
          }" (traffic potential: ${relatedTrafficPotential.toFixed(2)})`
        );
      }
    }
  }

  const mustHaveIncluded =
    businessContext.keywordStrategy.mustHaveKeywords.filter((mustHave) => {
      const mustHaveLower = mustHave.toLowerCase();
      return Array.from(validated.values()).some((kw) =>
        kw.keyword.toLowerCase().includes(mustHaveLower)
      );
    }).length;

  if (
    mustHaveIncluded < businessContext.keywordStrategy.mustHaveKeywords.length
  ) {
    console.log(
      `⚠️ Only ${mustHaveIncluded}/${businessContext.keywordStrategy.mustHaveKeywords.length} must-have keywords included`
    );
  } else {
    console.log(`✅ All ${mustHaveIncluded} must-have keywords included`);
  }

  let finalKeywords = [...validKeywords, ...replacementKeywords];

  if (finalKeywords.length < 30) {
    console.log(
      `🔄 Filling remaining ${
        30 - finalKeywords.length
      } slots from available keyword pool...`
    );

    const remaining = availableKeywords.filter((kw) => {
      const kwLower = kw.keyword.toLowerCase().trim();
      return (
        !selectedSet.has(kwLower) &&
        !existingKeywordTexts.has(kwLower) &&
        !kwLower.includes("jimmy") &&
        !kwLower.includes("mr greek") &&
        !kwLower.includes("mr. greek") &&
        !kwLower.includes("competitor")
      );
    });

    const sortedRemaining = remaining
      .map((kw) => ({
        keyword: kw.keyword,
        trafficPotential: calculateTrafficPotential(kw, businessContext),
        data: kw,
      }))
      .sort((a, b) => b.trafficPotential - a.trafficPotential)
      .slice(0, 30 - finalKeywords.length);

    for (const candidate of sortedRemaining) {
      if (finalKeywords.length >= 30) break;

      const candidateVerification = await verifyKeyword(
        candidate.keyword,
        business,
        businessContext
      );

      if (
        candidateVerification.isValid &&
        candidateVerification.relevanceScore >= 0.3
      ) {
        finalKeywords.push({ keyword: candidate.keyword });
        selectedSet.add(candidate.keyword.toLowerCase().trim());
      } else if (candidate.trafficPotential > 0.2) {
        finalKeywords.push({ keyword: candidate.keyword });
        selectedSet.add(candidate.keyword.toLowerCase().trim());
        console.log(
          `⚠️ Added keyword with lower relevance: "${
            candidate.keyword
          }" (relevance: ${candidateVerification.relevanceScore.toFixed(
            2
          )}, traffic: ${candidate.trafficPotential.toFixed(2)})`
        );
      }
    }
  }

  console.log(
    `✅ Verification complete: ${finalKeywords.length} verified keywords ready for 30-day plan`
  );

  return finalKeywords.slice(0, 30);
}

/**
 * 30-DAY KEYWORD GENERATION (Optimized DataForSEO-first approach)
 * Works for both initial and ongoing generation
 * @param keywords - Business info as JSON string
 * @param userId - User ID
 * @param previousKeywords - Optional: Previous keywords as JSON string (for ongoing generation)
 */
export async function generateKeywordLLM(
  keywords: string,
  userId: string,
  previousKeywords?: string
) {
  try {
    const business = JSON.parse(keywords);

    console.log("🧠 Starting intelligent keyword strategy system...");

    const businessContext = await analyzeBusinessContext(business);
    console.log("✅ Business context analysis completed");

    const coreServices =
      business.websiteAnalysis?.coreServices || business.coreServices;

    const seedKeywords: string[] = [];

    seedKeywords.push(...businessContext.keywordStrategy.mustHaveKeywords);

    seedKeywords.push(...businessContext.services.primary);

    if (businessContext.market.industry.vertical) {
      seedKeywords.push(businessContext.market.industry.vertical);
    }
    if (businessContext.market.industry.subVertical) {
      seedKeywords.push(
        ...businessContext.market.industry.subVertical.slice(0, 3)
      );
    }

    if (businessContext.market.customerSegment.primary) {
      seedKeywords.push(businessContext.market.customerSegment.primary);
    }

    if (business.businessName) seedKeywords.push(business.businessName);
    if (business.businessType) seedKeywords.push(business.businessType);

    if (business.businessDescription) {
      const descWords = business.businessDescription
        .toLowerCase()
        .split(/\s+/)
        .filter((w: string) => w.length > 4)
        .slice(0, 5);
      seedKeywords.push(...descWords);
    }

    const uniqueSeeds = Array.from(
      new Set(seedKeywords.map((s) => s.toLowerCase()))
    ).slice(0, 20);

    if (uniqueSeeds.length === 0) {
      console.warn("⚠️ No seed keywords found, using business name");
      uniqueSeeds.push(business.businessName || "business");
    }

    console.log(
      `🌱 Using ${uniqueSeeds.length} strategic seed keywords: ${uniqueSeeds
        .slice(0, 5)
        .join(", ")}...`
    );

    // Determine location code
    const locationCode = getLocationCode(
      business.businessCountry,
      business.businessCity
    );
    console.log(
      `📍 Using location: ${
        business.businessCity || business.businessCountry || "US"
      } (code: ${locationCode})`
    );

    const keywordPromises = [];

    keywordPromises.push(
      getKeywordSuggestionsWithMetrics(
        businessContext.services.primary.slice(0, 3),
        locationCode,
        "en",
        50
      )
    );

    const industryTerms = [
      businessContext.market.industry.vertical,
      ...(businessContext.market.industry.subVertical || []).slice(0, 2),
    ].filter(Boolean);
    if (industryTerms.length > 0) {
      keywordPromises.push(
        getKeywordSuggestionsWithMetrics(industryTerms, locationCode, "en", 50)
      );
    }

    if (
      businessContext.businessModel.isLocationDependent &&
      (businessContext.market.geographic.scope === "local" ||
        businessContext.market.geographic.scope === "regional")
    ) {
      const locationTerms = [
        ...businessContext.services.primary.slice(0, 2),
        businessContext.market.geographic.primary,
      ];
      keywordPromises.push(
        getKeywordSuggestionsWithMetrics(locationTerms, locationCode, "en", 30)
      );
    }

    if (businessContext.keywordStrategy.mustHaveKeywords.length > 0) {
      keywordPromises.push(
        getKeywordSuggestionsWithMetrics(
          businessContext.keywordStrategy.mustHaveKeywords.slice(0, 5),
          locationCode,
          "en",
          30
        )
      );
    }

    const websiteUrl =
      business.businessWebsiteUrl || business.website || business.websiteURL;
    if (websiteUrl) {
      try {
        const domain = websiteUrl
          .replace(/^https?:\/\//, "")
          .replace(/^www\./, "")
          .split("/")[0];

        keywordPromises.push(
          getKeywordsForDomainFromDataForSEO(
            domain,
            locationCode,
            "en",
            50
          ).catch(() => [])
        );
      } catch (e) {}
    }

    const keywordResults = await Promise.all(keywordPromises);
    const allKeywordsMap = new Map<string, any>();

    for (const result of keywordResults) {
      if (Array.isArray(result)) {
        for (const kw of result) {
          const key = kw.keyword?.toLowerCase().trim();
          if (!key) continue;
          if (
            !allKeywordsMap.has(key) ||
            (kw.searchVolume || 0) >
              (allKeywordsMap.get(key)?.searchVolume || 0)
          ) {
            allKeywordsMap.set(key, kw);
          }
        }
      }
    }

    const allKeywords = Array.from(allKeywordsMap.values());
    console.log(
      `✅ Collected ${allKeywords.length} unique keywords from all sources`
    );

    // 🚀 IMPROVEMENT 3: Advanced filtering and scoring
    const MIN_SEARCH_VOLUME = 10; // Lower threshold for more variety
    const MAX_DIFFICULTY = 90; // Exclude extremely competitive keywords

    const filteredKeywords = allKeywords
      .filter((kw) => {
        const volume = kw.searchVolume || 0;
        const difficulty = kw.difficulty || 100;
        const wordCount = kw.keyword.split(" ").length;
        const keywordLower = kw.keyword.toLowerCase();

        if (
          !businessContext.businessModel.isLocationDependent &&
          businessContext.businessModel.type === "product"
        ) {
          const locationPatterns = [
            /in \w+$/,
            /near me$/,
            /\w+ \w+ area$/,
            /\w+ \w+ city$/,
            /in \w+ \w+$/,
            /\w+ \w+ location$/,
          ];
          const hasLocation = locationPatterns.some((pattern) =>
            pattern.test(keywordLower)
          );
          if (hasLocation) {
            return false;
          }
        }

        return (
          volume >= MIN_SEARCH_VOLUME &&
          difficulty <= MAX_DIFFICULTY &&
          wordCount >= 2 &&
          wordCount <= 8
        );
      })
      .map((kw) => {
        const trendGrowth = calculateTrendGrowth(kw.trend || []);
        const relevanceScore = calculateRelevanceScore(
          kw.keyword,
          business,
          coreServices
        );
        const baseScore = calculateKeywordScore(
          kw,
          business,
          trendGrowth,
          coreServices
        );
        const trafficPotential = calculateTrafficPotential(kw, businessContext);
        return {
          ...kw,
          score: baseScore,
          trendGrowth,
          relevanceScore,
          trafficPotential,
        };
      })
      .sort((a, b) => {
        if (Math.abs(a.trafficPotential - b.trafficPotential) > 0.1) {
          return b.trafficPotential - a.trafficPotential;
        }
        if (Math.abs(a.relevanceScore - b.relevanceScore) > 0.3) {
          return b.relevanceScore - a.relevanceScore;
        }
        return b.score - a.score;
      });

    console.log(
      `🔍 Filtered to ${filteredKeywords.length} high-quality keywords with advanced scoring`
    );

    if (filteredKeywords.length === 0) {
      console.warn("⚠️ No keywords passed filtering, falling back to LLM-only");
      return await fallbackToLLMGeneration(business, userId);
    }

    // 🚀 IMPROVEMENT: Let LLM be the primary filter - show all keywords with context
    // Remove hard-coded relevance filtering - LLM will decide based on business context
    const realKeywordSuggestions = filteredKeywords;

    console.log(
      `✅ Prepared ${realKeywordSuggestions.length} keywords for LLM intelligent filtering`
    );

    // Parse previous keywords if provided
    let previousKeywordsArray: any[] = [];
    if (previousKeywords) {
      try {
        previousKeywordsArray = JSON.parse(previousKeywords);
      } catch (e) {
        console.warn("Failed to parse previous keywords");
      }
    }

    const isOngoing = previousKeywordsArray.length > 0;
    const previousKeywordsText = isOngoing
      ? `\n\nPrevious ${
          previousKeywordsArray.length
        } Keywords Used (avoid similar topics):
${previousKeywordsArray
  .slice(0, 10)
  .map((k: any) => `- ${k.keyword}`)
  .join("\n")}`
      : "";

    // Get existing keywords and topics from database (optimized: single query)
    const existingPlanData = await prisma.plan.findMany({
      where: { userId, deletedAt: null },
      select: { keyword: true, publishDate: true },
      orderBy: { createdAt: "desc" },
    });

    // Extract existing topics for LLM prompt (top 10)
    const existingTopics = existingPlanData.slice(0, 10).map((k) => k.keyword);

    // Extract business keywords from onboarding (for LLM prompt context)
    const businessKeywordsFromOnboarding =
      business.keywords?.map((k: any) => k.keyword) || [];

    // Create a Set of existing keyword texts for deduplication (all keywords)
    const existingKeywordTexts = new Set<string>(
      existingPlanData.map((kw) => kw.keyword.toLowerCase().trim())
    );

    // Create a Set of taken dates (as YYYY-MM-DD strings)
    const takenDates = new Set<string>(
      existingPlanData
        .map((kw) => {
          if (!kw.publishDate) return null;
          const dateValue = kw.publishDate as Date | string;
          let date: Date | null = null;
          if (dateValue instanceof Date) {
            date = dateValue;
          } else if (typeof dateValue === "string") {
            date = new Date(dateValue);
          }
          if (!date || isNaN(date.getTime())) return null;
          const dateStr = date.toISOString().split("T")[0];
          return dateStr || null;
        })
        .filter((date): date is string => date !== null)
    );

    console.log(
      `📋 Found ${existingKeywordTexts.size} existing keywords and ${takenDates.size} existing dates - will exclude duplicates`
    );

    const businessServices = coreServices?.topLevel?.join(", ") || "N/A";
    const competitiveAdvantages =
      business.competitiveAdvantage
        ?.map((a: any) => a.advantage)
        .flat()
        .slice(0, 5)
        .join(", ") || "N/A";

    const llmPrompt = `You are an SEO expert and intelligent keyword strategist. Your task is to analyze and select the BEST 30 keywords that will generate meaningful traffic for this specific business.

🧠 BUSINESS INTELLIGENCE ANALYSIS:
- Business Model: ${businessContext.businessModel.type} (Location Dependent: ${
      businessContext.businessModel.isLocationDependent ? "Yes" : "No"
    })
- Primary Services/Products: ${businessContext.services.primary.join(", ")}
- Secondary Services/Products: ${
      businessContext.services.secondary.join(", ") || "N/A"
    }
- Industry: ${businessContext.market.industry.vertical}
- Sub-Verticals: ${
      businessContext.market.industry.subVertical?.join(", ") || "N/A"
    }
- Market Scope: ${businessContext.market.geographic.scope}
${
  businessContext.businessModel.isLocationDependent
    ? `- Primary Location: ${businessContext.market.geographic.primary}`
    : "- Location: NOT RELEVANT (product-based business)"
}
- Target Customers: ${businessContext.market.customerSegment.primary}
- Customer Characteristics: ${
      businessContext.market.customerSegment.characteristics.join(", ") || "N/A"
    }
- Business Model: ${businessContext.market.industry.b2bOrB2c}

📊 KEYWORD STRATEGY:
- Intent Distribution: 
  * Informational: ${
    businessContext.keywordStrategy.intentDistribution.informational
  }% (${Math.round(
      (30 * businessContext.keywordStrategy.intentDistribution.informational) /
        100
    )} keywords)
  * Commercial: ${
    businessContext.keywordStrategy.intentDistribution.commercial
  }% (${Math.round(
      (30 * businessContext.keywordStrategy.intentDistribution.commercial) / 100
    )} keywords)
  * Transactional: ${
    businessContext.keywordStrategy.intentDistribution.transactional
  }% (${Math.round(
      (30 * businessContext.keywordStrategy.intentDistribution.transactional) /
        100
    )} keywords)
  * Navigational: ${
    businessContext.keywordStrategy.intentDistribution.navigational
  }% (${Math.round(
      (30 * businessContext.keywordStrategy.intentDistribution.navigational) /
        100
    )} keywords)

- Difficulty Distribution:
  * Easy (${businessContext.keywordStrategy.difficultyDistribution.easy.min}-${
      businessContext.keywordStrategy.difficultyDistribution.easy.max
    }): ${
      businessContext.keywordStrategy.difficultyDistribution.easy.count
    } keywords
  * Medium (${
    businessContext.keywordStrategy.difficultyDistribution.medium.min
  }-${businessContext.keywordStrategy.difficultyDistribution.medium.max}): ${
      businessContext.keywordStrategy.difficultyDistribution.medium.count
    } keywords
  * Hard (${businessContext.keywordStrategy.difficultyDistribution.hard.min}-${
      businessContext.keywordStrategy.difficultyDistribution.hard.max
    }): ${
      businessContext.keywordStrategy.difficultyDistribution.hard.count
    } keywords

- Must-Have Keywords (CRITICAL - prioritize these): ${
      businessContext.keywordStrategy.mustHaveKeywords.join(", ") || "N/A"
    }
- Focus Areas: ${businessContext.keywordStrategy.focusAreas.join(", ") || "N/A"}

📋 ADDITIONAL BUSINESS CONTEXT:
- Business Name: ${business.businessName}
- Business Type: ${business.businessType}
- Business Description: ${business.businessDescription}
- Location: ${business.businessCity || "N/A"}, ${
      business.businessState || "N/A"
    }, ${business.businessCountry || "N/A"}
- Competitive Advantages: ${competitiveAdvantages}
- Existing Topics: ${existingTopics.join(", ") || "none"}
- Existing Keywords: ${
      businessKeywordsFromOnboarding.slice(0, 10).join(", ") || "none"
    }
${previousKeywordsText}

You have ${
      realKeywordSuggestions.length
    } REAL keyword suggestions with actual Google search data from DataForSEO API.

Available Keywords (with metrics and traffic potential):
${realKeywordSuggestions
  .slice(0, 200)
  .map(
    (kw, i) =>
      `${i + 1}. "${kw.keyword}" - ${kw.searchVolume} searches/mo, ${
        kw.difficulty
      }% difficulty, $${kw.cpc.toFixed(
        2
      )} CPC, Traffic Potential: ${kw.trafficPotential.toFixed(2)}${
        kw.trendGrowth > 1.1
          ? " (📈 Growing)"
          : kw.trendGrowth < 0.9
          ? " (📉 Declining)"
          : ""
      }`
  )
  .join("\n")}

YOUR TASK - STRATEGIC KEYWORD SELECTION:

1. ANALYZE each keyword for relevance:
   - CRITICAL: Does it relate to PRIMARY services/products: ${businessContext.services.primary.join(
     ", "
   )}?
   - Does it match the industry: ${businessContext.market.industry.vertical}?
   - Does it target the right customers: ${
     businessContext.market.customerSegment.primary
   }?
   - Does it align with focus areas: ${businessContext.keywordStrategy.focusAreas.join(
     ", "
   )}?
   ${
     businessContext.businessModel.isLocationDependent
       ? `- For SERVICE businesses: Location may be relevant (${businessContext.market.geographic.primary})`
       : `- 🚨 FOR PRODUCT BUSINESSES: REJECT any location-specific keywords (e.g., "product in [city]", "product near me"). Products can be shipped anywhere - focus on product features, reviews, comparisons, buying guides.`
   }
   - REJECT keywords about OTHER companies or wrong locations
   - REJECT generic keywords that don't connect to this specific business
   - REJECT location-specific keywords for product businesses
   - Keywords MUST be business-specific (related to what they sell/offer)

2. SELECT exactly 30 keywords that:
   - Are SPECIFIC to business services/products: ${businessContext.services.primary.join(
     ", "
   )}
   ${
     businessContext.businessModel.isLocationDependent
       ? `- For SERVICE businesses: May include location (${businessContext.market.geographic.primary}) when relevant`
       : `- For PRODUCT businesses: MUST be location-agnostic (NO city names, NO "near me", NO location-specific terms)`
   }
   - Match the intent distribution strategy (${
     businessContext.keywordStrategy.intentDistribution.informational
   }% informational, ${
      businessContext.keywordStrategy.intentDistribution.commercial
    }% commercial, ${
      businessContext.keywordStrategy.intentDistribution.transactional
    }% transactional, ${
      businessContext.keywordStrategy.intentDistribution.navigational
    }% navigational)
   - Match the difficulty distribution strategy (${
     businessContext.keywordStrategy.difficultyDistribution.easy.count
   } easy, ${
      businessContext.keywordStrategy.difficultyDistribution.medium.count
    } medium, ${
      businessContext.keywordStrategy.difficultyDistribution.hard.count
    } hard)
   - Prioritize must-have keywords: ${businessContext.keywordStrategy.mustHaveKeywords.join(
     ", "
   )}
   - Will generate meaningful traffic for THIS specific business${
     businessContext.businessModel.isLocationDependent
       ? ` in THIS market (${businessContext.market.geographic.scope} market targeting ${businessContext.market.customerSegment.primary})`
       : ` (${businessContext.market.customerSegment.primary} customers)`
   }
   - Consider traffic potential scores - higher scores indicate better fit
   - Focus on what the business SELLS/OFFERS, not generic or location-based terms

3. HANDLE COMPROMISES INTELLIGENTLY:
   - If a keyword is somewhat relevant but not perfect, you can include it IF it has high value (high search volume, low difficulty)
   - If location is important but keyword doesn't have location, you can still select if it's highly relevant to services
   - Balance between perfect relevance and SEO value
   - Prioritize business alignment over raw metrics

4. REPLACE IRRELEVANT KEYWORDS:
   - If you see keywords that mention other companies/locations, REJECT them
   - If you see generic keywords not related to services, REJECT them
   - If you see keywords that don't match business type, REJECT them
   - Select alternative keywords from the list that ARE relevant

5. LOCATION ALIGNMENT:
${
  businessContext.businessModel.isLocationDependent && business.businessCity
    ? `
   - For SERVICE businesses: PREFER keywords that include "${business.businessCity}" when relevant
   - ACCEPT location-agnostic keywords if they're highly relevant to services
   - REJECT keywords that mention OTHER cities/locations
   - Examples of GOOD location keywords: "${business.businessCity} ${business.businessType}", "best ${business.businessType} in ${business.businessCity}"
   - Examples of BAD keywords: "restaurant in [other city]", "domino's pizza delivery" (different company)
`
    : businessContext.businessModel.type === "product"
    ? `
   - 🚨 FOR PRODUCT BUSINESSES: REJECT ALL location-specific keywords
   - REJECT keywords with city names, "near me", "in [location]", or any location terms
   - Focus on: product features, reviews, comparisons, buying guides, specifications
   - Examples of GOOD product keywords: "best running shoes", "wireless headphones review", "laptop buying guide"
   - Examples of BAD keywords: "running shoes in Toronto", "headphones near me", "laptop in [city]"
`
    : ""
}

OUTPUT FORMAT:
Output ONLY a JSON array with exactly 30 selected keywords:
[
  { "keyword": "exact keyword from list above" },
  { "keyword": "another exact keyword" },
  ...30 total
]

CRITICAL RULES:
- Use EXACT keyword text from the list above
- Output ONLY the JSON array, no explanation
- You are the intelligent filter - reject irrelevant keywords even if they have high scores
- Select keywords that align with business services, type, and ${
      business.businessCity
        ? `location (${business.businessCity})`
        : "description"
    }
- Ensure variety and strategic distribution
- Make intelligent compromises when needed, but prioritize business alignment`;

    const llmResponse = await keywordLLM.invoke([
      {
        role: "system",
        content: `You are an intelligent SEO keyword strategist with deep business understanding. Your task is to select exactly 30 keywords that will generate meaningful traffic for this specific business.

You have access to:
- Complete business intelligence analysis (services, market, customer segment)
- Strategic keyword plan (intent distribution, difficulty distribution, must-have keywords, focus areas)
- Real keyword data from DataForSEO with traffic potential scores

Your selection criteria:
1. Prioritize keywords that align with business services/products: ${businessContext.services.primary.join(
          ", "
        )}
2. ${
          businessContext.businessModel.isLocationDependent
            ? `For SERVICE businesses: Location may be relevant`
            : `For PRODUCT businesses: REJECT all location-specific keywords (no cities, no "near me")`
        }
3. Match the strategic intent distribution (${
          businessContext.keywordStrategy.intentDistribution.informational
        }% informational, ${
          businessContext.keywordStrategy.intentDistribution.commercial
        }% commercial, etc.)
4. Match the strategic difficulty distribution (${
          businessContext.keywordStrategy.difficultyDistribution.easy.count
        } easy, ${
          businessContext.keywordStrategy.difficultyDistribution.medium.count
        } medium, ${
          businessContext.keywordStrategy.difficultyDistribution.hard.count
        } hard)
5. Prioritize must-have keywords: ${businessContext.keywordStrategy.mustHaveKeywords.join(
          ", "
        )}
6. Consider traffic potential scores - higher scores = better fit for this business
7. Ensure keywords relate to what the business actually sells/offers${
          businessContext.businessModel.isLocationDependent
            ? ` in the ${businessContext.market.geographic.scope} market targeting ${businessContext.market.customerSegment.primary}`
            : ` (focus on products/services, not location)`
        }

Reject keywords about other companies, wrong locations, generic terms, or location-specific terms for product businesses.
Keywords MUST be business-specific (related to services/products they offer).
Output ONLY a JSON array with exactly 30 keywords.`,
      },
      { role: "user", content: llmPrompt },
    ]);

    // Parse LLM selection
    const llmContent =
      typeof llmResponse.content === "string"
        ? llmResponse.content
        : JSON.stringify(llmResponse.content);
    let selectedKeywords = parseLLMSelection(llmContent);

    // 🚀 FIX: Deduplicate LLM-selected keywords (case-insensitive)
    const uniqueSelectedMap = new Map<string, { keyword: string }>();
    for (const kw of selectedKeywords) {
      const key = kw.keyword.toLowerCase().trim();
      if (!uniqueSelectedMap.has(key)) {
        uniqueSelectedMap.set(key, kw);
      }
    }
    selectedKeywords = Array.from(uniqueSelectedMap.values());
    console.log(
      `🔍 Deduplicated LLM selection to ${selectedKeywords.length} unique keywords`
    );

    if (selectedKeywords.length === 0) {
      console.warn(
        "⚠️ LLM failed to select keywords, asking LLM to retry with more context"
      );

      // Ask LLM again with explicit instruction to select from all keywords
      const retryPrompt = `You must select exactly 30 keywords from the list. If you cannot find 30 perfect matches, select the best available keywords that are MOST relevant to:
- Business: ${business.businessName} (${business.businessType})
- Services: ${businessServices}
${business.businessCity ? `- Location: ${business.businessCity}` : ""}

Select 30 keywords now, prioritizing relevance to business services and ${
        business.businessCity
          ? `location (${business.businessCity})`
          : "description"
      }.

Available keywords:
${realKeywordSuggestions
  .slice(0, 200)
  .map((kw, i) => `${i + 1}. "${kw.keyword}"`)
  .join("\n")}

Output JSON array with 30 keywords.`;

      const retryResponse = await keywordLLM.invoke([
        {
          role: "system",
          content:
            "Select exactly 30 keywords. Prioritize business relevance. Output ONLY JSON array.",
        },
        { role: "user", content: retryPrompt },
      ]);

      const retryContent =
        typeof retryResponse.content === "string"
          ? retryResponse.content
          : JSON.stringify(retryResponse.content);
      selectedKeywords = parseLLMSelection(retryContent);

      if (selectedKeywords.length === 0) {
        // Last resort: use top 30 by score
        selectedKeywords.push(
          ...realKeywordSuggestions
            .slice(0, 30)
            .map((kw) => ({ keyword: kw.keyword }))
        );
      }
    }

    console.log(`✅ LLM selected ${selectedKeywords.length} keywords`);

    // 🚀 Let LLM handle final validation - if less than 30, ask LLM to fill gaps
    if (selectedKeywords.length < 30) {
      const needed = 30 - selectedKeywords.length;
      console.log(
        `🔄 LLM selected ${selectedKeywords.length} keywords, asking LLM to select ${needed} more...`
      );

      const selectedTexts = new Set(
        selectedKeywords.map((kw) => kw.keyword.toLowerCase())
      );

      // Ask LLM to select additional keywords
      const fillPrompt = `You selected ${
        selectedKeywords.length
      } keywords, but need ${needed} more.

Already selected:
${selectedKeywords.map((kw) => `- "${kw.keyword}"`).join("\n")}

Select ${needed} more keywords from the list that:
- Are relevant to business: ${business.businessName} (${business.businessType})
- Match services: ${businessServices}
${
  business.businessCity
    ? `- Include or are compatible with location: ${business.businessCity}`
    : ""
}
- Are NOT already selected above
- Are NOT about other companies or wrong locations

Available remaining keywords:
${realKeywordSuggestions
  .filter((kw) => !selectedTexts.has(kw.keyword.toLowerCase()))
  .slice(0, 100)
  .map(
    (kw, i) =>
      `${i + 1}. "${kw.keyword}" - ${kw.searchVolume} searches/mo, ${
        kw.difficulty
      }% difficulty`
  )
  .join("\n")}

Output JSON array with exactly ${needed} additional keywords.`;

      const fillResponse = await keywordLLM.invoke([
        {
          role: "system",
          content: `Select exactly ${needed} more keywords that are relevant to the business. Output ONLY JSON array.`,
        },
        { role: "user", content: fillPrompt },
      ]);

      const fillContent =
        typeof fillResponse.content === "string"
          ? fillResponse.content
          : JSON.stringify(fillResponse.content);
      const additionalKeywords = parseLLMSelection(fillContent);

      if (additionalKeywords.length > 0) {
        selectedKeywords.push(...additionalKeywords);
        console.log(
          `✅ LLM selected ${additionalKeywords.length} additional keywords`
        );
      }

      // If still not enough, fill with top-scoring remaining keywords
      if (selectedKeywords.length < 30) {
        const stillNeeded = 30 - selectedKeywords.length;
        const finalSelectedTexts = new Set(
          selectedKeywords.map((kw) => kw.keyword.toLowerCase())
        );
        const finalFill = realKeywordSuggestions
          .filter((kw) => !finalSelectedTexts.has(kw.keyword.toLowerCase()))
          .slice(0, stillNeeded)
          .map((kw) => ({ keyword: kw.keyword }));
        selectedKeywords.push(...finalFill);
      }
    }

    // Note: existingKeywordTexts and takenDates are already created above from existingPlanData

    // 🚀 FIX: Deduplicate final selection and exclude existing keywords
    const finalSelectedMap = new Map<string, { keyword: string }>();
    for (const kw of selectedKeywords) {
      const key = kw.keyword.toLowerCase().trim();
      // Skip if already in final selection or exists in database
      if (!finalSelectedMap.has(key) && !existingKeywordTexts.has(key)) {
        finalSelectedMap.set(key, kw);
      }
    }
    let finalSelectedKeywords = Array.from(finalSelectedMap.values());

    // If we have fewer than 30 after deduplication, fill with new keywords
    if (finalSelectedKeywords.length < 30) {
      const needed = 30 - finalSelectedKeywords.length;
      const finalSelectedTexts = new Set(
        finalSelectedKeywords.map((kw) => kw.keyword.toLowerCase().trim())
      );

      const additionalKeywords = realKeywordSuggestions
        .filter(
          (kw) =>
            !finalSelectedTexts.has(kw.keyword.toLowerCase().trim()) &&
            !existingKeywordTexts.has(kw.keyword.toLowerCase().trim())
        )
        .slice(0, needed) // Already sorted by composite score
        .map((kw) => ({ keyword: kw.keyword }));

      finalSelectedKeywords.push(...additionalKeywords);
      console.log(
        `✅ Added ${additionalKeywords.length} additional unique keywords to reach ${finalSelectedKeywords.length} total`
      );
    }

    // Ensure we don't exceed 30
    finalSelectedKeywords = finalSelectedKeywords.slice(0, 30);
    console.log(
      `✅ Final selection: ${finalSelectedKeywords.length} unique keywords (target: 30)`
    );

    const validatedKeywords = await validateAndRefineKeywords(
      finalSelectedKeywords,
      realKeywordSuggestions,
      businessContext,
      locationCode
    );

    console.log(
      `✅ Validated and refined to ${validatedKeywords.length} keywords matching strategy`
    );

    const verifiedKeywords = await verifyAndRegenerateKeywords(
      validatedKeywords,
      allKeywords,
      business,
      businessContext,
      existingKeywordTexts
    );

    console.log(
      `✅ Verified and finalized ${verifiedKeywords.length} keywords for business`
    );

    // Note: takenDates is already created above from existingPlanData

    // Build 30-day plan with REAL data from DataForSEO
    // 🆕 FIX: Start from last keyword date if previous keywords exist (ongoing generation)
    // Otherwise start from today (initial generation)
    // Note: previousKeywordsArray is already parsed above for LLM prompt
    console.log(
      `🎯 Starting DataForSEO-first keyword generation for user ${userId}${
        isOngoing ? " (ongoing)" : " (initial)"
      }`
    );

    const latestDate =
      previousKeywordsArray.length > 0 && previousKeywordsArray[0].publishDate
        ? new Date(previousKeywordsArray[0].publishDate)
        : new Date();

    const startDate = new Date(latestDate);
    if (isOngoing) {
      startDate.setDate(startDate.getDate() + 1); // Start from next day after last keyword
    }

    // 🚀 IMPROVEMENT 5: Sort by difficulty for progressive distribution
    const sortedByDifficulty = verifiedKeywords
      .map((kw) => {
        const realData = realKeywordSuggestions.find(
          (k) =>
            k.keyword.toLowerCase().trim() === kw.keyword.toLowerCase().trim()
        );
        return { ...kw, difficulty: realData?.difficulty || 50 };
      })
      .sort((a, b) => a.difficulty - b.difficulty); // Sort easy to hard

    // Build 30-day plan with strategic distribution
    let dateOffset = 0;
    const keywordPlan = sortedByDifficulty
      .map((selected) => {
        const realData = realKeywordSuggestions.find(
          (kw) =>
            kw.keyword.toLowerCase().trim() ===
            selected.keyword.toLowerCase().trim()
        );

        if (!realData) {
          console.warn(
            `⚠️ Keyword not found in filtered data: ${selected.keyword}`
          );
          return null;
        }

        // Find next available date
        let publishDate: Date;
        let dateString: string | undefined;
        do {
          publishDate = new Date(startDate);
          publishDate.setDate(publishDate.getDate() + dateOffset);
          dateString = publishDate.toISOString().split("T")[0];
          dateOffset++;
          if (dateOffset > 365) break; // Safety check
        } while (dateString && takenDates.has(dateString));

        if (!dateString) {
          return null;
        }

        // Use advanced categorization
        const { category, intent, contentType } = categorizeKeywordAdvanced(
          realData.keyword,
          business
        );

        return {
          keyword: realData.keyword,
          publishDate: dateString,
          publishTime: "08:00",
          keywordDiffculty: realData.difficulty.toString(),
          keywordSearchVolume: realData.searchVolume.toString(),
          keywordCategory: category,
          keywordIntent: intent,
          keywordInstructions: contentType, // Store content type here
          userId: userId,
          // All real DataForSEO metrics
          keywordCpc: realData.cpc,
          keywordCompetition: realData.competition,
          keywordMonthlySearches: realData.monthlySearches,
          keywordClicks: realData.clicks,
          keywordImpressions: realData.impressions,
          keywordCTR: realData.ctr,
          keywordTrend: JSON.stringify(realData.trend),
          keywordDataUpdatedAt: new Date().toISOString(),
        };
      })
      .filter(Boolean);

    // 🚀 CRITICAL: Ensure exactly 30 keywords in the plan (no compromise)
    if (keywordPlan.length < 30) {
      const needed = 30 - keywordPlan.length;
      console.warn(
        `⚠️ Only generated ${keywordPlan.length} keywords, need ${needed} more. This should not happen - all keywords should have valid data.`
      );

      // This should rarely happen since we ensure 30 selected keywords above
      // But if some keywords don't have realData, we need to fill the gap
      const selectedTexts = new Set(
        keywordPlan.map((kp: any) => kp.keyword.toLowerCase().trim())
      );

      const additionalKeywords = realKeywordSuggestions
        .filter(
          (kw) =>
            !selectedTexts.has(kw.keyword.toLowerCase().trim()) &&
            !existingKeywordTexts.has(kw.keyword.toLowerCase().trim())
        )
        .slice(0, needed) // Already sorted by composite score
        .map((kw) => {
          // Find next available date
          let publishDate: Date;
          let dateString: string | undefined;
          do {
            publishDate = new Date(startDate);
            publishDate.setDate(publishDate.getDate() + dateOffset);
            dateString = publishDate.toISOString().split("T")[0];
            dateOffset++;
            if (dateOffset > 365) break;
          } while (dateString && takenDates.has(dateString));

          if (!dateString) {
            console.error(
              "❌ Failed to generate date string for additional keyword"
            );
            return null;
          }

          // Use advanced categorization
          const { category, intent, contentType } = categorizeKeywordAdvanced(
            kw.keyword,
            business
          );

          return {
            keyword: kw.keyword,
            publishDate: dateString,
            publishTime: "08:00",
            keywordDiffculty: kw.difficulty.toString(),
            keywordSearchVolume: kw.searchVolume.toString(),
            keywordCategory: category,
            keywordIntent: intent,
            keywordInstructions: contentType,
            userId: userId,
            keywordCpc: kw.cpc,
            keywordCompetition: kw.competition,
            keywordMonthlySearches: kw.monthlySearches,
            keywordClicks: kw.clicks,
            keywordImpressions: kw.impressions,
            keywordCTR: kw.ctr,
            keywordTrend: JSON.stringify(kw.trend),
            keywordDataUpdatedAt: new Date().toISOString(),
          };
        })
        .filter((kw): kw is NonNullable<typeof kw> => kw !== null);

      keywordPlan.push(...additionalKeywords);
      console.log(
        `✅ Added ${additionalKeywords.length} keywords to complete 30-day plan`
      );
    }

    // Final check - must have exactly 30
    if (keywordPlan.length !== 30) {
      console.error(
        `❌ CRITICAL: Expected exactly 30 keywords, got ${keywordPlan.length}. Truncating or filling as needed.`
      );
      // Truncate to 30 if more, or this should not happen
      while (keywordPlan.length < 30) {
        // Emergency fallback - duplicate last keyword if needed (should never happen)
        const lastKeyword = keywordPlan[keywordPlan.length - 1];
        if (lastKeyword && lastKeyword.publishDate) {
          const newKeyword = { ...lastKeyword };
          const newDate = new Date(
            new Date(newKeyword.publishDate).getTime() +
              keywordPlan.length * 24 * 60 * 60 * 1000
          );
          const dateStr = newDate.toISOString().split("T")[0];
          if (dateStr) {
            newKeyword.publishDate = dateStr;
            keywordPlan.push(newKeyword);
          } else {
            break; // Can't generate valid date
          }
        } else {
          break; // Can't continue
        }
      }
      // Truncate to exactly 30
      keywordPlan.splice(30);
    }

    console.log(
      `✅ Generated ${keywordPlan.length} keywords with optimized strategy (multi-source, advanced scoring, strategic distribution)`
    );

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

    return result.message;
  } catch (error: any) {
    console.error(
      "❌ DataForSEO-first initial generation failed:",
      error.message
    );
    // Last resort: fallback to original LLM method
    const business = JSON.parse(keywords);
    return await fallbackToLLMGeneration(business, userId);
  }
}

/**
 * Fallback: Original LLM-only generation (when DataForSEO fails)
 */
async function fallbackToLLMGeneration(business: any, userId: string) {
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
        content: `You are an expert SEO Strategist. Generate 30 keyword ideas for an INITIAL 30-day content plan.

IMPORTANT: Your keyword difficulty and search volume will be ESTIMATES only. Real data from DataForSEO API is not available.

Generate keywords based on:
- Business: ${business.businessName} (${business.businessType})
- Description: ${business.businessDescription}
- Location: ${business.businessCity || "N/A"}, ${
          business.businessCountry || "N/A"
        }

Strategic Framework:
- Days 1-10: Low-difficulty long-tail keywords (quick wins)
- Days 11-20: Medium-difficulty keywords (competitive positioning)
- Days 21-30: Higher-difficulty keywords (authority building)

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
        content: `Generate INITIAL 30-day keyword plan. Business: ${JSON.stringify(
          business
        )}`,
      },
    ],
  });

  return response.messages[response.messages.length - 1]?.content;
}
