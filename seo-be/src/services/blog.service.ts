import { Router } from "express";
import {
  generateBlogFromPlannedKeywords,
  getAllBlogs,
  getBlogById,
  getAvailableLanguages,
  postBlog,
  triggerDailyBlogGeneration,
  testGenerateBlog,
} from "../controllers/blog.controller";

const BlogRouter: Router = Router();

BlogRouter.post("/new", postBlog);
BlogRouter.post("/generate-blog", generateBlogFromPlannedKeywords);
BlogRouter.post("/all-blogs", getAllBlogs);
BlogRouter.post("/blog-info", getBlogById);
BlogRouter.post("/get-available-languages", getAvailableLanguages); // 🆕 NEW: Get available languages
BlogRouter.post("/trigger-daily-blog-generation", triggerDailyBlogGeneration);
BlogRouter.post("/test-generate-blog", testGenerateBlog); // 🧪 TEMPORARY: Test blog generation endpoint

export default BlogRouter;
