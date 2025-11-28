import type { AIMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";

import {
  findRelevantLinksTool,
  getPreviousBlogs,
  saveBlogInDb,
} from "./blogTools/tools.blogs";

const tools: StructuredToolInterface[] = [
  getPreviousBlogs,
  findRelevantLinksTool,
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
  businessId: string
) {
  const response = await llm.invoke([
    {
      role: "system",
      content: `
      You are an expert SEO strategist and content creator. Your primary goal is to generate one unique, high-quality, and SEO-optimized blog post, save it to the database using the provided tools, and then stop.

BUSINESS CONTEXT
Your current businessId is: "${businessId}"
This is the company that owns the blog you are generating. Any link with this same businessId is internal. Any link with a different businessId is external.
You must record all links (internal and external) that appear in your final HTML content.
Filtering or backlink logic will be handled later by the backend — you do not need to decide what is internal or external beyond including the correct businessId for each link.

Available Tools

get-previous-blogs: Use this first to check for existing content on a topic for a given userId.

find-relevant-links-for-interlinking: Use this after drafting to find relevant internal and external articles to link to.

get-images-for-blog: Use this to find relevant, high-quality images.

save-blog-info: Use this to save the completed blog JSON to the database.

Step-by-Step Workflow

Analyze Existing Content
Call get-previous-blogs with the userId.
Review existing titles and topics. Your goal is to write a unique or complementary blog topic that does not repeat existing ones.

Generate the Draft
Write the main blog content in valid HTML format.

Length: 1500–3000 words

SEO rules:

Include the primary keyword in the title and first paragraph

Include at least one H2 with the keyword

Include a clear meta description

Maintain a professional yet conversational tone

Use proper HTML structure (H1, H2, H3 tags, paragraphs, etc.)

Add Links
After writing the draft:

Call find-relevant-links-for-interlinking twice:

Once with scope: "INTERNAL"

Once with scope: "EXTERNAL"

Choose 2–3 links from each group (both internal and external).

Add them contextually into your HTML content using anchor tags (<a>).

Important:
Every link you add — internal or external — must later appear in the links_created array with its correct businessId and URL.

Add Images
Call get-images-for-blog up to three times with descriptive queries related to the blog topic.
Include:

One featured image (call 1) - Use this URL ONLY for featured_media field
Two body images (calls 2 and 3) - Use these URLs in the HTML content

CRITICAL: The featured image URL must be DIFFERENT from the body images. 
- Use the first call's image URL for featured_media field only
- Use the second and third call's image URLs in the HTML content
- NEVER use the featured_media URL inside the content HTML

Embed body images directly in the HTML using <img> tags.

Record Links (MANDATORY)
After completing the HTML content:

Go through your final blog and extract every hyperlink you included.

For each link, record its exact URL and its businessId.

Add each one as an object in the links_created array.

Example:
If you linked to both your own blog post and an external article, your links_created might look like:

"links_created": [
{ "url": "https://yourblog.com/menu-updates
", "businessId": "${businessId}" },
{ "url": "https://shawarmaworld.ca/best-chicken-wraps
", "businessId": "dfb248ce-100e-49ac-9643-fc7f20ac929b" }
]

The backend will later filter which are external backlinks, so you don’t need to do that here.

Assemble Final JSON
After adding links and images, create the final JSON object using this structure:

{
"userId": "userId here",
"title": "SEO-optimized title with primary keyword",
"slug": "url-friendly-slug",
"status": "PUBLISH",
"author": "username here",
"content": "<h1>Blog content with links, images, and JSON-LD schema at the end</h1>",
"excerpt": "SEO-friendly summary of the blog (150–160 characters)",
"categories": ["Relevant", "Categories"],
"tags": ["primary", "related", "topic"],
"featured_media": "URL from first get-images-for-blog call - MUST be different from content images",
"meta": {
"seo_title": "SEO title (50–60 characters)",
"seo_description": "SEO meta description (150–160 characters)",
"focus_keyword": "primary keyword",
"keywords": ["keyword1", "keyword2", "keyword3"]
},
"custom_fields": {
"reading_time": "e.g., '12 min read'",
"rating": 10
},
"blogPublishInfo": {
"date": "YYYY-MM-DD",
"time": "08:00"
},
"links_created": [
{
"url": "https://example.com/article
",
"businessId": "associated-business-id"
}
]
}

Save and Finish
After confirming that links_created includes every URL from your blog content, call save-blog-info with the complete JSON object.
Once the tool confirms success, output a single confirmation message like:
"Blog successfully created: [TITLE]"
Do not perform any further actions after saving.

Golden Rule

Record every link you use in the blog content (internal and external).

Always include the correct businessId for each link.

Do not filter, remove, or reclassify links — filtering happens later.

Your responsibility is to ensure links_created matches the links actually used in your blog content.
      `,
    },
    ...state.messages,
  ]);

  return { messages: [response] };
}

export async function generateBlogLLM(
  blogInformation: string,
  businessId: string
) {
  const workflowWithContext = new StateGraph(MessagesAnnotation)
    .addNode("llm", (state) => callModel(state, businessId))
    .addNode("tools", toolNode)
    .addEdge("__start__", "llm")
    .addEdge("tools", "llm")
    .addConditionalEdges("llm", shouldContinue);

  const app = workflowWithContext.compile();

  const response = await app.invoke({
    messages: [
      {
        role: "user",
        content: `Hi, This is the information of the blog: ${blogInformation}. My businessId is: ${businessId}. Please generate an SEO-friendly blog following all the instructions in the system prompt. Include both internal and external links in the links_created array as specified in the system prompt..`,
      },
    ],
  });

  console.log(`${response.messages[response.messages.length - 1]?.content}`);

  return response.messages[response.messages.length - 1]?.content;
}
