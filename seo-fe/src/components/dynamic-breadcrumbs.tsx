// src/components/dynamic-breadcrumb.tsx
"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { usePathname } from "next/navigation";

const breadcrumbMap: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/account": "Account",
  "/dashboard/business-settings": "Business Settings",
  "/dashboard/onboarding": "Onboarding",
  "/dashboard/project/all-backlinks": "All Backlinks",
  "/dashboard/project/all-content": "All Content",
  "/dashboard/project/content-plan": "Content Plan",
  "/dashboard/project/settings": "Project Settings",
  "/dashboard/publish-console": "Publish Console",
};

export function DynamicBreadcrumb() {
  const pathname = usePathname();
  const breadcrumbText = breadcrumbMap[pathname] || "Dashboard";

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          <BreadcrumbLink href="/dashboard/project/content-plan">SEO Tool</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="hidden md:block" />
        <BreadcrumbItem>
          <BreadcrumbPage>{breadcrumbText}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
