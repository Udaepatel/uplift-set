import axios from "axios";
import { BASE_BACKEND_URL } from "./constants";
import { Keyword } from "@/store/dataStore";

// Keyword generation status types
export interface KeywordGenerationStatus {
  overallStatus: "idle" | "pending" | "processing" | "completed" | "failed";
  startedAt: string | null;
  completedAt: string | null;
}

// API functions for keyword generation
export const keywordApi = {
  // Generate new keywords
  generateKeywords: async (userId: string) => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/generate-new-keywords`,
        { userId }
      );

      return {
        success: true,
        data: response.data,
        status: response.data.status || "processing",
      };
    } catch (error) {
      console.error("Error generating keywords:", error);
      throw new Error("Failed to generate keywords");
    }
  },

  // Get keyword generation status
  getGenerationStatus: async (
    userId: string
  ): Promise<KeywordGenerationStatus> => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/generation-status`,
        { userId }
      );

      return response.data.data;
    } catch (error) {
      console.error("Error getting keyword generation status:", error);
      throw new Error("Failed to get keyword generation status");
    }
  },

  // Get keywords
  getKeywords: async (userId: string): Promise<Keyword[]> => {
    try {
      const response = await axios.post<{ keywords: Keyword[] }>(
        `${BASE_BACKEND_URL}/api/v1/keyword/get-keywords`,
        { userId }
      );

      return response.data.keywords || [];
    } catch (error) {
      console.error("Error getting keywords:", error);
      throw new Error("Failed to get keywords");
    }
  },
};

// Brand Analysis API functions
export const brandAnalysisApi = {
  // Trigger brand analysis
  triggerAnalysis: async (userId: string) => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/business/trigger-brand-analysis`,
        { userId }
      );

      // Handle both response formats (with/without data wrapper)
      const responseData = response.data?.data || response.data;

      return {
        success: true,
        data: responseData,
        message: response.data.message || "Brand analysis started",
      };
    } catch (error: any) {
      console.error("Error triggering brand analysis:", error);

      // Check if it's a network error
      if (error.code === "ERR_NETWORK" || !error.response) {
        throw new Error(
          "Cannot connect to backend server. Please ensure the backend is running on port 3001."
        );
      }

      throw new Error(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to trigger brand analysis"
      );
    }
  },

  // Get brand analysis status
  getStatus: async (userId: string) => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/business/brand-analysis-status`,
        { userId }
      );

      // sendLegacySuccess spreads data directly into response
      // So response.data contains: { success, message, status, brandData, timestamp }
      if (!response.data) {
        throw new Error("Empty response from server");
      }

      return {
        data: {
          status: response.data.status || "idle",
          brandData: response.data.brandData || null,
          message: response.data.message || "",
        },
      };
    } catch (error: any) {
      console.error("Error getting brand analysis status:", error);

      // Check if it's a network error
      if (error.code === "ERR_NETWORK" || !error.response) {
        throw new Error(
          "Cannot connect to backend server. Please ensure the backend is running on port 3001."
        );
      }

      throw new Error(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to get brand analysis status"
      );
    }
  },
};
