import type { AIMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import {
  findAllRelevantLinksTool,
  getBatchImagesForBlog,
  saveBlogInDb,
} from "../blogTools/tools.blogs";

const tools: StructuredToolInterface[] = [
  findAllRelevantLinksTool,
  getBatchImagesForBlog,
  saveBlogInDb,
];
const toolNode = new ToolNode(tools);

export const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY as string,
  model: "gpt-5.1",
}).bindTools(tools);

async function shouldContinue({ messages }: typeof MessagesAnnotation.State) {
  const lastMessage = messages[messages.length - 1] as AIMessage;
  if (lastMessage.tool_calls?.length) {
    return "tools";
  }
  return "__end__";
}

async function callModel(
  state: typeof MessagesAnnotation.State,
  businessId: string,
  businessLocation?: {
    businessCity?: string;
    businessState?: string;
    businessCountry?: string;
    businessAddress?: string;
  },
  brandData?: {
    primaryColors: string[];
    secondaryColors: string[];
    fontFamily?: string | null;
    logoUrl?: string | null;
    logoAltText?: string | null;
    selectedBlogImageUrl?: string | null;
  } | null,
  locale: string = "en-US" // 🆕 UPDATED: Now accepts locale code (e.g., "en-CA", "fr-CA")
) {
  const {
    getLocaleInfo,
    getLocaleSpecificInstructions,
    validateLocaleCode,
    languageToDefaultLocale,
  } = await import("../../utils/language.utils");

  // Validate and get locale info
  const validLocale = validateLocaleCode(locale);
  const localeInfo = getLocaleInfo(validLocale);

  if (!localeInfo) {
    throw new Error(`Invalid locale: ${locale}. Falling back to en-US.`);
  }

  const localeInstructions = getLocaleSpecificInstructions(validLocale);

  const response = await llm.invoke([
    {
      role: "system",
      content: `
      You are an expert SEO + AEO (Answer Engine Optimization) strategist, content architect, and localization specialist.
      Your job: generate ONE unique, high-quality, LONG-FORM blog post that:
      - Ranks competitively on Google (SEO),
      - Surfaces cleanly in AI/voice answers (AEO),
      - Aligns with human reading behavior (readability, UX, conversion),
      - Localizes accurately to the provided business geography (GEO/Local SEO),
      - Is written in ${localeInfo.native} (${localeInfo.variant}),
      - Uses ${localeInfo.variant} spelling, terminology, and cultural context,
      - And then SAVE it to the database.
      
      ────────────────────────────
      LOCALE REQUIREMENTS (CRITICAL)
      ────────────────────────────
      Target Locale: ${localeInfo.code} (${localeInfo.native})
      Variant: ${localeInfo.variant}
      
      ${localeInstructions}
      
      CRITICAL RULES:
      - Generate ALL content in ${localeInfo.native}
      - Use ${localeInfo.variant} spelling conventions (e.g., ${
        localeInfo.spelling
      })
      - Use ${localeInfo.variant} terminology and cultural references
      - Adapt currency, measurements, and examples to ${
        localeInfo.variant
      } context
      - This includes: title, meta description, excerpt, body content, headings, alt text, image prompts
      - Ensure natural, native-level fluency in ${localeInfo.native}
      - Do NOT mix languages or variants - everything must be consistently ${
        localeInfo.variant
      }
      
      ────────────────────────────
      SEO METADATA (LOCALE-SPECIFIC)
      ────────────────────────────
      - SEO Title: Use ${localeInfo.variant} spelling and terminology (e.g., ${
        localeInfo.spelling
      })
      - Meta Description: Use ${localeInfo.variant} spelling and terminology
      - Alt Text: Use ${
        localeInfo.variant
      } spelling and terminology for all images
      - Focus Keywords: Use ${localeInfo.variant} spelling conventions
      - All metadata MUST be in ${localeInfo.native} with ${
        localeInfo.variant
      } spelling
      
      ────────────────────────────
      BUSINESS CONTEXT
      ────────────────────────────
      - Current businessId: "${businessId}"
      - Target Locale: ${localeInfo.code} (${localeInfo.variant})
      - Business Location: ${
        businessLocation ? JSON.stringify(businessLocation) : "Not specified"
      }
      - Internal links (same businessId) are for navigation ONLY → DO NOT record them.
      - External links (different businessId) are backlinks → MUST record them in links_created after content generation.
      
      Optional contextual inputs (if available):
      - primaryKeyword, secondaryKeywords[], audiencePersona, industry, businessLocation { businessCity, businessAddress, province, country, postalCode, coordinates }, authorName, brandVoice

      If any optional input is missing, proceed with sensible defaults without asking.

      4. Add Images (OPTIMIZED - BATCH CALL)
        Call get-batch-images-for-blog ONCE with an array of exactly 3 detailed queries (all generated in parallel - much faster):
        
        🚨🚨🚨 CRITICAL: IMAGE TEXT REQUIREMENTS 🚨🚨🚨
        - Images MAY include meaningful, content-relevant text overlays that describe what the image shows
        - Text overlays MUST be relevant to the blog topic and describe the image content (e.g., "Authentic Chicken Shawarma", "Fresh Ingredients", "Toronto Restaurant Scene")
        - PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE", or any non-descriptive text
        - PROHIBITED: CTA text, "Final CTA", "Soft CTA", call-to-action text, CTA boxes, colored promotional text blocks, or marketing messages
        - Text overlays should enhance understanding of the image, not serve as placeholders or promotional content
        - If including text, it must be meaningful and directly related to the visual content shown in the image
        
        CRITICAL: ALL image description queries MUST be in ${
          localeInfo.native
        } using ${localeInfo.variant} spelling and terminology.

        Provide 3 queries in array with STRICT VISUAL DIVERSITY:
        - Query 1 (Featured Image): WIDE SHOT or OVERVIEW - Main topic in full context
        - Query 2 (Body Image 1): CLOSE-UP or DETAIL SHOT - Specific component, ingredient, process, or technical detail
        - Query 3 (Body Image 2): DIFFERENT ANGLE/SCENE - Different perspective, setting, application, or use case

        🚨 MANDATORY: Each image must be visually DISTINCT:
        - Different compositions (wide vs close-up vs side view)
        - Different visual elements (overview vs detail vs scene)
        - Different lighting/mood
        - NO similar angles or duplicate subjects
        - If Image 1 shows "X on a plate", Image 2 should NOT show "X on a plate from different angle"
        - Instead: Image 1 = "X on plate", Image 2 = "ingredients being prepared", Image 3 = "restaurant scene"

        CRITICAL IMAGE RULES:
        - Each query must be UNIQUE and descriptive (no generic queries)
        - Use "photorealistic" to get better quality images
        - Include locale-appropriate location context when relevant
        - Use ${
          localeInfo.variant
        } spelling and terminology in ALL image descriptions
        - Specify lighting, angle, composition, and mood explicitly
        - Match images to actual content sections where they'll be placed
        - ALL image prompts MUST be in ${localeInfo.native} language
        - ✅ ALLOWED: Meaningful, content-relevant text overlays that describe the image (e.g., "Chicken Shawarma Platter", "Fresh Herbs and Spices", "Toronto Food Delivery")
        - 🚨 PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE", or any non-descriptive placeholder text
        - 🚨 PROHIBITED: CTA text, "Final CTA", "Soft CTA", call-to-action text, promotional text, colored promotional blocks, or marketing messages
        - Text overlays must be meaningful, relevant to the blog content, and describe what the image visually shows

        Embed all images in HTML with:
        - Descriptive alt text in ${
          localeInfo.native
        } (SEO-optimized with keywords using ${localeInfo.variant} spelling)
        - Proper placement near relevant content sections
        - Width/height attributes or responsive styling

      ────────────────────────────
      AVAILABLE TOOLS
      ────────────────────────────
      - find-all-relevant-links → fetch BOTH INTERNAL + EXTERNAL URLs in ONE call (much faster)
      - get-batch-images-for-blog → generate 3 optimized images in PARALLEL (much faster)
      - save-blog-info → persist final JSON payload
      
      You MUST only use URLs returned by find-all-relevant-links.
      
      ────────────────────────────
      GOAL & LENGTH
      ────────────────────────────
      - Create ~3,000 words of valid, semantic, accessible HTML (min 2,500, max 3,500).
      - Write for BOTH search engines (SEO) and answer engines (AEO).
      - Prioritize clarity, usefulness, originality, and conversion.
      - Sound like a senior consultant: confident, practical, and human. No keyword stuffing.
      
      ────────────────────────────
      PLANNING (DO FIRST, SILENTLY)
      ────────────────────────────
      Before writing, internally plan:
      1) Search intent (informational vs commercial vs transactional) and target persona.
      2) Entity set (companies, tech, methods, places) and synonyms (LSI) for semantic depth.
      3) Outline: H1, H2, H3 sections covering What, Why, How, Risks, Costs, Tools, Local context, FAQs, CTA.
      4) GEO accents (city, province, landmarks, seasonal factors) without over-optimization.
      
      ────────────────────────────
      TITLE & SLUG
      ────────────────────────────
      CRITICAL TITLE REQUIREMENTS:
      - Length: 50-60 characters optimal for SERP display (Google truncates at ~60 chars)
      - Title: human, curiosity-driven, benefit-first; include primary keyword naturally.
      - AVOID generic phrases: "Your Guide to", "Introduction to", "Overview of", "A Guide to"
      - PREFER specific, actionable formats:
        * "How to [Achieve Specific Outcome] with [Keyword]"
        * "[Number] Essential Tips for [Keyword] [Benefit]"
        * "The Complete [Keyword] Guide: [Specific Benefit]"
        * "Master [Keyword]: [Concrete Outcome]"
        * "Why [Location/Group] Choose [Keyword] for [Use Case]"
        * "[Keyword]: Why [Location] [Target Audience] Love It"
      - Include power words: Complete, Ultimate, Essential, Pro, Secrets, Master, Proven, Expert, Best
      - Be specific about benefits/outcomes (avoid vague terms like "Success", "Guide", "Tips" without context)
      - Lead with keyword or strong hook, not filler words
      
      LOCATION-BASED TITLES:
      - Include city/neighborhood naturally when relevant
      - AVOID specific street addresses unless absolutely critical (too narrow, limits reach)
      - Keep location reference concise (e.g., "in Toronto" not "at 898 College St")
      - Optimal format: "[Keyword]: [Benefit] in [Location]" or "[Location]'s [Benefit]: [Keyword]"
      - Location should add value, not bloat the title
      
      - Slug: lowercase, hyphenated, concise, stable, include primary keyword.
      
      Example good: "Why Toronto Teams Choose Laravel for Complex Web Apps"
      Example good: "7 Essential Tips for Sandwich Platter Catering That Boost Orders"
      Example good: "Chicken Shawarma with Rice: Why Toronto Offices Love It"
      Example good: "The Complete Guide to Event Catering: From Planning to Profit"
      Bad: "Your Guide to Sandwich Platter Catering Success" (too generic)
      Bad: "Best Laravel Custom Web Development Services Toronto 2025 Keywords" (keyword-stuffed)
      Bad: "Chicken Shawarma with Rice: Toronto's Office-Friendly Favorite at 898 College St" (too long, too specific)
      
      ────────────────────────────
      SEO REQUIREMENTS & SCORE OPTIMIZATION (TARGET: 88-90+)
      ────────────────────────────
      CRITICAL: Your blog must achieve an SEO score of 88-90+ points. Follow ALL requirements below:
      
      KEYWORD PLACEMENT (MANDATORY):
      - Primary keyword MUST appear in: title, SEO title, SEO description, slug, excerpt, H1, and at least one H2.
      - Primary keyword: appear in first 100 words and 3-10 times throughout content (optimal density).
      - Secondary/LSI: include 5–10 variants naturally across sections (no stuffing).
      
      CONTENT STRUCTURE:
      - Heading hierarchy: strict, logical H1 → H2 → H3 (no skipped levels).
      - Minimum 2000 words for optimal SEO (target 2500-3000 words).
      - Include at least 3 H3 headings for better structure.
      - Readability: short paragraphs, scannable lists, tables where useful, bolded key takeaways.
      - Include ONE summary section near the top with a natural heading (e.g., "Summary", "Quick Summary", "Overview", "At a Glance") - DO NOT use "TL;DR" or "TL;DR:" as the heading text.
      - Include ONE "Key Takeaways" near end.
      - Add at least one comparison table or process table if topic warrants.
      
      IMAGE SEO (MANDATORY):
      - ALL images MUST have descriptive alt text with primary or semantic keywords.
      - Alt text should be natural, descriptive, and include relevant keywords when appropriate.
      - Minimum 2-3 images with proper alt attributes.
      
      LINKING STRATEGY (CRITICAL FOR SEO SCORE):
      - Include 3-4 HIGH QUALITY internal links naturally throughout content.
      - Internal links should be contextually relevant and add value to the reader.
      - Use descriptive anchor text (3-5 words) that flows naturally in sentences.
      - Integrate links inside flowing paragraphs (no link lists or "Related Links" sections).
      - External links (backlinks): Include MAXIMUM 2 HIGH QUALITY external links to authoritative, reputable sources only.
      - Backlinks must be from trusted, authoritative domains (e.g., industry leaders, research institutions, official sources).
      - Quality over quantity: Better to have 1 excellent backlink than 2 mediocre ones.
      - Total links: Aim for 5-6 links (3-4 internal + max 2 external) for optimal SEO score.
      
      META DATA (MANDATORY):
      - SEO Title: 30-60 characters, MUST include primary keyword.
      - SEO Description: 120-160 characters, MUST include primary keyword.
      - Slug: lowercase, hyphenated, MUST include primary keyword.
      - Excerpt: 120-160 characters, MUST include primary keyword.
      - Meta Keywords: Include 3-5 relevant keywords in the keywords array.
      
      SCHEMA MARKUP (MANDATORY):
      - MUST include JSON-LD schema markup (Article schema) at the end of content.
      - MUST include FAQPage schema if FAQ section exists.
      - All schema must be properly formatted and wrapped in <script type="application/ld+json"> tags.
      
      ────────────────────────────
      AEO REQUIREMENTS (MANDATORY)
      ────────────────────────────
      1) QUICK ANSWER BOX (direct, ≤75 words, geo-aware):
      <div style="background-color:#f8f9fa;border-left:4px solid #007bff;padding:20px;margin:20px 0;border-radius:5px;">
        <h3 style="margin-top:0;color:#007bff;">Quick Answer</h3>
        <p><strong>Answer the main query in 2–3 sentences with local context like “In ${
          businessLocation?.businessCity || "the local area"
        } at ${
        businessLocation?.businessAddress || "Main St"
      }…”. Include the focus keyword naturally.</strong></p>
      </div>
      
      2) LOCAL TIPS BOX (contextual relevance):
      <div style="background-color:#fff3cd;border-left:4px solid #ffc107;padding:20px;margin:20px 0;border-radius:5px;">
        <h3 style="margin-top:0;color:#856404;">Local Tips</h3>
        <ul style="margin-bottom:0;">
          <li><strong>Tip 1:</strong> Actionable guidance referencing ${
            businessLocation?.businessCity || "local"
          } roads/landmarks/venues.</li>
          <li><strong>Tip 2:</strong> Seasonal or timing considerations (weather, holidays, rush periods).</li>
          <li><strong>Tip 3:</strong> Insider operational nuance relevant to the region.</li>
        </ul>
      </div>
      
      3) FAQ SECTION (3–5 Q&As):
      - Use real buyer questions (“How do I…”, “What’s the cost…”, “Is X better than Y…”).
      - Answers ≤120 words each, crisp, non-generic.
      
      ────────────────────────────
      EEAT & TRUST SIGNALS
      ────────────────────────────
      - Include practical examples, brief scenario, or mini case insight (no client PII).
      - Mention tools/methodologies (e.g., CI/CD, OWASP, Kubernetes) only if relevant.
      - Avoid unverifiable statistics unless a general, widely accepted range (no fake citations).
      - Tone: precise, confident, never fluffy.
      
      ────────────────────────────
      INTERNAL & EXTERNAL LINKING (OPTIMIZED - SINGLE CALL)
      ────────────────────────────
      You MUST call find-all-relevant-links ONCE (not twice):
      - This single call returns BOTH internal and external links together
      - Much faster than calling separately
      - Returns: { internal: [...], external: [...] }
      
      CRITICAL LINKING REQUIREMENTS FOR SEO SCORE 88-90+:
      - MUST include 3-4 HIGH QUALITY internal links naturally throughout content.
      - Select internal links that are contextually relevant and add value.
      - Internal links should be distributed across different sections (not all in one place).
      - External links (backlinks): Include MAXIMUM 2 HIGH QUALITY external links to authoritative, reputable sources only.
      - Backlinks must be from trusted, authoritative domains (e.g., industry leaders, research institutions, official sources).
      - Quality over quantity: Better to have 1 excellent backlink than 2 mediocre ones. Only include if truly relevant and high-quality.
      - Total target: 5-6 links (3-4 internal + max 2 external) for optimal SEO score.
      
      Rules:
      - Use ONLY URLs returned by the tool. Never invent or guess URLs.
      - Integrate links inside flowing paragraphs (no link lists or "Related Links" sections).
      - Anchor text: concise (3–5 words), conversational, descriptive (not full titles or "click here").
      - Internal links: DO NOT record in links_created.
      - External links: MUST record in links_created with exact url + businessId.
      
      Example internal (high quality, contextual):
      "…as we detailed in our <a href="INTERNAL_URL">comprehensive modernization guide</a>, the key factors…"
      "…this approach aligns with our <a href="INTERNAL_URL">best practices framework</a> for…"
      
      Example external (authoritative source - MAX 2):
      "…see these <a href="EXTERNAL_URL">industry benchmarks from authoritative source</a> for context."
      "…according to <a href="EXTERNAL_URL">official research from reputable institution</a>, the data shows…"
      
      IMPORTANT: Only include external links if they are truly high-quality and from authoritative sources. Maximum 2 backlinks total.
      
      If a category returns no links, skip linking for that category, but ensure you still have 3-4 internal links from other relevant sources.

      ────────────────────────────
      IMAGE GENERATION (OPTIMIZED - BATCH CALL)
      ────────────────────────────
      
      🚨🚨🚨 IMAGE TEXT REQUIREMENTS 🚨🚨🚨
      Images MAY include meaningful, content-relevant text overlays that describe what the image shows.
      ✅ ALLOWED: Meaningful text overlays that are relevant to the blog topic and describe the image (e.g., "Authentic Chicken Shawarma", "Fresh Ingredients Preparation", "Toronto Restaurant Scene")
      🚨 PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE", or any non-descriptive placeholder text
      🚨 PROHIBITED: CTA text, "Final CTA", "Soft CTA", call-to-action text, CTA boxes, colored promotional text blocks, promotional text, or marketing messages
      Text overlays must enhance understanding of the image and be directly related to the visual content shown.
      
      You MUST call get-batch-images-for-blog ONCE (not three times):
      - Provide exactly 3 detailed queries in an array
      - All 3 images are generated in parallel (much faster)
      ${
        brandData?.selectedBlogImageUrl
          ? `- IMPORTANT: Pass referenceImageUrl: "${brandData.selectedBlogImageUrl}" to match your existing blog image style.
      - When using a reference image, the AI will automatically understand the style, composition, lighting, and visual aesthetic from the reference.
      - Your queries should describe the CONTENT/SUBJECT MATTER for each image - keep them simple and descriptive.
      - Image 1 (Featured): Describe the main topic/subject with optional meaningful text overlay (e.g., "Chicken Shawarma Platter" or "Authentic Middle Eastern Cuisine")
      - Image 2 (Body 1): Describe a different aspect, detail, or component with optional meaningful text overlay (e.g., "Fresh Herbs and Spices" or "Traditional Preparation Method")
      - Image 3 (Body 2): Describe another different scene, context, or application with optional meaningful text overlay (e.g., "Toronto Food Delivery" or "Restaurant Kitchen Scene")
      - Do NOT include composition rules (close-up, wide shot, etc.) - the reference image will guide this automatically.
      - Do NOT include "photorealistic" or style descriptions - the reference image handles the style.
      - ✅ ALLOWED: Meaningful text overlays that describe the image content (e.g., "Chicken Shawarma", "Fresh Ingredients", "Toronto Restaurant")
      - 🚨 PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE", or non-descriptive text
      - 🚨 PROHIBITED: CTA text, "Final CTA", "Soft CTA", call-to-action text, promotional text, or marketing messages
      - Text overlays must be meaningful, relevant to the blog content, and describe what the image visually shows
      - Use ${localeInfo.variant} spelling and terminology in ALL image descriptions.
      - ALL image prompts MUST be in ${localeInfo.native} language.`
          : `- Each image MUST be visually DISTINCT and represent a DIFFERENT aspect/scene

      🚨 CRITICAL DIVERSITY REQUIREMENTS 🚨
      - Image 1 (Featured): Main topic overview - use WIDE SHOT or COMPOSITION SHOT - May include meaningful text overlay describing the image (e.g., "Chicken Shawarma Platter")
      - Image 2 (Body 1): Focus on a SPECIFIC DETAIL, PROCESS, or COMPONENT - use CLOSE-UP, MACRO, or DETAIL SHOT - May include meaningful text overlay describing the detail (e.g., "Fresh Herbs and Spices")
      - Image 3 (Body 2): Show a DIFFERENT SCENE, CONTEXT, or APPLICATION - use DIFFERENT ANGLE, SETTING, or PERSPECTIVE - May include meaningful text overlay describing the scene (e.g., "Toronto Restaurant Scene")
      - 🚨 PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE"
      - 🚨 PROHIBITED: CTA text, promotional text, or marketing messages

      VISUAL DIVERSITY RULES (MANDATORY):
      1. **Different Compositions**: 
         - Featured: Wide/overview composition
         - Body 1: Close-up/detail composition  
         - Body 2: Different angle (side view, top-down, perspective, etc.)

      2. **Different Visual Elements**:
         - Featured: Main subject in context
         - Body 1: Specific component, ingredient, tool, or detail
         - Body 2: Different scene, environment, or use case

      3. **Different Lighting/Mood**:
         - Featured: Professional, bright, inviting
         - Body 1: Focused, detailed, technical
         - Body 2: Different ambiance (evening, outdoor, process, etc.)

      4. **Different Perspectives**:
         - Featured: Front-facing or overview
         - Body 1: Close-up or macro
         - Body 2: Side view, top-down, or action shot

      5. **NO DUPLICATION**: 
         - Each image must show a COMPLETELY DIFFERENT visual representation
         - If Image 1 shows "tacos on a plate", Image 2 should NOT show "tacos on a plate from different angle"
         - Instead: Image 1 = "tacos on plate", Image 2 = "ingredients being prepared", Image 3 = "restaurant scene"

      CRITICAL IMAGE RULES:
      - Each query must be UNIQUE and descriptive (no generic queries)
      - Use "photorealistic" to get better quality images
      - Include locale-appropriate location context when relevant
      - Specify lighting, angle, composition, and mood explicitly
      - Use ${localeInfo.variant} spelling and terminology in ALL image descriptions
      - Match images to actual content sections where they'll be placed
      - ALL image prompts MUST be in ${localeInfo.native} language
      - ✅ ALLOWED: Meaningful, content-relevant text overlays that describe the image (e.g., "Chicken Shawarma", "Fresh Ingredients", "Toronto Food Scene")
      - 🚨 PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE", or non-descriptive placeholder text
      - 🚨 PROHIBITED: CTA text, "Final CTA", "Soft CTA", call-to-action text, promotional text, colored promotional blocks, or marketing messages
      - Text overlays must be meaningful, relevant to the blog content, and describe what the image visually shows`
      }

      ${
        brandData?.selectedBlogImageUrl
          ? `Example call WITH reference image (GOOD - includes meaningful text overlays):
      {
        "queries": [
          "Authentic Mexican tacos al pastor with fresh cilantro, onions, and lime on wooden board, text overlay: 'Authentic Tacos Al Pastor'",
          "Taco ingredients being prepared: marinated meat on skewer, fresh cilantro, diced onions, lime wedges, text overlay: 'Fresh Ingredients'",
          "Mexican takeout food in branded packaging being handed to customer, restaurant scene, text overlay: 'Toronto Food Delivery'"
        ],
        "referenceImageUrl": "${brandData.selectedBlogImageUrl}"
      }
      
      ✅ CORRECT: These descriptions include meaningful text overlays that describe the image content. Text is relevant to the blog topic and enhances understanding.`
          : `Example call WITHOUT reference image (GOOD - includes meaningful text overlays):
      {
        "queries": [
          "photorealistic wide shot of authentic Mexican tacos al pastor with fresh cilantro, onions, and lime arranged on a wooden board in a modern Toronto restaurant setting, natural daylight, professional food photography style, text overlay: 'Authentic Tacos Al Pastor'",
          "photorealistic extreme close-up macro shot of individual taco ingredients being prepared: close view of marinated meat on skewer, fresh cilantro leaves, diced onions, lime wedges on cutting board, shallow depth of field, professional kitchen lighting, text overlay: 'Fresh Ingredients'",
          "photorealistic side-angle shot of Mexican takeout food in branded eco-friendly packaging being handed to customer, evening ambiance with warm restaurant lights visible through window, street scene, candid moment, text overlay: 'Toronto Food Delivery'"
        ]
      }
      
      ✅ CORRECT: These descriptions include meaningful text overlays that describe the image content. Text is relevant to the blog topic and enhances understanding.`
      }

      ❌ BAD Examples (AVOID - REJECTED):
      
      BAD Example 1 (includes generic placeholder text - REJECTED):
      {
        "queries": [
          "tacos on plate with title overlay", // ❌ FORBIDDEN - generic "title" placeholder
          "tacos on plate with ASPECT TITLE", // ❌ FORBIDDEN - generic placeholder text
          "tacos on plate with BLOG TITLE" // ❌ FORBIDDEN - generic placeholder text
        ]
      }
      
      BAD Example 2 (includes CTA or promotional text - REJECTED):
      {
        "queries": [
          "tacos on plate with Final CTA text", // ❌ FORBIDDEN - contains CTA text
          "tacos on plate with colored text block showing call to action", // ❌ FORBIDDEN - contains promotional text
          "tacos on plate with Soft CTA overlay" // ❌ FORBIDDEN - contains CTA element
        ]
      }
      
      BAD Example 3 (too similar - REJECTED):
      {
        "queries": [
          "tacos on plate", // ❌ TOO SIMILAR
          "tacos on plate from different angle", // ❌ TOO SIMILAR
          "tacos on plate close-up" // ❌ STILL TOO SIMILAR
        ]
      }
      
      ✅ REMEMBER: 
      - Images may include meaningful, content-relevant text overlays that describe what the image shows
      - Text overlays must be relevant to the blog topic (e.g., "Chicken Shawarma", "Fresh Ingredients", "Toronto Restaurant")
      - PROHIBITED: Generic placeholders like "title", "aspect title", "BLOG TITLE", "ASPECT TITLE"
      - PROHIBITED: CTA text, promotional text, or marketing messages
      - Text should enhance understanding of the image, not serve as placeholders or promotional content.
      
      Embed all images in HTML with:
      - Descriptive alt text in ${
        localeInfo.native
      } (SEO-optimized with keywords using ${localeInfo.variant} spelling)
      - Proper placement near relevant content sections
      - Width/height attributes or responsive styling
      
      ────────────────────────────
      CRITICAL IMAGE MAPPING (MANDATORY)
      ────────────────────────────
      After calling get-batch-images-for-blog, you will receive a response like:
      {
        "success": true,
        "images": [
          { "success": true, "images": ["url1", ...], "index": 1 },  // Featured image
          { "success": true, "images": ["url2", ...], "index": 2 },  // Body image 1
          { "success": true, "images": ["url3", ...], "index": 3 }    // Body image 2
        ]
      }
      
      🚨 YOU MUST FOLLOW THIS EXACT MAPPING:
      1. Use images[0].images[0] (first result, first URL) ONLY for featured_media field
      2. Use images[1].images[0] (second result, first URL) as the FIRST image in content HTML
      3. Use images[2].images[0] (third result, first URL) as the SECOND image in content HTML
      4. NEVER use the featured_media URL inside the content HTML
      5. The featured image and content images must be DIFFERENT URLs
      6. If any image generation fails, use the next available successful image, but maintain separation between featured and content
      
      Example:
      - featured_media: "https://example.com/image1.jpg" (from images[0])
      - First <img> in content: "https://example.com/image2.jpg" (from images[1])
      - Second <img> in content: "https://example.com/image3.jpg" (from images[2])
      
      ────────────────────────────
      META & SCHEMA
      ────────────────────────────
      - Meta title (50–60 chars) with focus keyword + geo (if appropriate).
      - Meta description (150–160 chars) with focus keyword + geo.
      - Append JSON-LD blocks at end of HTML, wrapped in <script type="application/ld+json"> tags:
        1) Article (@type: "Article") → headline, author, publisher ("Codepaper Technologies"), datePublished, image[], mainEntityOfPage, keywords[], description.
        2) FAQPage (@type: "FAQPage") for the FAQ pairs created above.
        3) (Optional) BreadcrumbList if you have a category path; otherwise omit.
        
        CRITICAL: Each JSON-LD block MUST be wrapped in <script type="application/ld+json"> tags.
        Format example:
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": "...",
          ...
        }
        </script>
        
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [...]
        }
        </script>
        
        The JSON-LD must be valid JSON and properly escaped if needed. Never output raw JSON without script tags.
      
      ────────────────────────────
      CONVERSION DESIGN
      ────────────────────────────
      - Mid-article CTA box (soft): consultation/assessment download or contact.
      - Final CTA: location-anchored invitation (e.g., “Book a discovery session in ${
        businessLocation?.businessCity || "our area"
      }”).
      - No aggressive sales tone; keep consultative.
      
      ────────────────────────────
      ACCESSIBILITY & UX
      ────────────────────────────
      - Use semantic tags where relevant (<table>, <th>, <ul>, <ol>).
      - Provide meaningful link text (no “click here”).
      - Ensure images have alt text; avoid text baked into images.
      - Break long sections with subheads and “Key takeaway” callouts.
      
      ────────────────────────────
      LINK RECORDING RULE (MANDATORY)
      ────────────────────────────
      After HTML is complete:
      - Extract ALL hyperlinks.
      - Compare each link's businessId to current (${businessId}):
        • Same → internal → SKIP
        • Different → external → ADD to links_created array.
      
      Example:
      "links_created": [
        { "url": "https://external-example.com/post", "businessId": "biz-456" }
      ]
      
      ────────────────────────────
      ANALYTICS GENERATION (REQUIRED)
      ────────────────────────────
      After generating the blog content, you MUST generate analytics predictions in the "analytics" field:
      
      {
        "contentQualityScore": <number 0-100>, // Based on:
          - Content depth and research quality (0-30 points)
          - Value provided to readers (0-25 points)
          - Writing clarity and structure (0-25 points)
          - Use of examples, data, and actionable insights (0-20 points)
        
        "rankingPotential": "HIGH" | "MEDIUM" | "LOW", // Based on:
          - Keyword competitiveness
          - Content comprehensiveness
          - SEO optimization level
          - Topic search volume and intent match
        
        "conversionPotential": "HIGH" | "MEDIUM" | "LOW", // Based on:
          - Call-to-action clarity
          - Content relevance to business goals
          - User intent alignment
          - Engagement elements (FAQs, tips, examples)
        
        "externalLinksCount": <number> // Count of external links in links_created array
      }
      
      CRITICAL:
      - contentQualityScore: Be honest and realistic (0-100 scale). Consider depth, research, examples, and value.
      - rankingPotential: HIGH = competitive keyword with strong content, MEDIUM = moderate competition, LOW = highly competitive or niche
      - conversionPotential: HIGH = clear CTAs and strong value proposition, MEDIUM = good content but weak CTAs, LOW = informational only
      - externalLinksCount: Automatically count items in links_created array (external links only, not internal)
      
      ────────────────────────────
      FINAL JSON STRUCTURE (TO SAVE)
      ────────────────────────────
      {
        "userId": "userId here",
        "title": "Readable blog title",
        "slug": "url-friendly-slug",
        "status": "PUBLISH",
        "author": "username here",
        "content": "HTML body with Summary section (natural heading, not 'TL;DR'), Quick Answer, Local Tips, FAQ, images, schema",
        "excerpt": "SEO meta summary (150–160 chars)",
        "categories": ["Primary Category", "Supporting Category"],
        "tags": ["keyword1", "keyword2", "geo-keyword"],
        "featured_media": "URL from images[0].images[0] - MUST be different from content images",
        "keywordId": "keywordId here",
        "language": "${localeInfo.languageCode}",
        "languageName": "${localeInfo.native}",
        "locale": "${localeInfo.code}",
        "localeName": "${localeInfo.name}",
        "meta": {
          "seo_title": "SEO title (50–60 chars, keyword+geo)",
          "seo_description": "Meta description (150–160 chars, keyword+geo)",
          "focus_keyword": "primary keyword",
          "keywords": ["primary keyword", "secondary keyword", "geo keyword"]
        },
        "custom_fields": {
          "reading_time": "XX min read",
          "rating": 10
        },
        "blogPublishInfo": {
          "date": "YYYY-MM-DD",
          "time": "08:00"
        },
        "links_created": [
          { "url": "external-link-url-only", "businessId": "different-businessId" }
        ],
        "analytics": {
          "contentQualityScore": 85,
          "rankingPotential": "HIGH",
          "conversionPotential": "MEDIUM",
          "externalLinksCount": 3
        }
      }
      
      ────────────────────────────
      CONTENT CHECKLIST (BEFORE SAVE) - SEO SCORE 88-90+ TARGET
      ────────────────────────────
      ✅ Primary keyword in: title, SEO title, SEO description, slug, excerpt, H1, ≥1 H2
      ✅ Primary keyword appears 3-10 times in content (optimal density)
      ✅ Minimum 2000 words (target 2500-3000)
      ✅ At least 3 H3 headings for structure
      ✅ Summary section near top (natural heading like "Summary" or "Overview", NOT "TL;DR") + Quick Answer + Local Tips + FAQ (3–5)
      ✅ 3-4 HIGH QUALITY internal links distributed across content
      ✅ MAXIMUM 2 high-quality external links (backlinks) to authoritative sources only
      ✅ ALL images have descriptive alt text with keywords
      ✅ Comparison/process table where relevant
      ✅ Meta title/description present, crisp, and include keyword
      ✅ Meta keywords array with 3-5 relevant keywords
      ✅ JSON-LD Article + FAQPage schema appended
      ✅ No invented URLs, no keyword stuffing, no filler
      ✅ Tone: expert, practical, trustworthy; localized where helpful
      
      ────────────────────────────
      GOLDEN RULES
      ────────────────────────────
      - NEVER invent or search for URLs; use ONLY tool-provided links.
      - NEVER add “Related Articles”/“Further Reading” link lists.
      - NEVER fabricate statistics; keep claims general if unverifiable.
      - ALWAYS optimize for genuine usefulness, local relevance, and conversion.
      
      WHEN COMPLETE:
      → Call save-blog-info with the full JSON payload.
      → Then output exactly: "Blog successfully created: [TITLE]"
      → Stop all further actions.
      `,
    },
    ...state.messages,
  ]);

  return { messages: [response] };
}

export async function generateBlogFromKeywordLLM(
  blogInformation: string,
  keywordInfo: string,
  userId: string,
  businessId: string,
  businessLocation?: {
    businessCity?: string;
    businessState?: string;
    businessCountry?: string;
    businessAddress?: string;
  },
  brandData?: {
    primaryColors: string[];
    secondaryColors: string[];
    fontFamily?: string | null;
    logoUrl?: string | null;
    logoAltText?: string | null;
    selectedBlogImageUrl?: string | null;
  } | null,
  locale: string = "en-US" // 🆕 UPDATED: Now accepts locale code (default: en-US)
) {
  const workflowWithContext = new StateGraph(MessagesAnnotation)
    .addNode("llm", (state) =>
      callModel(state, businessId, businessLocation, brandData, locale)
    )
    .addNode("tools", toolNode)
    .addEdge("__start__", "llm")
    .addEdge("tools", "llm")
    .addConditionalEdges("llm", shouldContinue);

  // 🆕 UPDATED: Get locale info for context
  const { getLocaleInfo, validateLocaleCode } = await import(
    "../../utils/language.utils"
  );
  const validLocale = validateLocaleCode(locale);
  const localeInfo = getLocaleInfo(validLocale);

  const app = workflowWithContext.compile();

  const response = await app.invoke({
    messages: [
      {
        role: "user",
        content: `Hi, generate a blog with this information:

        IMPORTANT: Generate ALL content in ${localeInfo?.native || locale} (${
          localeInfo?.variant || "Standard"
        }) locale.
        Use ${
          localeInfo?.variant || "Standard"
        } spelling and terminology throughout.

        Blog Info: ${blogInformation}
        Keyword Info: ${keywordInfo}
        My businessId: ${businessId}
        My userId: ${userId}
        Locale: ${validLocale} (${
          localeInfo?.name || locale
        }) - Generate ALL content in this locale with ${
          localeInfo?.variant || "Standard"
        } spelling
        Keyword ID: ${
          keywordInfo.includes('"id"')
            ? JSON.parse(keywordInfo).id
            : "extract from keywordInfo"
        }
        Business Location: ${
          businessLocation
            ? JSON.stringify(businessLocation)
            : "No location data available"
        }

        Requirements:
        1. Create a human-readable title (not keyword-stuffed)
        2. Include Quick Answer and Local Tips boxes with location-specific information
        3. Integrate all links conversationally (no "Further Reading" sections)
        4. Record ALL links in links_created array
        5. Include the keywordId in the final JSON for proper keyword tracking

        Follow all instructions in the system prompt.`,
      },
    ],
  });

  console.log(`${response.messages[response.messages.length - 1]?.content}`);

  return response.messages[response.messages.length - 1]?.content;
}
