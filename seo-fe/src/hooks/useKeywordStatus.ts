import { useAppStore } from "@/store";
import { useUser } from "@clerk/nextjs";
import { useEffect, useRef } from "react";

export function useKeywordStatus() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { keywordGenerationStatus, fetchKeywordGenerationStatus } =
    useAppStore();

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start polling when status is processing
  useEffect(() => {
    if (
      !isLoaded ||
      !isSignedIn ||
      !user?.id ||
      !keywordGenerationStatus.data ||
      keywordGenerationStatus.data.overallStatus !== "processing"
    ) {
      return;
    }

    // Start polling every 3 seconds
    pollingIntervalRef.current = setInterval(() => {
      fetchKeywordGenerationStatus(user.id, true);
    }, 3000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [
    isLoaded,
    isSignedIn,
    user?.id,
    keywordGenerationStatus.data?.overallStatus,
    fetchKeywordGenerationStatus,
  ]);

  // Stop polling when generation completes or fails
  useEffect(() => {
    if (
      keywordGenerationStatus.data &&
      ["completed", "failed"].includes(
        keywordGenerationStatus.data.overallStatus
      )
    ) {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }
  }, [keywordGenerationStatus.data?.overallStatus]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  return {
    status: keywordGenerationStatus.data,
    isLoading: keywordGenerationStatus.isLoading,
    isProcessing: keywordGenerationStatus.data?.overallStatus === "processing",
    isCompleted: keywordGenerationStatus.data?.overallStatus === "completed",
    isFailed: keywordGenerationStatus.data?.overallStatus === "failed",
    isIdle: keywordGenerationStatus.data?.overallStatus === "idle",
  };
}
