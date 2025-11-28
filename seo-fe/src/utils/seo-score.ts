interface SEOScoreInput {
  title: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  excerpt: string;
  slug: string;
  metaKeywords?: string[];
}

export function calculateSEOScore(data: SEOScoreInput): number {
  let score = 0;
  const maxScore = 100;

  const keywordLower = data.focusKeyword.toLowerCase();
  const titleLower = data.title.toLowerCase();
  const contentLower = data.content.toLowerCase();
  const seoTitleLower = data.seoTitle.toLowerCase();
  const seoDescLower = data.seoDescription.toLowerCase();
  const excerptLower = data.excerpt.toLowerCase();
  const slugLower = data.slug.toLowerCase();

  // 1. Title Optimization (15 points)
  const titleLength = data.title.length;
  if (titleLength >= 30 && titleLength <= 60) {
    score += 10;
  } else if (titleLength > 0 && titleLength < 70) {
    score += 5;
  }
  if (titleLower.includes(keywordLower)) {
    score += 5;
  }

  // 2. SEO Title (15 points) - ENHANCED
  const seoTitleLength = data.seoTitle.length;
  if (seoTitleLength >= 30 && seoTitleLength <= 60) {
    score += 10;
  } else if (seoTitleLength > 0 && seoTitleLength < 70) {
    score += 5;
  }
  if (seoTitleLower.includes(keywordLower)) {
    score += 5;
  }

  // 3. SEO Description (15 points) - ENHANCED
  const seoDescLength = data.seoDescription.length;
  if (seoDescLength >= 120 && seoDescLength <= 160) {
    score += 10;
  } else if (seoDescLength > 0 && seoDescLength < 165) {
    score += 5;
  }
  if (seoDescLower.includes(keywordLower)) {
    score += 5;
  }

  // 4. Focus Keyword in Content (15 points)
  if (keywordLower && keywordLower.trim().length > 0) {
    const keywordCount = (contentLower.match(new RegExp(keywordLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
    
    if (keywordCount >= 3 && keywordCount <= 10) {
      score += 15;
    } else if (keywordCount >= 1 && keywordCount < 15) {
      score += 10;
    } else if (keywordCount > 0) {
      score += 5;
    }
  }

  // 5. Content Length (20 points) - ENHANCED
  const wordCount = data.content.split(/\s+/).filter(word => word.length > 0).length;
  if (wordCount >= 2000) {
    score += 20;
  } else if (wordCount >= 1000) {
    score += 18;
  } else if (wordCount >= 500) {
    score += 12;
  } else if (wordCount >= 300) {
    score += 8;
  } else if (wordCount >= 200) {
    score += 5;
  }

  // 6. Slug Optimization (15 points) - ENHANCED
  if (data.slug.length > 0 && data.slug.length <= 50) {
    score += 10;
  } else if (data.slug.length > 0) {
    score += 5;
  }
  const keywordSlug = keywordLower.replace(/\s+/g, '-');
  if (slugLower.includes(keywordSlug)) {
    score += 5;
  }

  // 7. Excerpt/Description (15 points) - ENHANCED
  const excerptLength = data.excerpt.length;
  if (excerptLength >= 120 && excerptLength <= 160) {
    score += 10;
  } else if (excerptLength > 0) {
    score += 5;
  }
  if (excerptLower.includes(keywordLower)) {
    score += 5;
  }

  // 8. Heading Structure (15 points) - ENHANCED
  const h1Count = (data.content.match(/<h1[^>]*>/gi) || []).length;
  const h2Count = (data.content.match(/<h2[^>]*>/gi) || []).length;
  const h3Count = (data.content.match(/<h3[^>]*>/gi) || []).length;
  
  if (h1Count === 1) {
    score += 5;
    const h1Matches = data.content.match(/<h1[^>]*>(.*?)<\/h1>/gi);
    if (h1Matches && h1Matches.some(h1 => h1.toLowerCase().includes(keywordLower))) {
      score += 2;
    }
  }
  if (h2Count >= 2) {
    score += 5;
    const h2Matches = data.content.match(/<h2[^>]*>(.*?)<\/h2>/gi);
    if (h2Matches && h2Matches.some(h2 => h2.toLowerCase().includes(keywordLower))) {
      score += 3;
    }
  }
  if (h3Count >= 3) {
    score += 2;
  }

  // 9. Internal/External Links (10 points) - NEW
  const linkCount = (data.content.match(/<a[^>]*href=["']([^"']+)["'][^>]*>/gi) || []).length;
  if (linkCount >= 5) {
    score += 10;
  } else if (linkCount >= 3) {
    score += 7;
  } else if (linkCount >= 1) {
    score += 4;
  }

  // 10. Images with Alt Text (10 points) - NEW
  const imageCount = (data.content.match(/<img[^>]*>/gi) || []).length;
  const imagesWithAlt = (data.content.match(/<img[^>]*alt=["']([^"']+)["'][^>]*>/gi) || []).length;
  if (imageCount > 0) {
    const altTextRatio = imagesWithAlt / imageCount;
    if (altTextRatio === 1) {
      score += 10;
    } else if (altTextRatio >= 0.8) {
      score += 7;
    } else if (altTextRatio >= 0.5) {
      score += 4;
    }
    const altTexts = data.content.match(/<img[^>]*alt=["']([^"']+)["'][^>]*>/gi) || [];
    if (altTexts.some(alt => alt.toLowerCase().includes(keywordLower))) {
      score += 2;
    }
  }

  // 11. Schema Markup / JSON-LD (5 points) - NEW
  if (data.content.includes('application/ld+json') || data.content.includes('schema.org')) {
    score += 5;
  }

  // 12. Meta Keywords (5 points) - NEW
  if (data.metaKeywords && data.metaKeywords.length >= 3) {
    score += 5;
  }

  return Math.min(score, maxScore);
}

