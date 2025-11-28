import { Router } from "express";
import {
  authorizeWebflow,
  handleWebflowCallback,
  refreshWebflowToken,
} from "../controllers/webflow-oauth.controller";

const router = Router();

router.get("/auth/webflow/authorize", authorizeWebflow);
router.get("/auth/webflow/callback", handleWebflowCallback);
router.post("/auth/webflow/refresh", refreshWebflowToken);

export default router;

