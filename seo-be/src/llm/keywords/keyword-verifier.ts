import { ChatOpenAI } from "@langchain/openai";
import type { BusinessContextAnalysis } from "./business-context-analyzer";

const verifierLLM = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
  model: "gpt-5.1",
  temperature: 0.2,
});

export interface KeywordVerificationResult {
  keyword: string;
  isValid: boolean;
  reason: string;
  relevanceScore: number; // 0-1, how relevant it is to the business
}

/**
 * Verify if a keyword is relevant to the business
 */
export async function verifyKeyword(
  keyword: string,
  business: any,
  businessContext: BusinessContextAnalysis
): Promise<KeywordVerificationResult> {
  const primaryServices = businessContext.services.primary.join(", ");
  const businessType = business.businessType || "";
  const businessDescription = business.businessDescription || "";
  const businessName = business.businessName || "";

  const prompt = `You are a keyword verification agent. Your task is to verify if a keyword is relevant and appropriate for a specific business.

BUSINESS INFORMATION:
- Business Name: ${businessName}
- Business Type: ${businessType}
- Business Description: ${businessDescription}
- Primary Services/Products: ${primaryServices}
- Business Model: ${businessContext.businessModel.type} (Location Dependent: ${businessContext.businessModel.isLocationDependent})
- Industry: ${businessContext.market.industry.vertical}
- Target Customers: ${businessContext.market.customerSegment.primary}

KEYWORD TO VERIFY: "${keyword}"

VERIFICATION CRITERIA:
1. **Business Relevance**: Does the keyword relate to the primary services/products: ${primaryServices}?
2. **Industry Alignment**: Does it match the industry: ${businessContext.market.industry.vertical}?
3. **Business Model Fit**: 
   - For PRODUCT businesses: Does it focus on product features, reviews, comparisons, buying guides? (NO location terms)
   - For SERVICE businesses: Does it relate to the services offered? (Location may be relevant if location-dependent)
4. **Location Appropriateness**:
   ${businessContext.businessModel.isLocationDependent
     ? `- For SERVICE businesses: Location terms are acceptable if relevant`
     : `- For PRODUCT businesses: REJECT if contains location terms (city names, "near me", "in [location]")`
   }
5. **Specificity**: Is it specific to what this business sells/offers, or is it too generic?
6. **Competitor References**: Does it mention other companies/brands that are NOT this business?

OUTPUT FORMAT:
Return ONLY a valid JSON object:
{
  "isValid": true | false,
  "reason": "Brief explanation (1-2 sentences)",
  "relevanceScore": 0.0-1.0 (1.0 = perfectly relevant, 0.0 = not relevant)
}

CRITICAL RULES:
- Return ONLY valid JSON, no markdown, no code blocks
- If keyword mentions other companies/brands (not this business), isValid = false
- If keyword is too generic and doesn't relate to services/products, isValid = false
- For PRODUCT businesses: If keyword contains location terms, isValid = false
- relevanceScore should reflect how well the keyword matches the business services/products
- Be strict but fair - keywords should be clearly related to what the business offers`;

  try {
    const response = await verifierLLM.invoke([
      {
        role: "system",
        content:
          "You are a keyword verification agent. Verify if keywords are relevant to specific businesses. Return ONLY valid JSON with isValid, reason, and relevanceScore fields.",
      },
      { role: "user", content: prompt },
    ]);

    const content =
      typeof response.content === "string"
        ? response.content
        : JSON.stringify(response.content);

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        keyword,
        isValid: false,
        reason: "Failed to parse verification response",
        relevanceScore: 0,
      };
    }

    const result = JSON.parse(jsonMatch[0]) as {
      isValid: boolean;
      reason: string;
      relevanceScore: number;
    };

    return {
      keyword,
      isValid: result.isValid ?? false,
      reason: result.reason || "No reason provided",
      relevanceScore: Math.max(0, Math.min(1, result.relevanceScore || 0)),
    };
  } catch (error: any) {
    console.error(`❌ Keyword verification failed for "${keyword}":`, error);
    return {
      keyword,
      isValid: false,
      reason: `Verification error: ${error.message}`,
      relevanceScore: 0,
    };
  }
}

/**
 * Verify multiple keywords in parallel
 */
export async function verifyKeywords(
  keywords: string[],
  business: any,
  businessContext: BusinessContextAnalysis
): Promise<KeywordVerificationResult[]> {
  console.log(`🔍 Verifying ${keywords.length} keywords for business relevance...`);

  const verificationPromises = keywords.map((keyword) =>
    verifyKeyword(keyword, business, businessContext)
  );

  const results = await Promise.all(verificationPromises);

  const validCount = results.filter((r) => r.isValid).length;
  const invalidCount = results.filter((r) => !r.isValid).length;

  console.log(
    `✅ Verification complete: ${validCount} valid, ${invalidCount} invalid keywords`
  );

  if (invalidCount > 0) {
    console.log("❌ Invalid keywords:");
    results
      .filter((r) => !r.isValid)
      .forEach((r) => {
        console.log(`   - "${r.keyword}": ${r.reason}`);
      });
  }

  return results;
}

