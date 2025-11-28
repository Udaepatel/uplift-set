import { BASE_BACKEND_URL } from "@/lib/constants";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://seo-fe.vercel.app";

  if (error) {
    console.error("GMB OAuth error:", error);
    return NextResponse.redirect(
      `${baseUrl}/dashboard/google-my-business?error=oauth_error`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard/google-my-business?error=missing_params`
    );
  }

  try {
    // Send the code to backend for token exchange
    const response = await fetch(
      `${BASE_BACKEND_URL}/api/v1/google-my-business/connect`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          userId: state,
        }),
      }
    );

    const result = await response.json();

    if (result.success) {
      return NextResponse.redirect(
        `${baseUrl}/dashboard/google-my-business?connected=true`
      );
    } else {
      console.error("GMB connection failed:", result.message);
      return NextResponse.redirect(
        `${baseUrl}/dashboard/google-my-business?error=connection_failed`
      );
    }
  } catch (error) {
    console.error("GMB OAuth callback error:", error);
    return NextResponse.redirect(
      `${baseUrl}/dashboard/google-my-business?error=callback_error`
    );
  }
}
