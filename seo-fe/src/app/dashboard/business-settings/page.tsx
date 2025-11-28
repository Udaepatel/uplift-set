"use client";

import { updateDefaultLocale } from "@/actions/business.action";
import {
  testBusinessTable,
  testDatabaseConnection,
} from "@/actions/test.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useBusiness } from "@/hooks/useBusiness";
import { brandAnalysisApi } from "@/lib/api";
import {
  Locale,
  SUPPORTED_LOCALES,
  languageToDefaultLocale,
  validateLocaleCode,
} from "@/lib/languages";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import { Check, Edit, Globe, Loader2, Plus, RefreshCw, Save, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import SidebarLayout from "../page";

interface EditState {
  isEditing: boolean;
  editingField: string | null;
  tempValue: string;
}

interface KeywordEditState {
  isEditing: boolean;
  editingId: string | null;
  tempKeyword: string;
  tempType: "MUST_HAVE" | "NICE_TO_HAVE";
}

interface CompetitorEditState {
  isEditing: boolean;
  editingId: string | null;
  tempName: string;
  tempUrl: string;
}

export default function BusinessSettings() {
  const { isLoaded, isSignedIn, user } = useUser();
  const {
    businessData,
    isLoading,
    refreshData,
    updateBusinessInfo,
    addBusinessKeyword,
    updateBusinessKeyword,
    deleteBusinessKeyword,
    addBusinessCompetitor,
    updateBusinessCompetitor,
    deleteBusinessCompetitor,
  } = useBusiness();

  const testDatabase = async () => {
    try {
      console.log("Testing database connection...");
      const dbTest = await testDatabaseConnection();
      console.log("Database test result:", dbTest);

      console.log("Testing business table...");
      const tableTest = await testBusinessTable();
      console.log("Business table test result:", tableTest);

      toast.success("Database tests completed - check console for results");
    } catch (error) {
      console.error("Database test failed:", error);
      toast.error("Database test failed - check console for details");
    }
  };

  const [editState, setEditState] = useState<EditState>({
    isEditing: false,
    editingField: null,
    tempValue: "",
  });
  const [keywordEditState, setKeywordEditState] = useState<KeywordEditState>({
    isEditing: false,
    editingId: null,
    tempKeyword: "",
    tempType: "MUST_HAVE",
  });
  const [competitorEditState, setCompetitorEditState] =
    useState<CompetitorEditState>({
      isEditing: false,
      editingId: null,
      tempName: "",
      tempUrl: "",
    });

  // Brand Analysis State
  const [brandAnalysisLoading, setBrandAnalysisLoading] = useState(false);
  const [brandAnalysisData, setBrandAnalysisData] = useState<any>(null);
  const [brandAnalysisStatus, setBrandAnalysisStatus] = useState<
    "idle" | "processing" | "completed"
  >("idle");

  const [selectedLocale, setSelectedLocale] = useState<string>("en-US");
  const [localeLoading, setLocaleLoading] = useState(false);
  const [isLocaleInitialized, setIsLocaleInitialized] = useState(false);

  const [blogImages, setBlogImages] = useState<any[]>([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (businessData) {
      let localeToSet = "en-US";

      if (businessData.defaultLocale) {
        localeToSet = validateLocaleCode(businessData.defaultLocale);
      } else if (businessData.defaultLanguage) {
        const country = businessData.businessCountry?.toUpperCase();
        localeToSet = languageToDefaultLocale(
          businessData.defaultLanguage,
          country
        );
      }

      if (localeToSet !== selectedLocale || !isLocaleInitialized) {
        console.log("Setting locale from businessData:", {
          defaultLocale: businessData.defaultLocale,
          defaultLanguage: businessData.defaultLanguage,
          businessCountry: businessData.businessCountry,
          localeToSet,
          currentSelectedLocale: selectedLocale,
        });
        setSelectedLocale(localeToSet);
        setIsLocaleInitialized(true);
      }
    } else if (!businessData && isLocaleInitialized) {
      setIsLocaleInitialized(false);
    }
  }, [businessData]);

  const handleSaveLocale = async () => {
    if (!user?.id) {
      toast.error("User not authenticated");
      return;
    }

    try {
      setLocaleLoading(true);
      console.log("Saving locale:", { userId: user.id, selectedLocale });

      const result = await updateDefaultLocale(user.id, selectedLocale);
      console.log("Locale saved successfully:", result);

      toast.success("Default locale saved successfully!");
      setIsLocaleInitialized(false);
      await refreshData();
    } catch (error: any) {
      console.error("Failed to save locale:", {
        error: error?.message,
        stack: error?.stack,
        userId: user.id,
        selectedLocale,
      });
      toast.error(
        `Failed to save locale: ${error?.message || "Unknown error"}`
      );
    } finally {
      setLocaleLoading(false);
    }
  };

  const handleEdit = (field: string, currentValue: string) => {
    setEditState({
      isEditing: true,
      editingField: field,
      tempValue: currentValue,
    });
  };

  const handleCancelEdit = () => {
    setEditState({
      isEditing: false,
      editingField: null,
      tempValue: "",
    });
  };

  // Keywords handlers
  const handleAddKeyword = async () => {
    if (!keywordEditState.tempKeyword.trim()) return;

    try {
      await addBusinessKeyword(
        keywordEditState.tempKeyword,
        keywordEditState.tempType
      );

      setKeywordEditState({
        isEditing: false,
        editingId: null,
        tempKeyword: "",
        tempType: "MUST_HAVE",
      });

      toast.success("Keyword added successfully!");
    } catch (error) {
      console.error("Failed to add keyword:", error);
      toast.error("Failed to add keyword");
    }
  };

  const handleEditKeyword = (keyword: any) => {
    setKeywordEditState({
      isEditing: true,
      editingId: keyword.id,
      tempKeyword: keyword.keyword,
      tempType: keyword.keywordType,
    });
  };

  const handleUpdateKeyword = async () => {
    if (!keywordEditState.editingId || !keywordEditState.tempKeyword.trim())
      return;

    try {
      await updateBusinessKeyword(
        keywordEditState.editingId,
        keywordEditState.tempKeyword,
        keywordEditState.tempType
      );

      setKeywordEditState({
        isEditing: false,
        editingId: null,
        tempKeyword: "",
        tempType: "MUST_HAVE",
      });

      toast.success("Keyword updated successfully!");
    } catch (error) {
      console.error("Failed to update keyword:", error);
      toast.error("Failed to update keyword");
    }
  };

  const handleDeleteKeyword = async (keywordId: string) => {
    try {
      await deleteBusinessKeyword(keywordId);
      toast.success("Keyword deleted successfully!");
    } catch (error) {
      console.error("Failed to delete keyword:", error);
      toast.error("Failed to delete keyword");
    }
  };

  const handleCancelKeywordEdit = () => {
    setKeywordEditState({
      isEditing: false,
      editingId: null,
      tempKeyword: "",
      tempType: "MUST_HAVE",
    });
  };

  // Competitors handlers
  const handleAddCompetitor = async () => {
    if (
      !competitorEditState.tempName.trim() ||
      !competitorEditState.tempUrl.trim()
    )
      return;

    try {
      await addBusinessCompetitor(
        competitorEditState.tempName,
        competitorEditState.tempUrl
      );

      setCompetitorEditState({
        isEditing: false,
        editingId: null,
        tempName: "",
        tempUrl: "",
      });

      toast.success("Competitor added successfully!");
    } catch (error) {
      console.error("Failed to add competitor:", error);
      toast.error("Failed to add competitor");
    }
  };

  const handleEditCompetitor = (competitor: any) => {
    setCompetitorEditState({
      isEditing: true,
      editingId: competitor.id,
      tempName: competitor.name,
      tempUrl: competitor.url,
    });
  };

  const handleUpdateCompetitor = async () => {
    if (
      !competitorEditState.editingId ||
      !competitorEditState.tempName.trim() ||
      !competitorEditState.tempUrl.trim()
    )
      return;

    try {
      await updateBusinessCompetitor(
        competitorEditState.editingId,
        competitorEditState.tempName,
        competitorEditState.tempUrl
      );

      setCompetitorEditState({
        isEditing: false,
        editingId: null,
        tempName: "",
        tempUrl: "",
      });

      toast.success("Competitor updated successfully!");
    } catch (error) {
      console.error("Failed to update competitor:", error);
      toast.error("Failed to update competitor");
    }
  };

  const handleDeleteCompetitor = async (competitorId: string) => {
    try {
      await deleteBusinessCompetitor(competitorId);
      toast.success("Competitor deleted successfully!");
    } catch (error) {
      console.error("Failed to delete competitor:", error);
      toast.error("Failed to delete competitor");
    }
  };

  const handleCancelCompetitorEdit = () => {
    setCompetitorEditState({
      isEditing: false,
      editingId: null,
      tempName: "",
      tempUrl: "",
    });
  };

  const handleSaveEdit = async () => {
    if (!businessData || !editState.editingField) return;

    try {
      // Update the business information using store method
      await updateBusinessInfo({
        businessName:
          editState.editingField === "businessName"
            ? editState.tempValue
            : businessData.businessName,
        businessType:
          editState.editingField === "businessType"
            ? editState.tempValue
            : businessData.businessType,
        businessDescription:
          editState.editingField === "businessDescription"
            ? editState.tempValue
            : businessData.businessDescription,
        businessWebsiteUrl:
          editState.editingField === "businessWebsiteUrl"
            ? editState.tempValue
            : businessData.businessWebsiteUrl,
      });

      handleCancelEdit();
      toast.success("Business information updated successfully!");
    } catch (error) {
      console.error("Failed to update business info:", error);
      toast.error("Failed to update business information");
    }
  };

  // Brand Analysis Functions
  const fetchBrandAnalysisStatus = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await brandAnalysisApi.getStatus(user.id);

      if (response?.data?.status === "completed") {
        setBrandAnalysisData(response.data.brandData);
        setBrandAnalysisStatus("completed");
      } else if (response?.data?.status === "processing") {
        setBrandAnalysisStatus("processing");
      } else {
        // If no status or idle, set to idle
        setBrandAnalysisStatus("idle");
      }
    } catch (error: any) {
      console.error("Failed to fetch brand analysis status:", error);
      // Set to idle on error so user can try again
      setBrandAnalysisStatus("idle");

      // Only show error toast if it's a network error
      if (error.message?.includes("Cannot connect")) {
        toast.error("Backend server is not running");
      }
    }
  }, [user?.id]);

  const handleTriggerBrandAnalysis = async () => {
    if (!user?.id) {
      toast.error("User not authenticated");
      return;
    }

    setBrandAnalysisLoading(true);

    try {
      const response = await brandAnalysisApi.triggerAnalysis(user.id);
      toast.success(response.message);
      setBrandAnalysisStatus("processing");
    } catch (error: any) {
      console.error("Failed to trigger brand analysis:", error);
      toast.error(error.message || "Failed to trigger brand analysis");
      setBrandAnalysisStatus("idle");
    } finally {
      setBrandAnalysisLoading(false);
    }
  };

  // Fetch brand analysis status on component mount
  useEffect(() => {
    if (user?.id && businessData) {
      fetchBrandAnalysisStatus();
    }
  }, [user?.id, businessData, fetchBrandAnalysisStatus]);

  // Continuous polling while status is "processing"
  useEffect(() => {
    if (brandAnalysisStatus !== "processing") {
      return; // Only poll when status is processing
    }

    console.log("🔄 Starting brand analysis polling...");

    // Initial poll after 3 seconds
    const initialTimeout = setTimeout(() => {
      fetchBrandAnalysisStatus();
    }, 3000);

    // Then poll every 5 seconds
    const pollingInterval = setInterval(() => {
      console.log("⏰ Polling brand analysis status...");
      fetchBrandAnalysisStatus();
    }, 5000);

    // Cleanup on unmount or when status changes
    return () => {
      console.log("🛑 Stopping brand analysis polling");
      clearTimeout(initialTimeout);
      clearInterval(pollingInterval);
    };
  }, [brandAnalysisStatus, fetchBrandAnalysisStatus]);

  const fetchBlogImages = useCallback(async () => {
    if (!user?.id) return;
    try {
      setImagesLoading(true);
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/business/blog-images`,
        { userId: user.id }
      );
      setBlogImages(response.data.data.images || []);
    } catch (error: any) {
      console.error("Failed to fetch blog images:", error);
      toast.error("Failed to load blog images");
    } finally {
      setImagesLoading(false);
    }
  }, [user?.id]);

  const handleImageSelection = async (imageId: string, isSelected: boolean) => {
    if (!user?.id) return;
    try {
      await axios.post(
        `${BASE_BACKEND_URL}/api/v1/business/update-blog-image-selection`,
        {
          imageId,
          isSelected,
          userId: user.id,
        }
      );
      await fetchBlogImages();
      toast.success(
        isSelected
          ? "Blog image selected as reference"
          : "Image deselected"
      );
    } catch (error: any) {
      console.error("Failed to update selection:", error);
      toast.error("Failed to update image selection");
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!user?.id) return;
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("image", file);
      formData.append("userId", user.id);

      await axios.post(
        `${BASE_BACKEND_URL}/api/v1/business/upload-blog-image`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      await fetchBlogImages();
      toast.success("Image uploaded successfully");
    } catch (error: any) {
      console.error("Failed to upload image:", error);
      toast.error(error.response?.data?.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleExtractFromSitemap = async () => {
    if (!user?.id) return;
    try {
      setExtracting(true);
      await axios.post(
        `${BASE_BACKEND_URL}/api/v1/business/trigger-blog-image-extraction`,
        { userId: user.id }
      );
      toast.success("Blog image extraction started. This may take a few moments.");
      // Refresh images after a delay
      setTimeout(() => {
        fetchBlogImages();
      }, 5000);
    } catch (error: any) {
      console.error("Failed to trigger extraction:", error);
      toast.error("Failed to start image extraction");
    } finally {
      setExtracting(false);
    }
  };

  useEffect(() => {
    if (user?.id && brandAnalysisStatus === "completed") {
      fetchBlogImages();
    }
  }, [user?.id, brandAnalysisStatus, fetchBlogImages]);

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Business Settings">
        <div className="flex items-center justify-center min-h-[500px]">
          <Spinner className="mx-2" /> Loading user session...
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Business Settings">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  if (isLoading) {
    return (
      <SidebarLayout breadcrumbPage="Business Settings">
        <div className="flex items-center justify-center min-h-[500px]">
          <Spinner />
        </div>
      </SidebarLayout>
    );
  }

  if (!businessData) {
    return (
      <SidebarLayout breadcrumbPage="Business Settings">
        <div className="flex flex-col items-center justify-center min-h-[500px] space-y-4">
          <p className="text-muted-foreground">
            No business information found.
          </p>
          <div className="flex space-x-2">
            <Button onClick={testDatabase} variant="outline">
              Test Database Connection
            </Button>
            <Button onClick={refreshData} variant="outline">
              Refresh Data
            </Button>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  const renderEditableField = (
    title: string,
    field: string,
    value: string,
    isTextarea: boolean = false
  ) => {
    const isEditing = editState.isEditing && editState.editingField === field;

    return (
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h2 className="custom-h2">{title}</h2>
          {isEditing ? (
            <div className="mt-2 space-y-2">
              {isTextarea ? (
                <Textarea
                  value={editState.tempValue}
                  onChange={(e) =>
                    setEditState({ ...editState, tempValue: e.target.value })
                  }
                  className="min-h-[100px]"
                />
              ) : (
                <Input
                  value={editState.tempValue}
                  onChange={(e) =>
                    setEditState({ ...editState, tempValue: e.target.value })
                  }
                  className="max-w-md"
                />
              )}
              <div className="flex space-x-2">
                <Button size="sm" onClick={handleSaveEdit}>
                  <Save className="h-4 w-4 mr-1" />
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm">{value || "Not Available"}</p>
          )}
        </div>
        {!isEditing && (
          <Button
            variant="link"
            size="sm"
            onClick={() => handleEdit(field, value)}
          >
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
        )}
      </div>
    );
  };

  return (
    <SidebarLayout breadcrumbPage="Business Settings">
      <div className="border max-w-4xl m-auto rounded-sm">
        <h1 className="border-b p-4 font-semibold custom-h1">
          Business Information
        </h1>

        <div className="p-4">
          <div className="border p-4 mx-4 space-y-6 rounded-sm">
            {renderEditableField(
              "Business Name",
              "businessName",
              businessData.businessName
            )}
            {renderEditableField(
              "Business Type",
              "businessType",
              businessData.businessType
            )}
            {renderEditableField(
              "Website",
              "businessWebsiteUrl",
              businessData.businessWebsiteUrl
            )}
          </div>
        </div>

        <div className="p-4 space-y-6">
          {/* About The Business */}
          <div className="border p-4 mx-4 space-y-2 rounded-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-medium custom-h2">About The Business</h2>
            </div>
            {renderEditableField(
              "Description",
              "businessDescription",
              businessData.businessDescription,
              true
            )}
          </div>

          {/* 🆕 NEW: Content Locale Preference */}
          <div className="border p-4 mx-4 space-y-4 rounded-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-gray-600" />
                <h2 className="font-medium custom-h2">Content Locale</h2>
              </div>
            </div>
            <p className="text-sm text-gray-600">
              Set the default locale for blog generation. This determines the
              spelling, terminology, and cultural context used in your blog
              content (e.g., "colour" for en-CA vs "color" for en-US).
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Default Locale
                </label>
                <select
                  value={selectedLocale}
                  onChange={(e) => setSelectedLocale(e.target.value)}
                  className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={localeLoading}
                >
                  {Object.entries(
                    SUPPORTED_LOCALES.reduce((acc, locale) => {
                      if (!acc[locale.languageCode]) {
                        acc[locale.languageCode] = [];
                      }
                      acc[locale.languageCode].push(locale);
                      return acc;
                    }, {} as Record<string, Locale[]>)
                  ).map(([langCode, locales]) => (
                    <optgroup key={langCode} label={langCode.toUpperCase()}>
                      {locales.map((locale) => (
                        <option key={locale.code} value={locale.code}>
                          {locale.native} ({locale.variant})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Selected:{" "}
                  {
                    SUPPORTED_LOCALES.find((loc) => loc.code === selectedLocale)
                      ?.native
                  }{" "}
                  (
                  {
                    SUPPORTED_LOCALES.find((loc) => loc.code === selectedLocale)
                      ?.variant
                  }
                  )
                </p>
                <Button
                  size="sm"
                  onClick={handleSaveLocale}
                  disabled={localeLoading}
                >
                  {localeLoading ? (
                    <>
                      <Spinner className="h-4 w-4 mr-1" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-1" />
                      Save Locale
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Keywords */}
          <div className="border p-4 mx-4 space-y-2 rounded-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-medium custom-h2">Keywords</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setKeywordEditState({
                    isEditing: true,
                    editingId: null,
                    tempKeyword: "",
                    tempType: "MUST_HAVE",
                  })
                }
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Keyword
              </Button>
            </div>

            {/* Add/Edit Keyword Form */}
            {keywordEditState.isEditing && (
              <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Keyword</label>
                  <Input
                    value={keywordEditState.tempKeyword}
                    onChange={(e) =>
                      setKeywordEditState({
                        ...keywordEditState,
                        tempKeyword: e.target.value,
                      })
                    }
                    placeholder="Enter keyword"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Type</label>
                  <select
                    value={keywordEditState.tempType}
                    onChange={(e) =>
                      setKeywordEditState({
                        ...keywordEditState,
                        tempType: e.target.value as
                          | "MUST_HAVE"
                          | "NICE_TO_HAVE",
                      })
                    }
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="MUST_HAVE">Must Have</option>
                    <option value="NICE_TO_HAVE">Nice to Have</option>
                  </select>
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    onClick={
                      keywordEditState.editingId
                        ? handleUpdateKeyword
                        : handleAddKeyword
                    }
                  >
                    <Save className="h-4 w-4 mr-1" />
                    {keywordEditState.editingId ? "Update" : "Add"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancelKeywordEdit}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <ul className="list-disc px-4 space-y-2">
              {businessData.keywords.length > 0 ? (
                businessData.keywords.map((keyword: any) => (
                  <li
                    key={keyword.id}
                    className="text-[15px] flex items-center justify-between group"
                  >
                    <span>
                      {keyword.keyword} ({keyword.keywordType})
                    </span>
                    <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditKeyword(keyword)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteKeyword(keyword.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-[15px] text-muted-foreground">
                  No keywords available
                </li>
              )}
            </ul>
          </div>

          {/* Competitive Advantage */}
          <div className="border p-4 mx-4 space-y-2 rounded-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-medium custom-h2">Competitive Advantage</h2>
            </div>
            <ul className="list-disc px-4 space-y-2">
              {businessData.competitiveAdvantage.length > 0 &&
              businessData.competitiveAdvantage[0].advantage.length > 0 ? (
                businessData.competitiveAdvantage[0].advantage.map(
                  (advantage: any, index: number) => (
                    <li key={index} className="text-[15px]">
                      {advantage}
                    </li>
                  )
                )
              ) : (
                <li className="text-[15px] text-muted-foreground">
                  No competitive advantages listed
                </li>
              )}
            </ul>
          </div>

          {/* Competitors */}
          <div className="border p-4 mx-4 space-y-2 rounded-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-medium custom-h2">Competitors</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setCompetitorEditState({
                    isEditing: true,
                    editingId: null,
                    tempName: "",
                    tempUrl: "",
                  })
                }
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Competitor
              </Button>
            </div>

            {/* Add/Edit Competitor Form */}
            {competitorEditState.isEditing && (
              <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Competitor Name</label>
                  <Input
                    value={competitorEditState.tempName}
                    onChange={(e) =>
                      setCompetitorEditState({
                        ...competitorEditState,
                        tempName: e.target.value,
                      })
                    }
                    placeholder="Enter competitor name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Website URL</label>
                  <Input
                    value={competitorEditState.tempUrl}
                    onChange={(e) =>
                      setCompetitorEditState({
                        ...competitorEditState,
                        tempUrl: e.target.value,
                      })
                    }
                    placeholder="Enter website URL"
                    type="url"
                  />
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    onClick={
                      competitorEditState.editingId
                        ? handleUpdateCompetitor
                        : handleAddCompetitor
                    }
                  >
                    <Save className="h-4 w-4 mr-1" />
                    {competitorEditState.editingId ? "Update" : "Add"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancelCompetitorEdit}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <ul className="list-disc px-4 space-y-2">
              {businessData.competitiors.length > 0 ? (
                businessData.competitiors.map((competitor: any) => (
                  <li
                    key={competitor.id}
                    className="text-[15px] flex items-center justify-between group"
                  >
                    <span>
                      {competitor.name} ({competitor.url})
                    </span>
                    <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditCompetitor(competitor)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteCompetitor(competitor.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-[15px] text-muted-foreground">
                  No competitors listed
                </li>
              )}
            </ul>
          </div>

          {/* Current Ranking */}
          <div className="border p-4 mx-4 space-y-2 rounded-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-medium custom-h2">Current Ranking</h2>
            </div>
            <ul className="list-disc px-4 space-y-2">
              {businessData.currentRanking.length > 0 ? (
                businessData.currentRanking.map((ranking: any) => (
                  <li key={ranking.id} className="text-[15px]">
                    {ranking.website} — Ranking: {ranking.ranking}
                  </li>
                ))
              ) : (
                <li className="text-[15px] text-muted-foreground">
                  No ranking data available
                </li>
              )}
            </ul>
          </div>

          {/* Brand Analysis */}
          <div className="border p-4 mx-4 space-y-4 rounded-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-medium custom-h2">Brand Analysis</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={handleTriggerBrandAnalysis}
                disabled={
                  brandAnalysisLoading || brandAnalysisStatus === "processing"
                }
              >
                <RefreshCw
                  className={`h-4 w-4 mr-1 ${
                    brandAnalysisLoading || brandAnalysisStatus === "processing"
                      ? "animate-spin"
                      : ""
                  }`}
                />
                {brandAnalysisLoading || brandAnalysisStatus === "processing"
                  ? "Analyzing..."
                  : brandAnalysisData
                  ? "Re-analyze"
                  : "Analyze Brand"}
              </Button>
            </div>

            {brandAnalysisStatus === "processing" && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Spinner className="h-4 w-4" />
                  <p className="text-sm text-blue-700">
                    Brand analysis is in progress. This may take a few
                    moments...
                  </p>
                </div>
              </div>
            )}

            {brandAnalysisData && brandAnalysisStatus === "completed" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Logo */}
                  {brandAnalysisData.logoUrl && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Logo</label>
                      <div className="border rounded-lg p-3 bg-gray-50">
                        <img
                          src={brandAnalysisData.logoUrl}
                          alt={brandAnalysisData.logoAltText || "Brand Logo"}
                          className="max-h-16 object-contain"
                        />
                        {brandAnalysisData.logoAltText && (
                          <p className="text-xs text-muted-foreground mt-2">
                            {brandAnalysisData.logoAltText}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Favicon */}
                  {brandAnalysisData.faviconUrl && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Favicon</label>
                      <div className="border rounded-lg p-3 bg-gray-50">
                        <img
                          src={brandAnalysisData.faviconUrl}
                          alt="Favicon"
                          className="h-8 w-8 object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Colors */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Primary Colors</label>
                  <div className="flex flex-wrap gap-2">
                    {brandAnalysisData.primaryColors?.map(
                      (color: string, index: number) => (
                        <div
                          key={index}
                          className="flex items-center space-x-2 border rounded-lg p-2"
                        >
                          <div
                            className="w-10 h-10 rounded border"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-xs font-mono">{color}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {/* Secondary Colors */}
                {brandAnalysisData.secondaryColors?.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Secondary Colors
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {brandAnalysisData.secondaryColors.map(
                        (color: string, index: number) => (
                          <div
                            key={index}
                            className="flex items-center space-x-2 border rounded-lg p-2"
                          >
                            <div
                              className="w-8 h-8 rounded border"
                              style={{ backgroundColor: color }}
                            />
                            <span className="text-xs font-mono">{color}</span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Font Family */}
                {brandAnalysisData.fontFamily && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Primary Font</label>
                    <div className="border rounded-lg p-3 bg-gray-50">
                      <p className="text-sm font-mono">
                        {brandAnalysisData.fontFamily}
                      </p>
                    </div>
                  </div>
                )}

                {/* Analysis Info */}
                <div className="bg-gray-50 border rounded-lg p-3 text-xs text-muted-foreground">
                  <p>
                    Last analyzed:{" "}
                    {new Date(
                      brandAnalysisData.lastAnalyzed
                    ).toLocaleDateString()}{" "}
                    | Version: {brandAnalysisData.analysisVersion}
                  </p>
                </div>
              </div>
            )}

            {!brandAnalysisData && brandAnalysisStatus === "idle" && (
              <div className="bg-gray-50 border rounded-lg p-4">
                <p className="text-sm text-gray-600">
                  Analyze your website to extract brand colors, logo, and fonts
                  automatically. This helps generate consistent branded content.
                </p>
              </div>
            )}
          </div>

          {/* Blog Images Section */}
          <div className="border rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Blog Images</h3>
                <p className="text-sm text-muted-foreground">
                  Images extracted from your blog posts or manually uploaded. Select one to use as reference for blog image generation.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Upload className="w-4 h-4 mr-2" />
                  )}
                  Upload
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExtractFromSitemap}
                  disabled={extracting}
                >
                  {extracting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Extract from Sitemap
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchBlogImages}
                  disabled={imagesLoading}
                >
                  {imagesLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Refresh
                </Button>
              </div>
            </div>

            {imagesLoading ? (
              <div className="text-center py-8">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" />
                <p className="text-sm text-muted-foreground mt-2">Loading images...</p>
              </div>
            ) : blogImages.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {blogImages.map((image) => (
                  <div
                    key={image.id}
                    className={`relative border-2 rounded-lg overflow-hidden cursor-pointer transition-all ${
                      image.isSelected
                        ? "border-blue-500 ring-2 ring-blue-200"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => handleImageSelection(image.id, !image.isSelected)}
                  >
                    <img
                      src={image.imageUrl}
                      alt={image.imageAlt || "Blog image"}
                      className="w-full h-32 object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder-image.png";
                      }}
                    />
                    {image.isSelected && (
                      <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full p-1">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                    <div className="p-2 bg-white">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs text-gray-600 capitalize font-medium">
                          {image.imageType || "body"}
                        </p>
                        {image.source && (
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded ${
                              image.source === "manual"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {image.source === "manual" ? "Manual" : "Scraped"}
                          </span>
                        )}
                      </div>
                      {image.blogTitle && (
                        <p
                          className="text-xs text-gray-500 truncate"
                          title={image.blogTitle}
                        >
                          {image.blogTitle.substring(0, 30)}...
                        </p>
                      )}
                      {image.width && image.height && (
                        <p className="text-xs text-gray-400">
                          {image.width} × {image.height}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-sm text-muted-foreground">
                <p className="mb-2">No blog images found.</p>
                <p className="mb-4">
                  Extract images from your sitemap or upload manually.
                </p>
                <div className="flex gap-2 justify-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExtractFromSitemap}
                    disabled={extracting}
                  >
                    {extracting ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <RefreshCw className="w-4 h-4 mr-2" />
                    )}
                    Extract from Sitemap
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Upload className="w-4 h-4 mr-2" />
                    )}
                    Upload Image
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
