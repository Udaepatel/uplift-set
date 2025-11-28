import { Router } from "express";
import {
  OnboardingCompleted,
  completeOnboardingWithWebsite,
} from "../controllers/onboarding.controller";

const OnboardingRouter: Router = Router();

OnboardingRouter.post("/complete-onboarding", OnboardingCompleted);
OnboardingRouter.post("/complete-with-website", completeOnboardingWithWebsite);

export default OnboardingRouter;
