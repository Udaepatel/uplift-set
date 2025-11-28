import type { Response } from "express";
import { ZodError } from "zod";

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: any;
  timestamp: string;
}

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message: string = "Success",
  statusCode: number = 200
) => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  message: string,
  statusCode: number = 400,
  error?: any
) => {
  const response: ApiResponse = {
    success: false,
    message,
    error: error
      ? {
          code: error.code || "UNKNOWN_ERROR",
          message: error.message || message,
          details: error.details,
        }
      : undefined,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};

export const handleValidationError = (res: Response, error: ZodError) => {
  return sendError(res, "Validation Error", 400, {
    code: "VALIDATION_ERROR",
    message: "Request validation failed",
    details: error.flatten(),
  });
};

// Backward compatibility helper - maintains existing response structure
export const sendLegacySuccess = <T>(
  res: Response,
  data: T,
  message: string = "Success",
  statusCode: number = 200
) => {
  // Keep existing format but add success field for backward compatibility
  const response = {
    success: true,
    message,
    ...data,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};
