import { Router } from "express";
import {
  addKeywordInstruction,
  checkKeywordSimilarity,
  deleteKeyword,
  generateNewKeywords,
  getDeletedKeywords,
  getKeywordAnalytics,
  getKeywordGenerationStatus,
  getKeywords,
  getUnusedKeywords,
  getUsedKeywords,
  keywordGenerator,
  missingKeywordGenerator,
  generateSingleMissingKeyword,
  restoreKeyword,
  uploadKeywordPlan,
} from "../controllers/keyword.controller";

const KeywordRouter: Router = Router();

KeywordRouter.post("/generate-keywords", keywordGenerator);
KeywordRouter.post("/upload-keyword", uploadKeywordPlan);
KeywordRouter.post("/get-keywords", getKeywords);
KeywordRouter.post("/generate-new-keywords", generateNewKeywords);
KeywordRouter.post("/delete-keyword", deleteKeyword);
KeywordRouter.post("/get-deleted-keywords", getDeletedKeywords);
KeywordRouter.post("/restore-keyword", restoreKeyword);
KeywordRouter.post("/generate-missing-keyword", missingKeywordGenerator);
KeywordRouter.post("/generate-single-missing-keyword", generateSingleMissingKeyword);
KeywordRouter.post("/add-keyword-instruction", addKeywordInstruction);

// New keyword tracking routes
KeywordRouter.post("/analytics", getKeywordAnalytics);
KeywordRouter.post("/unused", getUnusedKeywords);
KeywordRouter.post("/used", getUsedKeywords);
KeywordRouter.post("/check-similarity", checkKeywordSimilarity);

// 🆕 NEW: Keyword generation status route
KeywordRouter.post("/generation-status", getKeywordGenerationStatus);

export default KeywordRouter;
