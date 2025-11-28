"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, Edit, Trash2, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  connectPublishingIntegration,
  disconnectPublishingIntegration,
  testPublishingConnection,
  type PublishingIntegration,
} from "@/actions/publishing.action";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { Switch } from "@/components/ui/switch";

interface ShopifyConnectionProps {
  integration?: PublishingIntegration | null;
  userId: string;
  onUpdate: () => void;
}

export function ShopifyConnection({
  integration,
  userId,
  onUpdate,
}: ShopifyConnectionProps) {
  const searchParams = useSearchParams();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionMethod, setConnectionMethod] = useState<"API_KEY" | "OAUTH">(
    (integration?.shopifyConnectionMethod as "API_KEY" | "OAUTH") || "API_KEY"
  );

  // Check for OAuth callback success
  useEffect(() => {
    const shopifyConnected = searchParams?.get("shopify_connected");
    if (shopifyConnected === "true") {
      toast.success("Shopify connected successfully via OAuth!");
      onUpdate();
      // Clean up URL
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, [searchParams, onUpdate]);
  const [shopDomain, setShopDomain] = useState(
    integration?.shopifyShopDomain || ""
  );
  const [accessToken, setAccessToken] = useState("");
  const [apiVersion, setApiVersion] = useState(
    integration?.shopifyApiVersion || "2024-01"
  );
  const [blogId, setBlogId] = useState(
    integration?.shopifyBlogId || ""
  );
  const [autoPublish, setAutoPublish] = useState(integration?.autoPublish || false);
  const [publishAs, setPublishAs] = useState<"DRAFT" | "PUBLISH">(
    (integration?.publishAs as "DRAFT" | "PUBLISH") || "PUBLISH"
  );

  // Update autoPublish when integration changes
  useEffect(() => {
    if (integration) {
      setAutoPublish(integration.autoPublish || false);
      setPublishAs((integration.publishAs as "DRAFT" | "PUBLISH") || "PUBLISH");
    }
  }, [integration]);

  const handleConnect = async () => {
    if (connectionMethod === "OAUTH") {
      // OAuth flow - redirect to backend
      if (!shopDomain) {
        toast.error("Please enter your Shopify shop domain");
        return;
      }
      
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://seotoolstaging.site";
      const authUrl = `${backendUrl}/api/v1/auth/shopify/authorize?shop=${encodeURIComponent(shopDomain)}`;
      
      window.location.href = authUrl;
      return;
    }

    // API Key method
    if (!shopDomain || !accessToken) {
      toast.error("Please fill in shop domain and access token");
      return;
    }

    setIsLoading(true);
    try {
      await connectPublishingIntegration({
        userId,
        platform: "SHOPIFY",
        shopifyShopDomain: shopDomain,
        shopifyAccessToken: accessToken,
        shopifyApiVersion: apiVersion,
        shopifyBlogId: blogId || undefined,
        shopifyConnectionMethod: "API_KEY",
        autoPublish: autoPublish,
        publishAs: publishAs,
      });
      toast.success("Shopify connected successfully!");
      setIsEditing(false);
      setAccessToken("");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to connect Shopify");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTest = async () => {
    if (!integration) return;

    setIsLoading(true);
    try {
      const result = await testPublishingConnection(integration.id, userId);
      if (result.success && result.result.success) {
        toast.success("Connection test successful!");
      } else {
        toast.error(result.result.error || "Connection test failed");
      }
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Connection test failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!integration) return;

    if (!confirm("Are you sure you want to disconnect Shopify?")) {
      return;
    }

    setIsLoading(true);
    try {
      await disconnectPublishingIntegration(integration.id, userId);
      toast.success("Shopify disconnected");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to disconnect");
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleAutoPublish = async (checked: boolean) => {
    if (!integration) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(
        `${BASE_BACKEND_URL}/api/v1/publishing/${integration.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: userId,
            autoPublish: checked,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update auto-publish setting");
      }

      setAutoPublish(checked);
      toast.success(checked ? "Auto-publish enabled" : "Auto-publish disabled");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to update auto-publish setting");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublishAsChange = async (value: "DRAFT" | "PUBLISH") => {
    if (!integration) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(
        `${BASE_BACKEND_URL}/api/v1/publishing/${integration.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: userId,
            publishAs: value,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update publish mode");
      }

      setPublishAs(value);
      toast.success(`Publish mode set to ${value}`);
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to update publish mode");
    } finally {
      setIsLoading(false);
    }
  };

  // Check if connected via OAuth
  const isOAuthConnected = integration?.shopifyConnectionMethod === "OAUTH";
  const connectionName = integration?.shopifyOAuthToken?.shopName 
    || integration?.connectionName 
    || integration?.shopifyShopDomain;

  if (integration && !isEditing) {
    return (
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <h3 className="font-medium text-green-800">Shopify Connected</h3>
                <p className="text-sm text-green-600">
                  {connectionName}
                  {isOAuthConnected && (
                    <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                      OAuth
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleTest}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Test"
                )}
              </Button>
              {!isOAuthConnected && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsEditing(true);
                    setShopDomain(integration.shopifyShopDomain || "");
                    setApiVersion(integration.shopifyApiVersion || "2024-01");
                    setBlogId(integration.shopifyBlogId || "");
                    setAccessToken("");
                    setConnectionMethod((integration.shopifyConnectionMethod as "API_KEY" | "OAUTH") || "API_KEY");
                  }}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                disabled={isLoading}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Delete
              </Button>
            </div>
          </div>
        </div>

        {/* Auto-Publish Settings */}
        <div className="bg-white border rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <Label htmlFor="auto-publish" className="text-sm font-medium">
                Auto Publish
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Automatically publish new blog posts to this Shopify store
              </p>
            </div>
            <Switch
              id="auto-publish"
              checked={autoPublish}
              onCheckedChange={handleToggleAutoPublish}
              disabled={isLoading}
            />
          </div>

          {autoPublish && (
            <div className="space-y-2">
              <Label htmlFor="publish-as">Publish As</Label>
              <Select
                value={publishAs}
                onValueChange={(value) => handlePublishAsChange(value as "DRAFT" | "PUBLISH")}
                disabled={isLoading}
              >
                <SelectTrigger id="publish-as">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLISH">Publish Immediately</SelectItem>
                  <SelectItem value="DRAFT">Save as Draft</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Choose whether to publish immediately or save as draft
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="connection-method">Connection Method</Label>
        <Select
          value={connectionMethod}
          onValueChange={(value) => setConnectionMethod(value as "API_KEY" | "OAUTH")}
          disabled={isLoading}
        >
          <SelectTrigger id="connection-method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="OAUTH">Shopify App (Recommended)</SelectItem>
            <SelectItem value="API_KEY">API Key (Legacy)</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {connectionMethod === "OAUTH" 
            ? "Connect via Shopify App for secure, automatic OAuth authentication and token management"
            : "Use API Key for manual token entry (less secure)"}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="shopify-domain">Shop Domain</Label>
        <Input
          id="shopify-domain"
          type="text"
          placeholder="yourstore.myshopify.com"
          value={shopDomain}
          onChange={(e) => setShopDomain(e.target.value)}
          disabled={isLoading}
        />
        <p className="text-xs text-muted-foreground">
          Your Shopify shop domain (e.g., yourstore.myshopify.com)
        </p>
      </div>

      {connectionMethod === "API_KEY" && (
        <div className="space-y-2">
          <Label htmlFor="shopify-token">Admin API Access Token</Label>
          <Input
            id="shopify-token"
            type="password"
            placeholder="Enter your Shopify Admin API access token"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground">
            Create an Admin API access token in Shopify Settings → Apps and sales channels → Develop apps
          </p>
        </div>
      )}

      {connectionMethod === "OAUTH" && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <ExternalLink className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h4 className="font-medium text-blue-900 mb-1">OAuth Connection</h4>
              <p className="text-sm text-blue-700 mb-3">
                Connect via Shopify App for secure, automatic OAuth authentication. 
                This is the recommended method as it's more secure and handles token refresh automatically.
              </p>
              <Button
                onClick={handleConnect}
                disabled={isLoading || !shopDomain}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                size="sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Connect via Shopify App
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="shopify-version">API Version</Label>
        <Select
          value={apiVersion}
          onValueChange={setApiVersion}
          disabled={isLoading}
        >
          <SelectTrigger id="shopify-version">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2024-01">2024-01</SelectItem>
            <SelectItem value="2024-04">2024-04</SelectItem>
            <SelectItem value="2024-07">2024-07</SelectItem>
            <SelectItem value="2024-10">2024-10</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="shopify-blog-id">Blog ID (Optional)</Label>
        <Input
          id="shopify-blog-id"
          type="text"
          placeholder="Leave empty to use default blog"
          value={blogId}
          onChange={(e) => setBlogId(e.target.value)}
          disabled={isLoading}
        />
        <p className="text-xs text-muted-foreground">
          Leave empty to use the default blog. You can find the blog ID in your Shopify admin.
        </p>
      </div>

      {/* Auto-Publish Settings */}
      <div className="bg-muted/30 border rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Label htmlFor="auto-publish-setup" className="text-sm font-medium">
              Auto Publish
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Automatically publish new blog posts to this Shopify store
            </p>
          </div>
          <Switch
            id="auto-publish-setup"
            checked={autoPublish}
            onCheckedChange={setAutoPublish}
            disabled={isLoading}
          />
        </div>

        {autoPublish && (
          <div className="space-y-2">
            <Label htmlFor="publish-as-setup">Publish As</Label>
            <Select
              value={publishAs}
              onValueChange={(value) => setPublishAs(value as "DRAFT" | "PUBLISH")}
              disabled={isLoading}
            >
              <SelectTrigger id="publish-as-setup">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLISH">Publish Immediately</SelectItem>
                <SelectItem value="DRAFT">Save as Draft</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Choose whether to publish immediately or save as draft
            </p>
          </div>
        )}
      </div>

      <div className="flex space-x-2">
        {connectionMethod === "API_KEY" && (
          <Button 
            onClick={handleConnect} 
            disabled={isLoading || !shopDomain || !accessToken}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : isEditing ? (
              "Update Credentials"
            ) : (
              "Connect Shopify"
            )}
          </Button>
        )}
        {isEditing && (
          <Button
            variant="outline"
            onClick={() => {
              setIsEditing(false);
              setShopDomain(integration?.shopifyShopDomain || "");
              setApiVersion(integration?.shopifyApiVersion || "2024-01");
              setBlogId(integration?.shopifyBlogId || "");
              setAccessToken("");
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

