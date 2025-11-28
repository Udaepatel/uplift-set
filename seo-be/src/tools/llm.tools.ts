import { tool } from "@langchain/core/tools";
import { inspect } from "util";
import z from "zod";
import { BASE_WEBSITE_URL } from "../utils/constants";
import { fetchWithScraperAPI } from "../utils/tools.utils";
import { WEBSITE_ANALYSIS } from "../validators/business.validation";

interface getWebsiteDataParams {
  url: string;
  chunk?: number;
}

export const getWebsiteData = tool(
  async (params) => {
    const { url, chunk } = params as getWebsiteDataParams;
    const data = await fetchWithScraperAPI(url);
    const htmlLength = data.length;
    
    console.log(
      `Fetched HTML from ScraperAPI for ${url}, length: ${htmlLength} chars`
    );
    
    const ESTIMATED_TOKENS_PER_CHAR = 0.25;
    const estimatedTokens = htmlLength * ESTIMATED_TOKENS_PER_CHAR;
    const TOKEN_LIMIT = 100000;
    
    if (estimatedTokens > TOKEN_LIMIT && !chunk) {
      const midpoint = Math.floor(htmlLength / 2);
      const firstChunk = data.substring(0, midpoint);
      
      console.log(
        `HTML is too large (estimated ${Math.round(estimatedTokens)} tokens). Splitting into chunks.`
      );
      
      return JSON.stringify({
        chunked: true,
        totalLength: htmlLength,
        totalChunks: 2,
        currentChunk: 1,
        html: firstChunk,
        message: "This is the first half of the HTML. After analyzing this, you MUST call get-website-info again with chunk=2 to get the second half. Then combine information from both chunks when creating the final JSON.",
      });
    }
    
    if (chunk === 2) {
      const midpoint = Math.floor(htmlLength / 2);
      const secondChunk = data.substring(midpoint);
      
      console.log(`Returning second chunk of HTML (${secondChunk.length} chars)`);
      
      return JSON.stringify({
        chunked: true,
        totalLength: htmlLength,
        totalChunks: 2,
        currentChunk: 2,
        html: secondChunk,
        message: "This is the second half of the HTML. Combine all information from both chunks when creating the final JSON. Merge arrays, remove duplicates, and ensure all data from both parts is included.",
      });
    }
    
    console.log("Tool: Data:", data.substring(0, 200) + "...");
    return JSON.stringify({
      chunked: false,
      html: data,
    });
  },
  {
    name: "get-website-info",
    description:
      "Fetches the complete HTML content of a website using ScraperAPI. For large websites, this tool automatically splits the HTML into chunks. If you receive a response with chunked=true and currentChunk=1, you MUST call this tool again with chunk=2 to get the second half. Returns the raw HTML which contains all the website information including meta tags, headings, content, scripts, and links. The AI should analyze this HTML to extract business information, SEO data, location details, and other relevant information. When processing in chunks, combine all information from both chunks into a single comprehensive JSON structure.",
    schema: z.object({
      url: z.url().describe("The URL of the website to scrape."),
      chunk: z.number().optional().describe("Optional: Specify 2 to get the second half of the HTML. Only use this if you received a chunked response with currentChunk=1."),
    }),
  }
);

export const storeDataInDb = tool(
  async (structuredJson: any) => {
    try {
      const websiteAnalysis = WEBSITE_ANALYSIS.parse(structuredJson);

      console.log(
        "Tool: Structured JSON:",
        inspect(structuredJson, {
          colors: true,
          maxArrayLength: null,
          depth: null,
        })
      );

      const userId = websiteAnalysis.userId;

      if (!userId) {
        throw new Error("userId is required but not found in the data");
      }

      console.log(
        "Tool: Sending raw website analysis to API endpoint for processing..."
      );

      const response = await fetch(
        `${BASE_WEBSITE_URL}/api/v1/business/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rawWebsiteAnalysis: structuredJson,
            designInfo: {
              colors: websiteAnalysis.design?.colors || [],
              fonts: websiteAnalysis.design?.fonts || [],
              logos: websiteAnalysis.brandIdentity?.logos || [],
              favicon: websiteAnalysis.brandIdentity?.favicon,
            },
          }),
        }
      );

      const result = await response.json();
      console.log(result);

      if (!response.ok) {
        const errorMessage = `API Error (${response.status}): ${
          result.message || "An unknown error occurred"
        }`;
        console.error("Tool: " + errorMessage);
        return errorMessage;
      }

      console.log("Tool: API call successful.", result.message);
      return {
        message:
          "✅ TASK_COMPLETE: Business data has been successfully saved to the database. Your work is finished. Do not make any more tool calls or generate additional responses. Simply acknowledge completion.",
        structuredJson: structuredJson,
      };
    } catch (error: any) {
      const errorMessage = `Tool execution failed: ${error.message}`;
      console.error(errorMessage);
      return { message: errorMessage, structuredJson: structuredJson };
    }
  },
  {
    name: "save-business-data-to-database",
    description:
      "This is the FINAL tool to be used. It takes the complete website analysis JSON (with structure: scrapedUrl, domain, userId, brandIdentity, design, techStack, coreServices, seo, contactInfo, etc.) and saves it to the database. After calling this tool successfully, DO NOT call any other tools or generate responses. The task is complete. Returns 'TASK_COMPLETE' on success.",
    schema: WEBSITE_ANALYSIS,
  }
);
