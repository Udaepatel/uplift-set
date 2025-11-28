import { Router } from "express";
import { GetAllBacklinks } from "../controllers/backlink.controller";

const BacklinkRouter = Router();

BacklinkRouter.post("/all", GetAllBacklinks);

export default BacklinkRouter;
