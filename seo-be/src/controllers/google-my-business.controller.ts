import type { Request, Response } from "express";
import { ZodError } from "zod";
import { prisma } from "../config/db.config";
import { GoogleMyBusinessService } from "../services/google-my-business.service";
import {
  handleValidationError,
  sendError,
  sendSuccess,
} from "../utils/response.utils";
import {
  CONNECT_GMB,
  CREATE_GMB_POST,
  GET_GMB_ACCOUNTS,
  GET_GMB_INSIGHTS,
  GET_GMB_LOCATIONS,
  GET_GMB_REVIEWS,
  RESPOND_TO_REVIEW,
  UPDATE_BUSINESS_INFO,
} from "../validators/google-my-business.validation";

const gmbService = new GoogleMyBusinessService();

// Connect Google My Business (OAuth callback)
export async function connectGMB(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = CONNECT_GMB.parse(body);

    // Exchange code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        code: payload.code,
        grant_type: "authorization_code",
        redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error("Failed to exchange code for tokens");
    }

    const tokens = await tokenResponse.json();

    if (!tokens.access_token) {
      throw new Error("Failed to get access token");
    }

    // Get business accounts to verify connection
    const accountsResponse = await fetch(
      "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }
    );

    if (!accountsResponse.ok) {
      const errText = await accountsResponse.text();
      console.error(
        "GMB API verification failed:",
        accountsResponse.status,
        errText
      );
      throw new Error("Failed to verify GMB connection");
    }

    const accounts = await accountsResponse.json();

    // Save GMB connection to database
    const gmbConnection = await prisma.googleMyBusiness.upsert({
      where: { userId: payload.userId },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: new Date(Date.now() + tokens.expires_in * 1000),
        isActive: true,
        lastSyncAt: new Date(),
      },
      create: {
        userId: payload.userId,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: new Date(Date.now() + tokens.expires_in * 1000),
        isActive: true,
        lastSyncAt: new Date(),
      },
    });

    return sendSuccess(
      res,
      {
        connection: gmbConnection,
        accounts: accounts.accounts || [],
      },
      "Google My Business connected successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("GMB connection error:", error);
    return sendError(res, "Failed to connect Google My Business", 500, error);
  }
}

// Get GMB accounts
export async function getGMBAccounts(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_GMB_ACCOUNTS.parse(body);

    const accounts = await gmbService.getAccounts(payload.userId);

    return sendSuccess(res, accounts, "GMB accounts retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Get GMB accounts error:", error);
    return sendError(res, "Failed to get GMB accounts", 500, error);
  }
}

// Get GMB locations
export async function getGMBLocations(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_GMB_LOCATIONS.parse(body);

    const locations = await gmbService.getLocations(
      payload.userId,
      payload.accountId
    );

    return sendSuccess(res, locations, "GMB locations retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Get GMB locations error:", error);
    return sendError(res, "Failed to get GMB locations", 500, error);
  }
}

// Create GMB post
export async function createGMBPost(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = CREATE_GMB_POST.parse(body);

    const post = await gmbService.createPost(payload.userId, {
      locationId: payload.locationId,
      postType: payload.postType,
      summary: payload.summary,
      callToAction: payload.callToAction,
      mediaUrls: payload.mediaUrls,
      title: payload.title,
    });

    return sendSuccess(res, post, "GMB post created successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Create GMB post error:", error);
    return sendError(res, "Failed to create GMB post", 500, error);
  }
}

// Get GMB posts
export async function getGMBPosts(req: Request, res: Response) {
  try {
    const { userId, locationId } = req.body;

    if (!userId || !locationId) {
      return sendError(res, "User ID and Location ID are required", 400);
    }

    const posts = await gmbService.getPosts(userId, locationId);

    return sendSuccess(res, posts, "GMB posts retrieved successfully");
  } catch (error) {
    console.error("Get GMB posts error:", error);
    return sendError(res, "Failed to get GMB posts", 500, error);
  }
}

// Get GMB reviews
export async function getGMBReviews(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_GMB_REVIEWS.parse(body);

    const reviews = await gmbService.getReviews(
      payload.userId,
      payload.locationId
    );

    return sendSuccess(res, reviews, "GMB reviews retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Get GMB reviews error:", error);
    return sendError(res, "Failed to get GMB reviews", 500, error);
  }
}

// Respond to GMB review
export async function respondToGMBReview(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = RESPOND_TO_REVIEW.parse(body);

    const result = await gmbService.respondToReview(
      payload.userId,
      payload.reviewId,
      payload.response
    );

    return sendSuccess(res, result, "Review response posted successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Respond to GMB review error:", error);
    return sendError(res, "Failed to respond to review", 500, error);
  }
}

// Get GMB insights
export async function getGMBInsights(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = GET_GMB_INSIGHTS.parse(body);

    const insights = await gmbService.getInsights(
      payload.userId,
      payload.locationId
    );

    return sendSuccess(res, insights, "GMB insights retrieved successfully");
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Get GMB insights error:", error);
    return sendError(res, "Failed to get GMB insights", 500, error);
  }
}

// Update business information
export async function updateBusinessInfo(req: Request, res: Response) {
  try {
    const body = req.body;
    const payload = UPDATE_BUSINESS_INFO.parse(body);

    const result = await gmbService.updateBusinessInfo(
      payload.userId,
      payload.locationId,
      payload.businessData
    );

    return sendSuccess(
      res,
      result,
      "Business information updated successfully"
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return handleValidationError(res, error);
    }

    console.error("Update business info error:", error);
    return sendError(res, "Failed to update business information", 500, error);
  }
}

// Get connection status
export async function getGMBConnectionStatus(req: Request, res: Response) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const status = await gmbService.getConnectionStatus(userId);

    return sendSuccess(res, status, "GMB connection status retrieved");
  } catch (error) {
    console.error("Get GMB connection status error:", error);
    return sendError(res, "Failed to get connection status", 500, error);
  }
}

// Disconnect GMB
export async function disconnectGMB(req: Request, res: Response) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const result = await gmbService.disconnect(userId);

    return sendSuccess(
      res,
      result,
      "Google My Business disconnected successfully"
    );
  } catch (error) {
    console.error("Disconnect GMB error:", error);
    return sendError(res, "Failed to disconnect GMB", 500, error);
  }
}

// Get GMB posts from database
export async function getGMBPostsFromDB(req: Request, res: Response) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const posts = await prisma.gMBPost.findMany({
      where: { gmbId: userId },
      orderBy: { createdAt: "desc" },
    });

    return sendSuccess(res, posts, "GMB posts retrieved from database");
  } catch (error) {
    console.error("Get GMB posts from DB error:", error);
    return sendError(res, "Failed to get GMB posts", 500, error);
  }
}

// Get GMB reviews from database
export async function getGMBReviewsFromDB(req: Request, res: Response) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return sendError(res, "User ID is required", 400);
    }

    const reviews = await prisma.gMBReview.findMany({
      where: { gmbId: userId },
      orderBy: { reviewDate: "desc" },
    });

    return sendSuccess(res, reviews, "GMB reviews retrieved from database");
  } catch (error) {
    console.error("Get GMB reviews from DB error:", error);
    return sendError(res, "Failed to get GMB reviews", 500, error);
  }
}
