"use client";

import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { LayoutDashboard } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ClientClerkButtons() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const clearAllData = useAppStore((state) => state.clearAllData);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      localStorage.removeItem("seo-tool-store");
    }
  }, [isLoaded, isSignedIn, clearAllData]);
  return (
    <div className="flex gap-2">
      <SignedOut>
        <SignInButton fallbackRedirectUrl={"/dashboard/home"}>
          <Button className="cursor-pointer">Login</Button>
        </SignInButton>
        <SignUpButton>
          <Button className="cursor-pointer" variant="outline">
            Signup
          </Button>
        </SignUpButton>
      </SignedOut>

      <SignedIn>
        <UserButton
          appearance={{
            elements: {
              userButtonAvatarBox: "size-8",
            },
          }}
          afterSignOutUrl="/"
        >
          <UserButton.MenuItems>
            <UserButton.Link
              label="Dashboard"
              labelIcon={<LayoutDashboard className="size-4" />}
              href="/dashboard/home"
            />
          </UserButton.MenuItems>
        </UserButton>
      </SignedIn>
    </div>
  );
}
