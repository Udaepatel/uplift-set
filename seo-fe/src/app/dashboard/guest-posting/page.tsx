"use client";

import {
  getCampaigns,
  getPublishers,
  getSubmissions,
} from "@/actions/guest-posting.action";
import type {
  GuestPostCampaign,
  GuestPostPublisher,
  GuestPostSubmission,
} from "@/types/guest-posting.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useUser } from "@clerk/nextjs";
import {
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  FileText,
  Globe,
  Loader2,
  Plus,
  TrendingUp,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import SidebarLayout from "../page";

export default function GuestPostingDashboard() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [publishers, setPublishers] = useState<GuestPostPublisher[]>([]);
  const [campaigns, setCampaigns] = useState<GuestPostCampaign[]>([]);
  const [submissions, setSubmissions] = useState<GuestPostSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);

      const [publishersRes, campaignsRes, submissionsRes] = await Promise.all([
        getPublishers(),
        getCampaigns(),
        getSubmissions(),
      ]);

      if (publishersRes.success) {
        setPublishers(publishersRes.data || []);
      }

      if (campaignsRes.success) {
        setCampaigns(campaignsRes.data || []);
      }

      if (submissionsRes.success) {
        setSubmissions(submissionsRes.data || []);
      }
    } catch (error: any) {
      console.error("Error fetching guest posting data:", error);
      toast.error("Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchData();
    }
  }, [isLoaded, isSignedIn, user?.id]);

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Guest Posting">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Guest Posting">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  // Calculate stats
  const activePublishers = publishers.filter((p) => p.isActive).length;
  const activeCampaigns = campaigns.filter(
    (c) => c.status === "ACTIVE"
  ).length;
  const totalPublished = submissions.filter(
    (s) => s.status === "PUBLISHED"
  ).length;
  const pendingSubmissions = submissions.filter(
    (s) => s.status === "PITCHED" || s.status === "ACCEPTED"
  ).length;

  const totalSpent = submissions.reduce((sum, s) => sum + (s.cost || 0), 0);
  const totalBacklinks = submissions.reduce(
    (sum, s) => sum + (s.backlinksReceived?.length || 0),
    0
  );

  return (
    <SidebarLayout breadcrumbPage="Guest Posting">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Guest Posting</h1>
            <p className="text-muted-foreground">
              Manage your guest posting campaigns and track submissions
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard/guest-posting/publishers/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Publisher
              </Button>
            </Link>
            <Link href="/dashboard/guest-posting/campaigns/new">
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                New Campaign
              </Button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Active Publishers
                  </CardTitle>
                  <Globe className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{activePublishers}</div>
                  <p className="text-xs text-muted-foreground">
                    {publishers.length} total publishers
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Active Campaigns
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{activeCampaigns}</div>
                  <p className="text-xs text-muted-foreground">
                    {campaigns.length} total campaigns
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Published Posts
                  </CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalPublished}</div>
                  <p className="text-xs text-muted-foreground">
                    {totalBacklinks} backlinks received
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Spent
                  </CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${totalSpent.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pendingSubmissions} pending submissions
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Recent Campaigns */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Recent Campaigns</CardTitle>
                      <CardDescription>
                        Your latest guest posting campaigns
                      </CardDescription>
                    </div>
                    <Link href="/dashboard/guest-posting/campaigns">
                      <Button variant="ghost" size="sm">
                        View All
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {campaigns.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No campaigns yet</p>
                      <Link href="/dashboard/guest-posting/campaigns/new">
                        <Button variant="outline" size="sm" className="mt-4">
                          Create Campaign
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {campaigns.slice(0, 5).map((campaign) => (
                        <Link
                          key={campaign.id}
                          href={`/dashboard/guest-posting/campaigns/${campaign.id}`}
                          className="block p-3 rounded-lg border hover:bg-accent transition-colors"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium">{campaign.name}</h4>
                              <p className="text-sm text-muted-foreground mt-1">
                                {campaign.published} published •{" "}
                                {campaign.submissionsSent} sent
                              </p>
                            </div>
                            <Badge
                              variant={
                                campaign.status === "ACTIVE"
                                  ? "default"
                                  : campaign.status === "COMPLETED"
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {campaign.status}
                            </Badge>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Submissions */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Recent Submissions</CardTitle>
                      <CardDescription>
                        Latest guest post submissions
                      </CardDescription>
                    </div>
                    <Link href="/dashboard/guest-posting/submissions">
                      <Button variant="ghost" size="sm">
                        View All
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {submissions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No submissions yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {submissions.slice(0, 5).map((submission) => (
                        <Link
                          key={submission.id}
                          href={`/dashboard/guest-posting/submissions/${submission.id}`}
                          className="block p-3 rounded-lg border hover:bg-accent transition-colors"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium">{submission.title}</h4>
                              <p className="text-sm text-muted-foreground mt-1">
                                {submission.publisher?.name || "Unknown Publisher"}
                                {submission.publishedUrl && (
                                  <span className="ml-2">• Published</span>
                                )}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <Badge
                                variant={
                                  submission.status === "PUBLISHED"
                                    ? "default"
                                    : submission.status === "ACCEPTED"
                                    ? "secondary"
                                    : submission.status === "REJECTED"
                                    ? "destructive"
                                    : "outline"
                                }
                              >
                                {submission.status}
                              </Badge>
                              {submission.status === "PITCHED" && (
                                <div className="flex items-center text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Waiting
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>
                  Get started with guest posting
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <Link href="/dashboard/guest-posting/publishers">
                    <Card className="hover:bg-accent transition-colors cursor-pointer">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Globe className="h-5 w-5" />
                          Manage Publishers
                        </CardTitle>
                        <CardDescription>
                          Add and manage guest posting publishers
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>

                  <Link href="/dashboard/guest-posting/campaigns">
                    <Card className="hover:bg-accent transition-colors cursor-pointer">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <TrendingUp className="h-5 w-5" />
                          Manage Campaigns
                        </CardTitle>
                        <CardDescription>
                          Create and track outreach campaigns
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>

                  <Link href="/dashboard/guest-posting/submissions">
                    <Card className="hover:bg-accent transition-colors cursor-pointer">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          Track Submissions
                        </CardTitle>
                        <CardDescription>
                          Monitor submission status and results
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </SidebarLayout>
  );
}

