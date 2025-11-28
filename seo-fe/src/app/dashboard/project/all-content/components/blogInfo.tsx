"use client";

import styles from "./blogInfo.module.css";
import { SocialShare } from "@/components/social-share";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart3,
  ExternalLink,
  Globe,
  Link2,
  Calendar,
  Clock,
  Star,
  TrendingUp,
  Rocket,
  Loader2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import {
  getPublishingIntegrations,
  publishBlogToPlatforms,
  type PublishingIntegration,
} from "@/actions/publishing.action";
import { toast } from "sonner";

export interface BlogProps {
  blog: {
    id: string;
    slug: string;
    title: string;
    content: string;
    excerpt?: string;
    categories: string[];
    tags: string[];
    seoScore?: number | null;
    meta: {
      id: string;
      seo_title: string;
      seo_description: string;
      focus_keyword: string;
      keywords: string[];
      createdAt: string;
      updatedAt: string;
    };
    customField: {
      id: string;
      reading_time: string;
      rating: number;
      createdAt: string;
      updatedAt: string;
    };
    featured_media?: string;
    author?: string;
    datePublished?: string;
    createdAt: string;
    updatedAt: string;
    status?: string;
    userId?: string;
    businessId?: string;
    business?: {
      id: string;
      businessName: string;
      businessType?: string;
      businessDescription?: string;
      businessWebsiteUrl?: string;
      createdAt?: string;
      updatedAt?: string;
      userId?: string;
    };
    customFieldId: string;
    metaId?: string;
    publishedBlogs?: Array<{
      id: string;
      platform: string;
      status: string;
      externalPostUrl?: string | null;
      publishedAt?: string | null;
    }>;
    guestPostSubmissions?: Array<{
      id: string;
      status: string;
      publishedUrl?: string | null;
    }>;
    analytics?: {
      contentQualityScore?: number;
      rankingPotential?: "HIGH" | "MEDIUM" | "LOW";
      conversionPotential?: "HIGH" | "MEDIUM" | "LOW";
      externalLinksCount?: number;
    } | null;
  };
}

interface BlogAnalytics {
  publishedCount: number;
  publishedPlatforms: string[];
  guestPostSubmissions: number;
  publishedGuestPosts: number;
  backlinksCount: number;
}

export default function BlogInfo({ blog }: BlogProps) {
  const { user } = useUser();
  const [analytics, setAnalytics] = useState<BlogAnalytics>({
    publishedCount: 0,
    publishedPlatforms: [],
    guestPostSubmissions: 0,
    publishedGuestPosts: 0,
    backlinksCount: 0,
  });
  const [integrations, setIntegrations] = useState<PublishingIntegration[]>([]);
  const [loadingIntegrations, setLoadingIntegrations] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [selectedIntegrationId, setSelectedIntegrationId] = useState<string>("");

  useEffect(() => {
    const publishedBlogs = blog.publishedBlogs || [];
    const guestSubmissions = blog.guestPostSubmissions || [];

    const publishedPlatforms = publishedBlogs
      .filter((pb) => pb.status === "PUBLISHED")
      .map((pb) => pb.platform);

    const publishedGuestPosts = guestSubmissions.filter(
      (gs) => gs.status === "PUBLISHED" && gs.publishedUrl
    ).length;

    setAnalytics({
      publishedCount: publishedBlogs.filter(
        (pb) => pb.status === "PUBLISHED"
      ).length,
      publishedPlatforms: [...new Set(publishedPlatforms)],
      guestPostSubmissions: guestSubmissions.length,
      publishedGuestPosts,
      backlinksCount: publishedGuestPosts,
    });
  }, [blog.publishedBlogs, blog.guestPostSubmissions]);

  useEffect(() => {
    const fetchIntegrations = async () => {
      if (!user?.id) return;
      try {
        setLoadingIntegrations(true);
        const result = await getPublishingIntegrations(user.id);
        if (result.success) {
          const activeIntegrations = (
            result.integrations as PublishingIntegration[]
          ).filter(
            (integration) => integration.isActive && integration.isVerified
          );
          setIntegrations(activeIntegrations);
        }
      } catch (error) {
        console.error("Failed to fetch integrations:", error);
      } finally {
        setLoadingIntegrations(false);
      }
    };

    if (user?.id) {
      fetchIntegrations();
    }
  }, [user?.id]);

  const handlePublish = async () => {
    if (!selectedIntegrationId || !user?.id) {
      toast.error("Please select an integration");
      return;
    }

    setPublishing(true);
    try {
      await publishBlogToPlatforms(blog.id, user.id, selectedIntegrationId);
      toast.success("Blog publishing started! Check back in a few moments.");
      setSelectedIntegrationId("");
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error: any) {
      console.error("Error publishing blog:", error);
      toast.error(error.message || "Failed to publish blog");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {blog.featured_media && (
            <img
              src={blog.featured_media}
              alt={blog.title}
              className="rounded-2xl shadow-lg w-full object-cover mb-8"
            />
          )}

          <h1>{blog.title}</h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-6">
            <span>{blog.datePublished ?? "October 3, 2025"}</span>
            <span>•</span>
            <span>{blog.customField.reading_time} read</span>
            <span>•</span>
            <span>⭐ {blog.customField.rating}/10</span>
            {blog.seoScore !== null && blog.seoScore !== undefined && (
              <>
                <span>•</span>
                <span
                  className={`font-semibold ${
                    blog.seoScore >= 80
                      ? "text-green-600"
                      : blog.seoScore >= 60
                      ? "text-yellow-600"
                      : "text-red-600"
                  }`}
                >
                  SEO: {blog.seoScore}/100
                </span>
              </>
            )}
          </div>

          <p className="text-lg text-gray-700 italic mb-6">{blog.excerpt}</p>

          <div className="mb-8 pb-6 border-b">
            <SocialShare
              url={typeof window !== "undefined" ? window.location.href : ""}
              title={blog.title}
              description={blog.meta?.seo_description || blog.excerpt}
              image={blog.featured_media}
              hashtags={blog.meta?.keywords || []}
            />
          </div>

          <article
            className={`prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-blue-600 hover:prose-a:text-blue-800 prose-li:marker:text-gray-500 ${styles["blog-prose"]}`}
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />

          <div className="mt-10 pt-6 border-t">
            <SocialShare
              url={typeof window !== "undefined" ? window.location.href : ""}
              title={blog.title}
              description={blog.meta?.seo_description || blog.excerpt}
              image={blog.featured_media}
              hashtags={blog.meta?.keywords || []}
            />
          </div>

          <div className="mt-10 border-t pt-6 text-sm text-gray-500">
            {blog.seoScore !== null && blog.seoScore !== undefined && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="font-semibold text-base mb-2">SEO Score</p>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-2xl font-bold ${
                      blog.seoScore >= 80
                        ? "text-green-600"
                        : blog.seoScore >= 60
                        ? "text-yellow-600"
                        : "text-red-600"
                    }`}
                  >
                    {blog.seoScore}/100
                  </span>
                  <span className="text-xs text-gray-600">
                    {blog.seoScore >= 80
                      ? "Excellent"
                      : blog.seoScore >= 60
                      ? "Good"
                      : "Needs Improvement"}
                  </span>
                </div>
              </div>
            )}
            <p>
              <strong>SEO Title:</strong> {blog.meta.seo_title}
            </p>
            <p>
              <strong>SEO Description:</strong> {blog.meta.seo_description}
            </p>
            <p className="capitalize">
              <strong>Focus Keyword:</strong> {blog.meta.focus_keyword}
            </p>
            <strong>Keywords: </strong>
            {blog.meta.keywords.map((data) => {
              return (
                <span key={data} className="capitalize">
                  {data},
                </span>
              );
            })}
            <p>
              <strong>Categories</strong>:
              {blog.categories.map((data: any) => {
                return (
                  <span key={data} className="capitalize">
                    {data},
                  </span>
                );
              })}
            </p>

            <p>
              <strong>Tags</strong>:
              {blog.tags.map((data: any) => {
                return (
                  <span key={data} className="capitalize">
                    {data},
                  </span>
                );
              })}
            </p>
          </div>
        </div>

        {/* Analytics Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Blog Analytics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* SEO Score */}
                {blog.seoScore !== null && blog.seoScore !== undefined && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        SEO Score
                      </span>
                      <Badge
                        variant={
                          blog.seoScore >= 80
                            ? "default"
                            : blog.seoScore >= 60
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {blog.seoScore}/100
                      </Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          blog.seoScore >= 80
                            ? "bg-green-600"
                            : blog.seoScore >= 60
                            ? "bg-yellow-600"
                            : "bg-red-600"
                        }`}
                        style={{ width: `${blog.seoScore}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Content Quality Score */}
                {blog.analytics?.contentQualityScore !== undefined && (
                  <div className="space-y-2 pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Content Quality
                      </span>
                      <Badge
                        variant={
                          blog.analytics.contentQualityScore >= 80
                            ? "default"
                            : blog.analytics.contentQualityScore >= 60
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {blog.analytics.contentQualityScore}/100
                      </Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          blog.analytics.contentQualityScore >= 80
                            ? "bg-green-600"
                            : blog.analytics.contentQualityScore >= 60
                            ? "bg-yellow-600"
                            : "bg-red-600"
                        }`}
                        style={{ width: `${blog.analytics.contentQualityScore}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Ranking & Conversion Potential */}
                {blog.analytics && (
                  <div className="space-y-3 pt-2 border-t">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Ranking Potential</span>
                      <Badge
                        variant={
                          blog.analytics.rankingPotential === "HIGH"
                            ? "default"
                            : blog.analytics.rankingPotential === "MEDIUM"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {blog.analytics.rankingPotential || "N/A"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Conversion Potential</span>
                      <Badge
                        variant={
                          blog.analytics.conversionPotential === "HIGH"
                            ? "default"
                            : blog.analytics.conversionPotential === "MEDIUM"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {blog.analytics.conversionPotential || "N/A"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Link2 className="h-4 w-4" />
                        External Links
                      </span>
                      <span className="font-medium">
                        {blog.analytics.externalLinksCount ?? 0}
                      </span>
                    </div>
                  </div>
                )}

                {/* Publishing Stats */}
                <div className="space-y-3 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      Published Platforms
                    </span>
                    <Badge variant="outline">{analytics.publishedCount}</Badge>
                  </div>
                  {analytics.publishedPlatforms.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {analytics.publishedPlatforms.map((platform) => (
                        <Badge key={platform} variant="secondary" className="text-xs">
                          {platform}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {analytics.publishedPlatforms.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Not published yet
                    </p>
                  )}
                </div>

                {/* Guest Posting Stats */}
                <div className="space-y-3 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <ExternalLink className="h-4 w-4" />
                      Guest Posts
                    </span>
                    <Badge variant="outline">
                      {analytics.publishedGuestPosts}/{analytics.guestPostSubmissions}
                    </Badge>
                  </div>
                  {analytics.guestPostSubmissions > 0 && (
                    <div className="text-xs text-muted-foreground">
                      {analytics.publishedGuestPosts} published out of{" "}
                      {analytics.guestPostSubmissions} submissions
                    </div>
                  )}
                  {analytics.guestPostSubmissions === 0 && (
                    <p className="text-xs text-muted-foreground">
                      No guest post submissions
                    </p>
                  )}
                </div>

                {/* Backlinks */}
                <div className="space-y-3 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <Link2 className="h-4 w-4" />
                      Backlinks
                    </span>
                    <Badge variant="outline">{analytics.backlinksCount}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    From guest posts and external sources
                  </p>
                </div>

                {/* Publish to Integration - Hidden for now */}
                {/* <div className="space-y-3 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium flex items-center gap-2">
                      <Rocket className="h-4 w-4" />
                      Publish to Integration
                    </span>
                  </div>

                  {loadingIntegrations ? (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading integrations...
                    </div>
                  ) : integrations.length > 0 ? (
                    <div className="space-y-2">
                      <Select
                        value={selectedIntegrationId}
                        onValueChange={setSelectedIntegrationId}
                        disabled={publishing}
                      >
                        <SelectTrigger className="w-full text-xs">
                          <SelectValue placeholder="Select integration" />
                        </SelectTrigger>
                        <SelectContent>
                          {integrations.map((integration) => (
                            <SelectItem key={integration.id} value={integration.id}>
                              {integration.connectionName ||
                                integration.platform.replace("_", " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        onClick={handlePublish}
                        disabled={!selectedIntegrationId || publishing}
                        size="sm"
                        className="w-full"
                      >
                        {publishing ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                            Publishing...
                          </>
                        ) : (
                          <>
                            <Rocket className="h-3 w-3 mr-2" />
                            Publish
                          </>
                        )}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No active integrations. Connect one in{" "}
                      <a
                        href="/dashboard/publish-console"
                        className="text-blue-600 hover:underline"
                      >
                        Publish Console
                      </a>
                    </p>
                  )}
                </div> */}

                {/* Blog Metadata */}
                <div className="space-y-3 pt-2 border-t">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      Published
                    </span>
                    <span className="font-medium">
                      {blog.datePublished
                        ? new Date(blog.datePublished).toLocaleDateString()
                        : "Not set"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      Reading Time
                    </span>
                    <span className="font-medium">
                      {blog.customField.reading_time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Star className="h-4 w-4" />
                      Rating
                    </span>
                    <span className="font-medium">
                      {blog.customField.rating}/10
                    </span>
                  </div>
                </div>

                {/* Published Links */}
                {blog.publishedBlogs &&
                  blog.publishedBlogs.filter(
                    (pb) => pb.status === "PUBLISHED" && pb.externalPostUrl
                  ).length > 0 && (
                    <div className="space-y-2 pt-2 border-t">
                      <p className="text-sm font-medium">Published Links</p>
                      <div className="space-y-1">
                        {blog.publishedBlogs
                          .filter(
                            (pb) =>
                              pb.status === "PUBLISHED" && pb.externalPostUrl
                          )
                          .map((pb) => (
                            <a
                              key={pb.id}
                              href={pb.externalPostUrl || "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800"
                            >
                              <ExternalLink className="h-3 w-3" />
                              {pb.platform}
                            </a>
                          ))}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
