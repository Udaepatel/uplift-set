"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
// Using native select for simplicity
import { BASE_BACKEND_URL } from "@/lib/constants";
import { SUPPORTED_LOCALES, Locale } from "@/lib/languages";
import axios from "axios";
import { Globe } from "lucide-react";

interface LanguageSelectorProps {
  open: boolean;
  onClose: () => void;
  onSelect: (localeCode: string) => void; // 🆕 UPDATED: Now accepts locale code
  userId: string;
  keywordId?: string;
}

export function LanguageSelector({
  open,
  onClose,
  onSelect,
  userId,
  keywordId,
}: LanguageSelectorProps) {
  const [selectedLocale, setSelectedLocale] = useState<string>("en-US"); // 🆕 UPDATED: Use locale
  const [detectedLocales, setDetectedLocales] = useState<string[]>([]);
  const [recommendedLocales, setRecommendedLocales] = useState<Locale[]>([]);
  const [loading, setLoading] = useState(false);
  const [defaultLocale, setDefaultLocale] = useState<string>("en-US");

  useEffect(() => {
    if (open && userId) {
      fetchAvailableLanguages();
    }
  }, [open, userId]);

  const fetchAvailableLanguages = async () => {
    try {
      setLoading(true);
      const response = await axios.post(
        `${BASE_BACKEND_URL}/api/v1/blog/get-available-languages`,
        { userId }
      );

      const data = response.data.data;
      setDetectedLocales(data.detected || []); // 🆕 UPDATED: Use detected locales
      setRecommendedLocales(data.recommended || []); // 🆕 UPDATED: Use recommended locales
      setDefaultLocale(data.defaultLocale || data.defaultLanguage ? `en-${data.defaultLanguage === 'fr' ? 'CA' : 'US'}` : "en-US");
      setSelectedLocale(data.defaultLocale || data.defaultLanguage ? `en-${data.defaultLanguage === 'fr' ? 'CA' : 'US'}` : "en-US");
    } catch (error) {
      console.error("Error fetching available languages:", error);
      setSelectedLocale("en-US");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    onSelect(selectedLocale); // 🆕 UPDATED: Pass locale code
    onClose();
  };

  // Group locales by language for better UX
  const localesByLanguage = SUPPORTED_LOCALES.reduce((acc, locale) => {
    if (!acc[locale.languageCode]) {
      acc[locale.languageCode] = [];
    }
    acc[locale.languageCode].push(locale);
    return acc;
  }, {} as Record<string, Locale[]>);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Select Language for Blog Generation
          </DialogTitle>
          <DialogDescription>
            Choose the locale for your blog content. The blog will be
            generated entirely in the selected locale with appropriate spelling and terminology (e.g., "colour" for en-CA vs "color" for en-US).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {loading ? (
            <div className="text-center py-4">Loading locales...</div>
          ) : (
            <>
              {recommendedLocales.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    Recommended Locales (Based on your business)
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {recommendedLocales.map((locale) => (
                      <Button
                        key={locale.code}
                        variant={
                          selectedLocale === locale.code
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() => setSelectedLocale(locale.code)}
                        className="text-xs"
                      >
                        {locale.native} ({locale.variant})
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="locale-select">
                  Select Locale{" "}
                  {recommendedLocales.length === 0 && (
                    <span className="text-xs text-gray-500">
                      (Default: English (United States))
                    </span>
                  )}
                </Label>
                <select
                  id="locale-select"
                  value={selectedLocale}
                  onChange={(e) => setSelectedLocale(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {Object.entries(localesByLanguage).map(([langCode, locales]) => (
                    <optgroup key={langCode} label={langCode.toUpperCase()}>
                      {locales.map((locale) => (
                        <option key={locale.code} value={locale.code}>
                          {locale.native} ({locale.variant})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {selectedLocale && (
                <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
                  <strong>Selected:</strong>{" "}
                  {
                    SUPPORTED_LOCALES.find(
                      (locale) => locale.code === selectedLocale
                    )?.native
                  }{" "}
                  (
                  {
                    SUPPORTED_LOCALES.find(
                      (locale) => locale.code === selectedLocale
                    )?.variant
                  }
                  )
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={loading}>
            Generate Blog in {selectedLocale.replace('-', ' ').toUpperCase()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

