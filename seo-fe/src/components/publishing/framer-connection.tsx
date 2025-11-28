"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle, Edit, Trash2, Loader2, Key, Info } from "lucide-react";
import { toast } from "sonner";
import {
  connectPublishingIntegration,
  disconnectPublishingIntegration,
  testPublishingConnection,
  type PublishingIntegration,
} from "@/actions/publishing.action";

interface FramerConnectionProps {
  integration?: PublishingIntegration | null;
  userId: string;
  onUpdate: () => void;
}

export function FramerConnection({
  integration,
  userId,
  onUpdate,
}: FramerConnectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [projectId, setProjectId] = useState(
    integration?.framerProjectId || ""
  );
  const [apiKey, setApiKey] = useState("");
  const [collectionName, setCollectionName] = useState(
    integration?.framerCollectionName || ""
  );

  const handleConnect = async () => {
    // Validation
    if (!projectId.trim()) {
      toast.error("Please enter your Framer project ID");
      return;
    }
    if (!apiKey.trim()) {
      toast.error("Please enter your Framer API key");
      return;
    }
    if (!collectionName.trim()) {
      toast.error("Please enter your CMS collection name");
      return;
    }

    setIsLoading(true);
    try {
      await connectPublishingIntegration({
        userId,
        platform: "FRAMER",
        framerProjectId: projectId.trim(),
        framerApiKey: apiKey.trim(),
        framerCollectionName: collectionName.trim(),
      });
      toast.success("Framer connected successfully!");
      setIsEditing(false);
      setApiKey("");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to connect Framer");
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

    if (!confirm("Are you sure you want to disconnect Framer?")) {
      return;
    }

    setIsLoading(true);
    try {
      await disconnectPublishingIntegration(integration.id, userId);
      toast.success("Framer disconnected");
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Failed to disconnect");
    } finally {
      setIsLoading(false);
    }
  };

  if (integration && !isEditing) {
    const connectionName = integration.connectionName || integration.framerProjectId || "Framer Project";
    
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <h3 className="font-medium text-green-800">Framer Connected</h3>
              <p className="text-sm text-green-600">
                {connectionName}
                <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                  API Key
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
              onClick={() => {
                setIsEditing(true);
                setProjectId(integration.framerProjectId || "");
                setCollectionName(integration.framerCollectionName || "");
                setApiKey("");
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
      {/* Connection Method Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Key className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-medium text-blue-900 mb-1">API Key Connection</h4>
            <p className="text-sm text-blue-700">
              Framer uses API Key authentication. You'll need to create an API key in your Framer team settings 
              and provide your project ID and CMS collection name.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="framer-project-id">
          Project ID <span className="text-red-500">*</span>
        </Label>
        <Input
          id="framer-project-id"
          type="text"
          placeholder="e.g., abc123def456"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          disabled={isLoading}
          className={projectId && projectId.trim() === "" ? "border-red-300" : ""}
        />
        <p className="text-xs text-muted-foreground">
          Find your Project ID in Framer Project Settings → General → Project ID
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="framer-api-key">
          API Key <span className="text-red-500">*</span>
        </Label>
        <Input
          id="framer-api-key"
          type="password"
          placeholder="Enter your Framer API key"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          disabled={isLoading}
          className={apiKey && apiKey.trim() === "" ? "border-red-300" : ""}
        />
        <p className="text-xs text-muted-foreground">
          Create an API key in Team Settings → API Access → Create API Key
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="framer-collection">
          Collection Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="framer-collection"
          type="text"
          placeholder="e.g., Blog Posts"
          value={collectionName}
          onChange={(e) => setCollectionName(e.target.value)}
          disabled={isLoading}
          className={collectionName && collectionName.trim() === "" ? "border-red-300" : ""}
        />
        <p className="text-xs text-muted-foreground">
          The exact name of your Framer CMS collection where blog posts will be published
        </p>
      </div>

      {/* Help Info */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
        <div className="flex items-start space-x-2">
          <Info className="h-4 w-4 text-gray-600 mt-0.5 flex-shrink-0" />
          <div className="text-xs text-gray-700">
            <p className="font-medium mb-1">Need help finding your credentials?</p>
            <ul className="list-disc list-inside space-y-1 ml-1">
              <li><strong>Project ID:</strong> Open your Framer project → Settings → General → Copy Project ID</li>
              <li><strong>API Key:</strong> Team Settings → API Access → Create new API key with CMS write permissions</li>
              <li><strong>Collection Name:</strong> Open your CMS → Find the collection name (case-sensitive)</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="flex space-x-2">
        <Button 
          onClick={handleConnect} 
          disabled={isLoading || !projectId.trim() || !apiKey.trim() || !collectionName.trim()}
          className="flex-1"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : isEditing ? (
            "Update Credentials"
          ) : (
            "Connect Framer"
          )}
        </Button>
        {isEditing && (
          <Button
            variant="outline"
            onClick={() => {
              setIsEditing(false);
              setProjectId(integration?.framerProjectId || "");
              setCollectionName(integration?.framerCollectionName || "");
              setApiKey("");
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

