"use client";

import { getAllBlogs } from "@/actions/content.action";
import {
  createSubmission,
  getCampaigns,
  getPublishers,
} from "@/actions/guest-posting.action";
import SidebarLayout from "@/app/dashboard/page";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import type {
  GuestPostCampaign,
  GuestPostPublisher,
} from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";

function NewSubmissionForm() {
  const { isLoaded, isSignedIn, user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const campaignId = searchParams?.get("campaignId");
  const publisherId = searchParams?.get("publisherId");

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [publishers, setPublishers] = useState<GuestPostPublisher[]>([]);
  const [campaigns, setCampaigns] = useState<GuestPostCampaign[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] =
    useState<GuestPostCampaign | null>(null);

  const [formData, setFormData] = useState({
    publisherId: publisherId || "",
    campaignId: campaignId || "",
    blogId: "",
    title: "",
    proposedTopic: "",
    pitchEmail: "",
    customContent: "",
    cost: "",
    currency: "USD",
    internalNotes: "",
  });

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      loadData();
    }
  }, [isLoaded, isSignedIn, user?.id]);

  useEffect(() => {
    if (formData.campaignId && campaigns.length > 0) {
      const campaign = campaigns.find((c) => c.id === formData.campaignId);
      setSelectedCampaign(campaign || null);
    }
  }, [formData.campaignId, campaigns]);

  const loadData = async () => {
    try {
      setIsLoadingData(true);
      if (!user?.id) return;

      const [publishersRes, campaignsRes, blogsData] = await Promise.all([
        getPublishers(),
        getCampaigns(),
        getAllBlogs(user.id),
      ]);

      if (publishersRes.success) {
        setPublishers(publishersRes.data || []);
      }

      if (campaignsRes.success) {
        setCampaigns(campaignsRes.data || []);
        if (campaignId) {
          const campaign = campaignsRes.data?.find((c) => c.id === campaignId);
          if (campaign) {
            setSelectedCampaign(campaign);
          }
        }
      }

      if (blogsData) {
        setBlogs(blogsData);
      }
    } catch (error: any) {
      console.error("Error loading data:", error);
      toast.error("Failed to load data");
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    if (!formData.publisherId || !formData.title) {
      toast.error("Please fill in required fields");
      return;
    }

    setIsLoading(true);
    try {
      const data = {
        publisherId: formData.publisherId,
        campaignId: formData.campaignId || undefined,
        blogId: formData.blogId || undefined,
        title: formData.title,
        proposedTopic: formData.proposedTopic || undefined,
        pitchEmail: formData.pitchEmail || undefined,
        customContent: formData.customContent || undefined,
        cost: formData.cost ? parseFloat(formData.cost) : undefined,
        currency: formData.currency,
        internalNotes: formData.internalNotes || undefined,
      };

      const result = await createSubmission(data);

      if (result.success) {
        toast.success("Submission created successfully");
        if (formData.campaignId) {
          router.push(
            `/dashboard/guest-posting/campaigns/${formData.campaignId}`
          );
        } else {
          router.push("/dashboard/guest-posting/submissions");
        }
      } else {
        toast.error(result.error || "Failed to create submission");
      }
    } catch (error: any) {
      console.error("Error creating submission:", error);
      toast.error("Failed to create submission");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoaded || isLoadingData) {
    return (
      <SidebarLayout breadcrumbPage="New Submission">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="New Submission">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="New Submission">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard/guest-posting/submissions">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              New Submission
            </h1>
            <p className="text-muted-foreground">
              Create a new guest post submission
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Submission Details</CardTitle>
                <CardDescription>
                  Basic information about the submission
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="publisherId">
                    Publisher <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.publisherId}
                    onValueChange={(value) =>
                      setFormData({ ...formData, publisherId: value })
                    }
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a publisher" />
                    </SelectTrigger>
                    <SelectContent>
                      {publishers.map((publisher) => (
                        <SelectItem key={publisher.id} value={publisher.id}>
                          {publisher.name} ({publisher.domain})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="campaignId">Campaign (Optional)</Label>
                  <Select
                    value={formData.campaignId || undefined}
                    onValueChange={(value) =>
                      setFormData({ ...formData, campaignId: value || "" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a campaign (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {campaigns.map((campaign) => (
                        <SelectItem key={campaign.id} value={campaign.id}>
                          {campaign.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">
                    Title <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="e.g., 10 Best SEO Practices for 2025"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="proposedTopic">Proposed Topic</Label>
                  <Textarea
                    id="proposedTopic"
                    value={formData.proposedTopic}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        proposedTopic: e.target.value,
                      })
                    }
                    placeholder="Brief description of the proposed topic..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Content</CardTitle>
                <CardDescription>
                  Pitch email and custom content (optional)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pitchEmail">Pitch Email</Label>
                  <Textarea
                    id="pitchEmail"
                    value={formData.pitchEmail}
                    onChange={(e) =>
                      setFormData({ ...formData, pitchEmail: e.target.value })
                    }
                    placeholder="Email content for pitching this submission..."
                    rows={5}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customContent">Custom Content</Label>
                  <Textarea
                    id="customContent"
                    value={formData.customContent}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        customContent: e.target.value,
                      })
                    }
                    placeholder="Custom content for the guest post (if different from blog)..."
                    rows={6}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="blogId">Link to Blog (Optional)</Label>
                  <Select
                    value={formData.blogId || undefined}
                    onValueChange={(value) =>
                      setFormData({ ...formData, blogId: value || "" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a blog (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {blogs.map((blog) => (
                        <SelectItem key={blog.id} value={blog.id}>
                          {blog.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
                <CardDescription>Cost and internal notes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="cost">Cost</Label>
                    <Input
                      id="cost"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.cost}
                      onChange={(e) =>
                        setFormData({ ...formData, cost: e.target.value })
                      }
                      placeholder="0.00"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select
                      value={formData.currency}
                      onValueChange={(value) =>
                        setFormData({ ...formData, currency: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="CAD">CAD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="internalNotes">Internal Notes</Label>
                  <Textarea
                    id="internalNotes"
                    value={formData.internalNotes}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        internalNotes: e.target.value,
                      })
                    }
                    placeholder="Internal notes about this submission..."
                    rows={4}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-4">
              <Link href="/dashboard/guest-posting/submissions">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Submission"
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </SidebarLayout>
  );
}

export default function NewSubmissionPage() {
  return (
    <Suspense
      fallback={
        <SidebarLayout breadcrumbPage="New Submission">
          <div className="flex items-center justify-center min-h-[500px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </SidebarLayout>
      }
    >
      <NewSubmissionForm />
    </Suspense>
  );
}
