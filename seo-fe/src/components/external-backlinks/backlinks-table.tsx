"use client";

import { ExternalBacklink } from "@/actions/external-backlinks.action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, ExternalLink, ChevronLeft, ChevronRight, Globe } from "lucide-react";

interface BacklinksTableProps {
  backlinks: ExternalBacklink[];
  isLoading: boolean;
  pagination: { page: number; limit: number };
  totalPages: number;
  onPaginationChange: (pagination: { page: number; limit: number }) => void;
}

export function BacklinksTable({
  backlinks,
  isLoading,
  pagination,
  totalPages,
  onPaginationChange,
}: BacklinksTableProps) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default">Active</Badge>;
      case "new":
        return <Badge variant="secondary">New</Badge>;
      case "lost":
        return <Badge variant="destructive">Lost</Badge>;
      case "reviewed":
        return <Badge variant="outline">Reviewed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getLinkTypeBadge = (linkType: string | null) => {
    if (!linkType) return <Badge variant="outline">Unknown</Badge>;
    switch (linkType) {
      case "dofollow":
        return <Badge variant="default">Dofollow</Badge>;
      case "nofollow":
        return <Badge variant="secondary">Nofollow</Badge>;
      case "sponsored":
        return <Badge variant="outline">Sponsored</Badge>;
      case "ugc":
        return <Badge variant="outline">UGC</Badge>;
      default:
        return <Badge variant="outline">{linkType}</Badge>;
    }
  };

  const formatNumber = (num: number | null) => {
    if (num === null || num === undefined) return "N/A";
    return num.toFixed(1);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (backlinks.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Backlinks</CardTitle>
          <CardDescription>
            No backlinks found. Sync your backlinks to get started.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Backlinks</CardTitle>
        <CardDescription>
          {backlinks.length} backlink(s) found
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Source Domain
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Anchor Text
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Domain Authority
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Spam Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {backlinks.map((backlink) => (
                <tr key={backlink.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <Globe className="h-4 w-4 text-gray-400" />
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {backlink.sourceDomain}
                        </div>
                        <div className="text-sm text-gray-500">
                          <a
                            href={backlink.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            View source
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">
                      {backlink.anchorText || "No anchor text"}
                    </div>
                    {backlink.anchorType && (
                      <div className="text-sm text-gray-500">
                        {backlink.anchorType}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getLinkTypeBadge(backlink.linkType)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatNumber(backlink.domainAuthority)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatNumber(backlink.spamScore)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(backlink.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <a
                      href={backlink.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      View
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <div className="text-sm text-gray-700">
              Page {pagination.page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  onPaginationChange({
                    ...pagination,
                    page: Math.max(1, pagination.page - 1),
                  })
                }
                disabled={pagination.page === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  onPaginationChange({
                    ...pagination,
                    page: Math.min(totalPages, pagination.page + 1),
                  })
                }
                disabled={pagination.page === totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

