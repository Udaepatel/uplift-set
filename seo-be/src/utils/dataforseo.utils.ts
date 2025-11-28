import fetch from "node-fetch";

// DataForSEO API Configuration
const DATAFORSEO_USERNAME = process.env.DATAFORSEO_USERNAME || "";
const DATAFORSEO_PASSWORD = process.env.DATAFORSEO_PASSWORD || "";
// 🆕 NEW: Support direct base64 string from DataForSEO
const DATAFORSEO_BASE64 = process.env.DATAFORSEO_BASE64 || "";
const DATAFORSEO_API_URL = "https://api.dataforseo.com/v3";

/**
 * Get Base64 encoded credentials for DataForSEO API
 * Supports both methods:
 * 1. Direct base64 string (preferred if available)
 * 2. Username:Password encoding (fallback)
 */
export function getAuthHeader(): string {
  // If base64 string is provided directly, use it
  if (DATAFORSEO_BASE64) {
    return `Basic ${DATAFORSEO_BASE64}`;
  }

  // Otherwise, encode username:password
  if (DATAFORSEO_USERNAME && DATAFORSEO_PASSWORD) {
    const credentials = `${DATAFORSEO_USERNAME}:${DATAFORSEO_PASSWORD}`;
    return `Basic ${Buffer.from(credentials).toString("base64")}`;
  }

  // Return empty if no credentials
  return "";
}

/**
 * Keyword metrics from DataForSEO API
 */
export interface KeywordMetrics {
  searchVolume: number | null;
  competition: number | null; // 0.00 - 1.00
  cpc: number | null; // Cost per click in USD
  monthlySearches: number | null; // Current month search volume
  trend: Array<{ year: number; month: number; searchVolume: number }> | null;
  clicks: number | null; // Estimated monthly clicks
  impressions: number | null; // Estimated monthly impressions
  ctr: number | null; // Click-through rate
  lowTopOfPageBid: number | null;
  highTopOfPageBid: number | null;
}

/**
 * Fetch keyword search volume and metrics from DataForSEO
 * @param keywords Array of keywords to fetch data for
 * @param locationCode Location code (2840 for US, see DataForSEO docs)
 * @param languageCode Language code (default: 'en')
 */
export async function fetchKeywordDataFromDataForSEO(
  keywords: string[],
  locationCode?: number, // Optional - no location filter by default
  languageCode: string = "en"
): Promise<Map<string, KeywordMetrics>> {
  try {
    if (!DATAFORSEO_BASE64 && (!DATAFORSEO_USERNAME || !DATAFORSEO_PASSWORD)) {
      console.warn(
        "⚠️ DataForSEO credentials not configured. Skipping API call."
      );
      return new Map();
    }

    if (keywords.length === 0) {
      console.warn("⚠️ No keywords provided to DataForSEO");
      return new Map();
    }

    console.log(
      `📊 Fetching DataForSEO data for ${keywords.length} keywords${
        locationCode
          ? ` (location: ${locationCode})`
          : " (global - no location filter)"
      }...`
    );

    // 🚀 OPTIMIZATION: Handle large batches by splitting if needed
    // DataForSEO supports up to 1000 keywords per request
    const MAX_BATCH_SIZE = 1000;
    const keywordMap = new Map<string, KeywordMetrics>();

    if (keywords.length <= MAX_BATCH_SIZE) {
      // Single batch - fetch directly
      const requestPayload: any = {
        keywords: keywords,
        language_code: languageCode,
      };

      if (locationCode !== undefined && locationCode !== null) {
        requestPayload.location_code = locationCode;
      }

      const response = await fetch(
        `${DATAFORSEO_API_URL}/keywords_data/google_ads/search_volume/live`,
        {
          method: "POST",
          headers: {
            Authorization: getAuthHeader(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify([requestPayload]),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          `❌ DataForSEO API error: ${response.status} - ${errorText}`
        );
        throw new Error(
          `DataForSEO API error: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();

      // 🆕 LOG: Raw API response structure
      console.log(
        `📥 DataForSEO API Response:`,
        JSON.stringify(
          {
            tasksCount: data?.tasks?.length || 0,
            firstTaskResults: data?.tasks?.[0]?.result?.length || 0,
            sampleResult: data?.tasks?.[0]?.result?.[0] || null,
          },
          null,
          2
        )
      );

      // Parse response
      if (data?.tasks?.[0]?.result) {
        for (const item of data.tasks[0].result) {
          const keyword = item.keyword;
          const monthlySearches =
            item.monthly_searches &&
            Array.isArray(item.monthly_searches) &&
            item.monthly_searches.length > 0
              ? item.monthly_searches[item.monthly_searches.length - 1]
                  ?.search_volume ?? null
              : null;

          const trend =
            item.monthly_searches &&
            Array.isArray(item.monthly_searches) &&
            item.monthly_searches.length > 0
              ? item.monthly_searches.map((ms: any) => ({
                  year: ms.year || 0,
                  month: ms.month || 0,
                  searchVolume: ms.search_volume || 0,
                }))
              : null;

          const competition = item.competition_index
            ? item.competition_index / 100
            : null;

          const keywordData = {
            searchVolume: item.search_volume ?? null,
            competition: competition,
            cpc: item.cpc ?? null,
            monthlySearches: monthlySearches,
            trend: trend,
            clicks: item.clicks ?? null,
            impressions: item.impressions ?? null,
            ctr: item.ctr ?? null,
            lowTopOfPageBid: item.low_top_of_page_bid ?? null,
            highTopOfPageBid: item.high_top_of_page_bid ?? null,
          };

          keywordMap.set(keyword, keywordData);
        }
      }
    } else {
      // 🚀 OPTIMIZATION: Split into batches and fetch in parallel
      console.log(
        `📊 Splitting ${keywords.length} keywords into ${Math.ceil(
          keywords.length / MAX_BATCH_SIZE
        )} batches for parallel fetching...`
      );

      const batches: string[][] = [];
      for (let i = 0; i < keywords.length; i += MAX_BATCH_SIZE) {
        batches.push(keywords.slice(i, i + MAX_BATCH_SIZE));
      }

      // Fetch all batches in parallel using Promise.all
      const batchPromises = batches.map((batch) =>
        fetchKeywordDataFromDataForSEO(batch, locationCode, languageCode)
      );

      const batchResults = await Promise.all(batchPromises);

      // Merge all results into single map
      for (const batchMap of batchResults) {
        for (const [keyword, metrics] of batchMap) {
          keywordMap.set(keyword, metrics);
        }
      }

      console.log(
        `✅ Merged ${batchResults.length} batches into ${keywordMap.size} total keywords`
      );
    }

    console.log(
      `✅ Successfully fetched DataForSEO data for ${keywordMap.size} keywords`
    );
    return keywordMap;
  } catch (error: any) {
    console.error("❌ DataForSEO API error:", error.message || error);
    return new Map();
  }
}

/**
 * Get related keywords from DataForSEO
 * Endpoint: /v3/keywords_data/google_ads/keywords_for_keywords/live
 */
export async function fetchRelatedKeywordsFromDataForSEO(
  seedKeywords: string[],
  locationCode: number = 2840,
  languageCode: string = "en",
  limit: number = 100
): Promise<string[]> {
  try {
    if (!DATAFORSEO_BASE64 && (!DATAFORSEO_USERNAME || !DATAFORSEO_PASSWORD)) {
      return [];
    }

    const response = await fetch(
      `${DATAFORSEO_API_URL}/keywords_data/google_ads/keywords_for_keywords/live`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          {
            keywords: seedKeywords,
            location_code: locationCode,
            language_code: languageCode,
            limit: limit,
          },
        ]),
      }
    );

    if (!response.ok) {
      throw new Error(`DataForSEO API error: ${response.status}`);
    }

    const data = await response.json();
    const relatedKeywords: string[] = [];

    if (data?.tasks?.[0]?.result) {
      for (const item of data.tasks[0].result) {
        if (item.keyword && !seedKeywords.includes(item.keyword)) {
          relatedKeywords.push(item.keyword);
        }
      }
    }

    return relatedKeywords;
  } catch (error) {
    console.error("❌ DataForSEO related keywords error:", error);
    return [];
  }
}

/**
 * Get related keywords with difficulty and metrics from DataForSEO
 * Returns related keywords with their relationship to seed keywords
 */
export async function getRelatedKeywordsWithDifficulty(
  seedKeywords: string[],
  locationCode: number,
  languageCode: string,
  maxResults: number
): Promise<
  Array<{
    keyword: string;
    difficulty: number;
    searchVolume: number;
    relatedTo: string;
    metrics: KeywordMetrics;
  }>
> {
  try {
    if (!DATAFORSEO_BASE64 && (!DATAFORSEO_USERNAME || !DATAFORSEO_PASSWORD)) {
      console.warn("⚠️ DataForSEO credentials not configured");
      return [];
    }

    if (seedKeywords.length === 0) {
      return [];
    }

    console.log(
      `🔍 Fetching related keywords with difficulty for ${seedKeywords.length} seed keywords...`
    );

    const relatedKeywordsMap = new Map<
      string,
      {
        keyword: string;
        difficulty: number;
        searchVolume: number;
        relatedTo: string;
        metrics: KeywordMetrics;
      }
    >();

    for (const seedKeyword of seedKeywords.slice(0, 10)) {
      try {
        const response = await fetch(
          `${DATAFORSEO_API_URL}/keywords_data/google_ads/keywords_for_keywords/live`,
          {
            method: "POST",
            headers: {
              Authorization: getAuthHeader(),
              "Content-Type": "application/json",
            },
            body: JSON.stringify([
              {
                keywords: [seedKeyword],
                location_code: locationCode,
                language_code: languageCode,
                limit: Math.min(50, maxResults),
              },
            ]),
          }
        );

        if (!response.ok) {
          console.warn(
            `⚠️ Failed to fetch related keywords for "${seedKeyword}": ${response.status}`
          );
          continue;
        }

        const data = await response.json();

        if (data?.tasks?.[0]?.result) {
          for (const item of data.tasks[0].result) {
            if (!item.keyword || seedKeywords.includes(item.keyword)) {
              continue;
            }

            const keywordLower = item.keyword.toLowerCase();
            if (relatedKeywordsMap.has(keywordLower)) {
              continue;
            }

            const searchVolume = item.search_volume || 0;
            const difficulty = item.competition_index || 0;
            const competition = difficulty / 100;

            const metrics: KeywordMetrics = {
              searchVolume: searchVolume,
              competition: competition,
              cpc: item.cpc || null,
              monthlySearches: searchVolume,
              trend:
                item.monthly_searches && Array.isArray(item.monthly_searches)
                  ? item.monthly_searches.map((ms: any) => ({
                      year: ms.year || 0,
                      month: ms.month || 0,
                      searchVolume: ms.search_volume || 0,
                    }))
                  : null,
              clicks: item.clicks || null,
              impressions: item.impressions || null,
              ctr: item.ctr || null,
              lowTopOfPageBid: item.low_top_of_page_bid || null,
              highTopOfPageBid: item.high_top_of_page_bid || null,
            };

            relatedKeywordsMap.set(keywordLower, {
              keyword: item.keyword,
              difficulty: difficulty,
              searchVolume: searchVolume,
              relatedTo: seedKeyword,
              metrics: metrics,
            });

            if (relatedKeywordsMap.size >= maxResults) {
              break;
            }
          }
        }

        if (relatedKeywordsMap.size >= maxResults) {
          break;
        }
      } catch (error: any) {
        console.warn(
          `⚠️ Error fetching related keywords for "${seedKeyword}": ${error.message}`
        );
        continue;
      }
    }

    const results = Array.from(relatedKeywordsMap.values());
    console.log(
      `✅ Found ${results.length} related keywords with difficulty metrics`
    );

    return results;
  } catch (error: any) {
    console.error("❌ DataForSEO related keywords with difficulty error:", error);
    return [];
  }
}

/**
 * Get real keyword suggestions with full metrics from DataForSEO
 * This is the PRIMARY keyword source - replaces LLM keyword invention
 */
export async function getKeywordSuggestionsWithMetrics(
  seedKeywords: string[],
  locationCode?: number, // Optional - no location filter by default
  languageCode: string = "en",
  limit: number = 200
): Promise<
  Array<{
    keyword: string;
    searchVolume: number;
    competition: number;
    cpc: number;
    difficulty: number;
    monthlySearches: number;
    clicks: number;
    impressions: number;
    ctr: number;
    trend: Array<{ year: number; month: number; searchVolume: number }>;
  }>
> {
  try {
    if (!DATAFORSEO_USERNAME && !DATAFORSEO_PASSWORD && !DATAFORSEO_BASE64) {
      console.warn("⚠️ DataForSEO credentials not configured");
      return [];
    }

    console.log(
      `🔍 Getting REAL keyword suggestions from DataForSEO for: ${seedKeywords
        .slice(0, 3)
        .join(", ")}${
        locationCode
          ? ` (location: ${locationCode})`
          : " (global - no location filter)"
      }...`
    );

    // Build request payload - only include location_code if provided
    const requestPayload: any = {
      keywords: seedKeywords,
      language_code: languageCode,
      limit: limit,
      sort_by: "search_volume", // Get high-volume keywords first
      include_seed_keyword: false,
    };

    // Only add location_code if explicitly provided
    if (locationCode !== undefined && locationCode !== null) {
      requestPayload.location_code = locationCode;
    }

    const response = await fetch(
      `${DATAFORSEO_API_URL}/keywords_data/google_ads/keywords_for_keywords/live`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify([requestPayload]),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `❌ DataForSEO API error: ${response.status} - ${errorText}`
      );
      throw new Error(
        `DataForSEO API error: ${response.status} - ${errorText}`
      );
    }

    const data = await response.json();
    const suggestions: Array<any> = [];

    if (data?.tasks?.[0]?.result) {
      for (const item of data.tasks[0].result) {
        // ✅ FIX: DataForSEO returns data at root level, NOT in keyword_info
        // Only include keywords with actual search volume
        const searchVolume = item.search_volume || 0;
        if (searchVolume > 0) {
          const monthlySearches =
            item.monthly_searches &&
            Array.isArray(item.monthly_searches) &&
            item.monthly_searches.length > 0
              ? item.monthly_searches[item.monthly_searches.length - 1]
                  ?.search_volume || searchVolume
              : searchVolume;

          // Convert competition_index (0-100) to decimal (0-1)
          const competition = item.competition_index
            ? item.competition_index / 100
            : 0;

          suggestions.push({
            keyword: item.keyword,
            searchVolume: searchVolume, // ✅ FIXED: Read from root
            competition: competition, // ✅ FIXED: Use competition_index
            cpc: item.cpc || 0, // ✅ FIXED: Read from root
            difficulty: item.competition_index || 0, // ✅ FIXED: 0-100 scale
            monthlySearches: monthlySearches,
            clicks: item.clicks || 0,
            impressions: item.impressions || 0,
            ctr: item.ctr || 0,
            trend:
              item.monthly_searches && Array.isArray(item.monthly_searches)
                ? item.monthly_searches.map((ms: any) => ({
                    year: ms.year || 0,
                    month: ms.month || 0,
                    searchVolume: ms.search_volume || 0,
                  }))
                : [],
          });
        }
      }
    }

    console.log(
      `✅ Found ${suggestions.length} REAL keywords with actual search data from DataForSEO`
    );
    return suggestions;
  } catch (error: any) {
    console.error("❌ DataForSEO keyword discovery error:", error.message);
    return [];
  }
}

/**
 * Get real competitors from DataForSEO SERP analysis
 * Analyzes top ranking domains for target keywords
 */
export async function getCompetitorsFromDataForSEO(
  targetKeywords: string[],
  locationCode: number = 2840,
  limit: number = 10
): Promise<Array<{ name: string; url: string; domain: string }>> {
  try {
    if (!DATAFORSEO_USERNAME && !DATAFORSEO_PASSWORD && !DATAFORSEO_BASE64) {
      console.warn(
        "⚠️ DataForSEO credentials not configured for competitor analysis"
      );
      return [];
    }

    console.log(
      `🔍 Finding real competitors for ${targetKeywords.length} keywords via DataForSEO SERP...`
    );

    // Use top 3 keywords to find competitors
    const seedKeywords = targetKeywords.slice(0, 3);

    const response = await fetch(
      `${DATAFORSEO_API_URL}/serp/google/organic/live/advanced`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          seedKeywords.map((keyword) => ({
            keyword: keyword,
            location_code: locationCode,
            language_code: "en",
            depth: 20, // Get top 20 results
            device: "desktop",
            os: "windows",
          }))
        ),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `❌ DataForSEO SERP API error: ${response.status} - ${errorText}`
      );
      return [];
    }

    const data = await response.json();
    const competitorMap = new Map<
      string,
      { name: string; url: string; domain: string; count: number }
    >();

    // Process SERP results from all keywords
    if (data?.tasks) {
      for (const task of data.tasks) {
        if (task?.result?.[0]?.items) {
          for (const item of task.result[0].items) {
            if (item.type === "organic" && item.domain && item.url) {
              const domain = item.domain.toLowerCase();
              const existing = competitorMap.get(domain);

              if (existing) {
                existing.count += 1; // Track how many times this domain appears
              } else {
                competitorMap.set(domain, {
                  name: item.title || domain.split(".")[0] || domain,
                  url: item.url,
                  domain: domain,
                  count: 1,
                });
              }
            }
          }
        }
      }
    }

    // Sort by frequency (domains appearing in multiple SERPs are more relevant competitors)
    const competitors = Array.from(competitorMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
      .map((c) => ({
        name: c.name,
        url: c.url,
        domain: c.domain,
      }));

    console.log(
      `✅ Found ${competitors.length} real competitors from SERP analysis`
    );
    return competitors;
  } catch (error: any) {
    console.error("❌ DataForSEO competitor analysis error:", error.message);
    return [];
  }
}

/**
 * Get real domain rankings and visibility from DataForSEO
 */
export async function getDomainRankingsFromDataForSEO(
  domain: string,
  targetKeywords: string[],
  locationCode: number = 2840
): Promise<{
  averagePosition: number | null;
  visibility: number | null; // 0-100 scale
  rankingKeywords: Array<{ keyword: string; position: number }>;
}> {
  try {
    if (!DATAFORSEO_USERNAME && !DATAFORSEO_PASSWORD && !DATAFORSEO_BASE64) {
      console.warn(
        "⚠️ DataForSEO credentials not configured for ranking analysis"
      );
      return {
        averagePosition: null,
        visibility: null,
        rankingKeywords: [],
      };
    }

    // Use top 5 keywords to check rankings
    const seedKeywords = targetKeywords.slice(0, 5);

    const response = await fetch(
      `${DATAFORSEO_API_URL}/serp/google/organic/live/advanced`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          seedKeywords.map((keyword) => ({
            keyword: keyword,
            location_code: locationCode,
            language_code: "en",
            depth: 100, // Check top 100 positions
            device: "desktop",
            os: "windows",
          }))
        ),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `❌ DataForSEO ranking API error: ${response.status} - ${errorText}`
      );
      return {
        averagePosition: null,
        visibility: null,
        rankingKeywords: [],
      };
    }

    const data = await response.json();
    const rankingKeywords: Array<{ keyword: string; position: number }> = [];
    let totalPosition = 0;
    let rankedCount = 0;

    if (data?.tasks) {
      for (let i = 0; i < data.tasks.length; i++) {
        const task = data.tasks[i];
        const keyword = seedKeywords[i];

        if (keyword && task?.result?.[0]?.items) {
          for (const item of task.result[0].items) {
            if (
              item.type === "organic" &&
              item.domain &&
              item.domain.toLowerCase().includes(domain.toLowerCase())
            ) {
              const position = item.rank_group || item.rank_absolute || 0;
              rankingKeywords.push({
                keyword: keyword,
                position: position,
              });
              totalPosition += position;
              rankedCount += 1;
              break; // Found ranking for this keyword
            }
          }
        }
      }
    }

    const averagePosition =
      rankedCount > 0 ? Math.round(totalPosition / rankedCount) : null;

    // Calculate visibility score (inverse of average position, scaled 0-100)
    // Lower position = higher visibility
    const visibility = averagePosition
      ? Math.max(0, Math.round(100 - averagePosition * 5)) // Scale: position 1 = 95%, position 10 = 50%, position 20 = 0%
      : null;

    console.log(
      `✅ Domain rankings: ${rankedCount}/${
        seedKeywords.length
      } keywords ranked, avg position: ${
        averagePosition || "N/A"
      }, visibility: ${visibility || "N/A"}%`
    );

    return {
      averagePosition,
      visibility,
      rankingKeywords,
    };
  } catch (error: any) {
    console.error("❌ DataForSEO ranking analysis error:", error.message);
    return {
      averagePosition: null,
      visibility: null,
      rankingKeywords: [],
    };
  }
}

export async function getRelatedDomainsFromDataForSEO(
  domain: string,
  limit: number = 10
): Promise<Array<{ name: string; url: string; domain: string }>> {
  try {
    if (!DATAFORSEO_USERNAME && !DATAFORSEO_PASSWORD && !DATAFORSEO_BASE64) {
      console.warn(
        "⚠️ DataForSEO credentials not configured for domain analysis"
      );
      return [];
    }

    console.log(`🔍 Finding related domains/competitors for: ${domain}`);

    const response = await fetch(
      `${DATAFORSEO_API_URL}/domain_analytics/google/competitors/live`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          {
            target: domain,
            location_code: 2124, // Canada
            language_code: "en",
            limit: limit,
          },
        ]),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      const errorData = JSON.parse(errorText);

      // Check if it's a 404 - means endpoint not available in subscription
      if (response.status === 404 || errorData?.status_code === 40400) {
        console.warn(
          `⚠️ DataForSEO Domain Analytics endpoint not available (may require upgraded subscription). Using SERP-based competitor discovery instead.`
        );
        return [];
      }

      console.error(
        `❌ DataForSEO domain analytics error: ${response.status} - ${errorText}`
      );
      return [];
    }

    const data = await response.json();
    const competitors: Array<{ name: string; url: string; domain: string }> =
      [];

    if (data?.tasks?.[0]?.result) {
      for (const item of data.tasks[0].result) {
        if (item.domain && item.domain !== domain) {
          // Validate domain has TLD before using it
          const domainStr = item.domain;
          if (
            domainStr.includes(".") &&
            domainStr.split(".").pop()!.length >= 2
          ) {
            competitors.push({
              name: domainStr.split(".")[0] || domainStr,
              url: `https://${domainStr}`,
              domain: domainStr,
            });
          }
        }
      }
    }

    console.log(
      `✅ Found ${competitors.length} related domains from DataForSEO`
    );
    return competitors;
  } catch (error: any) {
    console.error("❌ DataForSEO related domains error:", error.message);
    return [];
  }
}

/**
 * Get keywords for a domain/website from DataForSEO
 * Endpoint: /v3/keywords_data/google_ads/keywords_for_site/live
 * This is the BEST way to get relevant keywords - DataForSEO analyzes the site directly
 */
export async function getKeywordsForDomainFromDataForSEO(
  domain: string,
  locationCode?: number, // Optional - no location filter by default
  languageCode: string = "en",
  limit: number = 200
): Promise<
  Array<{
    keyword: string;
    searchVolume: number;
    competition: number;
    cpc: number;
    difficulty: number;
    monthlySearches: number;
    clicks: number;
    impressions: number;
    ctr: number;
    trend: Array<{ year: number; month: number; searchVolume: number }>;
  }>
> {
  try {
    if (!DATAFORSEO_BASE64 && (!DATAFORSEO_USERNAME || !DATAFORSEO_PASSWORD)) {
      console.warn("⚠️ DataForSEO credentials not configured");
      return [];
    }

    // Remove protocol and www from domain
    const cleanDomain = domain
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]; // Remove paths

    console.log(
      `🌐 Getting keywords for domain from DataForSEO: ${cleanDomain}${
        locationCode
          ? ` (location: ${locationCode})`
          : " (global - no location filter)"
      }`
    );

    const requestPayload: any = {
      target: cleanDomain,
      language_code: languageCode,
      limit: limit,
      sort_by: "search_volume",
      date_from: null,
      date_to: null,
      include_serp_info: false,
      include_subdomains: false,
    };

    if (locationCode !== undefined && locationCode !== null) {
      requestPayload.location_code = locationCode;
    }

    const response = await fetch(
      `${DATAFORSEO_API_URL}/keywords_data/google_ads/keywords_for_site/live`,
      {
        method: "POST",
        headers: {
          Authorization: getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify([requestPayload]), // ✅ FIX: Use the properly built payload
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `❌ DataForSEO Keywords For Site API error: ${response.status} - ${errorText}`
      );
      return [];
    }

    const data = await response.json();
    const keywords: Array<any> = [];

    if (data?.tasks?.[0]?.result) {
      for (const item of data.tasks[0].result) {
        // ✅ FIX: Read metrics directly from root 'item', not item.keyword_info
        // The /keywords_for_site/live endpoint returns data at root level
        const searchVolume = item.search_volume || 0;

        if (searchVolume > 0) {
          const monthlySearches =
            item.monthly_searches &&
            Array.isArray(item.monthly_searches) &&
            item.monthly_searches.length > 0
              ? item.monthly_searches[item.monthly_searches.length - 1]
                  ?.search_volume || searchVolume
              : searchVolume;

          // Handle competition: prefer competition_index (0-100), convert to 0-1 for competition field
          // If competition_index not available, use competition (assumed 0-1)
          const competitionIndex = item.competition_index;
          const competition =
            competitionIndex !== undefined && competitionIndex !== null
              ? competitionIndex / 100 // Convert 0-100 to 0-1
              : item.competition ?? 0; // Use competition if available (already 0-1)

          const difficulty =
            competitionIndex !== undefined && competitionIndex !== null
              ? competitionIndex // Keep as 0-100 for difficulty
              : Math.round((competition || 0) * 100); // Convert 0-1 to 0-100 if using competition

          keywords.push({
            keyword: item.keyword,
            searchVolume: searchVolume,
            competition: competition,
            cpc: item.cpc || 0, // ✅ FIX: Read from item.cpc
            difficulty: difficulty,
            monthlySearches: monthlySearches,
            clicks: item.clicks || 0,
            impressions: item.impressions || 0,
            ctr: item.ctr || 0,
            trend:
              item.monthly_searches && // ✅ FIX: Read from item.monthly_searches
              Array.isArray(item.monthly_searches)
                ? item.monthly_searches.map((ms: any) => ({
                    year: ms.year || 0,
                    month: ms.month || 0,
                    searchVolume: ms.search_volume || 0,
                  }))
                : [],
          });
        }
      }
    }

    console.log(
      `✅ Found ${keywords.length} keywords for domain ${cleanDomain} with real search data from DataForSEO`
    );
    return keywords;
  } catch (error: any) {
    console.error("❌ DataForSEO Keywords For Site error:", error.message);
    return [];
  }
}
