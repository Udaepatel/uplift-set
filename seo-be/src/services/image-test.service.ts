import { Router } from "express";
import {
  testImageGeneration,
  testImageGenerationExamples,
} from "../controllers/image-test.controller";

const ImageTestRouter: Router = Router();

// Get example prompts
ImageTestRouter.get("/examples", testImageGenerationExamples);

// Generate image from custom prompt
ImageTestRouter.post("/generate", testImageGeneration);

export default ImageTestRouter;
