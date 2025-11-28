import { prisma } from "../config/db.config";

export interface GMBPostData {
  locationId: string;
  postType: "UPDATE" | "EVENT" | "OFFER" | "PRODUCT";
  summary: string;
  callToAction?: string;
  mediaUrls?: string[];
  title?: string;
}

export interface GMBReviewResponse {
  reviewId: string;
  response: string;
}

export class GoogleMyBusinessService {
  private rateLimiter = {
    read: { count: 0, resetTime: Date.now() + 60000 },
    write: { count: 0, resetTime: Date.now() + 60000 },
    review: { count: 0, resetTime: Date.now() + 60000 },
  };

  private async checkRateLimit(type: "read" | "write" | "review") {
    const now = Date.now();
    if (now > this.rateLimiter[type].resetTime) {
      this.rateLimiter[type] = { count: 0, resetTime: now + 60000 };
    }

    const limits = { read: 100, write: 10, review: 5 };
    if (this.rateLimiter[type].count >= limits[type]) {
      throw new Error(`Rate limit exceeded for ${type} operations`);
    }

    this.rateLimiter[type].count++;
  }

  private async getValidToken(userId: string): Promise<string> {
    const gmb = await prisma.googleMyBusiness.findUnique({
      where: { userId },
    });

    if (!gmb) {
      throw new Error("Google My Business not connected");
    }

    if (!gmb.isActive) {
      throw new Error("Google My Business connection is inactive");
    }

    // Check if token is expired
    if (new Date() > gmb.tokenExpiry) {
      return await this.refreshToken(userId, gmb.refreshToken);
    }

    return gmb.accessToken;
  }

  private async refreshToken(
    userId: string,
    refreshToken: string
  ): Promise<string> {
    try {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID!,
          client_secret: process.env.GOOGLE_CLIENT_SECRET!,
          refresh_token: refreshToken,
          grant_type: "refresh_token",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to refresh token");
      }

      const tokens = await response.json();

      // Update the database with new tokens
      await prisma.googleMyBusiness.update({
        where: { userId },
        data: {
          accessToken: tokens.access_token,
          tokenExpiry: new Date(Date.now() + tokens.expires_in * 1000),
          lastSyncAt: new Date(),
        },
      });

      return tokens.access_token;
    } catch (error) {
      console.error("Token refresh error:", error);
      throw new Error("Failed to refresh Google My Business token");
    }
  }

  private async makeRequest(
    endpoint: string,
    options: RequestInit,
    rateLimitType: "read" | "write" | "review" = "read"
  ) {
    await this.checkRateLimit(rateLimitType);

    const response = await fetch(endpoint, {
      ...options,
      headers: {
        ...options.headers,
        "User-Agent": "SEO-Tool/1.0",
      },
    });

    // Check quota headers
    const remainingReads = response.headers.get("X-RateLimit-Remaining-Read");
    const remainingWrites = response.headers.get("X-RateLimit-Remaining-Write");

    if (remainingReads && parseInt(remainingReads) < 10) {
      console.warn("Low read quota remaining:", remainingReads);
    }

    if (remainingWrites && parseInt(remainingWrites) < 5) {
      console.warn("Low write quota remaining:", remainingWrites);
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `GMB API Error: ${response.status} - ${
          errorData.error?.message || response.statusText
        }`
      );
    }

    return response;
  }

  // Get business accounts
  async getAccounts(userId: string) {
    const token = await this.getValidToken(userId);

    const response = await this.makeRequest(
      "https://mybusiness.googleapis.com/v4/accounts",
      {
        headers: { Authorization: `Bearer ${token}` },
      },
      "read"
    );

    return response.json();
  }

  // Get business locations
  async getLocations(userId: string, accountId: string) {
    const token = await this.getValidToken(userId);

    const response = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
      "read"
    );

    return response.json();
  }

  // Create a post
  async createPost(userId: string, postData: GMBPostData) {
    const token = await this.getValidToken(userId);

    const postPayload = {
      languageCode: "en",
      summary: postData.summary,
      callToAction: postData.callToAction
        ? {
            actionType: "LEARN_MORE",
            url: postData.callToAction,
          }
        : undefined,
      media: postData.mediaUrls?.map((url) => ({
        mediaFormat: "PHOTO",
        sourceUrl: url,
      })),
    };

    const response = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/accounts/${postData.locationId}/posts`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postPayload),
      },
      "write"
    );

    const result = await response.json();

    // Save to database
    await prisma.gMBPost.create({
      data: {
        gmbId: userId,
        postId: result.name,
        postType: postData.postType,
        title: postData.title,
        summary: postData.summary,
        callToAction: postData.callToAction,
        mediaUrls: postData.mediaUrls || [],
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    return result;
  }

  // Get posts
  async getPosts(userId: string, locationId: string) {
    const token = await this.getValidToken(userId);

    const response = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/accounts/${locationId}/posts`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
      "read"
    );

    return response.json();
  }

  // Get reviews
  async getReviews(userId: string, locationId: string) {
    const token = await this.getValidToken(userId);

    const response = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/accounts/${locationId}/reviews`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
      "review"
    );

    const result = await response.json();

    // Sync reviews to database
    if (result.reviews) {
      for (const review of result.reviews) {
        await prisma.gMBReview.upsert({
          where: { reviewId: review.name },
          update: {
            reviewerName: review.reviewer?.displayName || "Anonymous",
            reviewerPhoto: review.reviewer?.profilePhotoUrl,
            rating: review.starRating,
            comment: review.comment,
            reviewDate: new Date(review.createTime),
            response: review.reviewReply?.comment,
            responseDate: review.reviewReply?.updateTime
              ? new Date(review.reviewReply.updateTime)
              : null,
            isResponded: !!review.reviewReply,
          },
          create: {
            gmbId: userId,
            reviewId: review.name,
            reviewerName: review.reviewer?.displayName || "Anonymous",
            reviewerPhoto: review.reviewer?.profilePhotoUrl,
            rating: review.starRating,
            comment: review.comment,
            reviewDate: new Date(review.createTime),
            response: review.reviewReply?.comment,
            responseDate: review.reviewReply?.updateTime
              ? new Date(review.reviewReply.updateTime)
              : null,
            isResponded: !!review.reviewReply,
          },
        });
      }
    }

    return result;
  }

  // Respond to review
  async respondToReview(userId: string, reviewId: string, response: string) {
    const token = await this.getValidToken(userId);

    const apiResponse = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/${reviewId}/reply`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ comment: response }),
      },
      "review"
    );

    const result = await apiResponse.json();

    // Update database
    await prisma.gMBReview.update({
      where: { reviewId },
      data: {
        response,
        responseDate: new Date(),
        isResponded: true,
      },
    });

    return result;
  }

  // Get business insights
  async getInsights(userId: string, locationId: string) {
    const token = await this.getValidToken(userId);

    const response = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/accounts/${locationId}/reportInsights`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
      "read"
    );

    return response.json();
  }

  // Update business information
  async updateBusinessInfo(
    userId: string,
    locationId: string,
    businessData: any
  ) {
    const token = await this.getValidToken(userId);

    const response = await this.makeRequest(
      `https://mybusiness.googleapis.com/v4/accounts/${locationId}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(businessData),
      },
      "write"
    );

    return response.json();
  }

  // Disconnect GMB
  async disconnect(userId: string) {
    await prisma.googleMyBusiness.update({
      where: { userId },
      data: {
        isActive: false,
        accessToken: "",
        refreshToken: "",
      },
    });

    return {
      success: true,
      message: "Google My Business disconnected successfully",
    };
  }

  // Get connection status
  async getConnectionStatus(userId: string) {
    const gmb = await prisma.googleMyBusiness.findUnique({
      where: { userId },
      select: {
        id: true,
        isActive: true,
        businessName: true,
        businessAddress: true,
        lastSyncAt: true,
        createdAt: true,
      },
    });

    return gmb;
  }
}
