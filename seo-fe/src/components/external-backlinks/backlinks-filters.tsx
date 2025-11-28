"use client";

import { BacklinkFilters } from "@/actions/external-backlinks.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { X } from "lucide-react";

interface BacklinksFiltersProps {
  filters: BacklinkFilters;
  onFiltersChange: (filters: BacklinkFilters) => void;
}

export function BacklinksFilters({
  filters,
  onFiltersChange,
}: BacklinksFiltersProps) {
  const handleFilterChange = (key: keyof BacklinkFilters, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value === "" || value === "all" ? undefined : value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== undefined && value !== ""
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Filter backlinks by various criteria</CardDescription>
          </div>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Status Filter */}
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={filters.status || "all"}
              onValueChange={(value) => handleFilterChange("status", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Link Type Filter */}
          <div className="space-y-2">
            <Label htmlFor="linkType">Link Type</Label>
            <Select
              value={filters.linkType || "all"}
              onValueChange={(value) => handleFilterChange("linkType", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="dofollow">Dofollow</SelectItem>
                <SelectItem value="nofollow">Nofollow</SelectItem>
                <SelectItem value="sponsored">Sponsored</SelectItem>
                <SelectItem value="ugc">UGC</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Domain Authority Filter */}
          <div className="space-y-2">
            <Label htmlFor="minDomainAuthority">
              Min Domain Authority
            </Label>
            <Input
              id="minDomainAuthority"
              type="number"
              min="0"
              max="100"
              placeholder="0"
              value={filters.minDomainAuthority || ""}
              onChange={(e) =>
                handleFilterChange(
                  "minDomainAuthority",
                  e.target.value ? Number(e.target.value) : undefined
                )
              }
            />
          </div>

          {/* Spam Score Filter */}
          <div className="space-y-2">
            <Label htmlFor="maxSpamScore">Max Spam Score</Label>
            <Input
              id="maxSpamScore"
              type="number"
              min="0"
              max="100"
              placeholder="100"
              value={filters.maxSpamScore || ""}
              onChange={(e) =>
                handleFilterChange(
                  "maxSpamScore",
                  e.target.value ? Number(e.target.value) : undefined
                )
              }
            />
          </div>

          {/* Source Domain Filter */}
          <div className="space-y-2">
            <Label htmlFor="sourceDomain">Source Domain</Label>
            <Input
              id="sourceDomain"
              type="text"
              placeholder="example.com"
              value={filters.sourceDomain || ""}
              onChange={(e) => handleFilterChange("sourceDomain", e.target.value)}
            />
          </div>

          {/* Anchor Text Filter */}
          <div className="space-y-2">
            <Label htmlFor="anchorText">Anchor Text</Label>
            <Input
              id="anchorText"
              type="text"
              placeholder="Search anchor text..."
              value={filters.anchorText || ""}
              onChange={(e) => handleFilterChange("anchorText", e.target.value)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

