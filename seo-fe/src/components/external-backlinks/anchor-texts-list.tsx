"use client";

import { ExternalBacklinkAnchor } from "@/actions/external-backlinks.action";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, FileText } from "lucide-react";

interface AnchorTextsListProps {
  anchors: ExternalBacklinkAnchor[];
  isLoading: boolean;
}

export function AnchorTextsList({
  anchors,
  isLoading,
}: AnchorTextsListProps) {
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

  if (anchors.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Anchor Texts</CardTitle>
          <CardDescription>
            No anchor texts found. Sync your backlinks to get started.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Anchor Texts</CardTitle>
        <CardDescription>
          {anchors.length} unique anchor text(s) found
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {anchors.map((anchor) => (
            <div
              key={anchor.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
            >
              <div className="flex items-center gap-3 flex-1">
                <FileText className="h-5 w-5 text-gray-400" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">
                    {anchor.anchorText}
                  </div>
                  {anchor.anchorType && (
                    <div className="text-sm text-gray-500 mt-1">
                      Type: {anchor.anchorType}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">
                    {anchor.occurrenceCount}
                  </div>
                  <div className="text-xs text-gray-500">Occurrences</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900">
                    {anchor.referringDomainsCount}
                  </div>
                  <div className="text-xs text-gray-500">Domains</div>
                </div>
                {anchor.averageDomainAuthority && (
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {formatNumber(anchor.averageDomainAuthority)}
                    </div>
                    <div className="text-xs text-gray-500">Avg DA</div>
                  </div>
                )}
                {anchor.anchorType && (
                  <Badge variant="outline">{anchor.anchorType}</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

