import { useAppStore } from "@/store";
import { useUser } from "@clerk/nextjs";
import { useEffect } from "react";

export function useBusiness() {
  const { isLoaded, isSignedIn, user } = useUser();
  const {
    businessData,
    isLoading,
    fetchBusinessData,
    updateBusinessInfo,
    addBusinessKeyword,
    updateBusinessKeyword,
    deleteBusinessKeyword,
    addBusinessCompetitor,
    updateBusinessCompetitor,
    deleteBusinessCompetitor,
  } = useAppStore();

  useEffect(() => {
    console.log("useBusiness effect triggered:", {
      isLoaded,
      isSignedIn,
      userId: user?.id,
    });
    if (isLoaded && isSignedIn && user?.id) {
      console.log("Fetching business data for user:", user.id);
      fetchBusinessData(user.id, false); // Don't force refresh by default
    }
  }, [isLoaded, isSignedIn, user?.id]); // Removed fetchBusinessData from dependencies

  return {
    businessData,
    isLoading,
    refreshData: () => user?.id ? fetchBusinessData(user.id, true) : Promise.resolve(),
    updateBusinessInfo: (data: {
      businessName: string;
      businessType: string;
      businessDescription: string;
      businessWebsiteUrl: string;
    }) => user?.id && updateBusinessInfo(user.id, data),
    addBusinessKeyword: (keyword: string, type: "MUST_HAVE" | "NICE_TO_HAVE") =>
      user?.id && addBusinessKeyword(user.id, keyword, type),
    updateBusinessKeyword,
    deleteBusinessKeyword,
    addBusinessCompetitor: (name: string, url: string) =>
      user?.id && addBusinessCompetitor(user.id, name, url),
    updateBusinessCompetitor,
    deleteBusinessCompetitor,
  };
}
