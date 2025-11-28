"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  copyToClipboard,
  getEmailShareUrl,
  getFacebookShareUrl,
  getLinkedInShareUrl,
  getPinterestShareUrl,
  getRedditShareUrl,
  getTwitterShareUrl,
  getWhatsAppShareUrl,
  type ShareData,
} from "@/utils/social-sharing.utils";
import {
  Check,
  Copy,
  Eye,
  Facebook,
  Linkedin,
  Mail,
  MessageCircle,
  Twitter,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface SocialShareProps {
  url: string;
  title: string;
  description?: string;
  image?: string;
  hashtags?: string[];
  className?: string;
}

export function SocialShare({
  url,
  title,
  description,
  image,
  hashtags,
  className = "",
}: SocialShareProps) {
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const shareData: ShareData = {
    url,
    title,
    description,
    image,
    hashtags,
  };

  const handleShare = async (platform: string, shareUrl: string) => {
    try {
      // Open share URL in a new window
      const width = 600;
      const height = 400;
      const left = (window.innerWidth - width) / 2;
      const top = (window.innerHeight - height) / 2;

      window.open(
        shareUrl,
        "share",
        `width=${width},height=${height},left=${left},top=${top},toolbar=0,menubar=0,scrollbars=1,resizable=1`
      );
    } catch (error) {
      console.error(`Error sharing to ${platform}:`, error);
      toast.error(`Failed to share to ${platform}`);
    }
  };

  const handleCopyLink = async () => {
    const success = await copyToClipboard(url);
    if (success) {
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Failed to copy link");
    }
  };

  // Extract domain from URL for preview
  const getDomain = (url: string) => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace("www.", "");
    } catch {
      return "yourwebsite.com";
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-sm font-medium text-muted-foreground mr-2">
        Share:
      </span>

      {/* Preview Button */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
            title="Preview how this will look when shared"
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Share Preview</DialogTitle>
            <DialogDescription>
              See how your content will appear when shared on social platforms
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Facebook/LinkedIn Style Preview */}
            <div>
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground">
                Facebook / LinkedIn Preview
              </h3>
              <Card className="border-2">
                {image && (
                  <div className="w-full h-48 sm:h-64 overflow-hidden rounded-t-sm">
                    <img
                      src={image}
                      alt={title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardHeader className={image ? "" : "pt-6"}>
                  <div className="text-xs text-muted-foreground mb-1">
                    {getDomain(url)}
                  </div>
                  <CardTitle className="text-lg leading-tight">
                    {title}
                  </CardTitle>
                  {description && (
                    <CardDescription className="text-sm line-clamp-2">
                      {description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-muted-foreground">
                    {url.length > 60 ? `${url.substring(0, 60)}...` : url}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Twitter/X Style Preview */}
            <div>
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground">
                Twitter / X Preview
              </h3>
              <Card className="border-2">
                <CardContent className="pt-6">
                  <div className="flex gap-3">
                    {image && (
                      <div className="w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 overflow-hidden rounded-md">
                        <img
                          src={image}
                          alt={title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-muted-foreground mb-1">
                        {getDomain(url)}
                      </div>
                      <CardTitle className="text-base leading-tight mb-1">
                        {title}
                      </CardTitle>
                      {description && (
                        <CardDescription className="text-xs line-clamp-2">
                          {description}
                        </CardDescription>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Facebook Note */}
            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
                ℹ️ About Facebook Sharing
              </h4>
              <p className="text-xs text-blue-800 dark:text-blue-200">
                <strong>Note:</strong> Facebook doesn't allow pre-filling the
                text field for security reasons. The link preview (with title,
                description, and image) will appear automatically when:
              </p>
              <ul className="text-xs text-blue-800 dark:text-blue-200 mt-2 ml-4 list-disc space-y-1">
                <li>The page is publicly accessible (not localhost)</li>
                <li>
                  Open Graph meta tags are properly set (already configured)
                </li>
                <li>
                  Facebook has scraped the page (may take a few minutes for new
                  URLs)
                </li>
              </ul>
              {url.includes("localhost") && (
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-2 font-medium">
                  ⚠️ You're sharing a localhost URL. Facebook can't access
                  localhost, so the preview won't appear until the page is
                  deployed publicly.
                </p>
              )}
            </div>

            {/* Share Info */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <h4 className="text-sm font-semibold">Share Details</h4>
              <div className="space-y-1 text-sm">
                <div>
                  <span className="font-medium">Title:</span>{" "}
                  <span className="text-muted-foreground">{title}</span>
                </div>
                {description && (
                  <div>
                    <span className="font-medium">Description:</span>{" "}
                    <span className="text-muted-foreground">
                      {description.length > 100
                        ? `${description.substring(0, 100)}...`
                        : description}
                    </span>
                  </div>
                )}
                <div>
                  <span className="font-medium">URL:</span>{" "}
                  <span className="text-muted-foreground break-all">{url}</span>
                </div>
                {image && (
                  <div>
                    <span className="font-medium">Image:</span>{" "}
                    <span className="text-muted-foreground break-all text-xs">
                      {image.length > 60
                        ? `${image.substring(0, 60)}...`
                        : image}
                    </span>
                  </div>
                )}
                {hashtags && hashtags.length > 0 && (
                  <div>
                    <span className="font-medium">Hashtags:</span>{" "}
                    <span className="text-muted-foreground">
                      {hashtags.join(", ")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleShare("Twitter", getTwitterShareUrl(shareData))}
        className="flex items-center gap-2"
        title="Share on Twitter/X"
      >
        <Twitter className="h-4 w-4" />
        <span className="hidden sm:inline">Twitter</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleShare("Facebook", getFacebookShareUrl(shareData))}
        className="flex items-center gap-2"
        title="Share on Facebook"
      >
        <Facebook className="h-4 w-4" />
        <span className="hidden sm:inline">Facebook</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleShare("LinkedIn", getLinkedInShareUrl(shareData))}
        className="flex items-center gap-2"
        title="Share on LinkedIn"
      >
        <Linkedin className="h-4 w-4" />
        <span className="hidden sm:inline">LinkedIn</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleShare("Reddit", getRedditShareUrl(shareData))}
        className="flex items-center gap-2"
        title="Share on Reddit"
      >
        <span className="hidden sm:inline">Reddit</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          handleShare("Pinterest", getPinterestShareUrl(shareData))
        }
        className="flex items-center gap-2"
        title="Share on Pinterest"
      >
        <span className="hidden sm:inline">Pinterest</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleShare("WhatsApp", getWhatsAppShareUrl(shareData))}
        className="flex items-center gap-2"
        title="Share on WhatsApp"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">WhatsApp</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={() => handleShare("Email", getEmailShareUrl(shareData))}
        className="flex items-center gap-2"
        title="Share via Email"
      >
        <Mail className="h-4 w-4" />
        <span className="hidden sm:inline">Email</span>
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={handleCopyLink}
        className="flex items-center gap-2"
        title="Copy link"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            <span className="hidden sm:inline">Copied!</span>
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            <span className="hidden sm:inline">Copy Link</span>
          </>
        )}
      </Button>
    </div>
  );
}
