"use server";

import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function WebflowAuthPage({
  searchParams,
}: {
  searchParams: { code?: string; state?: string; site_id?: string };
}) {
  const user = await currentUser();

  if (!user) {
    // Redirect to Clerk login
    const currentUrl = new URL(
      searchParams.code
        ? `${process.env.NEXT_PUBLIC_APP_URL || "https://seo-fe.vercel.app"}/auth/webflow?code=${searchParams.code}&state=${searchParams.state}&site_id=${searchParams.site_id}`
        : `${process.env.NEXT_PUBLIC_APP_URL || "https://seo-fe.vercel.app"}/auth/webflow`
    );
    redirect(`/sign-in?redirect_url=${encodeURIComponent(currentUrl.toString())}`);
  }

  // User is logged in, redirect to backend callback
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://seotoolstaging.site";
  const callbackUrl = `${backendUrl}/api/v1/auth/webflow/callback?` +
    `code=${searchParams.code}&` +
    `state=${searchParams.state}&` +
    `site_id=${searchParams.site_id}&` +
    `userId=${user.id}`; // Pass Clerk user ID to backend

  redirect(callbackUrl);
}

