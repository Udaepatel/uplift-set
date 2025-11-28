# Enhanced Keyword Tracking System

## Overview

The Enhanced Keyword Tracking System replaces the previous LLM-based similarity checking with a more efficient, reliable, and cost-effective approach. This system tracks keyword usage manually and prevents duplicate content generation through intelligent similarity algorithms.

## Key Benefits

### 🚀 **Performance Improvements**

- **Fast**: Simple database queries instead of LLM processing
- **Efficient**: No token usage for similarity checks
- **Scalable**: Works with thousands of keywords

### 🎯 **Reliability**

- **Consistent**: Exact keyword matching with configurable thresholds
- **Predictable**: Same result every time
- **Accurate**: No false positives/negatives from LLM

### 💰 **Cost-effectiveness**

- **No LLM costs** for similarity checking
- **Reduced token usage** in blog generation
- **Lower processing time**

## Database Schema Changes

### New Fields Added to Plan Model

```prisma
model Plan {
  // ... existing fields

  // Enhanced keyword tracking fields
  isUsed              Boolean   @default(false)
  usedAt              DateTime?
  similarityScore     Float?    // Optional: similarity with other keywords
  keywordCategory     String?   // Optional: categorize keywords
  keywordIntent       String?   // Optional: search intent
}
```

### Field Descriptions

- **`isUsed`**: Boolean flag indicating if the keyword has been used in a blog
- **`usedAt`**: Timestamp when the keyword was first used
- **`similarityScore`**: Optional similarity score with other keywords
- **`keywordCategory`**: Categorizes keywords (informational, commercial, local, transactional)
- **`keywordIntent`**: Classifies search intent (informational, navigational, commercial, transactional)

## API Endpoints

### New Keyword Tracking Endpoints

#### 1. Get Keyword Analytics

```http
POST /api/v1/keyword/analytics
Content-Type: application/json

{
  "userId": "user-id-here"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "analytics": {
      "totalKeywords": 150,
      "usedKeywords": 45,
      "unusedKeywords": 105,
      "usageRate": 30.0,
      "recentUsedKeywords": [...],
      "upcomingKeywords": [...]
    }
  }
}
```

#### 2. Get Unused Keywords

```http
POST /api/v1/keyword/unused
Content-Type: application/json

{
  "userId": "user-id-here"
}
```

#### 3. Get Used Keywords

```http
POST /api/v1/keyword/used
Content-Type: application/json

{
  "userId": "user-id-here"
}
```

#### 4. Check Keyword Similarity

```http
POST /api/v1/keyword/check-similarity
Content-Type: application/json

{
  "keyword": "best restaurants in toronto",
  "userId": "user-id-here",
  "threshold": 0.7
}
```

## Keyword Tracking Service

### Core Functions

#### `checkKeywordSimilarity(keyword, userId, threshold)`

- Checks if a new keyword is similar to existing used keywords
- Uses multiple similarity algorithms (Jaccard, Levenshtein, Substring)
- Configurable similarity threshold (default: 0.7)

#### `markKeywordAsUsed(keywordId, blogId)`

- Marks a keyword as used when a blog is created
- Updates `isUsed`, `usedAt`, and `blogId` fields

#### `getKeywordAnalytics(userId)`

- Provides comprehensive analytics on keyword usage
- Returns usage rates, recent keywords, and upcoming keywords

#### `filterSimilarKeywords(keywords, userId, threshold)`

- Filters out similar keywords from a list
- Used during keyword generation to ensure uniqueness

### Similarity Algorithms

#### 1. Jaccard Similarity (Word-based)

- Compares word sets between keywords
- Weight: 40% in final calculation

#### 2. Levenshtein Distance (Character-based)

- Measures character-level differences
- Weight: 30% in final calculation

#### 3. Substring Similarity

- Checks for common substrings
- Weight: 30% in final calculation

## Keyword Categorization

### Categories

- **`informational`**: How-to guides, what is, tutorials
- **`commercial`**: Best, top, reviews, comparisons
- **`local`**: Near me, in [city], local services
- **`transactional`**: Buy, price, cost, order

### Search Intent

- **`informational`**: Educational content, how-to guides
- **`navigational`**: Location-based, finding specific places
- **`commercial`**: Comparison, reviews, best options
- **`transactional`**: Purchase intent, pricing information

## Integration Points

### 1. Blog Creation

When a blog is created, the system automatically:

- Marks the associated keyword as used
- Records the timestamp and blog ID
- Updates the keyword's status

### 2. Keyword Generation

The LLM now:

- Receives enhanced prompts about keyword tracking
- Generates categorized keywords with intent classification
- Avoids creating similar keywords to existing ones

### 3. Daily Blog Scheduler

The scheduler:

- Only processes unused keywords
- Marks keywords as used after successful blog generation
- Maintains keyword usage tracking

## Usage Examples

### Check if Keyword is Similar

```typescript
import { KeywordTrackingService } from "../services/keyword-tracking.service";

const isSimilar = await KeywordTrackingService.checkKeywordSimilarity(
  "best restaurants toronto",
  "user-123",
  0.7 // 70% similarity threshold
);

if (isSimilar) {
  console.log("Keyword is too similar to existing ones");
} else {
  console.log("Keyword is unique and can be used");
}
```

### Get Keyword Analytics

```typescript
const analytics = await KeywordTrackingService.getKeywordAnalytics("user-123");

console.log(`Usage Rate: ${analytics.usageRate}%`);
console.log(`Total Keywords: ${analytics.totalKeywords}`);
console.log(`Used Keywords: ${analytics.usedKeywords}`);
```

### Filter Similar Keywords

```typescript
const newKeywords = [
  "best restaurants toronto",
  "top cafes in toronto",
  "toronto food guide",
];

const uniqueKeywords = await KeywordTrackingService.filterSimilarKeywords(
  newKeywords,
  "user-123",
  0.7
);

console.log("Unique keywords:", uniqueKeywords);
```

## Migration Guide

### Database Migration

The system automatically creates the necessary database fields:

```bash
npx prisma migrate dev --name add_keyword_tracking_fields
```

### Existing Keywords

- All existing keywords will have `isUsed: false` by default
- The system will gradually track usage as new blogs are created
- No manual migration is required for existing data

## Performance Considerations

### Database Indexes

Consider adding indexes for better performance:

```sql
CREATE INDEX idx_plan_user_used ON Plan(userId, isUsed);
CREATE INDEX idx_plan_used_at ON Plan(usedAt);
```

### Caching

For high-traffic applications, consider caching:

- Keyword analytics results
- Similarity check results
- Unused keywords lists

## Monitoring and Analytics

### Key Metrics to Track

1. **Usage Rate**: Percentage of keywords that have been used
2. **Similarity Detection**: How often similar keywords are detected
3. **Generation Efficiency**: Time saved by avoiding LLM similarity checks
4. **Content Uniqueness**: Reduction in duplicate content generation

### Logging

The system logs:

- Keyword usage events
- Similarity check results
- Analytics generation
- Error conditions

## Future Enhancements

### Planned Features

1. **Keyword Performance Tracking**: Track which keywords generate the most traffic
2. **Automatic Categorization**: Use ML to automatically categorize keywords
3. **Similarity Learning**: Improve similarity algorithms based on usage patterns
4. **Bulk Operations**: Support for bulk keyword operations
5. **Advanced Analytics**: More detailed reporting and insights

### Integration Opportunities

1. **Google Analytics**: Track keyword performance
2. **Search Console**: Monitor keyword rankings
3. **Content Management**: Better content planning based on keyword usage
4. **A/B Testing**: Test different keyword strategies

## Troubleshooting

### Common Issues

#### Keywords Not Being Marked as Used

- Check if `keywordId` is being passed correctly
- Verify the blog creation process
- Check database connection and permissions

#### High Similarity False Positives

- Adjust the similarity threshold (default: 0.7)
- Review the similarity algorithms
- Check for overly broad keyword patterns

#### Performance Issues

- Add database indexes
- Implement caching
- Consider pagination for large keyword sets

### Debug Mode

Enable debug logging by setting:

```bash
DEBUG=keyword-tracking:*
```

## Conclusion

The Enhanced Keyword Tracking System provides a robust, efficient, and cost-effective solution for managing keyword usage and preventing duplicate content generation. By replacing LLM-based similarity checking with intelligent database queries and similarity algorithms, the system delivers better performance, reliability, and cost savings while maintaining high accuracy in content uniqueness detection.
