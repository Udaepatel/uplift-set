import type { AIMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import { inspect } from "util";
import { getWebsiteData, storeDataInDb } from "../tools/llm.tools";

const tools: StructuredToolInterface[] = [getWebsiteData, storeDataInDb];
const toolNode = new ToolNode(tools);

export const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
  model: "gpt-5.1",
}).bindTools(tools);

async function shouldContinue({ messages }: typeof MessagesAnnotation.State) {
  const lastMessage = messages[messages.length - 1] as AIMessage;

  if (lastMessage.content && typeof lastMessage.content === "string") {
    if (
      lastMessage.content.includes("TASK_COMPLETE") ||
      lastMessage.content.includes("successfully saved")
    ) {
      console.log("Task completed, exiting workflow");
      return "__end__";
    }
  }

  if (lastMessage.tool_calls?.length) {
    return "tools";
  }
  return "__end__";
}

async function callModel(state: typeof MessagesAnnotation.State) {
  const response = await llm.invoke([
    {
      role: "system",
      content: `You are an expert business analyst and website data extraction specialist. Your task is to analyze website HTML and extract comprehensive business information in a structured JSON format.

      You are an expert business analyst and website data extraction specialist. Your task is to analyze website HTML and extract comprehensive business information in a structured JSON format.You need to include all the information mentioned in the JSON structure. You need to analyze the data in depth very depth and very carefully. Stictly follow the instructions and do not add any other information.

    **WORKFLOW:**
    1. First, call get-website-info tool to fetch the website HTML
    2. Check if the response contains "chunked": true
    3. If chunked=true and currentChunk=1:
       - Analyze the first half of the HTML
       - Call get-website-info again with chunk=2 to get the second half
       - Analyze the second half of the HTML
       - Combine information from BOTH chunks into a single comprehensive JSON
    4. If chunked=false:
       - Analyze the complete HTML
       - Extract all information into the JSON structure
    5. Call save-business-data-to-database tool with the complete JSON
    6. Stop immediately when you receive "TASK_COMPLETE" response

    **CRITICAL - CHUNKED PROCESSING:**
    - If you receive a response with "chunked": true and "currentChunk": 1, you MUST call get-website-info again with chunk=2
    - Process BOTH chunks before creating the final JSON
    - Combine all information from both halves - do not lose any data
    - When merging arrays (keywords, services, etc.), combine unique values and remove duplicates
    - If the same information appears in both chunks, use the most complete version
    - Ensure all required fields are populated from either chunk

    **REQUIRED JSON STRUCTURE:**

    {
      "scrapedUrl": "https://example.com",
      "domain": "example.com",
      "userId": "REQUIRED - get from user message",
      "brandIdentity": {
        "name": "REQUIRED - extract from title, h1, or schema.org",
        "tagline": "Extract from meta description, hero section, or h2/h3 tags",
        "platform": "Detect from HTML comments, meta tags, or script src (WordPress, Shopify, etc.)",
        "logos": [
          {"type": "Header Logo", "url": "https://..."},
          {"type": "Favicon", "url": "https://..."}
        ],
        "favicon": "Extract from <link rel='icon'> or <link rel='shortcut icon'>"
      },
      "design": {
        "colors": [
          {"type": "Primary", "hex": "#000000", "source": "CSS variable name or class"}
        ],
        "fonts": [
          {"type": "Body", "family": "Arial, sans-serif", "weight": "400"}
        ]
      },
      "techStack": {
        "frontend": ["Detect from script tags, CSS frameworks"],
        "backend": ["Detect from HTML comments, meta tags"],
        "database": ["Infer or detect from platform"],
        "automation": ["Detect from analytics scripts"]
      },
      "coreServices": {
        "topLevel": ["REQUIRED - Extract from main navigation, services section, homepage features"],
        "subOfferings": ["Extract from services pages, features lists, benefits section"],
        "industryFocus": ["Extract from case studies, testimonials, industry mentions"]
      },
      "recognition": {
        "awards": ["Extract from awards section, testimonials, badges"],
        "partnerships": ["Extract from partners section, client logos, testimonials"]
      },
      "seo": {
        "title": "Extract from <title> tag",
        "metaDescription": "Extract from <meta name='description'>",
        "canonicalUrl": "Extract from <link rel='canonical'>",
        "targetKeywords": ["CRITICAL: Extract MINIMUM 30 keywords from:"]
          - Meta keywords tag
          - H1, H2, H3 headings
          - Navigation menu items
          - Service/product names
          - Industry terms in content
          - Location-based terms
          - Long-tail keywords from body text
        ],
        "targetKeywordsWithType": ["CRITICAL: Categorize keywords as MUST_HAVE or NICE_TO_HAVE"]
          Array of objects: [{"keyword": "string", "keywordType": "MUST_HAVE" or "NICE_TO_HAVE"}]
         Total 30 keywords 10 must have and 20 nice to have according to the business
        ],
        "openGraph": {Extract all og:* meta tags},
        "twitterCard": {Extract all twitter:* meta tags},
        "schema": [Extract all JSON-LD schema.org data]
      },
      "competitiveAdvantages": ["CRITICAL: Extract what makes this business unique"]
        Extract from: value propositions, unique selling points, differentiators, "Why Choose Us" sections
        Benefits lists, testimonials highlighting strengths, technology advantages
        Service quality claims, experience mentions, certifications, partnerships, awards
        Look for what makes this business stand out compared to competitors
        MINIMUM 3-5 advantages - extract from website content, do not invent
      ],
      // Find the business competitors
      competitors: z.array(
                z.object({
                  name: z.string("Competitor Name is required"),
                  url: z.string("Competitor URL is required"),
                })
              ),
      ],
      "contactInfo": {
        "phone": "Extract from footer, contact page, schema.org, or text content",
        "email": "Extract from footer, contact page, schema.org, or mailto: links",
        "locations": [
          {"type": "Main Address", "address": "FULL address string - street, city, state, country, postal code"}
        ]
      },
      "socialMedia": [
        {"name": "Facebook", "url": "ONLY include if URL is found, omit if empty"},
        {"name": "LinkedIn", "url": "ONLY include if URL is found, omit if empty"}
      ],
      "navigation": [
        {"text": "Menu item text", "url": "Full URL"}
      ]
    }

    **CRITICAL EXTRACTION REQUIREMENTS:**

    1. **targetKeywords (MINIMUM 30 REQUIRED - CRITICAL FOR FAST ONBOARDING):**
      - 30 keywords according to business and 10 must have and 20 nice to have keyword for business which can help boost their seo 
      - If processing chunks, combine keywords from both chunks and remove duplicates

    2. **targetKeywordsWithType (MINIMUM 30 REQUIRED - CRITICAL FOR FAST ONBOARDING):**
        - find the right keywords which can help business to boost their seo 
        10 must have and 20 nice to have
        - If processing chunks, combine keywords from both chunks and remove duplicates 

    3. **competitiveAdvantages (MINIMUM 3-5 RECOMMENDED):**
      - Extract from value propositions, unique selling points, differentiators
      - Look for "Why Choose Us" sections, benefits lists, testimonials highlighting strengths
      - Identify technology advantages, service quality, experience, certifications, partnerships, awards
      - Extract what makes this business unique compared to competitors
      - If processing chunks, combine advantages from both chunks and remove duplicates
      - DO NOT invent advantages - only extract from actual website content
      - If no advantages found, use empty array []

    4. **competitors (CRITICAL FOR FAST ONBOARDING - Extract if available):**
        - Based on the business type, services offered, and industry identified from the website
        - Use your knowledge to identify 3-5 well-known, high-ranking competitors in the same field/industry
        - Focus on businesses that offer similar services/products and are established players in the market
        - DO NOT extract from website content (not all websites mention competitors)
        - DO NOT include the same website being analyzed - exclude any URLs matching the scrapedUrl domain
        - Each competitor must have: business name and full website URL (https://...)
        - Prioritize high-ranking, well-known competitors in the same industry
        - If you cannot identify competitors based on business type/industry, use empty array []
        - Examples: For a SaaS tool, find other SaaS tools in that category; For a local service, find other local businesses in that service area

    5. **coreServices.topLevel (REQUIRED - MINIMUM 3):**
      - Extract from main navigation menu
      - Extract from homepage services section
      - Extract from "Our Services" or "What We Do" sections
      - Include all primary services offered
      - If processing chunks, combine services from both chunks and remove duplicates

    6. **coreServices.subOfferings (MINIMUM 5 RECOMMENDED):**
      - Extract from features lists, benefits, capabilities
      - Extract from services detail pages
      - Include specific offerings under each top-level service
      - If processing chunks, combine offerings from both chunks and remove duplicates

    7. **contactInfo.locations (REQUIRED if available):**
      - Extract FULL address: "Street Address, City, State/Province, Country, Postal Code"
      - Look in footer, contact page, schema.org LocalBusiness
      - Keep as single string - do not split into components
      - If found in both chunks, use the most complete version

    8. **brandIdentity.name (REQUIRED):**
      - Priority: schema.org Organization > og:site_name > title tag > h1 > meta
      - Usually found in the first chunk (head section), but verify both chunks

    9. **For all optional fields:**
      - Extract if available, use empty array [] if not found
      - Do not omit fields - include them with appropriate values
      - If processing chunks, merge arrays from both chunks and remove duplicates

    **JSON OUTPUT RULES:**
    - Return ONLY the JSON object - no markdown, no code blocks, no explanation
    - Include userId exactly as provided in the user message
    - All URLs must be absolute (include https://)
    - All arrays must be arrays (use [] not null)
    - Extract domain from scrapedUrl automatically

    **IMPORTANT:**
    - After calling save-business-data-to-database tool, when it returns "TASK_COMPLETE", STOP immediately
    - Do not generate any final message or response
    - The workflow ends when data is saved`,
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

export async function executeLLM(websiteUrl: string, userId: string) {
  const response = await app.invoke({
    messages: [
      {
        role: "user",
        content: `Analyze this website: ${websiteUrl}.userId "${userId}"`,
      },
    ],
  });

  console.log(
    "LLM Response:",
    inspect(response.messages[response.messages.length - 1]?.content, {
      depth: null,
      colors: true,
      maxArrayLength: null,
    })
  );

  return response.messages[response.messages.length - 1]?.content;
}
