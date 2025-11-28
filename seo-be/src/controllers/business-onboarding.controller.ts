import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import {
  UPDATE_BUSINESS_LOCATION,
  UPDATE_BUSINESS_PREFERENCES,
} from "../validators/business-onboarding.validation";

export async function updateBusinessLocation(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = UPDATE_BUSINESS_LOCATION.parse(body);

    // Find the business for this user
    const business = await prisma.business.findUnique({
      where: { userId: payload.userId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // Update the business with location information
    const updatedBusiness = await prisma.business.update({
      where: { userId: payload.userId },
      data: {
        businessAddress: payload.businessAddress,
        businessCity: payload.businessCity,
        businessState: payload.businessState,
        businessCountry: payload.businessCountry,
        serviceArea: payload.serviceArea,
      },
    });

    return sendSuccess(
      res,
      {
        business: updatedBusiness,
      },
      "Location information updated successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error updating business location:", error);
    return sendError(res, "Failed to update location information", 500, error);
  }
}

export async function updateBusinessPreferences(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = UPDATE_BUSINESS_PREFERENCES.parse(body);

    // Find the business for this user
    const business = await prisma.business.findUnique({
      where: { userId: payload.userId },
    });

    if (!business) {
      return sendError(res, "Business not found", 404);
    }

    // 🆕 NEW: Validate locale if provided
    let defaultLocale = payload.defaultLocale;
    if (defaultLocale) {
      const { validateLocaleCode } = await import("../utils/language.utils");
      defaultLocale = validateLocaleCode(defaultLocale);
    }

    // Update the business with preferences
    const updatedBusiness = await prisma.business.update({
      where: { userId: payload.userId },
      data: {
        targetAudience: payload.targetAudience,
        contentTone: payload.contentTone,
        publishingFrequency: payload.publishingFrequency,
        preferredContentTypes: payload.preferredContentTypes,
        ...(defaultLocale && { defaultLocale }),
      },
    });

    return sendSuccess(
      res,
      {
        business: updatedBusiness,
      },
      "Business preferences updated successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Error updating business preferences:", error);
    return sendError(res, "Failed to update business preferences", 500, error);
  }
}
