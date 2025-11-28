"use client";

import { deleteCampaign, getCampaigns } from "@/actions/guest-posting.action";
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
import type { GuestPostCampaign } from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import { Loader2, Plus, Search, Target, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function CampaignsPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [campaigns, setCampaigns] = useState<GuestPostCampaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [campaignToDelete, setCampaignToDelete] =
    useState<GuestPostCampaign | null>(null);

  const fetchCampaigns = useCallback(async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      const result = await getCampaigns();
      if (result.success) {
        setCampaigns(result.data || []);
      } else {
        toast.error(result.error || "Failed to load campaigns");
      }
    } catch (error: any) {
      console.error("Error fetching campaigns:", error);
      toast.error("Failed to load campaigns");
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchCampaigns();
    }
  }, [isLoaded, isSignedIn, user?.id, fetchCampaigns]);

  const handleDelete = async () => {
    if (!campaignToDelete) return;

    try {
      const result = await deleteCampaign(campaignToDelete.id);
      if (result.success) {
        toast.success("Campaign deleted successfully");
        setDeleteDialogOpen(false);
        setCampaignToDelete(null);
        fetchCampaigns();
      } else {
        toast.error(result.error || "Failed to delete campaign");
      }
    } catch (error: any) {
      console.error("Error deleting campaign:", error);
      toast.error("Failed to delete campaign");
    }
  };

  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "default";
      case "COMPLETED":
        return "secondary";
      case "PAUSED":
        return "outline";
      default:
        return "outline";
    }
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Campaigns">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Campaigns">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Campaigns">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
            <p className="text-muted-foreground">
              Manage your guest posting campaigns
            </p>
          </div>
          <Link href="/dashboard/guest-posting/campaigns/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Campaign
            </Button>
          </Link>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search campaigns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Target className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {campaigns.length === 0
                  ? "No campaigns yet"
                  : "No campaigns found"}
              </h3>
              <p className="text-muted-foreground text-center mb-4">
                {campaigns.length === 0
                  ? "Get started by creating your first campaign"
                  : "Try adjusting your search query"}
              </p>
              {campaigns.length === 0 && (
                <Link href="/dashboard/guest-posting/campaigns/new">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Campaign
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredCampaigns.map((campaign) => (
              <Card
                key={campaign.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-xl">
                          {campaign.name}
                        </CardTitle>
                        <Badge variant={getStatusColor(campaign.status)}>
                          {campaign.status}
                        </Badge>
                      </div>
                      {campaign.description && (
                        <CardDescription>
                          {campaign.description}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Published
                        </div>
                        <div className="text-2xl font-bold">
                          {campaign.published}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Accepted
                        </div>
                        <div className="text-2xl font-bold">
                          {campaign.accepted}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Sent
                        </div>
                        <div className="text-2xl font-bold">
                          {campaign.submissionsSent}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Rejected
                        </div>
                        <div className="text-2xl font-bold">
                          {campaign.rejected}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">
                          Spent
                        </div>
                        <div className="text-2xl font-bold">
                          ${campaign.totalSpent.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    {/* Progress */}
                    {campaign.targetLinks > 0 && (
                      <div>
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="text-muted-foreground">
                            Progress: {campaign.published} /{" "}
                            {campaign.targetLinks} links
                          </span>
                          <span className="font-medium">
                            {Math.round(
                              (campaign.published / campaign.targetLinks) * 100
                            )}
                            %
                          </span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all"
                            style={{
                              width: `${Math.min(
                                (campaign.published / campaign.targetLinks) *
                                  100,
                                100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Keywords */}
                    {campaign.targetKeywords.length > 0 && (
                      <div>
                        <div className="text-sm text-muted-foreground mb-2">
                          Target Keywords:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {campaign.targetKeywords
                            .slice(0, 5)
                            .map((keyword, idx) => (
                              <Badge key={idx} variant="outline">
                                {keyword}
                              </Badge>
                            ))}
                          {campaign.targetKeywords.length > 5 && (
                            <Badge variant="outline">
                              +{campaign.targetKeywords.length - 5} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2">
                      <Link
                        href={`/dashboard/guest-posting/campaigns/${campaign.id}`}
                        className="flex-1"
                      >
                        <Button variant="outline" size="sm" className="w-full">
                          View Details
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCampaignToDelete(campaign);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Campaign</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{campaignToDelete?.name}</strong>? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setCampaignToDelete(null);
              }}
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
