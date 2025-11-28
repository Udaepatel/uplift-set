"use client";

import { GMBConnectionCard } from "@/components/gmb-connection-card";
import { GMBDashboard } from "@/components/gmb-dashboard";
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
import { Building2, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import SidebarLayout from "../page";

interface GMBConnectionStatus {
  id: string;
  isActive: boolean;
  businessName?: string;
  businessAddress?: string;
  lastSyncAt?: string;
  createdAt: string;
}

export default function GoogleMyBusinessPage() {
  const { user } = useUser();
  const [connectionStatus, setConnectionStatus] =
    useState<GMBConnectionStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchConnectionStatus();
    }
  }, [user?.id]);

  const fetchConnectionStatus = async () => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/google-my-business/status`,
        { userId: user?.id }
      );

      if (response.data.success) {
        setConnectionStatus(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching GMB connection status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async () => {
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

  const handleDisconnect = async () => {
    try {
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/google-my-business/disconnect`,
        { userId: user?.id }
      );

      if (response.data.success) {
        setConnectionStatus(null);
      }
    } catch (error) {
      console.error("Error disconnecting GMB:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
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
    <SidebarLayout breadcrumbPage="Google My Business">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Google My Business
          </h1>
          <p className="text-gray-600">
            Manage your Google My Business profile, posts, and reviews
          </p>
        </div>

        {connectionStatus?.isActive ? (
          <GMBDashboard />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GMBConnectionCard
              isConnected={false}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
            />

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-blue-600" />
                  Getting Started
                </CardTitle>
                <CardDescription>
                  Learn how to make the most of your Google My Business
                  integration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <h4 className="font-semibold">What you can do:</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>
                        Automatically post blog updates to your GMB profile
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>Manage and respond to customer reviews</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>Update business hours and contact information</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>Track local SEO performance and insights</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      <span>
                        Create and schedule posts for better engagement
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-semibold mb-2">Need help?</h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Check out our documentation or contact support for
                    assistance.
                  </p>
                  <Button variant="outline" size="sm">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View Documentation
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
