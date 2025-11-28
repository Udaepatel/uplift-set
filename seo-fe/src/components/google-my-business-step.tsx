"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useUser } from "@clerk/nextjs";
import { Building2, CheckCircle, ExternalLink, Loader2 } from "lucide-react";
import { useState } from "react";

interface GoogleMyBusinessStepProps {
  onNext: () => void;
  onSkip: () => void;
  isConnected: boolean;
  onConnectionChange: (connected: boolean) => void;
}

export function GoogleMyBusinessStep({
  onNext,
  onSkip,
  isConnected,
  onConnectionChange,
}: GoogleMyBusinessStepProps) {
  const { user } = useUser();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleGMBConnect = async () => {
    if (!user?.id) return;

    setIsConnecting(true);
    try {
      // Redirect to Google OAuth
      const authUrl =
        `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID}&` +
        `redirect_uri=${process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI}&` +
        `scope=https://www.googleapis.com/auth/business.manage&` +
        `response_type=code&` +
        `access_type=offline&` +
        `state=${user.id}`;

      window.location.href = authUrl;
    } catch (error) {
      console.error("GMB connection error:", error);
      setIsConnecting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <Building2 className="h-12 w-12 mx-auto text-blue-600" />
        <h2 className="text-2xl font-bold">Connect Google My Business</h2>
        <p className="text-gray-600">
          Link your Google My Business profile to automatically post updates and
          manage reviews
        </p>
      </div>

      <Card className="border-2 border-dashed border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isConnected ? (
              <>
                <CheckCircle className="h-5 w-5 text-green-600" />
                Google My Business Connected
              </>
            ) : (
              <>
                <Building2 className="h-5 w-5 text-blue-600" />
                Connect Your Business Profile
              </>
            )}
          </CardTitle>
          <CardDescription>
            {isConnected
              ? "Your Google My Business profile is connected and ready to use"
              : "This step is optional. You can connect later from your dashboard."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isConnected ? (
            <>
              <div className="space-y-3">
                <h4 className="font-semibold">
                  What you can do with GMB integration:
                </h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Automatically post blog updates to your GMB profile
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Manage and respond to customer reviews
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Update business hours and contact information
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    Track local SEO performance
                  </li>
                </ul>
              </div>

              <Button
                onClick={handleGMBConnect}
                className="w-full"
                size="lg"
                disabled={isConnecting}
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Connect Google My Business
                  </>
                )}
              </Button>
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-green-600 font-medium">
                ✅ Successfully Connected!
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Your GMB profile is now integrated with your SEO tool
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <Button variant="outline" onClick={onSkip} className="flex-1">
              {isConnected ? "Continue" : "Skip for Now"}
            </Button>
            {isConnected && (
              <Button onClick={onNext} className="flex-1">
                Continue to WordPress
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
