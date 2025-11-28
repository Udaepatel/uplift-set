"use client";

import { GMBConnectionCard } from "@/components/gmb-connection-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { useUser } from "@clerk/nextjs";
import axios from "axios";
import {
  Building2,
  CheckCircle,
  ExternalLink,
  Globe,
  Settings,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SidebarLayout from "../page";

interface IntegrationStatus {
  gmb: {
    isConnected: boolean;
    businessName?: string;
    lastSyncAt?: string;
  };
  wordpress: {
    isConnected: boolean;
    websiteUrl?: string;
    lastSyncAt?: string;
  };
}

export default function IntegrationsPage() {
  const router = useRouter();
  const { user } = useUser();
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus>(
    {
      gmb: { isConnected: false },
      wordpress: { isConnected: false },
    }
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchIntegrationStatus();
    }
  }, [user?.id]);

  const fetchIntegrationStatus = async () => {
    try {
      setIsLoading(true);

      // Fetch GMB status
      const gmbResponse = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/google-my-business/status`,
        { userId: user?.id }
      );

      // Fetch WordPress status (you'll need to implement this endpoint)
      // const wpResponse = await axios.post(
      //   `${BASE_BACKEND_URL}/api/v1/wordpress/status`,
      //   { userId: user?.id }
      // );

      setIntegrationStatus({
        gmb: {
          isConnected:
            gmbResponse.data.success && gmbResponse.data.data?.isActive,
          businessName: gmbResponse.data.data?.businessName,
          lastSyncAt: gmbResponse.data.data?.lastSyncAt,
        },
        wordpress: {
          isConnected: false, // Update when WordPress status endpoint is implemented
          websiteUrl: undefined,
          lastSyncAt: undefined,
        },
      });
    } catch (error) {
      console.error("Error fetching integration status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGMBConnect = async () => {
    if (!user?.id) return;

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
    }
  };

  const handleGMBDisconnect = async () => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/google-my-business/disconnect`,
        { userId: user?.id }
      );

      if (response.data.success) {
        setIntegrationStatus((prev) => ({
          ...prev,
          gmb: { isConnected: false },
        }));
      }
    } catch (error) {
      console.error("Error disconnecting GMB:", error);
    }
  };

  const handleWordPressConnect = () => {
    // Navigate to WordPress setup or open modal
    router.push("/dashboard/publish-console");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Integrations">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Integrations
          </h1>
          <p className="text-gray-600">
            Connect your accounts to unlock powerful automation features
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Google My Business Integration */}
          <GMBConnectionCard
            isConnected={integrationStatus.gmb.isConnected}
            businessName={integrationStatus.gmb.businessName}
            lastSyncAt={integrationStatus.gmb.lastSyncAt}
            onConnect={handleGMBConnect}
            onDisconnect={handleGMBDisconnect}
          />

          {/* WordPress Integration */}
          <Card className="border-2 border-dashed border-gray-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-600" />
                WordPress
              </CardTitle>
              <CardDescription>
                Connect your WordPress site to automatically publish content
              </CardDescription>
            </CardHeader>
            <CardContent>
              {integrationStatus.wordpress.isConnected ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">Connected</span>
                  </div>
                  {integrationStatus.wordpress.websiteUrl && (
                    <p className="text-sm text-gray-600">
                      Connected to:{" "}
                      <span className="font-medium">
                        {integrationStatus.wordpress.websiteUrl}
                      </span>
                    </p>
                  )}
                  {integrationStatus.wordpress.lastSyncAt && (
                    <p className="text-xs text-gray-500">
                      Last synced:{" "}
                      {new Date(
                        integrationStatus.wordpress.lastSyncAt
                      ).toLocaleDateString()}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <Settings className="h-4 w-4 mr-2" />
                      Manage
                    </Button>
                    <Button variant="outline" size="sm">
                      Disconnect
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold">Benefits of connecting:</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Automatically publish blog posts</li>
                      <li>• Sync content and media</li>
                      <li>• Manage posts from dashboard</li>
                      <li>• Track publishing performance</li>
                    </ul>
                  </div>
                  <Button onClick={handleWordPressConnect} className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Connect WordPress
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Integration Status Overview */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Integration Status</CardTitle>
            <CardDescription>
              Overview of your connected services and their status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="font-medium">Google My Business</p>
                    <p className="text-sm text-gray-600">
                      Local SEO and review management
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    integrationStatus.gmb.isConnected ? "default" : "secondary"
                  }
                >
                  {integrationStatus.gmb.isConnected
                    ? "Connected"
                    : "Not Connected"}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="font-medium">WordPress</p>
                    <p className="text-sm text-gray-600">
                      Content publishing and management
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    integrationStatus.wordpress.isConnected
                      ? "default"
                      : "secondary"
                  }
                >
                  {integrationStatus.wordpress.isConnected
                    ? "Connected"
                    : "Not Connected"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
