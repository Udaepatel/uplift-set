import { Router } from "express";
import {
  authorizeMedium,
  handleMediumCallback,
  disconnectMedium,
  getMediumStatus,
} from "../controllers/medium-oauth.controller";

const router = Router();

router.get("/auth/medium/authorize", authorizeMedium);
router.get("/auth/medium/callback", handleMediumCallback);
router.post("/auth/medium/disconnect", disconnectMedium);
router.get("/auth/medium/status", getMediumStatus);

export default router;

