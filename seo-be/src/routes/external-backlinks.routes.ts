import { Router } from "express";
import {
  getBacklinkSummary,
  getBacklinks,
  getReferringDomains,
  getAnchorTexts,
  syncBacklinks,
  getBacklinkStats,
} from "../controllers/external-backlinks.controller";

const router = Router();

router.get("/:userId/summary", getBacklinkSummary);
router.get("/:userId/backlinks", getBacklinks);
router.get("/:userId/referring-domains", getReferringDomains);
router.get("/:userId/anchors", getAnchorTexts);
router.post("/:userId/sync", syncBacklinks);
router.get("/:userId/stats", getBacklinkStats);

export default router;

