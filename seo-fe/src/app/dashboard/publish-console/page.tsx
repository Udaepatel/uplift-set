"use client";

import {
  getPublishingIntegrations,
  type PublishingIntegration,
} from "@/actions/publishing.action";
import { CustomApiConnection } from "@/components/publishing/custom-api-connection";
import { FramerConnection } from "@/components/publishing/framer-connection";
import { ShopifyConnection } from "@/components/publishing/shopify-connection";
import { WebflowConnection } from "@/components/publishing/webflow-connection";
import { WixConnection } from "@/components/publishing/wix-connection";
import { WordPressConnection } from "@/components/publishing/wordpress-connection";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { useUser } from "@clerk/nextjs";
import {
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Package,
  ShoppingBag,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import SidebarLayout from "../page";

function PublishConsoleForm() {
  const { isLoaded, isSignedIn, user } = useUser();
  const searchParams = useSearchParams();
  const [integrations, setIntegrations] = useState<PublishingIntegration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [autoPublish, setAutoPublish] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("wordpress");

  const fetchIntegrations = async () => {
    if (!user?.id) return;

    try {
      const result = await getPublishingIntegrations(user.id);
      if (result.success) {
        // Type assertion to handle backend string types
        const fetchedIntegrations =
          result.integrations as PublishingIntegration[];
        setIntegrations(fetchedIntegrations);

        // Set autoPublish state based on whether any integration has it enabled
        const hasAutoPublishEnabled = fetchedIntegrations.some(
          (integration) => integration.autoPublish === true
        );
        setAutoPublish(hasAutoPublishEnabled);
      }
    } catch (error: any) {
      console.error("Error fetching integrations:", error);
      toast.error("Failed to load integrations");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn && user?.id) {
      fetchIntegrations();
    }
  }, [isLoaded, isSignedIn, user?.id]);

  // Handle OAuth redirects to specific tabs
  useEffect(() => {
    const tab = searchParams?.get("tab");
    if (
      tab &&
      ["wordpress", "shopify", "webflow", "framer", "custom", "wix"].includes(
        tab
      )
    ) {
      setActiveTab(tab);
      // Clean up URL after setting tab
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("tab");
        // Keep other query params (like webflow_connected, shopify_connected)
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [searchParams]);

  const getIntegration = (platform: string) => {
    return integrations.find((i) => i.platform === platform) || null;
  };

  const handleAutoPublishToggle = async (checked: boolean) => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Update all integrations' autoPublish setting
      const updatePromises = integrations.map((integration) =>
        fetch(`${BASE_BACKEND_URL}/api/v1/publishing/${integration.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: user.id,
            autoPublish: checked,
          }),
        })
      );

      const results = await Promise.all(updatePromises);

      // Check if all updates succeeded
      const allSuccess = results.every((response) => response.ok);

      if (allSuccess) {
        setAutoPublish(checked);
        toast.success(
          checked
            ? "Auto-publish enabled for all integrations"
            : "Auto-publish disabled for all integrations"
        );
        // Refresh integrations to get updated state
        await fetchIntegrations();
      } else {
        throw new Error("Some integrations failed to update");
      }
    } catch (error: any) {
      console.error("Error updating auto-publish:", error);
      toast.error(error.message || "Failed to update auto-publish setting");
      // Revert the toggle state on error
      setAutoPublish(!checked);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <SidebarLayout breadcrumbPage="Publish Console">
        <div className="flex items-center justify-center min-h-[500px]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!isSignedIn) {
    return (
      <SidebarLayout breadcrumbPage="Publish Console">
        <div className="flex items-center justify-center min-h-[500px]">
          <p className="text-muted-foreground">Please sign in to continue.</p>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumbPage="Publish Console">
      <div className="max-w-6xl mx-auto">
        <div className="border rounded-lg">
          <h1 className="custom-h1 border-b font-semibold p-4">
            Publish Console
          </h1>
          <div className="p-6 space-y-6">
            {/* Auto Publish */}
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <h2 className="font-semibold text-lg">Auto Publish</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Automatically publish articles to your connected platforms
                  when they are generated.
                </p>
              </div>
              <Switch
                checked={autoPublish}
                onCheckedChange={handleAutoPublishToggle}
                disabled={isLoading || integrations.length === 0}
              />
            </div>

            {/* Plugin/App Availability Banners */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* WordPress Plugin Banner */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 h-full flex flex-col">
                <div className="flex items-start space-x-3 flex-1">
                  <Package className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-blue-900 mb-1">
                      WordPress Plugin Available
                    </h3>
                    <p className="text-sm text-blue-700 mb-3">
                      Install our WordPress plugin for secure OAuth
                      authentication. No need to manage API keys manually! The
                      plugin handles authentication automatically and provides
                      better security.
                    </p>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // Download plugin - you can replace this with actual download link
                          const pluginPath = "/seo-tool-wordpress-plugin.zip"; // Placeholder
                          window.open(pluginPath, "_blank");
                        }}
                        className="bg-white w-full"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download Plugin
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          // Open installation guide
                          window.open(
                            "https://github.com/your-repo/seo-tool-wordpress-plugin#installation",
                            "_blank"
                          );
                        }}
                        className="text-blue-700 hover:text-blue-900 w-full"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Installation Guide
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shopify App Banner */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 h-full flex flex-col">
                <div className="flex items-start space-x-3 flex-1">
                  <ShoppingBag className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-green-900 mb-1">
                      Shopify App Available
                    </h3>
                    <p className="text-sm text-green-700 mb-2">
                      Connect via Shopify App OAuth for automatic authentication
                      and token refresh. More secure than API keys and handles
                      token management automatically.
                    </p>
                    <p className="text-xs text-green-600">
                      Select "Shopify App (Recommended)" in the connection
                      method below.
                    </p>
                  </div>
                </div>
              </div>

              {/* Webflow OAuth Banner */}
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 h-full flex flex-col">
                <div className="flex items-start space-x-3 flex-1">
                  <Globe className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-purple-900 mb-1">
                      Webflow OAuth Available
                    </h3>
                    <p className="text-sm text-purple-700 mb-2">
                      Connect via Webflow OAuth for secure, automatic
                      authentication and token refresh. More secure than API
                      keys and handles token management automatically.
                    </p>
                    <p className="text-xs text-purple-600">
                      Select "OAuth (Recommended)" in the connection method
                      below.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Connections */}
            <div>
              <h2 className="font-semibold text-lg mb-4">
                Connect Your Platforms
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Connect your blog platforms to automatically publish generated
                content. Use plugins/apps for the best experience!
              </p>

              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-6">
                  <TabsTrigger value="wordpress">WordPress</TabsTrigger>
                  <TabsTrigger value="shopify">Shopify</TabsTrigger>
                  <TabsTrigger value="webflow">Webflow</TabsTrigger>
                  <TabsTrigger value="wix">Wix</TabsTrigger>
                  <TabsTrigger value="framer">Framer</TabsTrigger>
                  <TabsTrigger value="custom">Custom API</TabsTrigger>
                </TabsList>

                <TabsContent value="wordpress" className="mt-6">
                  <div className="border rounded-lg p-6">
                    <WordPressConnection
                      integration={getIntegration("WORDPRESS")}
                      userId={user?.id || ""}
                      onUpdate={fetchIntegrations}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="shopify" className="mt-6">
                  <div className="border rounded-lg p-6">
                    <ShopifyConnection
                      integration={getIntegration("SHOPIFY")}
                      userId={user?.id || ""}
                      onUpdate={fetchIntegrations}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="webflow" className="mt-6">
                  <div className="border rounded-lg p-6">
                    <WebflowConnection
                      integration={getIntegration("WEBFLOW")}
                      userId={user?.id || ""}
                      onUpdate={fetchIntegrations}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="wix" className="mt-6">
                  <div className="border rounded-lg p-6">
                    <WixConnection
                      integration={getIntegration("WIX")}
                      userId={user?.id || ""}
                      onUpdate={fetchIntegrations}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="framer" className="mt-6">
                  <div className="border rounded-lg p-6">
                    <FramerConnection
                      integration={getIntegration("FRAMER")}
                      userId={user?.id || ""}
                      onUpdate={fetchIntegrations}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="custom" className="mt-6">
                  <div className="border rounded-lg p-6">
                    <CustomApiConnection
                      integration={getIntegration("CUSTOM_API")}
                      userId={user?.id || ""}
                      onUpdate={fetchIntegrations}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* Connection Status Summary */}
            {integrations.length > 0 && (
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-3">Connection Status</h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {integrations.map((integration) => (
                    <div
                      key={integration.id}
                      className="flex items-center space-x-2 text-sm"
                    >
                      <div
                        className={`h-2 w-2 rounded-full ${
                          integration.isVerified
                            ? "bg-green-500"
                            : "bg-yellow-500"
                        }`}
                      />
                      <span className="capitalize">
                        {integration.platform.toLowerCase().replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}

export default function PublishConsole() {
  return (
    <Suspense
      fallback={
        <SidebarLayout breadcrumbPage="Publish Console">
          <div className="flex items-center justify-center min-h-[500px]">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </SidebarLayout>
      }
    >
      <PublishConsoleForm />
    </Suspense>
  );
}
