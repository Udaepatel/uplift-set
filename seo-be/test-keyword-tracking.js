/**
 * Test script for the Enhanced Keyword Tracking System
 * Run with: node test-keyword-tracking.js
 */

const {
  KeywordTrackingService,
} = require("./dist/services/keyword-tracking.service");

async function testKeywordTracking() {
  console.log("🧪 Testing Enhanced Keyword Tracking System\n");

  // Test 1: Keyword Similarity Check
  console.log("1️⃣ Testing Keyword Similarity Check");
  try {
    const isSimilar = await KeywordTrackingService.checkKeywordSimilarity(
      "best restaurants in toronto",
      "test-user-123",
      0.7
    );
    console.log(
      `   Similarity check result: ${isSimilar ? "Similar" : "Unique"}`
    );
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  // Test 2: Keyword Categorization
  console.log("\n2️⃣ Testing Keyword Categorization");
  const testKeywords = [
    "how to choose a restaurant in toronto",
    "best restaurants toronto 2024",
    "restaurants near me toronto",
    "buy restaurant equipment toronto",
  ];

  testKeywords.forEach((keyword) => {
    const { category, intent } =
      KeywordTrackingService.categorizeKeyword(keyword);
    console.log(`   "${keyword}"`);
    console.log(`   Category: ${category}, Intent: ${intent}`);
  });

  // Test 3: Similarity Calculation
  console.log("\n3️⃣ Testing Similarity Calculation");
  const keywordPairs = [
    ["best restaurants toronto", "top restaurants toronto"],
    ["how to cook pasta", "pasta cooking guide"],
    ["buy laptop online", "purchase computer"],
    ["restaurants near me", "local food places"],
  ];

  keywordPairs.forEach(([keyword1, keyword2]) => {
    const similarity = KeywordTrackingService.calculateSimilarity(
      keyword1,
      keyword2
    );
    console.log(`   "${keyword1}" vs "${keyword2}"`);
    console.log(`   Similarity: ${(similarity * 100).toFixed(1)}%`);
  });

  // Test 4: Filter Similar Keywords
  console.log("\n4️⃣ Testing Filter Similar Keywords");
  try {
    const keywords = [
      "best restaurants toronto",
      "top restaurants toronto",
      "toronto food guide",
      "restaurants in toronto",
      "toronto dining guide",
    ];

    const uniqueKeywords = await KeywordTrackingService.filterSimilarKeywords(
      keywords,
      "test-user-123",
      0.7
    );

    console.log(`   Original keywords: ${keywords.length}`);
    console.log(`   Unique keywords: ${uniqueKeywords.length}`);
    console.log(`   Filtered out: ${keywords.length - uniqueKeywords.length}`);
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  console.log("\n✅ Keyword Tracking System tests completed!");
}

// Run the tests
testKeywordTracking().catch(console.error);
