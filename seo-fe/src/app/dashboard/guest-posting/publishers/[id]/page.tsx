"use client";

import {
  getPublisherById,
  getSubmissions,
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
import type {
  GuestPostPublisher,
  GuestPostSubmission,
} from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Edit, ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function PublisherDetailPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const publisherId = params?.id as string;
  const [publisher, setPublisher] = useState<GuestPostPublisher | null>(null);
  const [submissions, setSubmissions] = useState<GuestPostSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadPublisher = useCallback(async () => {
    try {
      setIsLoading(true);
      const [publisherResult, submissionsResult] = await Promise.all([
        getPublisherById(publisherId),
        getSubmissions({ publisherId }),
      ]);

      if (publisherResult.success && publisherResult.data) {
        setPublisher(publisherResult.data);
      } else {
        toast.error(publisherResult.error || "Failed to load publisher");
        router.push("/dashboard/guest-posting/publishers");
      }

      if (submissionsResult.success) {
        setSubmissions(submissionsResult.data || []);
      }
    } catch (error: any) {
      console.error("Error loading publisher:", error);
      toast.error("Failed to load publisher");
      router.push("/dashboard/guest-posting/publishers");
    } finally {
      setIsLoading(false);
    }
  }, [publisherId, router]);

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id && publisherId) {
      loadPublisher();
    }
  }, [isLoaded, isSignedIn, user?.id, publisherId, loadPublisher]);

  if (!isLoaded || isLoading) {
    return (
      <SidebarLayout breadcrumbPage="Publisher Details">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!publisher) {
    return null;
  }

  return (
    <SidebarLayout breadcrumbPage="Publisher Details">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/guest-posting/publishers">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {publisher.name}
              </h1>
              <p className="text-muted-foreground">{publisher.domain}</p>
            </div>
          </div>
          <Link
            href={`/dashboard/guest-posting/publishers/new?id=${publisherId}`}
          >
            <Button>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Publisher Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Website</div>
                <a
                  href={publisher.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-primary hover:underline"
                >
                  {publisher.websiteUrl}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
              {publisher.niche && (
                <div>
                  <div className="text-sm text-muted-foreground">Niche</div>
                  <div className="font-medium">{publisher.niche}</div>
                </div>
              )}
              {publisher.contactEmail && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Contact Email
                  </div>
                  <div className="font-medium">{publisher.contactEmail}</div>
                </div>
              )}
              {publisher.contactName && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Contact Name
                  </div>
                  <div className="font-medium">{publisher.contactName}</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {publisher.domainAuthority !== null && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Domain Authority
                  </div>
                  <div className="text-2xl font-bold">
                    {publisher.domainAuthority}
                  </div>
                </div>
              )}
              {publisher.domainRank !== null && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Domain Rank
                  </div>
                  <div className="text-2xl font-bold">
                    {publisher.domainRank}
                  </div>
                </div>
              )}
              {publisher._count && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Total Submissions
                  </div>
                  <div className="text-2xl font-bold">
                    {publisher._count.submissions}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {publisher.submissionGuidelines && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Submission Guidelines</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">
                  {publisher.submissionGuidelines}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Submissions */}
          {submissions.length > 0 && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Recent Submissions</CardTitle>
                <CardDescription>
                  {submissions.length} submission(s) for this publisher
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {submissions.slice(0, 10).map((submission) => (
                    <Link
                      key={submission.id}
                      href={`/dashboard/guest-posting/submissions/${submission.id}`}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="font-medium">{submission.title}</div>
                        {submission.campaign && (
                          <div className="text-sm text-muted-foreground">
                            Campaign: {submission.campaign.name}
                          </div>
                        )}
                      </div>
                      <Badge
                        variant={
                          submission.status === "PUBLISHED"
                            ? "default"
                            : submission.status === "REJECTED"
                            ? "destructive"
                            : "outline"
                        }
                      >
                        {submission.status}
                      </Badge>
                    </Link>
                  ))}
                </div>
                {submissions.length > 10 && (
                  <div className="mt-4 text-center">
                    <Link href="/dashboard/guest-posting/submissions">
                      <Button variant="outline">View All Submissions</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
