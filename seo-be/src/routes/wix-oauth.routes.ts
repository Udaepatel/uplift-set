import { Router } from "express";
import {
  authorizeWix,
  handleWixCallback,
  refreshWixToken,
} from "../controllers/wix-oauth.controller";

const router = Router();

router.get("/auth/wix/authorize", authorizeWix);
router.get("/auth/wix/callback", handleWixCallback);
router.post("/auth/wix/refresh", refreshWixToken);

export default router;

