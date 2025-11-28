import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import { GET_USER } from "../validators/user.validations";

export async function getUser(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_USER.parse(body);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
      select: {
        username: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return sendError(res, "User not found", 404);
    }

    return sendSuccess(
      res,
      { user: user },
      "User information retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to retrieve user information", 500, error);
  }
}
