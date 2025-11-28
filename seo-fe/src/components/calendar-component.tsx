"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useBusiness } from "@/hooks/useBusiness";
import { useKeywordStatus } from "@/hooks/useKeywordStatus";
import { keywordApi } from "@/lib/api";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { languageToDefaultLocale, validateLocaleCode } from "@/lib/languages";
import { useAppStore } from "@/store";
import { RedirectToSignIn, useUser } from "@clerk/nextjs";
import axios from "axios";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Lightbulb,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Spinner } from "./ui/spinner";

interface Keyword {
  id: string;
  keyword: string;
  publishDate: string;
  publishTime: string;
  keywordDiffculty: string;
  keywordSearchVolume: string;
  keywordInstructions: string | null;
  blogId: string | null;
  userId: string;
  // 🆕 DataForSEO real-time metrics
  keywordCpc?: number | null;
  keywordCompetition?: number | null;
  keywordTrend?: Array<{
    year: number;
    month: number;
    searchVolume: number;
  }> | null;
  keywordMonthlySearches?: number | null;
  keywordClicks?: number | null;
  keywordImpressions?: number | null;
  keywordCTR?: number | null;
  keywordLowTopOfPageBid?: number | null;
  keywordHighTopOfPageBid?: number | null;
  keywordDataUpdatedAt?: string | null;
}

const getDifficultyLabel = (difficulty: string) => {
  const num = parseFloat(difficulty);
  if (num <= 30) return { label: "LOW", color: "text-green-600" };
  if (num <= 70) return { label: "MEDIUM", color: "text-yellow-600" };
  return { label: "HIGH", color: "text-red-600" };
};

export default function ContentCalendar() {
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();
  const { businessData } = useBusiness(); // 🆕 NEW: Get business data for default locale
  const {
    status: keywordStatus,
    isProcessing,
    isCompleted,
    isFailed,
  } = useKeywordStatus();

  const [loading, setLoading] = useState(false);
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [generateLoading, setGenerateLoading] = useState(false);
  const [missingGenerationLoading, setMissingGenerationLoading] =
    useState(false);
  const [testBlogLoading, setTestBlogLoading] = useState(false);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<"month" | "week" | "day">("month");

  const [isInstructionDialogOpen, setIsInstructionDialogOpen] = useState(false);
  const [currentKeyword, setCurrentKeyword] = useState<{
    id: string;
    title: string;
    instruction: string | null;
  } | null>(null);
  const [instructionText, setInstructionText] = useState("");
  const [isSubmittingInstruction, setIsSubmittingInstruction] = useState(false);
  const [blogGeneratingId, setBlogGeneratingId] = useState<string | null>(null);

  const [isMissingKeywordDialogOpen, setIsMissingKeywordDialogOpen] =
    useState(false);
  const [selectedDate, setSelectedDate] = useState<{
    date: Date;
    publishDate: string;
    publishTime: string;
  } | null>(null);
  const [missingKeywordInstruction, setMissingKeywordInstruction] =
    useState("");
  const [isGeneratingMissingKeyword, setIsGeneratingMissingKeyword] =
    useState(false);
  const [deletedKeywords, setDeletedKeywords] = useState<
    Array<{
      id: string;
      publishDate: string;
      publishTime: string;
      keyword: string;
    }>
  >([]);

  // Helper functions for conditional rendering
  const shouldShowCalendar = () => {
    return (
      !loading &&
      (keywordStatus?.overallStatus === "completed" ||
        keywordStatus?.overallStatus === "idle" ||
        !keywordStatus)
    );
  };

  const isPlanSetupInProgress = () => {
    return (
      !loading && (keywordStatus?.overallStatus === "pending" || isProcessing)
    );
  };

  // --- Data fetching ---
  const fetchKeywords = async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/get-keywords`,
        {
          userId: user.id,
        }
      );
      setKeywords(response.data.keywords || []);
    } catch (err: any) {
      toast.error(
        axios.isAxiosError(err)
          ? err.response?.data?.error || "Failed to fetch keywords"
          : "Unexpected error"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedKeywords = async () => {
    if (!user?.id) return;
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/get-deleted-keywords`,
        {
          userId: user.id,
        }
      );
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const futureDeleted = (response.data.keywords || []).filter((kw: any) => {
        if (!kw.publishDate) return false;
        const publishDate = new Date(kw.publishDate);
        publishDate.setHours(0, 0, 0, 0);
        return publishDate >= today;
      });

      setDeletedKeywords(futureDeleted);
    } catch (err: any) {
      console.error("Failed to fetch deleted keywords:", err);
    }
  };

  // --- Effects ---
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) router.replace("/sign-in");
    else fetchKeywords();
  }, [isLoaded, isSignedIn, router]);

  // Refresh keywords when generation completes
  useEffect(() => {
    if (isCompleted) {
      fetchKeywords();
    }
  }, [isCompleted]);

  // Fetch initial keyword generation status
  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      const { fetchKeywordGenerationStatus } = useAppStore.getState();
      fetchKeywordGenerationStatus(user.id, true);
    }
  }, [isLoaded, isSignedIn, user?.id]);

  useEffect(() => {
    if (user?.id && shouldShowCalendar()) {
      fetchDeletedKeywords();
    }
  }, [user?.id, shouldShowCalendar]);

  // --- Handlers ---
  const handleDeleteKeyword = async (id: string) => {
    const keyword = keywords.find((k) => k.id === id);

    if (keyword?.blogId) {
      const confirmed = window.confirm(
        "This keyword has an associated blog. Deleting the keyword will not delete the blog, but the connection will be lost. Do you want to continue?"
      );
      if (!confirmed) return;
    } else {
      const confirmed = window.confirm(
        "Are you sure you want to delete this keyword? This action cannot be undone."
      );
      if (!confirmed) return;
    }

    try {
      await axios.post(`${BASE_BACKEND_URL}/api/v1/keyword/delete-keyword`, {
        id,
      });
      setKeywords((prev) => prev.filter((k) => k.id !== id));
      await fetchDeletedKeywords();
      toast.success("Keyword deleted successfully!");
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || "Failed to delete keyword.";
      toast.error(errorMessage);
    }
  };

  const handleOpenInstructionDialog = (
    id: string,
    title: string,
    instruction: string | null
  ) => {
    setCurrentKeyword({ id, title, instruction });
    setInstructionText(instruction || "");
    setIsInstructionDialogOpen(true);
  };

  const handleInstructionSubmit = async () => {
    if (!instructionText || !currentKeyword) {
      toast.error("Instruction cannot be empty.");
      return;
    }
    try {
      setIsSubmittingInstruction(true);
      await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/add-keyword-instruction`,
        {
          keywordId: currentKeyword.id,
          keywordInstruction: instructionText,
        }
      );
      toast.success("Instruction saved!");
      await fetchKeywords();
      setIsInstructionDialogOpen(false);
      setInstructionText("");
      setCurrentKeyword(null);
    } catch {
      toast.error("Failed to save instruction.");
    } finally {
      setIsSubmittingInstruction(false);
    }
  };

  // 🆕 UPDATED: Get default locale from business settings
  const getDefaultLocale = (): string => {
    if (businessData?.defaultLocale) {
      return validateLocaleCode(businessData.defaultLocale);
    }
    if (businessData?.defaultLanguage) {
      // Convert old defaultLanguage to locale
      const country = businessData.businessCountry?.toUpperCase() || "US";
      return languageToDefaultLocale(businessData.defaultLanguage, country);
    }
    return "en-US"; // Fallback
  };

  const handleGenerateBlog = async (keywordId: string) => {
    setBlogGeneratingId(keywordId);
    try {
      await axios.post(`${BASE_BACKEND_URL}/api/v1/blog/generate-blog`, {
        keywordId,
        userId: user?.id,
      });
      const defaultLocale = getDefaultLocale();
      const localeName = defaultLocale
        .split("-")
        .map((s) => s.toUpperCase())
        .join(" ");
      toast.success(`Blog generation started in ${localeName}!`);
      await fetchKeywords();
    } catch {
      toast.error("Failed to start blog generation.");
    } finally {
      setBlogGeneratingId(null);
    }
  };

  const handleTestGenerateBlog = async () => {
    if (!user?.id) {
      toast.error("User not found");
      return;
    }

    setTestBlogLoading(true);
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/blog/test-generate-blog`,
        {
          userId: user.id,
          keywordId: keywords.length > 0 ? keywords[0].id : undefined,
        }
      );

      console.log("Test blog generation response:", response.data);
      toast.success("Test blog generated successfully! Check console for details.");
    } catch (error: any) {
      console.error("Test blog generation error:", error);
      toast.error(
        error?.response?.data?.message || "Failed to generate test blog"
      );
    } finally {
      setTestBlogLoading(false);
    }
  };

  const handleGenerateKeywords = async () => {
    if (!user?.id) return;
    try {
      setGenerateLoading(true);

      const result = await keywordApi.generateKeywords(user.id);

      if (result.data.status === "already_processing") {
        toast.info("Keyword generation is already in progress");
      } else {
        toast.success(
          "Keywords are being generated and will be available in a few minutes"
        );
      }

      // Don't refresh keywords immediately - let status polling handle it
    } catch (error) {
      toast.error("Failed to generate keywords");
    } finally {
      setGenerateLoading(false);
    }
  };

  const generateMissingKeywords = async () => {
    if (!user?.id) return;
    try {
      setMissingGenerationLoading(true);
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/generate-missing-keyword`,
        {
          userId: user.id,
        }
      );

      const replacedCount = response.data?.data?.replacedCount || 0;
      if (replacedCount > 0) {
        toast.success(
          `Successfully generated ${replacedCount} replacement keyword(s)!`
        );
      } else {
        toast.info(response.data?.message || "No keywords to replace");
      }

      await fetchKeywords();
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || "Failed to generate missing keywords";
      toast.error(errorMessage);
    } finally {
      setMissingGenerationLoading(false);
    }
  };

  // --- Calendar Rendering Logic ---
  const meetings = keywords
    .filter((kw) => kw.publishDate && kw.publishTime)
    .map((kw) => {
      const [year, month, day] = kw.publishDate.split("-").map(Number);
      const [hours, minutes] = kw.publishTime.split(":").map(Number);
      return {
        id: kw.id,
        date: new Date(year, month - 1, day, hours, minutes),
        title: kw.keyword,
        time: kw.publishTime,
        diffculty: kw.keywordDiffculty,
        instruction: kw.keywordInstructions,
        blogId: kw.blogId,
      };
    });

  const today = new Date();
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const getMeetingsForDay = (day: Date) =>
    meetings.filter((m) => isSameDay(m.date, day));

  const getDeletedKeywordForDay = (day: Date) => {
    const dayStr = format(day, "yyyy-MM-dd");
    return deletedKeywords.find((dk) => dk.publishDate === dayStr);
  };

  const handleOpenMissingKeywordDialog = (day: Date) => {
    const deletedKw = getDeletedKeywordForDay(day);
    if (deletedKw) {
      setSelectedDate({
        date: day,
        publishDate: deletedKw.publishDate,
        publishTime: deletedKw.publishTime,
      });
      setMissingKeywordInstruction("");
      setIsMissingKeywordDialogOpen(true);
    }
  };

  const handleGenerateMissingKeywordWithInstructions = async () => {
    if (!selectedDate || !user?.id || !missingKeywordInstruction.trim()) {
      toast.error("Please provide instructions for the keyword");
      return;
    }

    try {
      setIsGeneratingMissingKeyword(true);
      await axios.post(
        `${BASE_BACKEND_URL}/api/v1/keyword/generate-single-missing-keyword`,
        {
          userId: user.id,
          publishDate: selectedDate.publishDate,
          publishTime: selectedDate.publishTime,
          instructions: missingKeywordInstruction.trim(),
        }
      );
      toast.success("Replacement keyword generated successfully!");
      setIsMissingKeywordDialogOpen(false);
      setMissingKeywordInstruction("");
      setSelectedDate(null);
      await fetchKeywords();
      await fetchDeletedKeywords();
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || "Failed to generate replacement keyword";
      toast.error(errorMessage);
    } finally {
      setIsGeneratingMissingKeyword(false);
    }
  };

  const renderDay = (day: Date) => {
    const isToday = isSameDay(day, today);
    const dayMeetings = getMeetingsForDay(day);

    return (
      <Card
        key={day.toString()}
        className="min-h-36 border rounded-none relative py-0 flex flex-col"
      >
        <div
          className={`flex justify-between border-b w-full p-2 text-sm font-medium ${
            isSameMonth(day, monthStart) ? "text-black" : "text-gray-400"
          } ${isToday ? "bg-blue-100 text-blue-700" : ""}`}
        >
          <span className="font-semibold">{format(day, "EEE")}</span>
          <span>{format(day, "d")}</span>
        </div>

        <div className="flex flex-col gap-1 p-2 overflow-y-auto">
          {dayMeetings.length === 0 && getDeletedKeywordForDay(day) && (
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-xs border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600"
              onClick={() => handleOpenMissingKeywordDialog(day)}
            >
              <Zap className="h-3.5 w-3.5 mr-1" />
              Add Keyword
            </Button>
          )}
          {dayMeetings.map((meeting) => (
            <div
              key={meeting.id}
              className="relative group text-xs bg-gray-100 text-black border border-gray-300 px-2 py-1.5 rounded hover:bg-gray-200 transition-colors"
            >
              <div className="absolute top-[-10px] right-1 flex opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 bg-gray-100"
                  onClick={() =>
                    handleOpenInstructionDialog(
                      meeting.id,
                      meeting.title,
                      meeting.instruction
                    )
                  }
                >
                  <Lightbulb className="h-3.5 w-3.5 text-black" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 bg-gray-100"
                  onClick={() => handleDeleteKeyword(meeting.id)}
                >
                  <X className="h-3.5 w-3.5 text-black" />
                </Button>
              </div>

              <div className="mb-1">
                <p className="font-semibold line-clamp-2 text-[14px] text-black">
                  {meeting.title}
                </p>
              </div>

              <div className="flex items-center gap-1 mb-2">
                <span className="text-gray-600">🕐</span>
                <span className="text-[10px] font-medium text-gray-700">
                  {meeting.time} AM
                </span>
              </div>

              {/* Difficulty Only */}
              <div className="flex items-center gap-1 mb-2">
                <span className="text-gray-600">📊</span>
                <span
                  className={`text-[10px] font-medium ${
                    getDifficultyLabel(meeting.diffculty).color
                  }`}
                >
                  {getDifficultyLabel(meeting.diffculty).label}
                </span>
              </div>

              {meeting.blogId ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full h-7 text-xs mt-2 bg-green-50 hover:bg-green-100 border-green-200 text-green-700"
                  onClick={() =>
                    router.push(
                      `/dashboard/project/all-content?blogId=${meeting.blogId}`
                    )
                  }
                >
                  <FileText className="h-3.5 w-3.5 mr-1 text-green-600" />
                  View Blog
                </Button>
              ) : // <Button
              //   variant="outline"
              //   size="sm"
              //   className="w-full h-7 text-xs mt-2"
              //   onClick={() => handleGenerateBlog(meeting.id)}
              //   disabled={blogGeneratingId === meeting.id}
              // >
              //   {blogGeneratingId === meeting.id ? (
              //     <Spinner className="h-4 w-4" />
              //   ) : (
              //     <>
              //       <Zap className="h-3.5 w-3.5 mr-1 text-blue-600" />
              //       Generate Blog
              //     </>
              //   )}
              // </Button>
              null}
            </div>
          ))}
        </div>
      </Card>
    );
  };

  const renderMonthView = () => {
    const days = [];
    let day = startDate;
    while (day <= endDate) {
      days.push(renderDay(day));
      day = addDays(day, 1);
    }
    return <div className="grid grid-cols-7 mt-10">{days}</div>;
  };

  const renderWeekView = () => {
    const weekStart = startOfWeek(currentDate);
    const days = Array.from({ length: 7 }, (_, i) =>
      renderDay(addDays(weekStart, i))
    );
    return <div className="grid grid-cols-7 mt-10">{days}</div>;
  };

  const renderDayView = () => (
    <div className="mt-10">{renderDay(currentDate)}</div>
  );

  const handlePrev = () => {
    if (view === "month") setCurrentDate(subMonths(currentDate, 1));
    else if (view === "week") setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, -1));
  };

  const handleNext = () => {
    if (view === "month") setCurrentDate(addMonths(currentDate, 1));
    else if (view === "week") setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  if (!isLoaded) return <p>Loading...</p>;
  if (!isSignedIn) return <RedirectToSignIn />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <Button
            variant={view === "month" ? "default" : "outline"}
            onClick={() => setView("month")}
          >
            Month
          </Button>
          <Button
            variant={view === "week" ? "default" : "outline"}
            onClick={() => setView("week")}
          >
            Week
          </Button>
          <Button
            variant={view === "day" ? "default" : "outline"}
            onClick={() => setView("day")}
          >
            Day
          </Button>
        </div>

        <div className="flex gap-3 items-center">
          {/* <Button
            className="cursor-pointer"
            variant="outline"
            onClick={generateMissingKeywords}
            disabled={missingGenerationLoading}
            title="Generate replacement keywords for deleted keywords with future dates"
          >
            {missingGenerationLoading ? <Spinner /> : "Fill Deleted Slots"}
          </Button> */}
          <Button
            className="cursor-pointer"
            onClick={handleGenerateKeywords}
            disabled={
              generateLoading ||
              isProcessing ||
              keywordStatus?.overallStatus === "pending"
            }
          >
            {generateLoading ? (
              <Spinner />
            ) : isProcessing ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Generating...
              </>
            ) : keywordStatus?.overallStatus === "pending" ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Queued...
              </>
            ) : (
              "Generate Keywords"
            )}
          </Button>
          {/* 🧪 TEMPORARY: Test blog generation button - Hidden after testing
          <Button
            className="cursor-pointer bg-orange-500 hover:bg-orange-600"
            variant="default"
            onClick={handleTestGenerateBlog}
            disabled={testBlogLoading}
            title="🧪 TEMPORARY: Test blog generation endpoint"
          >
            {testBlogLoading ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Testing...
              </>
            ) : (
              "🧪 Test Generate Blog"
            )}
          </Button>
          */}
          <Button variant="outline" className="p-0" onClick={handlePrev}>
            <ChevronLeft />
          </Button>
          <h2 className="text-lg font-bold">
            {view === "day"
              ? format(currentDate, "MMMM d, yyyy")
              : format(currentDate, "MMMM yyyy")}
          </h2>
          <Button variant="outline" className="p-0" onClick={handleNext}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      {isFailed && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <XCircle className="mr-2 h-4 w-4 text-red-600" />
            <span className="text-sm text-red-700">
              Keyword generation failed. Please try again.
            </span>
          </div>
        </div>
      )}

      {loading && <p className="text-center mt-4">Loading keywords...</p>}

      {/* Show "Plan Setup in Progress" when pending or processing */}
      {isPlanSetupInProgress() && (
        <div className="flex flex-col items-center justify-center py-20 px-4">
          <div className="text-center max-w-md">
            <div className="mb-6">
              <Spinner className="h-12 w-12 mx-auto text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Your Content Plan is Being Set Up
            </h3>
            <p className="text-gray-600 mb-4">
              We're generating your personalized keyword strategy and content
              calendar. This process usually takes a few minutes.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-700">
                {keywordStatus?.overallStatus === "pending"
                  ? "Your request has been queued and will start processing shortly."
                  : "We're analyzing your business and generating relevant keywords for your content strategy."}
              </p>
            </div>
          </div>
        </div>
      )}

      {shouldShowCalendar() && view === "month" && renderMonthView()}
      {shouldShowCalendar() && view === "week" && renderWeekView()}
      {shouldShowCalendar() && view === "day" && renderDayView()}

      <Dialog
        open={isInstructionDialogOpen}
        onOpenChange={setIsInstructionDialogOpen}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {currentKeyword?.instruction
                ? "Edit Instruction"
                : "Add Instruction"}
            </DialogTitle>
            <DialogDescription>
              Provide or update instructions for keyword:{" "}
              <span className="font-semibold">{currentKeyword?.title}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid w-full gap-1.5">
              <Label htmlFor="instruction" className="font-bold">
                Instruction
              </Label>
              <Textarea
                id="instruction"
                value={instructionText}
                onChange={(e) => setInstructionText(e.target.value)}
                placeholder="e.g., 'Focus on benefits for small businesses'"
                className="mt-2"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="submit"
              className="w-full"
              onClick={handleInstructionSubmit}
              disabled={isSubmittingInstruction}
            >
              {isSubmittingInstruction ? <Spinner /> : "Save Instruction"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isMissingKeywordDialogOpen}
        onOpenChange={setIsMissingKeywordDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Generate Replacement Keyword</DialogTitle>
            <DialogDescription>
              Provide instructions for generating a replacement keyword for{" "}
              {selectedDate && (
                <span className="font-semibold">
                  {format(selectedDate.date, "MMMM d, yyyy")} at{" "}
                  {selectedDate.publishTime}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid w-full gap-1.5">
              <Label htmlFor="missingKeywordInstruction" className="font-bold">
                Instructions
              </Label>
              <Textarea
                id="missingKeywordInstruction"
                value={missingKeywordInstruction}
                onChange={(e) => setMissingKeywordInstruction(e.target.value)}
                placeholder="e.g., 'Focus on local SEO for event venues in Toronto', 'Target small business owners', 'Include pricing information'"
                className="mt-2 min-h-[100px]"
              />
              <p className="text-xs text-gray-500 mt-1">
                Provide specific instructions to guide the keyword generation.
                The AI will use these to create a relevant, SEO-optimized
                keyword for this date.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsMissingKeywordDialogOpen(false);
                setMissingKeywordInstruction("");
                setSelectedDate(null);
              }}
              disabled={isGeneratingMissingKeyword}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              onClick={handleGenerateMissingKeywordWithInstructions}
              disabled={
                isGeneratingMissingKeyword || !missingKeywordInstruction.trim()
              }
            >
              {isGeneratingMissingKeyword ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Generating...
                </>
              ) : (
                "Generate Keyword"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
