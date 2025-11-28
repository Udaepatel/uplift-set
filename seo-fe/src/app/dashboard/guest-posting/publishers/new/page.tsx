"use client";

import {
  createPublisher,
  updatePublisher,
  getPublisherById,
} from "@/actions/guest-posting.action";
import type { GuestPostPublisher } from "@/types/guest-posting.types";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, Suspense } from "react";
import { toast } from "sonner";
import SidebarLayout from "@/app/dashboard/page";

function NewPublisherForm() {
  const { isLoaded, isSignedIn, user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const publisherId = searchParams?.get("id");

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPublisher, setIsLoadingPublisher] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    websiteUrl: "",
    niche: "",
    contactEmail: "",
    contactName: "",
    submissionGuidelines: "",
    minWordCount: "",
    maxWordCount: "",
    requiresPayment: false,
    priceRange: "",
    acceptsLinks: true,
    maxLinksPerPost: "",
    responseTime: "",
    notes: "",
  });

  const loadPublisher = useCallback(async () => {
    if (!publisherId) return;

    try {
      setIsLoadingPublisher(true);
      const result = await getPublisherById(publisherId);
      if (result.success && result.data) {
        const pub = result.data;
        setFormData({
          name: pub.name,
          websiteUrl: pub.websiteUrl,
          niche: pub.niche || "",
          contactEmail: pub.contactEmail || "",
          contactName: pub.contactName || "",
          submissionGuidelines: pub.submissionGuidelines || "",
          minWordCount: pub.minWordCount?.toString() || "",
          maxWordCount: pub.maxWordCount?.toString() || "",
          requiresPayment: pub.requiresPayment,
          priceRange: pub.priceRange || "",
          acceptsLinks: pub.acceptsLinks,
          maxLinksPerPost: pub.maxLinksPerPost?.toString() || "",
          responseTime: pub.responseTime || "",
          notes: pub.notes || "",
        });
      }
    } catch (error: any) {
      console.error("Error loading publisher:", error);
      toast.error("Failed to load publisher");
    } finally {
      setIsLoadingPublisher(false);
    }
  }, [publisherId]);

  // Load publisher if editing
  useEffect(() => {
    if (publisherId && user?.id) {
      loadPublisher();
    }
  }, [publisherId, user?.id, loadPublisher]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    if (!formData.name || !formData.websiteUrl) {
      toast.error("Please fill in required fields");
      return;
    }

    setIsLoading(true);
    try {
      const data = {
        name: formData.name,
        websiteUrl: formData.websiteUrl,
        niche: formData.niche || undefined,
        contactEmail: formData.contactEmail || undefined,
        contactName: formData.contactName || undefined,
        submissionGuidelines: formData.submissionGuidelines || undefined,
        minWordCount: formData.minWordCount
          ? parseInt(formData.minWordCount)
          : undefined,
        maxWordCount: formData.maxWordCount
          ? parseInt(formData.maxWordCount)
          : undefined,
        requiresPayment: formData.requiresPayment,
        priceRange: formData.priceRange || undefined,
        acceptsLinks: formData.acceptsLinks,
        maxLinksPerPost: formData.maxLinksPerPost
          ? parseInt(formData.maxLinksPerPost)
          : undefined,
        responseTime: formData.responseTime || undefined,
        notes: formData.notes || undefined,
      };

      let result;
      if (publisherId) {
        result = await updatePublisher(publisherId, data);
      } else {
        result = await createPublisher(data);
      }

      if (result.success) {
        toast.success(
          publisherId
            ? "Publisher updated successfully"
            : "Publisher created successfully"
        );
        router.push("/dashboard/guest-posting/publishers");
      } else {
        toast.error(result.error || "Failed to save publisher");
      }
    } catch (error: any) {
      console.error("Error saving publisher:", error);
      toast.error("Failed to save publisher");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage={publisherId ? "Edit Publisher" : "New Publisher"}>
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage={publisherId ? "Edit Publisher" : "New Publisher"}>
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  if (isLoadingPublisher) {
    return (
      <SidebarLayout breadcrumbPage={publisherId ? "Edit Publisher" : "New Publisher"}>
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage={publisherId ? "Edit Publisher" : "New Publisher"}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard/guest-posting/publishers">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {publisherId ? "Edit Publisher" : "Add New Publisher"}
            </h1>
            <p className="text-muted-foreground">
              {publisherId
                ? "Update publisher information"
                : "Add a new guest posting publisher to your database"}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Essential details about the publisher
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Publisher Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g., TechCrunch, Moz Blog"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="websiteUrl">
                    Website URL <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    value={formData.websiteUrl}
                    onChange={(e) =>
                      setFormData({ ...formData, websiteUrl: e.target.value })
                    }
                    placeholder="https://example.com"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="niche">Niche/Industry</Label>
                  <Input
                    id="niche"
                    value={formData.niche}
                    onChange={(e) =>
                      setFormData({ ...formData, niche: e.target.value })
                    }
                    placeholder="e.g., SEO, Marketing, Tech"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
                <CardDescription>
                  Contact details for submissions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) =>
                      setFormData({ ...formData, contactEmail: e.target.value })
                    }
                    placeholder="editor@example.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Name</Label>
                  <Input
                    id="contactName"
                    value={formData.contactName}
                    onChange={(e) =>
                      setFormData({ ...formData, contactName: e.target.value })
                    }
                    placeholder="John Doe"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="submissionGuidelines">Submission Guidelines</Label>
                  <Textarea
                    id="submissionGuidelines"
                    value={formData.submissionGuidelines}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        submissionGuidelines: e.target.value,
                      })
                    }
                    placeholder="Guidelines, requirements, etc."
                    rows={4}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Requirements</CardTitle>
                <CardDescription>
                  Guest post requirements and settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="minWordCount">Minimum Word Count</Label>
                    <Input
                      id="minWordCount"
                      type="number"
                      value={formData.minWordCount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          minWordCount: e.target.value,
                        })
                      }
                      placeholder="1000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxWordCount">Maximum Word Count</Label>
                    <Input
                      id="maxWordCount"
                      type="number"
                      value={formData.maxWordCount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          maxWordCount: e.target.value,
                        })
                      }
                      placeholder="3000"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="requiresPayment"
                    checked={formData.requiresPayment}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, requiresPayment: checked })
                    }
                  />
                  <Label htmlFor="requiresPayment">Requires Payment</Label>
                </div>

                {formData.requiresPayment && (
                  <div className="space-y-2">
                    <Label htmlFor="priceRange">Price Range</Label>
                    <Input
                      id="priceRange"
                      value={formData.priceRange}
                      onChange={(e) =>
                        setFormData({ ...formData, priceRange: e.target.value })
                      }
                      placeholder="e.g., $50-$150"
                    />
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <Switch
                    id="acceptsLinks"
                    checked={formData.acceptsLinks}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, acceptsLinks: checked })
                    }
                  />
                  <Label htmlFor="acceptsLinks">Accepts Backlinks</Label>
                </div>

                {formData.acceptsLinks && (
                  <div className="space-y-2">
                    <Label htmlFor="maxLinksPerPost">
                      Maximum Links Per Post
                    </Label>
                    <Input
                      id="maxLinksPerPost"
                      type="number"
                      value={formData.maxLinksPerPost}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          maxLinksPerPost: e.target.value,
                        })
                      }
                      placeholder="2"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="responseTime">Average Response Time</Label>
                  <Input
                    id="responseTime"
                    value={formData.responseTime}
                    onChange={(e) =>
                      setFormData({ ...formData, responseTime: e.target.value })
                    }
                    placeholder="e.g., 2-3 days, 1 week"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
                <CardDescription>Additional notes or information</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Any additional notes..."
                  rows={4}
                />
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-4">
              <Link href="/dashboard/guest-posting/publishers">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : publisherId ? (
                  "Update Publisher"
                ) : (
                  "Create Publisher"
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </SidebarLayout>
  );
}

export default function NewPublisherPage() {
  return (
    <Suspense
      fallback={
        <SidebarLayout breadcrumbPage="New Publisher">
          <div className="flex items-center justify-center min-h-[500px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </SidebarLayout>
      }
    >
      <NewPublisherForm />
    </Suspense>
  );
}

