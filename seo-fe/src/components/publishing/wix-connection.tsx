"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, Trash2, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  disconnectPublishingIntegration,
  testPublishingConnection,
  type PublishingIntegration,
} from "@/actions/publishing.action";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { Switch } from "@/components/ui/switch";

interface WixConnectionProps {
  integration?: PublishingIntegration | null;
  userId: string;
  onUpdate: () => void;
}

export function WixConnection({
  integration,
  userId,
  onUpdate,
}: WixConnectionProps) {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [siteId, setSiteId] = useState(
    integration?.wixSiteId || ""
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

  // Check for OAuth callback success
  useEffect(() => {
    const wixConnected = searchParams?.get("wix_connected");
    if (wixConnected === "true") {
      toast.success("Wix connected successfully via OAuth!");
      onUpdate();
      // Clean up URL
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, [searchParams, onUpdate]);

  const handleConnect = async () => {
    // OAuth flow - redirect to backend
    if (!siteId) {
      toast.error("Please enter your Wix site ID");
      return;
    }
    
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://seotoolstaging.site";
    const authUrl = `${backendUrl}/api/v1/auth/wix/authorize?site_id=${encodeURIComponent(siteId)}&userId=${encodeURIComponent(userId)}`;
    
    window.location.href = authUrl;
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

    if (!confirm("Are you sure you want to disconnect Wix?")) {
      return;
    }

    setIsLoading(true);
    try {
      await disconnectPublishingIntegration(integration.id, userId);
      toast.success("Wix disconnected");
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
  const isOAuthConnected = integration?.wixConnectionMethod === "OAUTH";
  const connectionName = integration?.wixOAuthToken?.siteName 
    || integration?.connectionName 
    || integration?.wixSiteId;

  if (integration && isOAuthConnected) {
    return (
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <h3 className="font-medium text-green-800">Wix Connected</h3>
                <p className="text-sm text-green-600">
                  {connectionName}
                  <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                    OAuth
                  </span>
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
                Automatically publish new blog posts to this Wix site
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
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <ExternalLink className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-blue-900 mb-1">Wix OAuth Connection</h4>
            <p className="text-sm text-blue-700 mb-3">
              Connect via Wix OAuth for secure, automatic authentication. 
              Wix requires OAuth 2.0 authentication for API access.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="wix-site-id">Site ID</Label>
        <Input
          id="wix-site-id"
          type="text"
          placeholder="Enter your Wix site ID"
          value={siteId}
          onChange={(e) => setSiteId(e.target.value)}
          disabled={isLoading}
        />
        <p className="text-xs text-muted-foreground">
          Find your Site ID in Wix Dashboard → Settings → General → Site ID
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
              Automatically publish new blog posts to this Wix site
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

      <Button 
        onClick={handleConnect} 
        disabled={isLoading || !siteId}
        className="w-full"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Connecting...
          </>
        ) : (
          <>
            <ExternalLink className="h-4 w-4 mr-2" />
            Connect via Wix OAuth
          </>
        )}
      </Button>
    </div>
  );
}

