import { Router } from "express";
import {
  authorizeShopify,
  handleShopifyCallback,
  refreshShopifyToken,
  handleShopifyWebhook,
} from "../controllers/shopify-oauth.controller";

const router = Router();

router.get("/auth/shopify/authorize", authorizeShopify);
router.get("/auth/shopify/callback", handleShopifyCallback);
router.post("/auth/shopify/refresh", refreshShopifyToken);
router.post("/auth/shopify/webhook", handleShopifyWebhook);

export default router;

