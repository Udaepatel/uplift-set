import { tool } from "@langchain/core/tools";
import { BASE_WEBSITE_URL } from "../../utils/constants";
import { fetchKeywordDataFromDataForSEO } from "../../utils/dataforseo.utils";
import { KEYWORD_DATA_FOR_DB } from "../../validators/keyword.validation";

export const saveKeywordsToDb = tool(
  async (structuredJson: any) => {
    try {
      const payload = KEYWORD_DATA_FOR_DB.parse(structuredJson);

      // 🆕 CHECK: Does data already have real DataForSEO metrics?
      const hasRealData =
        payload.data[0]?.keywordDataUpdatedAt !== undefined &&
        payload.data[0]?.keywordDataUpdatedAt !== null;

      let enrichedData;

      if (hasRealData) {
        console.log(
          `✅ Tool: Keywords already have REAL DataForSEO metrics (from DataForSEO-first flow), skipping enrichment`
        );
        enrichedData = payload.data;
      } else {
        console.log(
          `⚠️ Tool: Keywords missing real data, enriching with DataForSEO...`
        );

        // Fetch real keyword data from DataForSEO
        const keywords = payload.data.map((item: any) => item.keyword);
        console.log(
          `📊 Tool: Fetching DataForSEO data for ${keywords.length} keywords...`
        );

        const keywordMetrics = await fetchKeywordDataFromDataForSEO(keywords);

        // Enrich keyword data with DataForSEO metrics
        enrichedData = payload.data.map((item: any) => {
          const metrics = keywordMetrics.get(item.keyword);

          // Use DataForSEO data if available, otherwise use provided values (should be real if from DataForSEO-first flow)
          const searchVolume =
            metrics?.searchVolume?.toString() ||
            metrics?.monthlySearches?.toString() ||
            item.keywordSearchVolume;

          // Calculate difficulty from competition (0-1) to percentage (0-100)
          const difficulty = metrics?.competition
            ? Math.round(metrics.competition * 100).toString()
            : item.keywordDiffculty;

          return {
            ...item,
            keywordDiffculty: difficulty,
            keywordSearchVolume: searchVolume,
            // Add DataForSEO metrics
            keywordCpc: metrics?.cpc ?? null,
            keywordCompetition: metrics?.competition ?? null,
            keywordTrend: metrics?.trend ? JSON.stringify(metrics.trend) : null,
            keywordMonthlySearches: metrics?.monthlySearches ?? null,
            keywordClicks: metrics?.clicks ?? null,
            keywordImpressions: metrics?.impressions ?? null,
            keywordCTR: metrics?.ctr ?? null,
            keywordLowTopOfPageBid: metrics?.lowTopOfPageBid ?? null,
            keywordHighTopOfPageBid: metrics?.highTopOfPageBid ?? null,
            keywordDataUpdatedAt: metrics ? new Date().toISOString() : null,
          };
        });

        console.log(
          "✅ Tool: Enriched with DataForSEO data. Sending to API endpoint..."
        );
      }

      const response = await fetch(
        `${BASE_WEBSITE_URL}/api/v1/keyword/upload-keyword`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
            data: enrichedData,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const errorMessage = `API Error (${response.status}): ${
          result.message || "An unknown error occurred"
        }`;
        console.error("Tool: " + errorMessage);
        return errorMessage;
      }

      console.log("Tool: API call successful.", result.message);
      return result.message;
    } catch (error: any) {
      const errorMessage = `Tool execution failed: ${error.message}`;
      console.error(errorMessage);
      return errorMessage;
    }
  },
  {
    name: "save-keyword-info",
    description:
      "This is the final tool to be used. It takes the complete, structured keyword data JSON and saves it to the database by calling the secure API endpoint. If keywords already have DataForSEO metrics (from DataForSEO-first flow), they are saved directly. Otherwise, it fetches real-time keyword metrics from DataForSEO API before saving.",
    schema: KEYWORD_DATA_FOR_DB,
  }
);
