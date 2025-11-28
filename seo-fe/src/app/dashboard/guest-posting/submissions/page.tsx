"use client";

import {
  getSubmissions,
  updateSubmissionStatus,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { GuestPostSubmission } from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import {
  CheckCircle,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Search,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function SubmissionsPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [submissions, setSubmissions] = useState<GuestPostSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] =
    useState<GuestPostSubmission | null>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [statusMetadata, setStatusMetadata] = useState({
    publishedUrl: "",
    publishedTitle: "",
    backlinksReceived: "",
    rejectionReason: "",
  });

  const fetchSubmissions = async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      const filters: any = {};
      if (statusFilter !== "all") {
        filters.status = statusFilter;
      }
      const result = await getSubmissions(filters);
      if (result.success) {
        setSubmissions(result.data || []);
      } else {
        toast.error(result.error || "Failed to load submissions");
      }
    } catch (error: any) {
      console.error("Error fetching submissions:", error);
      toast.error("Failed to load submissions");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchSubmissions();
    }
  }, [isLoaded, isSignedIn, user?.id, statusFilter]);

  const handleStatusChange = (submission: GuestPostSubmission) => {
    setSelectedSubmission(submission);
    setNewStatus(submission.status);
    setStatusMetadata({
      publishedUrl: submission.publishedUrl || "",
      publishedTitle: submission.publishedTitle || "",
      backlinksReceived: submission.backlinksReceived?.join("\n") || "",
      rejectionReason: submission.rejectionReason || "",
    });
    setStatusDialogOpen(true);
  };

  const handleStatusUpdate = async () => {
    if (!selectedSubmission || !newStatus) return;

    try {
      const metadata: any = {};

      if (newStatus === "PUBLISHED") {
        if (statusMetadata.publishedUrl) {
          metadata.publishedUrl = statusMetadata.publishedUrl;
        }
        if (statusMetadata.publishedTitle) {
          metadata.publishedTitle = statusMetadata.publishedTitle;
        }
        if (statusMetadata.backlinksReceived) {
          metadata.backlinksReceived = statusMetadata.backlinksReceived
            .split("\n")
            .filter((url) => url.trim());
        }
      } else if (newStatus === "REJECTED" && statusMetadata.rejectionReason) {
        metadata.rejectionReason = statusMetadata.rejectionReason;
      }

      const result = await updateSubmissionStatus(
        selectedSubmission.id,
        newStatus,
        Object.keys(metadata).length > 0 ? metadata : undefined
      );

      if (result.success) {
        toast.success("Submission status updated");
        setStatusDialogOpen(false);
        setSelectedSubmission(null);
        setNewStatus("");
        fetchSubmissions();
      } else {
        toast.error(result.error || "Failed to update status");
      }
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const filteredSubmissions = submissions.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.publisher?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "REJECTED":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "PITCHED":
      case "ACCEPTED":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return "default";
      case "ACCEPTED":
        return "secondary";
      case "REJECTED":
        return "destructive";
      default:
        return "outline";
    }
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Submissions">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Submissions">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Submissions">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Submissions</h1>
            <p className="text-muted-foreground">
              Track your guest post submissions
            </p>
          </div>
          <Link href="/dashboard/guest-posting/submissions/new">
            <Button>Create Submission</Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search submissions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="PITCHED">Pitched</SelectItem>
              <SelectItem value="ACCEPTED">Accepted</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {submissions.length === 0
                  ? "No submissions yet"
                  : "No submissions found"}
              </h3>
              <p className="text-muted-foreground text-center">
                {submissions.length === 0
                  ? "Start creating submissions from your campaigns"
                  : "Try adjusting your filters"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredSubmissions.map((submission) => (
              <Card
                key={submission.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        {getStatusIcon(submission.status)}
                        <Link
                          href={`/dashboard/guest-posting/submissions/${submission.id}`}
                          className="hover:underline"
                        >
                          <CardTitle className="text-lg">
                            {submission.title}
                          </CardTitle>
                        </Link>
                        <Badge variant={getStatusColor(submission.status)}>
                          {submission.status}
                        </Badge>
                      </div>
                      <CardDescription>
                        Publisher: {submission.publisher?.name || "Unknown"}
                        {submission.campaign && (
                          <> • Campaign: {submission.campaign.name}</>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {submission.publishedUrl && (
                      <div>
                        <a
                          href={submission.publishedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-primary hover:underline"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View Published Post
                        </a>
                      </div>
                    )}

                    {submission.backlinksReceived.length > 0 && (
                      <div>
                        <div className="text-sm font-medium mb-2">
                          Backlinks Received:
                        </div>
                        <div className="space-y-1">
                          {submission.backlinksReceived.map((url, idx) => (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block text-sm text-primary hover:underline"
                            >
                              {url}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => handleStatusChange(submission)}
                      >
                        Update Status
                      </Button>

                      {submission.cost && (
                        <div className="text-sm text-muted-foreground ml-auto">
                          Cost: ${submission.cost.toFixed(2)}{" "}
                          {submission.currency}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Status Update Dialog */}
        <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Update Submission Status</DialogTitle>
              <DialogDescription>
                Update the status of this submission
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PITCHED">Pitched</SelectItem>
                    <SelectItem value="ACCEPTED">Accepted</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                    <SelectItem value="EXPIRED">Expired</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {newStatus === "PUBLISHED" && (
                <div className="space-y-4 border-t pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="publishedUrl">Published URL</Label>
                    <Input
                      id="publishedUrl"
                      type="url"
                      placeholder="https://example.com/published-post"
                      value={statusMetadata.publishedUrl}
                      onChange={(e) =>
                        setStatusMetadata({
                          ...statusMetadata,
                          publishedUrl: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="publishedTitle">Published Title</Label>
                    <Input
                      id="publishedTitle"
                      placeholder="Title of the published post"
                      value={statusMetadata.publishedTitle}
                      onChange={(e) =>
                        setStatusMetadata({
                          ...statusMetadata,
                          publishedTitle: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="backlinksReceived">
                      Backlinks Received (one per line)
                    </Label>
                    <Textarea
                      id="backlinksReceived"
                      placeholder="https://example.com/page1&#10;https://example.com/page2"
                      rows={4}
                      value={statusMetadata.backlinksReceived}
                      onChange={(e) =>
                        setStatusMetadata({
                          ...statusMetadata,
                          backlinksReceived: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {newStatus === "REJECTED" && (
                <div className="space-y-2 border-t pt-4">
                  <Label htmlFor="rejectionReason">Rejection Reason</Label>
                  <Textarea
                    id="rejectionReason"
                    placeholder="Reason for rejection..."
                    rows={4}
                    value={statusMetadata.rejectionReason}
                    onChange={(e) =>
                      setStatusMetadata({
                        ...statusMetadata,
                        rejectionReason: e.target.value,
                      })
                    }
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setStatusDialogOpen(false);
                  setSelectedSubmission(null);
                  setNewStatus("");
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleStatusUpdate}>Update Status</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SidebarLayout>
  );
}
