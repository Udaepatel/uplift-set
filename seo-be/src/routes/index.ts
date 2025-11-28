import { Router } from "express";

import BacklinkRouter from "../services/backlink.service";
import BlogRouter from "../services/blog.service";
import BusinessRouter from "../services/business.service";
import ImageTestRouter from "../services/image-test.service";
import KeywordRouter from "../services/keyword.service";
import LLMRouter from "../services/llm.service";
import OnboardingRouter from "../services/onboarding.service";
import WordPressRouter from "../services/wordpress.service";
import ExternalBacklinksRouter from "./external-backlinks.routes";
import GoogleMyBusinessRouter from "./google-my-business.routes";
import GuestPostingRouter from "./guest-posting.routes";
import PublishingRouter from "./publishing.routes";
import ShopifyOAuthRouter from "./shopify-oauth.routes";
import WebflowOAuthRouter from "./webflow-oauth.routes";
import WixOAuthRouter from "./wix-oauth.routes";
import WordPressOAuthRouter from "./wordpress-oauth.routes";
import RedditOAuthRouter from "./reddit-oauth.routes";
import MediumOAuthRouter from "./medium-oauth.routes";
const RouteHandler: Router = Router();

RouteHandler.use("/api/v1/business", BusinessRouter);
RouteHandler.use("/api/v1/onboarding", OnboardingRouter);
RouteHandler.use("/api/v1/llm", LLMRouter);
RouteHandler.use("/api/v1/blog", BlogRouter);
RouteHandler.use("/api/v1/keyword", KeywordRouter);
RouteHandler.use("/api/v1/wordpress", WordPressRouter);
RouteHandler.use("/api/v1/backlink", BacklinkRouter);
RouteHandler.use("/api/v1/google-my-business", GoogleMyBusinessRouter);
RouteHandler.use("/api/v1/publishing", PublishingRouter);
RouteHandler.use("/api/v1/external-backlinks", ExternalBacklinksRouter);
RouteHandler.use("/api/v1/guest-posting", GuestPostingRouter);
RouteHandler.use("/api/v1", WordPressOAuthRouter); // Mount WordPress OAuth routes
RouteHandler.use("/api/v1", ShopifyOAuthRouter); // Mount Shopify OAuth routes
RouteHandler.use("/api/v1", WebflowOAuthRouter); // Mount Webflow OAuth routes
RouteHandler.use("/api/v1", WixOAuthRouter); // Mount Wix OAuth routes
RouteHandler.use("/api/v1", RedditOAuthRouter); // Mount Reddit OAuth routes
RouteHandler.use("/api/v1", MediumOAuthRouter); // Mount Medium OAuth routes
RouteHandler.use("/api/v1/test/image", ImageTestRouter);

export default RouteHandler;
