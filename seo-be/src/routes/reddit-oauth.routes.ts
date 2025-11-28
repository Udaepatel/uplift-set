import { Router } from "express";
import {
  authorizeReddit,
  handleRedditCallback,
  disconnectReddit,
  getRedditStatus,
} from "../controllers/reddit-oauth.controller";

const router = Router();

router.get("/auth/reddit/authorize", authorizeReddit);
router.get("/auth/reddit/callback", handleRedditCallback);
router.post("/auth/reddit/disconnect", disconnectReddit);
router.get("/auth/reddit/status", getRedditStatus);

export default router;

