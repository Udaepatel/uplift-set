import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import { GET_ALL_BACKLINKS } from "../validators/backlink.validation";

export async function GetAllBacklinks(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_ALL_BACKLINKS.parse(body);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
      include: {
        business: true,
      },
    });

    if (!user) {
      return sendError(res, "Unauthorized access", 401);
    }

    const backlinks = await prisma.backlinks.findMany({
      where: {
        referredBusinessId: user.business?.id,
        sourceBusinessId: {
          not: user.business?.id,
        },
      },
    });

    if (!backlinks || backlinks.length === 0) {
      return sendSuccess(res, { backlinks: [] }, "No backlinks found");
    }

    return sendSuccess(
      res,
      { backlinks: backlinks },
      "Backlinks retrieved successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    return sendError(res, "Failed to retrieve backlinks", 500, error);
  }
}
