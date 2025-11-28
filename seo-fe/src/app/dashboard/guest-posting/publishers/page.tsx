"use client";

import {
  deletePublisher,
  enrichPublisherMetrics,
  getPublishers,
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
import type { GuestPostPublisher } from "@/types/guest-posting.types";
import { useUser } from "@clerk/nextjs";
import {
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function PublishersPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [publishers, setPublishers] = useState<GuestPostPublisher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [publisherToDelete, setPublisherToDelete] =
    useState<GuestPostPublisher | null>(null);
  const [enrichingId, setEnrichingId] = useState<string | null>(null);

  const fetchPublishers = useCallback(async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      const result = await getPublishers();
      if (result.success) {
        setPublishers(result.data || []);
      } else {
        toast.error(result.error || "Failed to load publishers");
      }
    } catch (error: any) {
      console.error("Error fetching publishers:", error);
      toast.error("Failed to load publishers");
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchPublishers();
    }
  }, [isLoaded, isSignedIn, user?.id, fetchPublishers]);

  const handleDelete = async () => {
    if (!publisherToDelete) return;

    try {
      const result = await deletePublisher(publisherToDelete.id);
      if (result.success) {
        toast.success("Publisher deleted successfully");
        setDeleteDialogOpen(false);
        setPublisherToDelete(null);
        fetchPublishers();
      } else {
        toast.error(result.error || "Failed to delete publisher");
      }
    } catch (error: any) {
      console.error("Error deleting publisher:", error);
      toast.error("Failed to delete publisher");
    }
  };

  const handleEnrichMetrics = async (publisherId: string) => {
    try {
      setEnrichingId(publisherId);
      const result = await enrichPublisherMetrics(publisherId);
      if (result.success) {
        toast.success("Publisher metrics enriched successfully");
        fetchPublishers();
      } else {
        toast.error(result.error || "Failed to enrich metrics");
      }
    } catch (error: any) {
      console.error("Error enriching metrics:", error);
      toast.error("Failed to enrich metrics");
    } finally {
      setEnrichingId(null);
    }
  };

  const filteredPublishers = publishers.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.niche && p.niche.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Publishers">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Publishers">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Publishers">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Publishers</h1>
            <p className="text-muted-foreground">
              Manage your guest posting publishers
            </p>
          </div>
          <Link href="/dashboard/guest-posting/publishers/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Publisher
            </Button>
          </Link>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search publishers by name, domain, or niche..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredPublishers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Globe className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {publishers.length === 0
                  ? "No publishers yet"
                  : "No publishers found"}
              </h3>
              <p className="text-muted-foreground text-center mb-4">
                {publishers.length === 0
                  ? "Get started by adding your first publisher"
                  : "Try adjusting your search query"}
              </p>
              {publishers.length === 0 && (
                <Link href="/dashboard/guest-posting/publishers/new">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Publisher
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPublishers.map((publisher) => (
              <Card
                key={publisher.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        {publisher.name}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        <a
                          href={publisher.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 hover:underline"
                        >
                          {publisher.domain}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </CardDescription>
                    </div>
                    <Badge
                      variant={publisher.isActive ? "default" : "secondary"}
                    >
                      {publisher.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Metrics */}
                    <div className="flex items-center gap-4 text-sm">
                      {publisher.domainAuthority !== null && (
                        <div>
                          <span className="text-muted-foreground">DA: </span>
                          <span className="font-medium">
                            {publisher.domainAuthority}
                          </span>
                        </div>
                      )}
                      {publisher.domainRank !== null && (
                        <div>
                          <span className="text-muted-foreground">DR: </span>
                          <span className="font-medium">
                            {publisher.domainRank}
                          </span>
                        </div>
                      )}
                      {publisher.niche && (
                        <Badge variant="outline" className="text-xs">
                          {publisher.niche}
                        </Badge>
                      )}
                    </div>

                    {/* Info */}
                    <div className="text-sm text-muted-foreground space-y-1">
                      {publisher.requiresPayment && publisher.priceRange && (
                        <div>Price: {publisher.priceRange}</div>
                      )}
                      {publisher.responseTime && (
                        <div>Response: {publisher.responseTime}</div>
                      )}
                      {publisher._count && (
                        <div>
                          {publisher._count.submissions} submission
                          {publisher._count.submissions !== 1 ? "s" : ""}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2">
                      <Link
                        href={`/dashboard/guest-posting/publishers/${publisher.id}`}
                        className="flex-1"
                      >
                        <Button variant="outline" size="sm" className="w-full">
                          View Details
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEnrichMetrics(publisher.id)}
                        disabled={enrichingId === publisher.id}
                      >
                        {enrichingId === publisher.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPublisherToDelete(publisher);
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
            <DialogTitle>Delete Publisher</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{publisherToDelete?.name}</strong>? This action cannot be
              undone.
              {publisherToDelete?._count &&
                publisherToDelete._count.submissions > 0 && (
                  <div className="mt-2 text-destructive">
                    Warning: This publisher has{" "}
                    {publisherToDelete._count.submissions} submission(s). You
                    cannot delete publishers with existing submissions.
                  </div>
                )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setPublisherToDelete(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={
                publisherToDelete?._count &&
                publisherToDelete._count.submissions > 0
              }
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarLayout>
  );
}
