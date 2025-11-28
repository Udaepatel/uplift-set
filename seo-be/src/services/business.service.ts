import { Router } from "express";
import multer from "multer";
import {
  updateBusinessLocation,
  updateBusinessPreferences,
} from "../controllers/business-onboarding.controller";
import {
  createBusiness,
  getBlogImages,
  getBrandAnalysisStatus,
  getBusinessInfo,
  getSitemapUrl,
  triggerBlogImageExtraction,
  triggerBrandAnalysis,
  updateBlogImageSelection,
  uploadBlogImage,
} from "../controllers/business.controller";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

const BusinessRouter: Router = Router();

BusinessRouter.post("/create", createBusiness);
BusinessRouter.post("/info", getBusinessInfo);
BusinessRouter.post("/get-sitemap-url", getSitemapUrl);
BusinessRouter.post("/update-location", updateBusinessLocation);
BusinessRouter.post("/update-preferences", updateBusinessPreferences);
BusinessRouter.post("/brand-analysis-status", getBrandAnalysisStatus);
BusinessRouter.post("/trigger-brand-analysis", triggerBrandAnalysis);
BusinessRouter.post("/blog-images", getBlogImages);
BusinessRouter.post("/update-blog-image-selection", updateBlogImageSelection);
BusinessRouter.post(
  "/upload-blog-image",
  upload.single("image"),
  uploadBlogImage
);
BusinessRouter.post(
  "/trigger-blog-image-extraction",
  triggerBlogImageExtraction
);

export default BusinessRouter;
