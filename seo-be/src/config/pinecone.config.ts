import { Pinecone } from "@pinecone-database/pinecone";
import OpenAI from "openai";

export const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

export const indexName = "seo-tool";
export const EMBEDDING_MODEL = "text-embedding-3-small";
export const EMBEDDING_DIMENSION = 1536;

export type BlogPayload = {
  title: string;
  content: string;
  url?: string | null;
  userId: string;
  businessId: string;
  tags: string[];
  categories: string[];
  seoDescription: string;
};

export type CandidateLink = {
  title: string;
  businessId: string;
  url: string;
};

type SearchScope = "INTERNAL" | "EXTERNAL";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

async function getEmbedding(text: string): Promise<number[]> {
  const cleanedText = text.replace(/\n/g, " ");

  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: cleanedText,
    });

    if (!response.data || response.data.length === 0) {
      throw new Error("No embedding returned from OpenAI.");
    }

    return response.data[0]!.embedding;
  } catch (error) {
    console.error("Error generating embedding with OpenAI:", error);
    throw new Error("Failed to generate embedding vector.");
  }
}

export async function upsertBusinessProfile(
  businessId: string,
  payload: {
    businessDescription: string;
    businessType: string;
    advantage: string[];
    keywords: { keyword: string; keywordType: string }[];
    userId: string;
    websiteURL: string;
    competitors: { name: string; url: string }[];
  },
  businessName: string
) {
  try {
    const fullProfileText = `
      Business Name: ${businessName}.
      Description: ${payload.businessDescription}.
      Type: ${payload.businessType}.
      Website: ${payload.websiteURL}.
      Competitive Advantages: ${payload.advantage.join(", ")}.
      Keywords: ${payload.keywords
        .map((k) => `${k.keyword} (${k.keywordType})`)
        .join(", ")}.
      Competitors: ${payload.competitors
        .map((c) => `${c.name} - ${c.url}`)
        .join(", ")}.
    `;

    const safeText = fullProfileText.slice(0, 8000);

    const embeddingVector = await getEmbedding(safeText);

    const vectorID = `business-profile-${businessId}`;

    const index = pc.index(indexName);
    await index.namespace("business-profiles").upsert([
      {
        id: vectorID,
        values: embeddingVector,
        metadata: {
          business_id: businessId,
          business_name: businessName,
          business_type: payload.businessType,
          user_id: payload.userId,
          profile_text: safeText,
          website_url: payload.websiteURL,
        },
      },
    ]);
  } catch (error) {
    console.error("Error upserting business profile to Pinecone:", error);
    throw error;
  }
}

export async function upsertBlog(blogId: string, payload: BlogPayload) {
  try {
    const blogTextForEmbedding = `
      Title: ${payload.title}.
      SEO Description: ${payload.seoDescription}.
      Categories: ${payload.categories.join(", ")}.
      Tags: ${payload.tags.join(", ")}.
      Content: ${payload.content}
    `;

    const safeText = blogTextForEmbedding.slice(0, 8000);

    const embeddingVector = await getEmbedding(safeText);

    const vectorID = `blog-${blogId}`;
    const index = pc.index(indexName);

    await index.namespace("blogs").upsert([
      {
        id: vectorID,
        values: embeddingVector,
        metadata: {
          blog_id: blogId,
          user_id: payload.userId,
          business_id: payload.businessId,
          title: payload.title,
          url: payload.url || null,
        },
      },
    ]);

    console.log(`Successfully upserted blog ${blogId} to Pinecone.`);
  } catch (error) {
    console.error("Error upserting blog to Pinecone:", error);
    throw error;
  }
}

export async function updateBlogUrl(blogId: string, url: string) {
  try {
    const vectorID = `blog-${blogId}`;
    const index = pc.index(indexName);
    
    const fetchResponse = await index.namespace("blogs").fetch([vectorID]);
    const existingVector = fetchResponse.records[vectorID];
    
    if (!existingVector) {
      console.warn(`Blog ${blogId} not found in Pinecone, cannot update URL`);
      return;
    }
    
    await index.namespace("blogs").update({
      id: vectorID,
      metadata: {
        ...existingVector.metadata,
        url: url,
      },
    });
    
    console.log(`✅ Updated blog ${blogId} URL in Pinecone: ${url}`);
  } catch (error) {
    console.error(`Error updating blog URL in Pinecone:`, error);
    throw error;
  }
}

export async function upsertSitemapUrls(
  businessId: string,
  userId: string,
  urls: string[]
) {
  if (!urls?.length) {
    console.log("No sitemap URLs to upsert.");
    return;
  }

  const index = pc.index(indexName);
  const namespace = "sitemaps";

  try {
    const vectors: any[] = [];

    for (const url of urls) {
      const text = `Website Page URL: ${url}`;
      const embedding = await getEmbedding(text);

      vectors.push({
        id: `sitemap-${businessId}-${Buffer.from(url).toString("base64")}`,
        values: embedding,
        metadata: { url, business_id: businessId, user_id: userId },
      });
    }

    // Batch safely under 4 MB
    for (let i = 0; i < vectors.length; i += 50) {
      const batch = vectors.slice(i, i + 50);
      await index.namespace(namespace).upsert(batch);
    }

    console.log(
      `✅ Upserted ${vectors.length} sitemap URLs for business ${businessId}.`
    );
  } catch (err) {
    console.error("❌ Error upserting sitemap URLs to Pinecone:", err);
    throw err;
  }
}

export async function findRelevantLinks(
  newBlogId: string,
  currentBusinessId: string,
  payload: BlogPayload,
  scope: SearchScope
): Promise<CandidateLink[]> {
  try {
    const blogTextForEmbedding = `Title: ${payload.title}. Content: ${payload.content}`;
    const safeText = blogTextForEmbedding.slice(0, 8000);
    const embeddingVector = await getEmbedding(safeText);

    let filter = {};
    if (scope === "INTERNAL") {
      filter = { business_id: { $eq: currentBusinessId } };
    } else {
      filter = { business_id: { $ne: currentBusinessId } };
    }

    const index = pc.index(indexName);

    const queryRequest = {
      topK: 5,
      vector: embeddingVector,
      includeMetadata: true,
      filter: filter,
    };

    const [blogResponse, sitemapResponse] = await Promise.all([
      index.namespace("blogs").query(queryRequest),
      index.namespace("sitemaps").query(queryRequest),
    ]);

    const allMatches = [];

    if (blogResponse.matches) {
      const blogMatches = blogResponse.matches
        .filter((match) => match.metadata?.blog_id !== newBlogId)
        .map((match) => ({
          title: match.metadata?.title as string,
          url: match.metadata?.url as string,
          businessId: match.metadata?.business_id as string,
          score: match.score ?? 0,
        }));
      allMatches.push(...blogMatches);
    }

    if (sitemapResponse.matches) {
      const sitemapMatches = sitemapResponse.matches.map((match) => ({
        title: match.metadata?.url as string,
        url: match.metadata?.url as string,
        businessId: match.metadata?.business_id as string,
        score: match.score ?? 0,
      }));
      allMatches.push(...sitemapMatches);
    }

    const uniqueLinks = new Map<
      string,
      { title: string; url: string; score: number; businessId: string }
    >();

    for (const match of allMatches) {
      if (
        !uniqueLinks.has(match.url) ||
        uniqueLinks.get(match.url)!.score < match.score
      ) {
        uniqueLinks.set(match.url, match);
      }
    }

    const sortedLinks = Array.from(uniqueLinks.values()).sort(
      (a, b) => b.score - a.score
    );

    return sortedLinks
      .slice(0, 10)
      .map(({ title, url, businessId }) => ({ title, url, businessId }));
  } catch (error) {
    console.error(`Error finding ${scope} links in Pinecone:`, error);
    throw error;
  }
}
