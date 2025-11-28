"use client";

import { getSitemapUrls, updateSitemapUrl } from "@/actions/sitemap.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import SidebarLayout from "../../page";

export default function SettingsPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [sitemapUrls, setSitemapUrls] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user?.id) {
      startTransition(async () => {
        try {
          const urls = await getSitemapUrls(user.id);
          setSitemapUrls(urls);
        } catch {
          setMessage("Failed to load sitemap URLs");
        }
      });
    }
  }, [user?.id]);

  const handleSaveSitemap = async () => {
    if (!websiteUrl || !user?.id) return;

    setIsSaving(true);
    setMessage("");

    try {
      const result = await updateSitemapUrl(user.id, websiteUrl);
      
      if (result.success) {
        setMessage(
          result.discoveredSitemapUrl
            ? `✅ Sitemap auto-discovered! Found ${result.totalUrls} URLs.`
            : `✅ Sitemap processed successfully! Found ${result.totalUrls} URLs.`
        );
        setWebsiteUrl("");
        
        const urls = await getSitemapUrls(user.id);
        setSitemapUrls(urls);
        
        toast.success(result.message || "Sitemap updated successfully");
      }
    } catch (error: any) {
      setMessage(`❌ ${error.message || "Failed to update sitemap"}`);
      toast.error(error.message || "Failed to update sitemap");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SidebarLayout breadcrumbPage="Settings">
      <div className="max-w-4xl mx-auto mt-8 bg-white border rounded-xl shadow-sm p-6">
        <div className="flex flex-col gap-6">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Website Settings
            </h1>
            <p className="text-gray-500 mt-1">
              Manage your sitemap and connected content sources.
            </p>
          </div>

          <div className="bg-white border rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Sitemap URLs
            </h3>
            {isPending && sitemapUrls.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-gray-400">
                <Loader2 className="animate-spin w-5 h-5 mr-2" />
                Loading sitemap...
              </div>
            ) : sitemapUrls.length === 0 ? (
              <div className="bg-slate-50 border rounded-lg p-5 flex flex-col gap-3">
                <h2 className="text-lg font-semibold text-gray-800">
                  Sitemap URL
                </h2>
                <p className="text-sm text-gray-600">
                  Enter your website URL or sitemap URL. We'll automatically discover your sitemap if you provide a website URL.
                </p>

                <div className="flex gap-3 items-center mt-2">
                  <Input
                    type="url"
                    placeholder="https://example.com or https://example.com/sitemap.xml"
                    className="max-w-md border-gray-300 focus-visible:ring-blue-500"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !isSaving && websiteUrl) {
                        handleSaveSitemap();
                      }
                    }}
                  />
                  <Button
                    size="lg"
                    disabled={isPending || isSaving || !websiteUrl}
                    onClick={handleSaveSitemap}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Save"
                    )}
                  </Button>
                </div>

                {message && (
                  <p
                    className={`text-sm mt-2 transition-all ${
                      message.startsWith("✅")
                        ? "text-green-600"
                        : message.startsWith("❌")
                        ? "text-red-600"
                        : "text-gray-600"
                    }`}
                  >
                    {message}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600">
                    Found {sitemapUrls.length} URLs in your sitemap
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSitemapUrls([]);
                      setWebsiteUrl("");
                      setMessage("");
                      // Scroll to input field
                      setTimeout(() => {
                        const input = document.querySelector('input[type="url"]') as HTMLInputElement;
                        input?.focus();
                      }, 100);
                    }}
                  >
                    Update Sitemap
                  </Button>
                </div>
                <ul className="space-y-2 mt-4 max-h-[400px] overflow-y-auto">
                  {sitemapUrls.map((url) => (
                    <li
                      key={url}
                      className="text-sm bg-slate-50 hover:bg-slate-100 transition-colors rounded-md p-2"
                    >
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline break-words"
                      >
                        {url}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
