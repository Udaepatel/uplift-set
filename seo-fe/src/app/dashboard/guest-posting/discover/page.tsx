"use client";

import {
  analyzePublisherUrl,
  bulkCreatePublishers,
  discoverPublishers,
} from "@/actions/guest-posting.action";
import SidebarLayout from "@/app/dashboard/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DiscoveredPublisher } from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import {
  Brain,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function DiscoverPublishersPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [discoveredPublishers, setDiscoveredPublishers] = useState<
    DiscoveredPublisher[]
  >([]);
  const [selectedPublishers, setSelectedPublishers] = useState<Set<string>>(
    new Set()
  );

  const [searchParams, setSearchParams] = useState({
    keywords: "",
    niche: "",
    sources: [] as string[],
    minDomainAuthority: "",
    maxDomainAuthority: "",
    minAIConfidence: "",
    limit: "20",
  });

  const handleDiscover = async () => {
    if (!user?.id) return;

    if (!searchParams.keywords.trim()) {
      toast.error("Please enter at least one keyword");
      return;
    }

    if (searchParams.sources.length === 0) {
      toast.error("Please select at least one source");
      return;
    }

    setIsDiscovering(true);
    setDiscoveredPublishers([]);
    setSelectedPublishers(new Set());

    try {
      const keywords = searchParams.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const result = await discoverPublishers({
        sources: searchParams.sources,
        keywords,
        niche: searchParams.niche || undefined,
        filters: {
          minDomainAuthority: searchParams.minDomainAuthority
            ? parseInt(searchParams.minDomainAuthority)
            : undefined,
          maxDomainAuthority: searchParams.maxDomainAuthority
            ? parseInt(searchParams.maxDomainAuthority)
            : undefined,
          minAIConfidence: searchParams.minAIConfidence
            ? parseFloat(searchParams.minAIConfidence)
            : undefined,
        },
        limit: parseInt(searchParams.limit) || 20,
      });

      if (result.success && result.data) {
        setDiscoveredPublishers(result.data);
        toast.success(`Found ${result.data.length} publishers!`);
      } else {
        toast.error(result.error || "Failed to discover publishers");
      }
    } catch (error: any) {
      console.error("Error discovering publishers:", error);
      toast.error("Failed to discover publishers");
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleAnalyzeUrl = async (url: string) => {
    if (!user?.id) return;

    try {
      const result = await analyzePublisherUrl(url);
      if (result.success && result.data) {
        // Add to discovered publishers if not already there
        const exists = discoveredPublishers.some((p) => p.websiteUrl === url);
        if (!exists) {
          setDiscoveredPublishers([...discoveredPublishers, result.data]);
          toast.success("Publisher analyzed successfully!");
        } else {
          toast.info("Publisher already in list");
        }
      } else {
        toast.error(result.error || "Failed to analyze publisher");
      }
    } catch (error: any) {
      console.error("Error analyzing URL:", error);
      toast.error("Failed to analyze publisher");
    }
  };

  const handleToggleSelect = (websiteUrl: string) => {
    const newSelected = new Set(selectedPublishers);
    if (newSelected.has(websiteUrl)) {
      newSelected.delete(websiteUrl);
    } else {
      newSelected.add(websiteUrl);
    }
    setSelectedPublishers(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedPublishers.size === discoveredPublishers.length) {
      setSelectedPublishers(new Set());
    } else {
      setSelectedPublishers(
        new Set(discoveredPublishers.map((p) => p.websiteUrl))
      );
    }
  };

  const handleBulkImport = async () => {
    if (selectedPublishers.size === 0) {
      toast.error("Please select at least one publisher to import");
      return;
    }

    setIsImporting(true);
    try {
      const publishersToImport = discoveredPublishers.filter((p) =>
        selectedPublishers.has(p.websiteUrl)
      );

      const result = await bulkCreatePublishers(publishersToImport);

      if (result.success && result.data) {
        toast.success(
          `Imported ${result.data.created} publishers! ${result.data.skipped} skipped, ${result.data.errors} errors`
        );
        // Remove imported publishers from list
        setDiscoveredPublishers(
          discoveredPublishers.filter(
            (p) => !selectedPublishers.has(p.websiteUrl)
          )
        );
        setSelectedPublishers(new Set());
      } else {
        toast.error(result.error || "Failed to import publishers");
      }
    } catch (error: any) {
      console.error("Error importing publishers:", error);
      toast.error("Failed to import publishers");
    } finally {
      setIsImporting(false);
    }
  };

  const getConfidenceColor = (score?: number) => {
    if (!score) return "secondary";
    if (score >= 0.7) return "default";
    if (score >= 0.5) return "secondary";
    return "outline";
  };

  const getConfidenceLabel = (score?: number) => {
    if (!score) return "Unknown";
    if (score >= 0.7) return "High";
    if (score >= 0.5) return "Medium";
    return "Low";
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Discover Publishers">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Discover Publishers">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Discover Publishers">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">
              Discover Publishers
            </h1>
          </div>
          <p className="text-muted-foreground">
            Use AI to automatically find guest posting opportunities from
            Reddit, Medium, and other sources
          </p>
          <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-sm text-blue-800">
              <strong>Automatic Discovery:</strong> Publishers are automatically
              discovered weekly (Monday 2 AM) for all users and daily (3 AM) for
              active campaigns. You can also manually discover publishers using
              the form below.
            </p>
          </div>
        </div>

        {/* Search Form */}
        <Card>
          <CardHeader>
            <CardTitle>Discovery Settings</CardTitle>
            <CardDescription>
              Configure your search to find relevant guest posting opportunities
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="keywords">
                  Keywords <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="keywords"
                  placeholder="SEO, marketing, tech (comma-separated)"
                  value={searchParams.keywords}
                  onChange={(e) =>
                    setSearchParams({
                      ...searchParams,
                      keywords: e.target.value,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Keywords to search for in guest post opportunities
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="niche">Niche/Industry</Label>
                <Input
                  id="niche"
                  placeholder="e.g., SEO, Marketing, Tech"
                  value={searchParams.niche}
                  onChange={(e) =>
                    setSearchParams({ ...searchParams, niche: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Sources</Label>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="reddit"
                    checked={searchParams.sources.includes("reddit")}
                    onCheckedChange={(checked) => {
                      const sources = checked
                        ? [...searchParams.sources, "reddit"]
                        : searchParams.sources.filter((s) => s !== "reddit");
                      setSearchParams({ ...searchParams, sources });
                    }}
                  />
                  <Label htmlFor="reddit" className="cursor-pointer">
                    Reddit
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="medium"
                    checked={searchParams.sources.includes("medium")}
                    onCheckedChange={(checked) => {
                      const sources = checked
                        ? [...searchParams.sources, "medium"]
                        : searchParams.sources.filter((s) => s !== "medium");
                      setSearchParams({ ...searchParams, sources });
                    }}
                  />
                  <Label htmlFor="medium" className="cursor-pointer">
                    Medium
                  </Label>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="minDA">Min Domain Authority</Label>
                <Input
                  id="minDA"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="20"
                  value={searchParams.minDomainAuthority}
                  onChange={(e) =>
                    setSearchParams({
                      ...searchParams,
                      minDomainAuthority: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="minConfidence">Min AI Confidence</Label>
                <Input
                  id="minConfidence"
                  type="number"
                  min="0"
                  max="1"
                  step="0.1"
                  placeholder="0.5"
                  value={searchParams.minAIConfidence}
                  onChange={(e) =>
                    setSearchParams({
                      ...searchParams,
                      minAIConfidence: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="limit">Results Limit</Label>
                <Input
                  id="limit"
                  type="number"
                  min="1"
                  max="100"
                  value={searchParams.limit}
                  onChange={(e) =>
                    setSearchParams({ ...searchParams, limit: e.target.value })
                  }
                />
              </div>
            </div>

            <Button
              onClick={handleDiscover}
              disabled={isDiscovering}
              className="w-full"
            >
              {isDiscovering ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Discovering...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Discover Publishers
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        {discoveredPublishers.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Discovered Publishers</CardTitle>
                  <CardDescription>
                    {discoveredPublishers.length} publisher(s) found. Select
                    ones to import.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleSelectAll}>
                    {selectedPublishers.size === discoveredPublishers.length
                      ? "Deselect All"
                      : "Select All"}
                  </Button>
                  <Button
                    onClick={handleBulkImport}
                    disabled={isImporting || selectedPublishers.size === 0}
                  >
                    {isImporting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Import Selected ({selectedPublishers.size})
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {discoveredPublishers.map((publisher) => (
                  <div
                    key={publisher.websiteUrl}
                    className={`flex items-start gap-4 p-4 border rounded-lg transition-colors ${
                      selectedPublishers.has(publisher.websiteUrl)
                        ? "bg-primary/5 border-primary"
                        : "hover:bg-muted"
                    }`}
                  >
                    <Checkbox
                      checked={selectedPublishers.has(publisher.websiteUrl)}
                      onCheckedChange={() =>
                        handleToggleSelect(publisher.websiteUrl)
                      }
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{publisher.name}</h3>
                            <Badge variant="outline" className="text-xs">
                              {publisher.source}
                            </Badge>
                            {publisher.aiConfidenceScore !== undefined && (
                              <Badge
                                variant={getConfidenceColor(
                                  publisher.aiConfidenceScore
                                )}
                              >
                                <Brain className="h-3 w-3 mr-1" />
                                {getConfidenceLabel(
                                  publisher.aiConfidenceScore
                                )}{" "}
                                ({Math.round(publisher.aiConfidenceScore * 100)}
                                %)
                              </Badge>
                            )}
                          </div>
                          <a
                            href={publisher.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
                          >
                            {publisher.domain}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        <div className="text-right space-y-1">
                          {publisher.domainAuthority !== undefined && (
                            <div className="text-sm">
                              <span className="text-muted-foreground">
                                DA:{" "}
                              </span>
                              <span className="font-medium">
                                {publisher.domainAuthority}
                              </span>
                            </div>
                          )}
                          {publisher.domainRank !== undefined && (
                            <div className="text-sm">
                              <span className="text-muted-foreground">
                                DR:{" "}
                              </span>
                              <span className="font-medium">
                                {publisher.domainRank}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {publisher.niche && (
                        <div>
                          <Badge variant="outline" className="text-xs">
                            {publisher.niche}
                          </Badge>
                        </div>
                      )}

                      {publisher.contactEmail && (
                        <div className="text-sm text-muted-foreground">
                          Contact: {publisher.contactEmail}
                          {publisher.contactName &&
                            ` (${publisher.contactName})`}
                        </div>
                      )}

                      {publisher.aiExtractedGuidelines && (
                        <div className="text-sm">
                          <div className="font-medium mb-1">
                            AI-Extracted Guidelines:
                          </div>
                          <p className="text-muted-foreground line-clamp-2">
                            {publisher.aiExtractedGuidelines}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!isDiscovering && discoveredPublishers.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Globe className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                No publishers discovered yet
              </h3>
              <p className="text-muted-foreground text-center mb-4">
                Use the search form above to discover guest posting
                opportunities
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </SidebarLayout>
  );
}
