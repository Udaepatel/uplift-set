"use client";

import {
  getExternalAnchorTexts,
  getExternalBacklinkStats,
  getExternalBacklinkSummary,
  getExternalBacklinks,
  getExternalReferringDomains,
  type BacklinkFilters,
  type ExternalBacklink,
  type ExternalBacklinkAnchor,
  type ExternalBacklinkSummary,
  type ExternalReferringDomain,
} from "@/actions/external-backlinks.action";
import { AnchorTextsList } from "@/components/external-backlinks/anchor-texts-list";
import { BacklinksFilters } from "@/components/external-backlinks/backlinks-filters";
import { BacklinksTable } from "@/components/external-backlinks/backlinks-table";
import { ReferringDomainsTable } from "@/components/external-backlinks/referring-domains-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@clerk/nextjs";
import {
  AlertCircle,
  CheckCircle,
  Globe,
  Link as LinkIcon,
  Loader2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import SidebarLayout from "../../page";

export default function ExternalBacklinksPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [summary, setSummary] = useState<ExternalBacklinkSummary | null>(null);
  const [backlinks, setBacklinks] = useState<ExternalBacklink[]>([]);
  const [referringDomains, setReferringDomains] = useState<
    ExternalReferringDomain[]
  >([]);
  const [anchorTexts, setAnchorTexts] = useState<ExternalBacklinkAnchor[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [filters, setFilters] = useState<BacklinkFilters>({});
  const [pagination, setPagination] = useState({ page: 1, limit: 20 });
  const [totalPages, setTotalPages] = useState(1);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);

      const [summaryRes, statsRes, backlinksRes, domainsRes, anchorsRes] =
        await Promise.all([
          getExternalBacklinkSummary(user.id),
          getExternalBacklinkStats(user.id),
          getExternalBacklinks(user.id, filters, pagination),
          getExternalReferringDomains(user.id, 20),
          getExternalAnchorTexts(user.id, 20),
        ]);

      if (summaryRes.success) {
        setSummary(summaryRes.summary);
      }

      if (statsRes.success) {
        setStats(statsRes.stats);
      }

      if (backlinksRes.success) {
        setBacklinks(backlinksRes.backlinks);
        setTotalPages(backlinksRes.pagination.totalPages);
      }

      if (domainsRes.success) {
        setReferringDomains(domainsRes.domains);
      }

      if (anchorsRes.success) {
        setAnchorTexts(anchorsRes.anchors);
      }
    } catch (error: any) {
      console.error("Error fetching backlinks data:", error);
      toast.error(error.message || "Failed to load backlinks data");
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, filters, pagination]);

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchData();
    }
  }, [isLoaded, isSignedIn, user?.id, fetchData]);

  const formatNumber = (num: number | null) => {
    if (num === null || num === undefined) return "N/A";
    return num.toLocaleString();
  };

  const formatPercentage = (num: number | null) => {
    if (num === null || num === undefined) return "N/A";
    return `${num >= 0 ? "+" : ""}${num.toFixed(1)}%`;
  };

  const getSyncStatusBadge = () => {
    if (!summary) return null;

    const status = summary.syncStatus;
    if (status === "completed") {
      return (
        <Badge variant="default" className="bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3 mr-1" />
          Synced
        </Badge>
      );
    }
    if (status === "syncing") {
      return (
        <Badge variant="secondary">
          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
          Syncing...
        </Badge>
      );
    }
    if (status === "failed") {
      return (
        <Badge variant="destructive">
          <AlertCircle className="w-3 h-3 mr-1" />
          Failed
        </Badge>
      );
    }
    return (
      <Badge variant="outline">
        <AlertCircle className="w-3 h-3 mr-1" />
        Pending
      </Badge>
    );
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Project / External Backlinks">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Project / External Backlinks">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Project / External Backlinks">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">External Backlinks</h1>
            <p className="text-muted-foreground mt-1">
              Monitor and analyze backlinks from external websites
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Backlinks are automatically synced daily at 4 AM
            </p>
          </div>
          <div className="flex items-center gap-3">
            {summary && getSyncStatusBadge()}
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Backlinks
                </CardTitle>
                <LinkIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(summary.totalBacklinks)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {summary.dofollowBacklinks || 0} dofollow,{" "}
                  {summary.nofollowBacklinks || 0} nofollow
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Referring Domains
                </CardTitle>
                <Globe className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatNumber(summary.totalReferringDomains)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Unique domains linking to you
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Avg Domain Authority
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary.averageDomainAuthority
                    ? summary.averageDomainAuthority.toFixed(1)
                    : "N/A"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Average DA of linking domains
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Growth Rate
                </CardTitle>
                {summary.growthRate && summary.growthRate >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-500" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                )}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatPercentage(summary.growthRate)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {summary.newBacklinksThisMonth || 0} new,{" "}
                  {summary.lostBacklinksThisMonth || 0} lost this month
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Last Synced Info */}
        {summary && summary.lastSyncedAt && (
          <div className="text-sm text-muted-foreground">
            Last synced: {new Date(summary.lastSyncedAt).toLocaleString()}
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="backlinks">Backlinks</TabsTrigger>
            <TabsTrigger value="domains">Referring Domains</TabsTrigger>
            <TabsTrigger value="anchors">Anchor Texts</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Status Distribution */}
                {stats && stats.statusCounts && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Backlink Status</CardTitle>
                      <CardDescription>Distribution by status</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Active</span>
                          <Badge>{stats.statusCounts.active || 0}</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>New</span>
                          <Badge variant="secondary">
                            {stats.statusCounts.new || 0}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Lost</span>
                          <Badge variant="destructive">
                            {stats.statusCounts.lost || 0}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Reviewed</span>
                          <Badge variant="outline">
                            {stats.statusCounts.reviewed || 0}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Link Type Distribution */}
                {stats && stats.linkTypeCounts && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Link Types</CardTitle>
                      <CardDescription>
                        Distribution by link type
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Dofollow</span>
                          <Badge>{stats.linkTypeCounts.dofollow || 0}</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Nofollow</span>
                          <Badge variant="secondary">
                            {stats.linkTypeCounts.nofollow || 0}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Sponsored</span>
                          <Badge variant="outline">
                            {stats.linkTypeCounts.sponsored || 0}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>UGC</span>
                          <Badge variant="outline">
                            {stats.linkTypeCounts.ugc || 0}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="backlinks" className="space-y-4">
            <BacklinksFilters filters={filters} onFiltersChange={setFilters} />
            <BacklinksTable
              backlinks={backlinks}
              isLoading={isLoading}
              pagination={pagination}
              totalPages={totalPages}
              onPaginationChange={setPagination}
            />
          </TabsContent>

          <TabsContent value="domains" className="space-y-4">
            <ReferringDomainsTable
              domains={referringDomains}
              isLoading={isLoading}
            />
          </TabsContent>

          <TabsContent value="anchors" className="space-y-4">
            <AnchorTextsList anchors={anchorTexts} isLoading={isLoading} />
          </TabsContent>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
