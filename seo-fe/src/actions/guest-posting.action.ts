"use server";

import { currentUser } from "@clerk/nextjs/server";
import { BASE_BACKEND_URL } from "@/lib/constants";
import type {
  GuestPostPublisher,
  GuestPostCampaign,
  GuestPostSubmission,
  DiscoveredPublisher,
} from "@/types/guest-posting.types";

// ============================================
// Publisher Actions
// ============================================

export async function createPublisher(data: {
  name: string;
  websiteUrl: string;
  niche?: string;
  contactEmail?: string;
  contactName?: string;
  submissionGuidelines?: string;
  acceptedFormats?: string[];
  minWordCount?: number;
  maxWordCount?: number;
  requiresPayment?: boolean;
  priceRange?: string;
  acceptsLinks?: boolean;
  maxLinksPerPost?: number;
  linkTypesAllowed?: string[];
  responseTime?: string;
  notes?: string;
}): Promise<{ success: boolean; data?: GuestPostPublisher; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(`${BASE_BACKEND_URL}/api/v1/guest-posting/publishers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...data,
        userId: user.id,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to create publisher",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error creating publisher:", error);
    return { success: false, error: error.message || "Failed to create publisher" };
  }
}

export async function getPublishers(filters?: {
  niche?: string;
  minDomainAuthority?: number;
  isActive?: boolean;
  source?: string;
}): Promise<{ success: boolean; data?: GuestPostPublisher[]; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const queryParams = new URLSearchParams({
      userId: user.id,
      ...(filters?.niche && { niche: filters.niche }),
      ...(filters?.minDomainAuthority && {
        minDomainAuthority: filters.minDomainAuthority.toString(),
      }),
      ...(filters?.isActive !== undefined && {
        isActive: filters.isActive.toString(),
      }),
      ...(filters?.source && { source: filters.source }),
    });

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers?${queryParams}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get publishers",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting publishers:", error);
    return { success: false, error: error.message || "Failed to get publishers" };
  }
}

export async function getPublisherById(
  publisherId: string
): Promise<{ success: boolean; data?: GuestPostPublisher; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/${publisherId}?userId=${user.id}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get publisher",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting publisher:", error);
    return { success: false, error: error.message || "Failed to get publisher" };
  }
}

export async function updatePublisher(
  publisherId: string,
  data: Partial<{
    name: string;
    websiteUrl: string;
    niche: string;
    contactEmail: string;
    contactName: string;
    submissionGuidelines: string;
    acceptedFormats: string[];
    minWordCount: number;
    maxWordCount: number;
    requiresPayment: boolean;
    priceRange: string;
    acceptsLinks: boolean;
    maxLinksPerPost: number;
    linkTypesAllowed: string[];
    isActive: boolean;
    responseTime: string;
    acceptanceRate: number;
    notes: string;
  }>
): Promise<{ success: boolean; data?: GuestPostPublisher; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/${publisherId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          userId: user.id,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to update publisher",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error updating publisher:", error);
    return { success: false, error: error.message || "Failed to update publisher" };
  }
}

export async function deletePublisher(
  publisherId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/${publisherId}?userId=${user.id}`,
      {
        method: "DELETE",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to delete publisher",
      };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting publisher:", error);
    return { success: false, error: error.message || "Failed to delete publisher" };
  }
}

export async function enrichPublisherMetrics(
  publisherId: string
): Promise<{ success: boolean; data?: GuestPostPublisher; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/${publisherId}/enrich-metrics`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to enrich publisher metrics",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error enriching publisher metrics:", error);
    return {
      success: false,
      error: error.message || "Failed to enrich publisher metrics",
    };
  }
}

// ============================================
// Campaign Actions
// ============================================

export async function createCampaign(data: {
  businessId: string;
  name: string;
  description?: string;
  targetKeywords?: string[];
  targetNiche?: string;
  minDomainAuthority?: number;
  maxBudget?: number;
  targetLinks?: number;
  startDate?: string;
  endDate?: string;
}): Promise<{ success: boolean; data?: GuestPostCampaign; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(`${BASE_BACKEND_URL}/api/v1/guest-posting/campaigns`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...data,
        userId: user.id,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to create campaign",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error creating campaign:", error);
    return { success: false, error: error.message || "Failed to create campaign" };
  }
}

export async function getCampaigns(filters?: {
  businessId?: string;
  status?: string;
}): Promise<{ success: boolean; data?: GuestPostCampaign[]; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const queryParams = new URLSearchParams({
      userId: user.id,
      ...(filters?.businessId && { businessId: filters.businessId }),
      ...(filters?.status && { status: filters.status }),
    });

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/campaigns?${queryParams}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get campaigns",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting campaigns:", error);
    return { success: false, error: error.message || "Failed to get campaigns" };
  }
}

export async function getCampaignById(
  campaignId: string
): Promise<{ success: boolean; data?: GuestPostCampaign; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/campaigns/${campaignId}?userId=${user.id}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get campaign",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting campaign:", error);
    return { success: false, error: error.message || "Failed to get campaign" };
  }
}

export async function updateCampaign(
  campaignId: string,
  data: Partial<{
    name: string;
    description: string;
    targetKeywords: string[];
    targetNiche: string;
    minDomainAuthority: number;
    maxBudget: number;
    targetLinks: number;
    status: string;
    startDate: string;
    endDate: string;
  }>
): Promise<{ success: boolean; data?: GuestPostCampaign; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/campaigns/${campaignId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          userId: user.id,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to update campaign",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error updating campaign:", error);
    return { success: false, error: error.message || "Failed to update campaign" };
  }
}

export async function deleteCampaign(
  campaignId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/campaigns/${campaignId}?userId=${user.id}`,
      {
        method: "DELETE",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to delete campaign",
      };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting campaign:", error);
    return { success: false, error: error.message || "Failed to delete campaign" };
  }
}

export async function getCampaignAnalytics(
  campaignId: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/campaigns/${campaignId}/analytics?userId=${user.id}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get campaign analytics",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting campaign analytics:", error);
    return {
      success: false,
      error: error.message || "Failed to get campaign analytics",
    };
  }
}

// ============================================
// Submission Actions
// ============================================

export async function createSubmission(data: {
  campaignId?: string;
  publisherId: string;
  blogId?: string;
  title: string;
  proposedTopic?: string;
  pitchEmail?: string;
  customContent?: string;
  cost?: number;
  currency?: string;
  internalNotes?: string;
}): Promise<{ success: boolean; data?: GuestPostSubmission; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(`${BASE_BACKEND_URL}/api/v1/guest-posting/submissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...data,
        userId: user.id,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to create submission",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error creating submission:", error);
    return { success: false, error: error.message || "Failed to create submission" };
  }
}

export async function getSubmissions(filters?: {
  campaignId?: string;
  publisherId?: string;
  status?: string;
  blogId?: string;
}): Promise<{ success: boolean; data?: GuestPostSubmission[]; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const queryParams = new URLSearchParams({
      userId: user.id,
      ...(filters?.campaignId && { campaignId: filters.campaignId }),
      ...(filters?.publisherId && { publisherId: filters.publisherId }),
      ...(filters?.status && { status: filters.status }),
      ...(filters?.blogId && { blogId: filters.blogId }),
    });

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions?${queryParams}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get submissions",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting submissions:", error);
    return { success: false, error: error.message || "Failed to get submissions" };
  }
}

export async function getSubmissionById(
  submissionId: string
): Promise<{ success: boolean; data?: GuestPostSubmission; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}?userId=${user.id}`
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to get submission",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error getting submission:", error);
    return { success: false, error: error.message || "Failed to get submission" };
  }
}

export async function updateSubmission(
  submissionId: string,
  data: Partial<{
    title: string;
    proposedTopic: string;
    pitchEmail: string;
    customContent: string;
    cost: number;
    currency: string;
    internalNotes: string;
  }>
): Promise<{ success: boolean; data?: GuestPostSubmission; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          userId: user.id,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to update submission",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error updating submission:", error);
    return { success: false, error: error.message || "Failed to update submission" };
  }
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: string,
  metadata?: {
    publishedUrl?: string;
    publishedTitle?: string;
    backlinksReceived?: string[];
    rejectionReason?: string;
  }
): Promise<{ success: boolean; data?: GuestPostSubmission; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}/status`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          status,
          ...metadata,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to update submission status",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error updating submission status:", error);
    return {
      success: false,
      error: error.message || "Failed to update submission status",
    };
  }
}

export async function deleteSubmission(
  submissionId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}?userId=${user.id}`,
      {
        method: "DELETE",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to delete submission",
      };
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting submission:", error);
    return { success: false, error: error.message || "Failed to delete submission" };
  }
}

// ============================================
// Email Automation Actions
// ============================================

/**
 * Generate AI pitch email for a submission
 */
export async function generatePitchEmail(
  submissionId: string
): Promise<{
  success: boolean;
  data?: {
    submission: any;
    pitchEmail: {
      subject: string;
      htmlContent: string;
      textContent: string;
      personalization: string;
    };
  };
  error?: string;
}> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}/generate-pitch?userId=${user.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to generate pitch email",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error generating pitch email:", error);
    return { success: false, error: error.message || "Failed to generate pitch email" };
  }
}

/**
 * Send pitch email for a submission
 */
export async function sendPitchEmail(
  submissionId: string,
  customSubject?: string,
  customContent?: string
): Promise<{
  success: boolean;
  data?: {
    submission: any;
    emailId: string;
  };
  error?: string;
}> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}/send-pitch?userId=${user.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customSubject,
          customContent,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to send pitch email",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error sending pitch email:", error);
    return { success: false, error: error.message || "Failed to send pitch email" };
  }
}

/**
 * Manually check if a submission has been published
 */
export async function checkPublishedPost(
  submissionId: string
): Promise<{
  success: boolean;
  data?: {
    found: boolean;
    publishedUrl?: string;
    backlinks?: string[];
    submission?: any;
  };
  error?: string;
}> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}/check-published?userId=${user.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to check published post",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error checking published post:", error);
    return { success: false, error: error.message || "Failed to check published post" };
  }
}

export async function checkEmailReply(
  submissionId: string
): Promise<{
  success: boolean;
  data?: {
    found: boolean;
    replyContent?: string;
    parsedStatus?: any;
    submission?: any;
  };
  error?: string;
}> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/submissions/${submissionId}/check-reply?userId=${user.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to check email reply",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error checking email reply:", error);
    return {
      success: false,
      error: error.message || "Failed to check email reply",
    };
  }
}

export async function checkIMAPStatus(): Promise<{
  success: boolean;
  data?: {
    configured: boolean;
    message: string;
  };
  error?: string;
}> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/imap-status`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to check IMAP status",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error checking IMAP status:", error);
    return {
      success: false,
      error: error.message || "Failed to check IMAP status",
    };
  }
}

// ============================================
// Publisher Discovery Actions
// ============================================

export async function discoverPublishers(data: {
  sources: string[];
  keywords: string[];
  niche?: string;
  filters?: {
    minDomainAuthority?: number;
    maxDomainAuthority?: number;
    minAIConfidence?: number;
  };
  limit?: number;
}): Promise<{ success: boolean; data?: DiscoveredPublisher[]; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(`${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/discover`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...data,
        userId: user.id,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to discover publishers",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error discovering publishers:", error);
    return { success: false, error: error.message || "Failed to discover publishers" };
  }
}

export async function discoverFromReddit(data: {
  keywords: string[];
  niche?: string;
  limit?: number;
}): Promise<{ success: boolean; data?: DiscoveredPublisher[]; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/discover/reddit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          userId: user.id,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to discover from Reddit",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error discovering from Reddit:", error);
    return { success: false, error: error.message || "Failed to discover from Reddit" };
  }
}

export async function discoverFromMedium(data: {
  keywords: string[];
  niche?: string;
  limit?: number;
}): Promise<{ success: boolean; data?: DiscoveredPublisher[]; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/discover/medium`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          userId: user.id,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to discover from Medium",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error discovering from Medium:", error);
    return { success: false, error: error.message || "Failed to discover from Medium" };
  }
}

export async function analyzePublisherUrl(
  url: string
): Promise<{ success: boolean; data?: DiscoveredPublisher; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/discover/analyze`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          url,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to analyze publisher",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error analyzing publisher URL:", error);
    return { success: false, error: error.message || "Failed to analyze publisher" };
  }
}

export async function bulkCreatePublishers(
  publishers: DiscoveredPublisher[]
): Promise<{ success: boolean; data?: { created: number; skipped: number; errors: number }; error?: string }> {
  try {
    const user = await currentUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/guest-posting/publishers/bulk-create`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.id,
          publishers,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || "Failed to bulk create publishers",
      };
    }

    return { success: true, data: result.data };
  } catch (error: any) {
    console.error("Error bulk creating publishers:", error);
    return { success: false, error: error.message || "Failed to bulk create publishers" };
  }
}

