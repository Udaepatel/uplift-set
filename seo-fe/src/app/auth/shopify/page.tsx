"use server";

import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function ShopifyAuthPage({
  searchParams,
}: {
  searchParams: { code?: string; shop?: string; state?: string };
}) {
  const user = await currentUser();

  if (!user) {
    // Redirect to Clerk login
    const currentUrl = new URL(
      searchParams.code
        ? `${process.env.NEXT_PUBLIC_APP_URL || "https://seo-fe.vercel.app"}/auth/shopify?code=${searchParams.code}&shop=${searchParams.shop}&state=${searchParams.state}`
        : `${process.env.NEXT_PUBLIC_APP_URL || "https://seo-fe.vercel.app"}/auth/shopify`
    );
    redirect(`/sign-in?redirect_url=${encodeURIComponent(currentUrl.toString())}`);
  }

  // User is logged in, redirect to backend callback
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://seotoolstaging.site";
  const callbackUrl = `${backendUrl}/api/v1/auth/shopify/callback?` +
    `code=${searchParams.code}&` +
    `shop=${searchParams.shop}&` +
    `state=${searchParams.state}&` +
    `userId=${user.id}`; // Pass Clerk user ID to backend

  redirect(callbackUrl);
}

