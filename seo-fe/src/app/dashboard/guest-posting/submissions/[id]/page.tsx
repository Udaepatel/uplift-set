"use client";

import {
  checkIMAPStatus,
  deleteSubmission,
  generatePitchEmail,
  getSubmissionById,
  sendPitchEmail,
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
  ArrowLeft,
  CheckCircle,
  Clock,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  MessageSquare,
  MousePointerClick,
  Send,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function SubmissionDetailPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const params = useParams();
  const router = useRouter();
  const submissionId = params?.id as string;
  const [submission, setSubmission] = useState<GuestPostSubmission | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<string>("");
  const [statusMetadata, setStatusMetadata] = useState({
    publishedUrl: "",
    publishedTitle: "",
    backlinksReceived: "",
    rejectionReason: "",
  });
  const [isGeneratingPitch, setIsGeneratingPitch] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [imapConfigured, setImapConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id && submissionId) {
      loadSubmission();
      checkIMAPConfiguration();
    }
  }, [isLoaded, isSignedIn, user?.id, submissionId]);

  const checkIMAPConfiguration = async () => {
    try {
      const result = await checkIMAPStatus();
      if (result.success && result.data) {
        setImapConfigured(result.data.configured);
      }
    } catch (error) {
      console.error("Error checking IMAP status:", error);
      setImapConfigured(false);
    }
  };

  const loadSubmission = async () => {
    try {
      setIsLoading(true);
      const result = await getSubmissionById(submissionId);
      if (result.success && result.data) {
        setSubmission(result.data);
        setStatusMetadata({
          publishedUrl: result.data.publishedUrl || "",
          publishedTitle: result.data.publishedTitle || "",
          backlinksReceived: result.data.backlinksReceived?.join("\n") || "",
          rejectionReason: result.data.rejectionReason || "",
        });
      } else {
        toast.error(result.error || "Failed to load submission");
        router.push("/dashboard/guest-posting/submissions");
      }
    } catch (error: any) {
      console.error("Error loading submission:", error);
      toast.error("Failed to load submission");
      router.push("/dashboard/guest-posting/submissions");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!submission || !newStatus) return;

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
        submissionId,
        newStatus,
        Object.keys(metadata).length > 0 ? metadata : undefined
      );

      if (result.success) {
        toast.success("Submission status updated");
        setStatusDialogOpen(false);
        setNewStatus("");
        loadSubmission();
      } else {
        toast.error(result.error || "Failed to update status");
      }
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async () => {
    try {
      const result = await deleteSubmission(submissionId);
      if (result.success) {
        toast.success("Submission deleted successfully");
        router.push("/dashboard/guest-posting/submissions");
      } else {
        toast.error(result.error || "Failed to delete submission");
      }
    } catch (error: any) {
      console.error("Error deleting submission:", error);
      toast.error("Failed to delete submission");
    }
  };

  const handleGeneratePitch = async () => {
    if (!submission) return;

    setIsGeneratingPitch(true);
    try {
      const result = await generatePitchEmail(submissionId);
      if (result.success && result.data) {
        toast.success("Pitch email generated successfully!");
        // Update submission with generated pitch
        setSubmission({
          ...submission,
          pitchEmail: result.data.pitchEmail.textContent,
          autoGeneratedPitch: true,
        });
      } else {
        toast.error(result.error || "Failed to generate pitch email");
      }
    } catch (error: any) {
      console.error("Error generating pitch:", error);
      toast.error("Failed to generate pitch email");
    } finally {
      setIsGeneratingPitch(false);
    }
  };

  const handleSendPitch = async () => {
    if (!submission) return;

    if (!submission.pitchEmail) {
      toast.error("Please generate or write a pitch email first");
      return;
    }

    if (!submission.publisher?.contactEmail) {
      toast.error("Publisher contact email is required");
      return;
    }

    setIsSendingEmail(true);
    try {
      const result = await sendPitchEmail(submissionId);
      if (result.success && result.data) {
        toast.success("Pitch email sent successfully!");
        loadSubmission(); // Reload to get updated status
      } else {
        toast.error(result.error || "Failed to send pitch email");
      }
    } catch (error: any) {
      console.error("Error sending pitch:", error);
      toast.error("Failed to send pitch email");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case "REJECTED":
        return <XCircle className="h-5 w-5 text-red-600" />;
      case "PITCHED":
      case "ACCEPTED":
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return null;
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

  if (!isLoaded || isLoading) {
    return (
      <SidebarLayout breadcrumbPage="Submission Details">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!submission) {
    return null;
  }

  return (
    <SidebarLayout breadcrumbPage="Submission Details">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard/guest-posting/submissions">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              {getStatusIcon(submission.status)}
              <div>
                <h1 className="text-3xl font-bold tracking-tight">
                  {submission.title}
                </h1>
                <p className="text-muted-foreground">
                  {submission.publisher?.name || "Unknown Publisher"}
                </p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setNewStatus(submission.status);
                setStatusDialogOpen(true);
              }}
            >
              Update Status
            </Button>
            <Button
              variant="destructive"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </div>
        </div>

        {/* Automation Actions */}
        {submission.status !== "PUBLISHED" && (
          <Card>
            <CardHeader>
              <CardTitle>Automation Actions</CardTitle>
              <CardDescription>
                Use AI-powered automation to streamline your guest posting
                workflow
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Generate Pitch Email */}
                <Button
                  variant="outline"
                  onClick={handleGeneratePitch}
                  disabled={isGeneratingPitch}
                  className="h-auto flex-col gap-2 py-4"
                >
                  {isGeneratingPitch ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Sparkles className="h-5 w-5" />
                  )}
                  <span className="text-sm">
                    {isGeneratingPitch
                      ? "Generating..."
                      : "Generate Pitch Email"}
                  </span>
                </Button>

                {/* Send Pitch Email */}
                <Button
                  variant="outline"
                  onClick={handleSendPitch}
                  disabled={
                    isSendingEmail ||
                    !submission.pitchEmail ||
                    !submission.publisher?.contactEmail
                  }
                  className="h-auto flex-col gap-2 py-4"
                >
                  {isSendingEmail ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                  <span className="text-sm">
                    {isSendingEmail ? "Sending..." : "Send Pitch Email"}
                  </span>
                </Button>
              </div>

              {/* Automation Info */}
              {submission.status === "PITCHED" && submission.emailSentAt && (
                <div className="text-xs text-muted-foreground mt-2">
                  Email replies are checked automatically every 6 hours
                </div>
              )}
              {submission.status === "ACCEPTED" && (
                <div className="text-xs text-muted-foreground mt-2">
                  Published posts are checked automatically daily
                </div>
              )}

              {/* Email Status Indicators */}
              {(submission.emailSentAt ||
                submission.emailOpenedAt ||
                submission.emailClickedAt ||
                submission.emailRepliedAt) && (
                <div className="mt-6 pt-6 border-t">
                  <div className="text-sm font-medium mb-3">Email Status</div>
                  <div className="flex flex-wrap gap-4">
                    {submission.emailSentAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-blue-500" />
                        <span>
                          Sent:{" "}
                          {new Date(
                            submission.emailSentAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {submission.emailOpenedAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <Eye className="h-4 w-4 text-green-500" />
                        <span>
                          Opened:{" "}
                          {new Date(
                            submission.emailOpenedAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {submission.emailClickedAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <MousePointerClick className="h-4 w-4 text-purple-500" />
                        <span>
                          Clicked:{" "}
                          {new Date(
                            submission.emailClickedAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {submission.emailRepliedAt && (
                      <div className="flex items-center gap-2 text-sm">
                        <MessageSquare className="h-4 w-4 text-orange-500" />
                        <span>
                          Replied:{" "}
                          {new Date(
                            submission.emailRepliedAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Auto-generated indicator */}
              {submission.autoGeneratedPitch && (
                <div className="mt-4 text-xs text-muted-foreground flex items-center gap-2">
                  <Sparkles className="h-3 w-3" />
                  <span>Pitch email was AI-generated</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Submission Info */}
          <Card>
            <CardHeader>
              <CardTitle>Submission Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Status</div>
                <Badge
                  variant={getStatusColor(submission.status)}
                  className="mt-1"
                >
                  {submission.status}
                </Badge>
              </div>

              {submission.campaign && (
                <div>
                  <div className="text-sm text-muted-foreground">Campaign</div>
                  <div className="font-medium">{submission.campaign.name}</div>
                </div>
              )}

              {submission.proposedTopic && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Proposed Topic
                  </div>
                  <div className="font-medium">{submission.proposedTopic}</div>
                </div>
              )}

              {submission.cost && (
                <div>
                  <div className="text-sm text-muted-foreground">Cost</div>
                  <div className="font-medium">
                    ${submission.cost.toFixed(2)} {submission.currency || "USD"}
                  </div>
                </div>
              )}

              {submission.pitchSentAt && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Pitch Sent
                  </div>
                  <div className="font-medium">
                    {new Date(submission.pitchSentAt).toLocaleDateString()}
                  </div>
                </div>
              )}

              {submission.publishedAt && (
                <div>
                  <div className="text-sm text-muted-foreground">Published</div>
                  <div className="font-medium">
                    {new Date(submission.publishedAt).toLocaleDateString()}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Publisher Info */}
          <Card>
            <CardHeader>
              <CardTitle>Publisher Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-sm text-muted-foreground">Publisher</div>
                <div className="font-medium">
                  {submission.publisher?.name || "Unknown"}
                </div>
              </div>

              {submission.publisher?.websiteUrl && (
                <div>
                  <div className="text-sm text-muted-foreground">Website</div>
                  <a
                    href={submission.publisher.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    {submission.publisher.websiteUrl}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              )}

              {submission.publisher?.domainAuthority !== null &&
                submission.publisher?.domainAuthority !== undefined && (
                  <div>
                    <div className="text-sm text-muted-foreground">
                      Domain Authority
                    </div>
                    <div className="font-medium">
                      {submission.publisher.domainAuthority}
                    </div>
                  </div>
                )}

              {submission.blog && (
                <div>
                  <div className="text-sm text-muted-foreground">
                    Linked Blog
                  </div>
                  <div className="font-medium">{submission.blog.title}</div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Published Post Info */}
          {submission.publishedUrl && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Published Post</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-2">
                    Published URL
                  </div>
                  <a
                    href={submission.publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-primary hover:underline"
                  >
                    {submission.publishedUrl}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>

                {submission.publishedTitle && (
                  <div>
                    <div className="text-sm text-muted-foreground">
                      Published Title
                    </div>
                    <div className="font-medium">
                      {submission.publishedTitle}
                    </div>
                  </div>
                )}

                {submission.backlinksReceived.length > 0 && (
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">
                      Backlinks Received ({submission.backlinksReceived.length})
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
              </CardContent>
            </Card>
          )}

          {/* Rejection Info */}
          {submission.status === "REJECTED" && submission.rejectionReason && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Rejection Reason</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">
                  {submission.rejectionReason}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Content */}
          {(submission.proposedTopic ||
            submission.pitchEmail ||
            submission.customContent) && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Content</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {submission.pitchEmail && (
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">
                      Pitch Email
                    </div>
                    <div className="whitespace-pre-wrap bg-muted p-4 rounded-md">
                      {submission.pitchEmail}
                    </div>
                  </div>
                )}

                {submission.customContent && (
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">
                      Custom Content
                    </div>
                    <div className="whitespace-pre-wrap bg-muted p-4 rounded-md">
                      {submission.customContent}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Internal Notes */}
          {submission.internalNotes && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Internal Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">
                  {submission.internalNotes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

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
                setNewStatus("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate}>Update Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Submission</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this submission? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarLayout>
  );
}
