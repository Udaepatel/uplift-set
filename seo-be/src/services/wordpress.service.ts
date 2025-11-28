import { Router } from "express";
import { addWordPressCredentials } from "../controllers/wordpress.controller";

const WordPressRouter = Router();

WordPressRouter.post("/add-credentials", addWordPressCredentials);

export default WordPressRouter;
