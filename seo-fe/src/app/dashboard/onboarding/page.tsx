"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { RedirectToSignIn, useUser } from "@clerk/nextjs";
import axios from "axios";
import { CheckCircle, Globe, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function Onboarding() {
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();

  const [websiteUrl, setWebsiteUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [apiCompleted, setApiCompleted] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const apiResponseRef = useRef<boolean>(false);

  const TARGET_DURATION = 600000;
  const PROGRESS_UPDATE_INTERVAL = 1000;

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading user...</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) return <RedirectToSignIn />;

  const userId = user.id;

  const handleWebsiteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    setProgress(0);
    setApiCompleted(false);
    apiResponseRef.current = false;
    setLoadingMessage("Starting website analysis...");
    startTimeRef.current = Date.now();

    // Start progress bar that targets 10 minutes
    progressIntervalRef.current = setInterval(() => {
      if (apiResponseRef.current) {
        // API completed - complete progress immediately
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
        }
        setProgress(100);
        return;
      }

      const elapsed = Date.now() - (startTimeRef.current || Date.now());
      const calculatedProgress = Math.min(
        (elapsed / TARGET_DURATION) * 100,
        95 // Cap at 95% until API completes
      );

      setProgress(calculatedProgress);

      // Update loading messages based on progress
      if (calculatedProgress < 20) {
        setLoadingMessage("Analyzing website structure...");
      } else if (calculatedProgress < 40) {
        setLoadingMessage("Extracting business information...");
      } else if (calculatedProgress < 60) {
        setLoadingMessage("Discovering SEO keywords...");
      } else if (calculatedProgress < 80) {
        setLoadingMessage("Processing sitemap and content...");
      } else {
        setLoadingMessage("Finalizing setup...");
      }
    }, PROGRESS_UPDATE_INTERVAL);

    try {
      // Call the onboarding endpoint with extended timeout for chunked processing
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/onboarding/complete-with-website`,
        { websiteUrl, userId },
        {
          timeout: 600000,
        }
      );

      // Mark API as completed
      apiResponseRef.current = true;
      setApiCompleted(true);

      // Clear progress interval
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }

      // Complete progress immediately
      setProgress(100);
      setLoadingMessage("Onboarding complete!");

      if (response.status === 200) {
        // Show success message briefly, then redirect
        setMessage(
          "Website analyzed successfully! Redirecting to dashboard..."
        );

        // Redirect after a short delay
        setTimeout(() => {
          router.replace("/dashboard/home");
        }, 1500);
      } else {
        setError(response.data?.message || "Something went wrong");
        setLoading(false);
        setProgress(0);
        setLoadingMessage("");
      }
    } catch (err: any) {
      // Mark API as completed (even on error)
      apiResponseRef.current = true;

      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }

      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Failed to analyze website. Please check the URL and try again.";
      setError(errorMessage);
      setLoading(false);
      setProgress(0);
      setLoadingMessage("");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <Card className="border">
          <CardHeader className="text-center pb-6">
            <div className="mx-auto mb-4 w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <Globe className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Welcome to SEO Tool
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Enter your website URL and we'll automatically extract all your
              business information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleWebsiteSubmit} className="space-y-6">
              <div className="space-y-2">
                <label
                  htmlFor="website-url"
                  className="text-sm font-medium text-foreground"
                >
                  Website URL
                </label>
                <Input
                  id="website-url"
                  type="url"
                  placeholder="https://yourwebsite.com"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  required
                  disabled={loading}
                  className="h-12 text-lg"
                />
                <p className="text-xs text-muted-foreground">
                  We'll analyze your website and automatically extract:
                  <br />
                  • Business information, location, and target audience
                  <br />
                  • SEO keywords and competitive advantages
                  <br />
                  • Content preferences and publishing frequency
                  <br />
                  • Sitemap URLs (automatically discovered)
                  <br />
                  This process may take up to 10 minutes...
                </p>
              </div>

              {loading && (
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{loadingMessage}</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>{Math.round(progress)}% complete</span>
                    {!apiCompleted && startTimeRef.current && (
                      <span>
                        Estimated time:{" "}
                        {Math.max(
                          0,
                          Math.ceil(
                            (TARGET_DURATION -
                              (Date.now() - startTimeRef.current)) /
                              1000 /
                              60
                          )
                        )}{" "}
                        min remaining
                      </span>
                    )}
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              {message && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-600">{message}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading || !websiteUrl}
                className="w-full h-12 text-lg"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Website...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <span>Start Onboarding</span>
                    <CheckCircle className="w-4 h-4" />
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center mt-6">
          <p className="text-sm text-muted-foreground">
            Our AI will analyze your website and extract all necessary
            information automatically
          </p>
        </div>
      </div>
    </div>
  );
}
