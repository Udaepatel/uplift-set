"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, Edit, Trash2, Loader2, ExternalLink, Download, Package, Key, Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import {
  connectPublishingIntegration,
  disconnectPublishingIntegration,
  testPublishingConnection,
  type PublishingIntegration,
} from "@/actions/publishing.action";
import { BASE_BACKEND_URL } from "@/lib/constants";
import { Switch } from "@/components/ui/switch";

interface WordPressConnectionProps {
  integration?: PublishingIntegration | null;
  userId: string;
  onUpdate: () => void;
}

export function WordPressConnection({
  integration,
  userId,
  onUpdate,
}: WordPressConnectionProps) {
  const searchParams = useSearchParams();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionMethod, setConnectionMethod] = useState<"REST_API" | "PLUGIN">(
    (integration?.wordpressConnectionMethod as "REST_API" | "PLUGIN") || "PLUGIN"
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    integration?.wordpressUrl || ""
  );
  const [username, setUsername] = useState(
    integration?.wordpressUsername || ""
  );
  const [appPassword, setAppPassword] = useState("");
  const [integrationKey, setIntegrationKey] = useState<string | null>(
    integration?.wordpressIntegrationKey || null
  );
  const [showKey, setShowKey] = useState(false);
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);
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
  
  // Update integration key when integration changes (but preserve showKey state)
  useEffect(() => {
    if (integration) {
      const newKey = integration.wordpressIntegrationKey || null;
      // Only update the key if it changed, but don't touch showKey
      // showKey is controlled by user actions (generate, toggle, revoke)
      setIntegrationKey((currentKey) => {
        if (currentKey !== newKey) {
          return newKey;
        }
        return currentKey;
      });
    } else if (!integration) {
      // Integration was removed, clear the key
      setIntegrationKey(null);
      setShowKey(false);
    }
  }, [integration]);

  // Check for OAuth callback success
  useEffect(() => {
    const wordpressConnected = searchParams?.get("wordpress_connected");
    if (wordpressConnected === "true") {
      toast.success("WordPress connected successfully via Plugin!");
      onUpdate();
      // Clean up URL
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, [searchParams, onUpdate]);

  const handleGenerateKey = async () => {
    setIsGeneratingKey(true);
    try {
      const response = await fetch(
        `${BASE_BACKEND_URL}/api/v1/auth/wordpress/generate-key`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      const data = await response.json();
      if (data.success) {
        const newKey = data.data.integrationKey;
        // Set the key and make it visible immediately
        setIntegrationKey(newKey);
        setShowKey(true);
        toast.success("Integration key generated successfully!");
        // Copy to clipboard automatically
        if (newKey && navigator.clipboard) {
          navigator.clipboard.writeText(newKey).then(() => {
            toast.info("Key copied to clipboard!");
          }).catch(() => {
            // Ignore clipboard errors
          });
        }
        // Delay the update to allow state to settle
        setTimeout(() => {
          onUpdate();
        }, 100);
      } else {
        toast.error(data.message || "Failed to generate integration key");
      }
    } catch (error: any) {
      console.error("Error generating key:", error);
      toast.error("Failed to generate integration key");
    } finally {
      setIsGeneratingKey(false);
    }
  };

  const handleRevokeKey = async () => {
    try {
      const response = await fetch(
        `${BASE_BACKEND_URL}/api/v1/auth/wordpress/revoke-key`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      const data = await response.json();
      if (data.success) {
        setIntegrationKey(null);
        setShowKey(false);
        toast.success("Integration key revoked");
        onUpdate();
      } else {
        toast.error(data.message || "Failed to revoke integration key");
      }
    } catch (error: any) {
      console.error("Error revoking key:", error);
      toast.error("Failed to revoke integration key");
    }
  };

  const handleConnect = async () => {
    if (connectionMethod === "PLUGIN") {
      // Plugin connection - user needs to install plugin and use integration key
      if (!websiteUrl) {
        toast.error("Please enter your WordPress site URL");
        return;
      }
      
      if (!integrationKey) {
        toast.info("Please generate an integration key first, then paste it in your WordPress plugin.");
        return;
      }
      
      toast.info("Copy the integration key above and paste it into your WordPress plugin settings.");
      return;
    }

    // REST API method
    if (!websiteUrl || !username || !appPassword) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      await connectPublishingIntegration({
        userId,
        platform: "WORDPRESS",
        wordpressUrl: websiteUrl,
        wordpressUsername: username,
        wordpressPassword: appPassword,
        wordpressConnectionMethod: "REST_API",
        autoPublish: autoPublish,
        publishAs: publishAs,
      });
      toast.success("WordPress connected successfully!");
      setIsEditing(false);
      setAppPassword("");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to connect WordPress");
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

    if (!confirm("Are you sure you want to disconnect WordPress?")) {
      return;
    }

    setIsLoading(true);
    try {
      await disconnectPublishingIntegration(integration.id, userId);
      toast.success("WordPress disconnected");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to disconnect");
    } finally {
      setIsLoading(false);
    }
  };

  // Check if connected via Plugin
  const isPluginConnected = integration?.wordpressConnectionMethod === "PLUGIN";
  const connectionName = integration?.wordpressOAuthToken?.wordpressSiteUrl 
    || integration?.connectionName 
    || integration?.wordpressUrl;

  if (integration && !isEditing) {
    return (
      <div className="space-y-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <h3 className="font-medium text-green-800">
                  WordPress Connected
                </h3>
                <p className="text-sm text-green-600">
                  {connectionName}
                  {isPluginConnected && (
                    <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                      Plugin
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
              {!isPluginConnected && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsEditing(true);
                    setWebsiteUrl(integration.wordpressUrl || "");
                    setUsername(integration.wordpressUsername || "");
                    setAppPassword("");
                    setConnectionMethod((integration.wordpressConnectionMethod as "REST_API" | "PLUGIN") || "REST_API");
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
                Automatically publish new blog posts to this WordPress site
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
          onValueChange={(value) => setConnectionMethod(value as "REST_API" | "PLUGIN")}
          disabled={isLoading}
        >
          <SelectTrigger id="connection-method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PLUGIN">Plugin (Recommended)</SelectItem>
            <SelectItem value="REST_API">REST API (Legacy)</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {connectionMethod === "PLUGIN" 
            ? "Install our WordPress plugin for secure OAuth authentication"
            : "Use REST API for manual username/password authentication"}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="wp-url">WordPress Site URL</Label>
        <Input
          id="wp-url"
          type="url"
          placeholder="https://your-site.com"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          disabled={isLoading}
        />
      </div>

      {connectionMethod === "PLUGIN" && (
        <div className="space-y-4">
          {/* Integration Key Section */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Key className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="font-semibold text-blue-900 mb-2">Integration Key Method (Recommended)</h4>
                <p className="text-sm text-blue-700 mb-4">
                  Generate an integration key and paste it into your WordPress plugin. This is simpler than OAuth and doesn't require redirects.
                </p>
                
                {!integrationKey ? (
                  <Button
                    onClick={handleGenerateKey}
                    disabled={isGeneratingKey}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    size="sm"
                  >
                    {isGeneratingKey ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Key className="h-4 w-4 mr-2" />
                        Generate Integration Key
                      </>
                    )}
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm font-medium text-blue-900 mb-1 block">
                        Your Integration Key
                      </Label>
                      <div className="flex items-center space-x-2">
                        <Input
                          type={showKey ? "text" : "password"}
                          value={integrationKey}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(integrationKey);
                            toast.success("Key copied to clipboard!");
                          }}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowKey(!showKey)}
                        >
                          {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <p className="text-xs text-blue-600 mt-2">
                        Copy this key and paste it into your WordPress plugin settings
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRevokeKey}
                      className="text-red-600 hover:text-red-700"
                    >
                      Revoke Key
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Plugin Installation Instructions */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Package className="h-5 w-5 text-gray-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="font-medium text-gray-900 mb-2">Install WordPress Plugin</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700 mb-4">
                  <li>Download the SEO Tool WordPress plugin</li>
                  <li>Go to WordPress Admin → Plugins → Add New</li>
                  <li>Click "Upload Plugin" and select the downloaded file</li>
                  <li>Activate the plugin</li>
                  <li>Go to WordPress Admin → SEO Tool → Settings</li>
                  <li>Paste your integration key above and save</li>
                </ol>
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      const pluginPath = '/seo-tool-wordpress-plugin.zip';
                      window.open(pluginPath, '_blank');
                    }}
                    className="bg-white"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download Plugin
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* OAuth Alternative */}
          <div className="text-center text-sm text-muted-foreground">
            <span>or</span>
          </div>
          
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="font-medium mb-2">OAuth Connection (Alternative)</h4>
            <p className="text-sm text-muted-foreground mb-3">
              Connect via OAuth redirect flow
            </p>
            <Button
              onClick={() => {
                if (!websiteUrl) {
                  toast.error("Please enter your WordPress site URL");
                  return;
                }
                // Trigger OAuth flow
                const authUrl = `${BASE_BACKEND_URL}/api/v1/auth/wordpress/authorize?` +
                  `redirect_uri=${encodeURIComponent(`${websiteUrl}/wp-admin/admin.php?page=seo-tool&action=callback`)}&` +
                  `state=${Math.random().toString(36).substring(7)}`;
                window.open(authUrl, '_blank');
              }}
              disabled={isLoading || !websiteUrl}
              variant="outline"
              size="sm"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Connect via OAuth
            </Button>
          </div>
        </div>
      )}

      {connectionMethod === "REST_API" && (
        <>
          <div className="space-y-2">
            <Label htmlFor="wp-username">Username</Label>
            <Input
              id="wp-username"
              type="text"
              placeholder="Enter your WordPress username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wp-password">Application Password</Label>
            <Input
              id="wp-password"
              type="password"
              placeholder="Enter your WordPress application password"
              value={appPassword}
              onChange={(e) => setAppPassword(e.target.value)}
              disabled={isLoading}
            />
            <p className="text-xs text-muted-foreground">
              Create an application password in WordPress Settings → Users → Application Passwords
            </p>
          </div>
        </>
      )}

      {/* Auto-Publish Settings */}
      <div className="bg-muted/30 border rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Label htmlFor="auto-publish-setup" className="text-sm font-medium">
              Auto Publish
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Automatically publish new blog posts to this WordPress site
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
        <Button 
          onClick={handleConnect} 
          disabled={isLoading || !websiteUrl || (connectionMethod === "REST_API" && (!username || !appPassword))}
          className={connectionMethod === "PLUGIN" ? "w-full" : ""}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : connectionMethod === "PLUGIN" ? (
            <>
              <ExternalLink className="h-4 w-4 mr-2" />
              Install Plugin First
            </>
          ) : isEditing ? (
            "Update Credentials"
          ) : (
            "Connect WordPress"
          )}
        </Button>
        {isEditing && (
          <Button
            variant="outline"
            onClick={() => {
              setIsEditing(false);
              setWebsiteUrl(integration?.wordpressUrl || "");
              setUsername(integration?.wordpressUsername || "");
              setAppPassword("");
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

