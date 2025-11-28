"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, Edit, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  connectPublishingIntegration,
  disconnectPublishingIntegration,
  testPublishingConnection,
  type PublishingIntegration,
} from "@/actions/publishing.action";

interface CustomApiConnectionProps {
  integration?: PublishingIntegration | null;
  userId: string;
  onUpdate: () => void;
}

export function CustomApiConnection({
  integration,
  userId,
  onUpdate,
}: CustomApiConnectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiUrl, setApiUrl] = useState(
    integration?.customApiUrl || ""
  );
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [method, setMethod] = useState<"POST" | "PUT" | "PATCH">(
    (integration?.customApiMethod as "POST" | "PUT" | "PATCH") || "POST"
  );
  const [authType, setAuthType] = useState<"bearer" | "basic" | "apikey" | "oauth">(
    (integration?.customApiAuthType as "bearer" | "basic" | "apikey" | "oauth") || "bearer"
  );
  const [headers, setHeaders] = useState(
    integration?.customApiHeaders
      ? JSON.stringify(integration.customApiHeaders, null, 2)
      : ""
  );
  const [payloadMapping, setPayloadMapping] = useState(
    integration?.customApiPayloadMapping
      ? JSON.stringify(integration.customApiPayloadMapping, null, 2)
      : ""
  );
  const [responseMapping, setResponseMapping] = useState(
    integration?.customApiResponseMapping
      ? JSON.stringify(integration.customApiResponseMapping, null, 2)
      : ""
  );

  const handleConnect = async () => {
    if (!apiUrl) {
      toast.error("Please enter API URL");
      return;
    }

    if (authType !== "oauth" && !apiKey) {
      toast.error("Please enter API key");
      return;
    }

    if (authType === "basic" && !apiSecret) {
      toast.error("Please enter API secret for Basic auth");
      return;
    }

    let parsedHeaders: Record<string, string> | undefined;
    let parsedPayloadMapping: Record<string, any> | undefined;
    let parsedResponseMapping: Record<string, string> | undefined;

    try {
      if (headers.trim()) {
        parsedHeaders = JSON.parse(headers);
      }
    } catch (e) {
      toast.error("Invalid JSON in headers");
      return;
    }

    try {
      if (payloadMapping.trim()) {
        parsedPayloadMapping = JSON.parse(payloadMapping);
      }
    } catch (e) {
      toast.error("Invalid JSON in payload mapping");
      return;
    }

    try {
      if (responseMapping.trim()) {
        parsedResponseMapping = JSON.parse(responseMapping);
      }
    } catch (e) {
      toast.error("Invalid JSON in response mapping");
      return;
    }

    setIsLoading(true);
    try {
      await connectPublishingIntegration({
        userId,
        platform: "CUSTOM_API",
        customApiUrl: apiUrl,
        customApiKey: apiKey || undefined,
        customApiSecret: apiSecret || undefined,
        customApiMethod: method,
        customApiAuthType: authType,
        customApiHeaders: parsedHeaders,
        customApiPayloadMapping: parsedPayloadMapping,
        customApiResponseMapping: parsedResponseMapping,
      });
      toast.success("Custom API connected successfully!");
      setIsEditing(false);
      setApiKey("");
      setApiSecret("");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to connect Custom API");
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

    if (!confirm("Are you sure you want to disconnect Custom API?")) {
      return;
    }

    setIsLoading(true);
    try {
      await disconnectPublishingIntegration(integration.id, userId);
      toast.success("Custom API disconnected");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to disconnect");
    } finally {
      setIsLoading(false);
    }
  };

  if (integration && !isEditing) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <h3 className="font-medium text-green-800">Custom API Connected</h3>
              <p className="text-sm text-green-600">
                {integration.connectionName || integration.customApiUrl}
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
              onClick={() => {
                setIsEditing(true);
                setApiUrl(integration.customApiUrl || "");
                setMethod((integration.customApiMethod as "POST" | "PUT" | "PATCH") || "POST");
                setAuthType((integration.customApiAuthType as "bearer" | "basic" | "apikey" | "oauth") || "bearer");
                setHeaders(integration.customApiHeaders ? JSON.stringify(integration.customApiHeaders, null, 2) : "");
                setPayloadMapping(integration.customApiPayloadMapping ? JSON.stringify(integration.customApiPayloadMapping, null, 2) : "");
                setResponseMapping(integration.customApiResponseMapping ? JSON.stringify(integration.customApiResponseMapping, null, 2) : "");
                setApiKey("");
                setApiSecret("");
              }}
            >
              <Edit className="h-4 w-4 mr-1" />
              Edit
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
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="custom-api-url">API URL</Label>
        <Input
          id="custom-api-url"
          type="url"
          placeholder="https://api.example.com/posts"
          value={apiUrl}
          onChange={(e) => setApiUrl(e.target.value)}
          disabled={isLoading}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="custom-api-method">HTTP Method</Label>
          <Select value={method} onValueChange={(v) => setMethod(v as "POST" | "PUT" | "PATCH")} disabled={isLoading}>
            <SelectTrigger id="custom-api-method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="POST">POST</SelectItem>
              <SelectItem value="PUT">PUT</SelectItem>
              <SelectItem value="PATCH">PATCH</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="custom-api-auth">Auth Type</Label>
          <Select value={authType} onValueChange={(v) => setAuthType(v as "bearer" | "basic" | "apikey" | "oauth")} disabled={isLoading}>
            <SelectTrigger id="custom-api-auth">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bearer">Bearer Token</SelectItem>
              <SelectItem value="basic">Basic Auth</SelectItem>
              <SelectItem value="apikey">API Key</SelectItem>
              <SelectItem value="oauth">OAuth</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="custom-api-key">
          {authType === "basic" ? "Username" : "API Key / Token"}
        </Label>
        <Input
          id="custom-api-key"
          type="password"
          placeholder={authType === "basic" ? "Username" : "Enter API key or token"}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          disabled={isLoading}
        />
      </div>
      {authType === "basic" && (
        <div className="space-y-2">
          <Label htmlFor="custom-api-secret">Password</Label>
          <Input
            id="custom-api-secret"
            type="password"
            placeholder="Enter password"
            value={apiSecret}
            onChange={(e) => setApiSecret(e.target.value)}
            disabled={isLoading}
          />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="custom-api-headers">Custom Headers (JSON, optional)</Label>
        <Textarea
          id="custom-api-headers"
          placeholder='{"X-Custom-Header": "value"}'
          value={headers}
          onChange={(e) => setHeaders(e.target.value)}
          disabled={isLoading}
          rows={3}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="custom-api-payload">Payload Mapping (JSON, optional)</Label>
        <Textarea
          id="custom-api-payload"
          placeholder='{"title": "title", "body": "content"}'
          value={payloadMapping}
          onChange={(e) => setPayloadMapping(e.target.value)}
          disabled={isLoading}
          rows={4}
        />
        <p className="text-xs text-muted-foreground">
          Map blog fields to your API fields. Use blog field names (title, content, excerpt, slug, etc.)
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="custom-api-response">Response Mapping (JSON, optional)</Label>
        <Textarea
          id="custom-api-response"
          placeholder='{"postId": "data.id", "postUrl": "data.url"}'
          value={responseMapping}
          onChange={(e) => setResponseMapping(e.target.value)}
          disabled={isLoading}
          rows={3}
        />
        <p className="text-xs text-muted-foreground">
          Map API response fields to extract postId, postUrl, status. Use dot notation for nested fields.
        </p>
      </div>
      <div className="flex space-x-2">
        <Button onClick={handleConnect} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : isEditing ? (
            "Update Credentials"
          ) : (
            "Connect Custom API"
          )}
        </Button>
        {isEditing && (
          <Button
            variant="outline"
            onClick={() => {
              setIsEditing(false);
              setApiUrl(integration?.customApiUrl || "");
              setMethod((integration?.customApiMethod as "POST" | "PUT" | "PATCH") || "POST");
              setAuthType((integration?.customApiAuthType as "bearer" | "basic" | "apikey" | "oauth") || "bearer");
              setHeaders("");
              setPayloadMapping("");
              setResponseMapping("");
              setApiKey("");
              setApiSecret("");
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

