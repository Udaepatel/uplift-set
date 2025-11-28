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
import {
  Building2,
  CheckCircle,
  ExternalLink,
  Loader2,
  Settings,
} from "lucide-react";
import { useState } from "react";

interface GMBConnectionCardProps {
  isConnected: boolean;
  businessName?: string;
  lastSyncAt?: string;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function GMBConnectionCard({
  isConnected,
  businessName,
  lastSyncAt,
  onConnect,
  onDisconnect,
}: GMBConnectionCardProps) {
  const { user } = useUser();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const handleConnect = async () => {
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

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    try {
      await onDisconnect();
    } catch (error) {
      console.error("GMB disconnect error:", error);
    } finally {
      setIsDisconnecting(false);
    }
  };

  return (
    <Card className="border-2 border-dashed border-gray-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-blue-600" />
          Google My Business
        </CardTitle>
        <CardDescription>
          Connect your Google My Business profile to manage posts and reviews
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isConnected ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span className="font-medium">Connected</span>
            </div>
            {businessName && (
              <p className="text-sm text-gray-600">
                Connected to:{" "}
                <span className="font-medium">{businessName}</span>
              </p>
            )}
            {lastSyncAt && (
              <p className="text-xs text-gray-500">
                Last synced: {new Date(lastSyncAt).toLocaleDateString()}
              </p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Manage
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnect}
                disabled={isDisconnecting}
              >
                {isDisconnecting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Disconnecting...
                  </>
                ) : (
                  "Disconnect"
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <h4 className="font-semibold">Benefits of connecting:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Automatically post blog updates</li>
                <li>• Manage customer reviews</li>
                <li>• Update business information</li>
                <li>• Track local SEO performance</li>
              </ul>
            </div>
            <Button
              onClick={handleConnect}
              className="w-full"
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
          </div>
        )}
      </CardContent>
    </Card>
  );
}
