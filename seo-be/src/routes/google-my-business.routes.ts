import { Router } from "express";
import {
  connectGMB,
  createGMBPost,
  disconnectGMB,
  getGMBAccounts,
  getGMBConnectionStatus,
  getGMBInsights,
  getGMBLocations,
  getGMBPosts,
  getGMBPostsFromDB,
  getGMBReviews,
  getGMBReviewsFromDB,
  respondToGMBReview,
  updateBusinessInfo,
} from "../controllers/google-my-business.controller";

const GoogleMyBusinessRouter: Router = Router();

// Connection management
GoogleMyBusinessRouter.post("/connect", connectGMB);
GoogleMyBusinessRouter.post("/disconnect", disconnectGMB);
GoogleMyBusinessRouter.post("/status", getGMBConnectionStatus);

// Account and location management
GoogleMyBusinessRouter.post("/accounts", getGMBAccounts);
GoogleMyBusinessRouter.post("/locations", getGMBLocations);

// Post management
GoogleMyBusinessRouter.post("/posts/create", createGMBPost);
GoogleMyBusinessRouter.post("/posts", getGMBPosts);
GoogleMyBusinessRouter.post("/posts/db", getGMBPostsFromDB);

// Review management
GoogleMyBusinessRouter.post("/reviews", getGMBReviews);
GoogleMyBusinessRouter.post("/reviews/db", getGMBReviewsFromDB);
GoogleMyBusinessRouter.post("/reviews/respond", respondToGMBReview);

// Business information and insights
GoogleMyBusinessRouter.post("/insights", getGMBInsights);
GoogleMyBusinessRouter.post("/business/update", updateBusinessInfo);

export default GoogleMyBusinessRouter;
