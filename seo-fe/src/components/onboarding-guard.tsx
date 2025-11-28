"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

interface OnboardingGuardProps {
  children: React.ReactNode;
  onboardingComplete: boolean;
}

export function OnboardingGuard({
  children,
  onboardingComplete,
}: OnboardingGuardProps) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (onboardingComplete && pathname === "/dashboard/onboarding") {
      router.replace("/dashboard/project/content-plan");
      return;
    }

    if (!onboardingComplete && pathname !== "/dashboard/onboarding") {
      router.replace("/dashboard/onboarding");
    }
  }, [onboardingComplete, pathname, router]);

  if (onboardingComplete && pathname === "/dashboard/onboarding") {
    return null;
  }

  if (!onboardingComplete && pathname !== "/dashboard/onboarding") {
    return null;
  }

  return <>{children}</>;
}
