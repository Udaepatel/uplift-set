import { Router } from "express";
import {
  authorizeWordPress,
  handleWordPressCallback,
  exchangeToken,
  refreshToken,
  handleWordPressWebhook,
  generateIntegrationKey,
  validateIntegrationKey,
  revokeIntegrationKey,
} from "../controllers/wordpress-oauth.controller";

const router = Router();

// OAuth flow endpoints
router.get("/auth/wordpress/authorize", authorizeWordPress);
router.get("/auth/wordpress/callback", handleWordPressCallback);
router.post("/auth/wordpress/token", exchangeToken);
router.post("/auth/wordpress/refresh", refreshToken);

// Integration key endpoints
router.post("/auth/wordpress/generate-key", generateIntegrationKey);
router.post("/auth/wordpress/validate-key", validateIntegrationKey);
router.delete("/auth/wordpress/revoke-key", revokeIntegrationKey);

// Webhook endpoint
router.post("/auth/wordpress/webhook", handleWordPressWebhook);

export default router;

