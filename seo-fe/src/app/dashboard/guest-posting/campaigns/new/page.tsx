"use client";

import {
  createCampaign,
  updateCampaign,
  getCampaignById,
} from "@/actions/guest-posting.action";
import type { GuestPostCampaign } from "@/types/guest-posting.types";
import { getBusinessInfo } from "@/actions/business.action";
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
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, Suspense } from "react";
import { toast } from "sonner";
import SidebarLayout from "@/app/dashboard/page";

function NewCampaignForm() {
  const { isLoaded, isSignedIn, user } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const campaignId = searchParams?.get("id");
  const [businessId, setBusinessId] = useState<string>("");

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCampaign, setIsLoadingCampaign] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    targetKeywords: "",
    targetNiche: "",
    minDomainAuthority: "",
    maxBudget: "",
    targetLinks: "10",
    startDate: "",
    endDate: "",
  });

  const loadBusiness = useCallback(async () => {
    if (!user?.id) return;
    try {
      const business = await getBusinessInfo(user.id);
      if (business) {
        setBusinessId(business.id);
      }
    } catch (error) {
      console.error("Error loading business:", error);
    }
  }, [user?.id]);

  const loadCampaign = useCallback(async () => {
    if (!campaignId) return;

    try {
      setIsLoadingCampaign(true);
      const result = await getCampaignById(campaignId);
      if (result.success && result.data) {
        const camp = result.data;
        setFormData({
          name: camp.name,
          description: camp.description || "",
          targetKeywords: camp.targetKeywords.join(", "),
          targetNiche: camp.targetNiche || "",
          minDomainAuthority: camp.minDomainAuthority?.toString() || "",
          maxBudget: camp.maxBudget?.toString() || "",
          targetLinks: camp.targetLinks.toString(),
          startDate: camp.startDate
            ? new Date(camp.startDate).toISOString().split("T")[0]
            : "",
          endDate: camp.endDate
            ? new Date(camp.endDate).toISOString().split("T")[0]
            : "",
        });
        if (camp.businessId) {
          setBusinessId(camp.businessId);
        }
      }
    } catch (error: any) {
      console.error("Error loading campaign:", error);
      toast.error("Failed to load campaign");
    } finally {
      setIsLoadingCampaign(false);
    }
  }, [campaignId]);

  // Get business ID
  useEffect(() => {
    if (user?.id) {
      loadBusiness();
    }
  }, [user?.id, loadBusiness]);

  // Load campaign if editing
  useEffect(() => {
    if (campaignId && user?.id) {
      loadCampaign();
    }
  }, [campaignId, user?.id, loadCampaign]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !businessId) {
      toast.error("Business information not loaded");
      return;
    }

    if (!formData.name) {
      toast.error("Please fill in campaign name");
      return;
    }

    setIsLoading(true);
    try {
      const data = {
        businessId,
        name: formData.name,
        description: formData.description || undefined,
        targetKeywords: formData.targetKeywords
          ? formData.targetKeywords.split(",").map((k) => k.trim())
          : undefined,
        targetNiche: formData.targetNiche || undefined,
        minDomainAuthority: formData.minDomainAuthority
          ? parseInt(formData.minDomainAuthority)
          : undefined,
        maxBudget: formData.maxBudget ? parseFloat(formData.maxBudget) : undefined,
        targetLinks: parseInt(formData.targetLinks) || 10,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
      };

      let result;
      if (campaignId) {
        result = await updateCampaign(campaignId, data);
      } else {
        result = await createCampaign(data);
      }

      if (result.success) {
        toast.success(
          campaignId
            ? "Campaign updated successfully"
            : "Campaign created successfully"
        );
        router.push("/dashboard/guest-posting/campaigns");
      } else {
        toast.error(result.error || "Failed to save campaign");
      }
    } catch (error: any) {
      console.error("Error saving campaign:", error);
      toast.error("Failed to save campaign");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage={campaignId ? "Edit Campaign" : "New Campaign"}>
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage={campaignId ? "Edit Campaign" : "New Campaign"}>
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  if (isLoadingCampaign) {
    return (
      <SidebarLayout breadcrumbPage={campaignId ? "Edit Campaign" : "New Campaign"}>
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage={campaignId ? "Edit Campaign" : "New Campaign"}>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/guest-posting/campaigns">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {campaignId ? "Edit Campaign" : "New Campaign"}
            </h1>
            <p className="text-muted-foreground">
              {campaignId
                ? "Update campaign settings"
                : "Create a new guest posting campaign"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Details</CardTitle>
                <CardDescription>Basic information about your campaign</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    Campaign Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="e.g., Q1 2025 SEO Guest Posting"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Campaign description..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="targetKeywords">Target Keywords</Label>
                  <Input
                    id="targetKeywords"
                    value={formData.targetKeywords}
                    onChange={(e) =>
                      setFormData({ ...formData, targetKeywords: e.target.value })
                    }
                    placeholder="keyword1, keyword2, keyword3"
                  />
                  <p className="text-xs text-muted-foreground">
                    Comma-separated list of keywords to target
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="targetNiche">Target Niche</Label>
                  <Input
                    id="targetNiche"
                    value={formData.targetNiche}
                    onChange={(e) =>
                      setFormData({ ...formData, targetNiche: e.target.value })
                    }
                    placeholder="e.g., SEO, Marketing, Tech"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Campaign Settings</CardTitle>
                <CardDescription>Goals and constraints</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="minDomainAuthority">Minimum Domain Authority</Label>
                    <Input
                      id="minDomainAuthority"
                      type="number"
                      min="0"
                      max="100"
                      value={formData.minDomainAuthority}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          minDomainAuthority: e.target.value,
                        })
                      }
                      placeholder="20"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="targetLinks">Target Links</Label>
                    <Input
                      id="targetLinks"
                      type="number"
                      min="1"
                      value={formData.targetLinks}
                      onChange={(e) =>
                        setFormData({ ...formData, targetLinks: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxBudget">Maximum Budget (per post)</Label>
                  <Input
                    id="maxBudget"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.maxBudget}
                    onChange={(e) =>
                      setFormData({ ...formData, maxBudget: e.target.value })
                    }
                    placeholder="100.00"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) =>
                        setFormData({ ...formData, startDate: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) =>
                        setFormData({ ...formData, endDate: e.target.value })
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-4">
              <Link href="/dashboard/guest-posting/campaigns">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isLoading || !businessId}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : campaignId ? (
                  "Update Campaign"
                ) : (
                  "Create Campaign"
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </SidebarLayout>
  );
}

export default function NewCampaignPage() {
  return (
    <Suspense
      fallback={
        <SidebarLayout breadcrumbPage="New Campaign">
          <div className="flex items-center justify-center min-h-[500px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </SidebarLayout>
      }
    >
      <NewCampaignForm />
    </Suspense>
  );
}

