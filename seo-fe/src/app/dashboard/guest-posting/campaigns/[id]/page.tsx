"use client";

import {
  getCampaignAnalytics,
  getCampaignById,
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
import type { GuestPostCampaign } from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Edit, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function CampaignDetailPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const campaignId = params?.id as string;
  const [campaign, setCampaign] = useState<GuestPostCampaign | null>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadCampaign = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await getCampaignById(campaignId);
      if (result.success && result.data) {
        setCampaign(result.data);
      } else {
        toast.error(result.error || "Failed to load campaign");
        router.push("/dashboard/guest-posting/campaigns");
      }
    } catch (error: any) {
      console.error("Error loading campaign:", error);
      toast.error("Failed to load campaign");
      router.push("/dashboard/guest-posting/campaigns");
    } finally {
      setIsLoading(false);
    }
  }, [campaignId, router]);

  const loadAnalytics = useCallback(async () => {
    try {
      const result = await getCampaignAnalytics(campaignId);
      if (result.success && result.data) {
        setAnalytics(result.data);
      }
    } catch (error: any) {
      console.error("Error loading analytics:", error);
    }
  }, [campaignId]);

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id && campaignId) {
      loadCampaign();
      loadAnalytics();
    }
  }, [isLoaded, isSignedIn, user?.id, campaignId, loadCampaign, loadAnalytics]);

  if (!isLoaded || isLoading) {
    return (
      <SidebarLayout breadcrumbPage="Campaign Details">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!campaign) {
    return null;
  }

  const metrics = analytics?.metrics || campaign;

  return (
    <SidebarLayout breadcrumbPage="Campaign Details">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/guest-posting/campaigns">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold tracking-tight">
                  {campaign.name}
                </h1>
                <Badge
                  variant={
                    campaign.status === "ACTIVE" ? "default" : "secondary"
                  }
                >
                  {campaign.status}
                </Badge>
              </div>
              {campaign.description && (
                <p className="text-muted-foreground">{campaign.description}</p>
              )}
            </div>
          </div>
          <Link
            href={`/dashboard/guest-posting/campaigns/new?id=${campaignId}`}
          >
            <Button>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Published</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.published}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Accepted</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.accepted}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {metrics.submissionsSent}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${metrics.totalSpent?.toFixed(2) || "0.00"}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Submissions */}
        {campaign.submissions && campaign.submissions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Submissions</CardTitle>
              <CardDescription>
                {campaign.submissions.length} submission(s) in this campaign
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {campaign.submissions.slice(0, 10).map((submission) => (
                  <Link
                    key={submission.id}
                    href={`/dashboard/guest-posting/submissions/${submission.id}`}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="font-medium">{submission.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {submission.publisher?.name}
                      </div>
                    </div>
                    <Badge
                      variant={
                        submission.status === "PUBLISHED"
                          ? "default"
                          : "outline"
                      }
                    >
                      {submission.status}
                    </Badge>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </SidebarLayout>
  );
}
