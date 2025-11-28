import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export const dynamic = 'force-dynamic';

export default async function WordPressAuthPage({
  searchParams,
}: {
  searchParams: { redirect_uri?: string; state?: string };
}) {
  const user = await currentUser();

  if (!user) {
    // Redirect to Clerk login
    const signInUrl = `/sign-in?redirect_url=${encodeURIComponent(
      `/auth/wordpress?redirect_uri=${encodeURIComponent(
        searchParams.redirect_uri || ""
      )}&state=${encodeURIComponent(searchParams.state || "")}`
    )}`;
    redirect(signInUrl);
  }

  // User is logged in, redirect to backend callback
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://seotoolstaging.site";
  const callbackUrl = `${backendUrl}/api/v1/auth/wordpress/callback?` +
    `code=auth_success&` +
    `state=${encodeURIComponent(searchParams.state || "")}&` +
    `redirect_uri=${encodeURIComponent(searchParams.redirect_uri || "")}&` +
    `userId=${user.id}`;

  redirect(callbackUrl);
}

