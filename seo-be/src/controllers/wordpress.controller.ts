import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { encrypt } from "../utils/encryption";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import { addWordPressCredentialsValidation } from "../validators/wordpress.validation";

export async function addWordPressCredentials(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = addWordPressCredentialsValidation.parse(body);

    await prisma.wordPressintegration.create({
      data: {
        username: payload.username,
        websiteUrl: payload.websiteUrl,
        app_password: encrypt(payload.app_password),
        userId: payload.userId,
      },
    });

    return sendSuccess(res, null, "WordPress account connected successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to connect WordPress account", 500, error);
  }
}
