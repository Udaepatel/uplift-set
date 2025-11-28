"use client";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAppStore } from "@/store";
import { UserButton, useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

export function NavUser() {
  const { isMobile } = useSidebar();
  const { isLoaded, isSignedIn, user } = useUser();
  const clearAllData = useAppStore((state) => state.clearAllData);

  // Clear caches when user signs out
  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      localStorage.removeItem("seo-tool-store");
    }
  }, [isLoaded, isSignedIn, clearAllData]);

  if (!isLoaded) {
    return (
      <div className="px-3 py-2 text-sm text-muted-foreground flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading user...
      </div>
    );
  }

  if (!isSignedIn || !user) {
    return (
      <div className="px-3 py-2 text-sm text-muted-foreground">
        Not signed in
      </div>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          className="flex items-center justify-between w-full data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
        >
          <div className="flex flex-col text-left">
            <span className="font-medium text-sm truncate">
              {user.fullName ||
                `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
                "User"}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {user.primaryEmailAddress?.emailAddress || ""}
            </span>
          </div>

          <UserButton
            appearance={{
              elements: {
                avatarBox: "h-8 w-8 rounded-lg",
                userButtonPopoverCard: "rounded-xl shadow-lg",
              },
            }}
            afterSignOutUrl="/"
            fallback="/"
          />
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
