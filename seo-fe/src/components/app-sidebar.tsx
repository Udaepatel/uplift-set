"use client";
import * as React from "react";

import { SearchForm } from "@/components/search-form";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { VersionSwitcher } from "@/components/version-switcher";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavUser } from "./nav-user";

const data = {
  versions: ["1.0.1", "1.1.0-alpha", "2.0.0-beta1"],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      items: [
        {
          title: "Home",
          url: "/home",
        },
      ],
    },
    {
      title: "Setup",
      url: "/dashboard",
      items: [
        {
          title: "Business Settings",
          url: "/business-settings",
        },
        {
          title: "Publish Console",
          url: "/publish-console",
        },
      ],
    },
    {
      title: "Project",
      url: "/dashboard/project",
      items: [
        {
          title: "Content Plan",
          url: "/content-plan",
        },
        {
          title: "All Content",
          url: "/all-content",
        },
        {
          title: "All Backlinks",
          url: "/all-backlinks",
        },
        // {
        //   title: "External Backlinks",
        //   url: "/external-backlinks",
        // },
        {
          title: "Settings",
          url: "/settings",
        },
      ],
    },
    // {
    //   title: "Guest Posting",
    //   url: "/dashboard",
    //   items: [
    //     {
    //       title: "Overview",
    //       url: "/guest-posting",
    //     },
    //     {
    //       title: "Discover",
    //       url: "/guest-posting/discover",
    //     },
    //     {
    //       title: "Publishers",
    //       url: "/guest-posting/publishers",
    //     },
    //     {
    //       title: "Campaigns",
    //       url: "/guest-posting/campaigns",
    //     },
    //     {
    //       title: "Submissions",
    //       url: "/guest-posting/submissions",
    //     },
    //   ],
    // },
    // {
    //   title: "Integrations",
    //   url: "/dashboard",
    //   items: [
    //     {
    //       title: "Google My Business",
    //       url: "/google-my-business",
    //     },
    //     {
    //       title: "All Integrations",
    //       url: "/integrations",
    //     },
    //   ],
    // },
    {
      title: "Account",
      url: "/dashboard/account",
      items: [
        {
          title: "Billing",
          url: "#",
        },
      ],
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathName = usePathname();

  return (
    <Sidebar {...props}>
      <SidebarHeader>
        <VersionSwitcher
          versions={data.versions}
          defaultVersion={data.versions[0]}
        />
        <SearchForm />
      </SidebarHeader>
      <SidebarContent>
        {data.navMain.map((item) => {
          const groupUrl = `${item.url}`;
          return (
            <SidebarGroup key={item.title}>
              <SidebarGroupLabel>{item.title}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {item.items.map((item) => {
                    const fullUrl = `${groupUrl}${item.url}`;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          isActive={pathName === fullUrl}
                        >
                          <Link href={`${groupUrl}${item.url}`}>
                            {item.title}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>
      <SidebarRail />
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
