import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { generateBlogLLM } from "../llm/blog.llm";
import { executeLLM } from "../llm/index.llm";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import { ACCOUNT_SETUP, POST_BLOG } from "../validators/llm.validation";

export async function userBusinessSetup(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = ACCOUNT_SETUP.parse(body);
    const response = await executeLLM(payload.websiteUrl, payload.userId);

    return sendSuccess(res, null, "Account setup completed successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to setup account", 500, error);
  }
}

export async function generateBlog(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = POST_BLOG.parse(body);

    const businessInfo = await prisma.business.findUnique({
      where: {
        userId: payload.userId,
      },
    });

    const userInfo = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
    });

    if (!userInfo) {
      return sendError(res, "Unauthorized access", 401);
    }

    if (!businessInfo) {
      return sendError(res, "Please setup your account first", 400);
    }

    const data = {
      userInfo,
      businessInfo,
    };

    const generateBlog = await generateBlogLLM(
      JSON.stringify(data),
      businessInfo.id
    );

    return sendSuccess(
      res,
      { blogData: generateBlog },
      "Blog generated successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to generate blog", 500, error);
  }
}
