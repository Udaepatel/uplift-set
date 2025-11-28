/**
 * Language and Locale utilities for frontend
 */

export interface Language {
  code: string;
  name: string;
  native: string;
}

export interface Locale {
  code: string; // e.g., "en-CA", "fr-CA", "en-US", "fr-FR"
  languageCode: string; // e.g., "en", "fr"
  countryCode: string; // e.g., "CA", "US", "FR"
  name: string; // e.g., "English (Canada)"
  native: string; // e.g., "English (Canada)"
  variant: string; // e.g., "Canadian English", "American English"
}

export const SUPPORTED_LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "fr", name: "French", native: "Français" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "zh", name: "Chinese", native: "中文" },
  { code: "ja", name: "Japanese", native: "日本語" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "ar", name: "Arabic", native: "العربية" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "nl", name: "Dutch", native: "Nederlands" },
  { code: "ko", name: "Korean", native: "한국어" },
];

export const SUPPORTED_LOCALES: Locale[] = [
  // English variants
  {
    code: "en-CA",
    languageCode: "en",
    countryCode: "CA",
    name: "English (Canada)",
    native: "English (Canada)",
    variant: "Canadian English",
  },
  {
    code: "en-US",
    languageCode: "en",
    countryCode: "US",
    name: "English (United States)",
    native: "English (United States)",
    variant: "American English",
  },
  {
    code: "en-GB",
    languageCode: "en",
    countryCode: "GB",
    name: "English (United Kingdom)",
    native: "English (United Kingdom)",
    variant: "British English",
  },
  {
    code: "en-AU",
    languageCode: "en",
    countryCode: "AU",
    name: "English (Australia)",
    native: "English (Australia)",
    variant: "Australian English",
  },

  // French variants
  {
    code: "fr-CA",
    languageCode: "fr",
    countryCode: "CA",
    name: "French (Canada)",
    native: "Français (Canada)",
    variant: "Canadian French",
  },
  {
    code: "fr-FR",
    languageCode: "fr",
    countryCode: "FR",
    name: "French (France)",
    native: "Français (France)",
    variant: "European French",
  },

  // Spanish variants
  {
    code: "es-ES",
    languageCode: "es",
    countryCode: "ES",
    name: "Spanish (Spain)",
    native: "Español (España)",
    variant: "European Spanish",
  },
  {
    code: "es-MX",
    languageCode: "es",
    countryCode: "MX",
    name: "Spanish (Mexico)",
    native: "Español (México)",
    variant: "Mexican Spanish",
  },
  {
    code: "es-AR",
    languageCode: "es",
    countryCode: "AR",
    name: "Spanish (Argentina)",
    native: "Español (Argentina)",
    variant: "Argentine Spanish",
  },

  // Other languages
  {
    code: "de-DE",
    languageCode: "de",
    countryCode: "DE",
    name: "German (Germany)",
    native: "Deutsch (Deutschland)",
    variant: "Standard German",
  },
  {
    code: "zh-CN",
    languageCode: "zh",
    countryCode: "CN",
    name: "Chinese (Simplified)",
    native: "中文 (简体)",
    variant: "Simplified Chinese",
  },
  {
    code: "ja-JP",
    languageCode: "ja",
    countryCode: "JP",
    name: "Japanese",
    native: "日本語",
    variant: "Standard Japanese",
  },
  {
    code: "pt-BR",
    languageCode: "pt",
    countryCode: "BR",
    name: "Portuguese (Brazil)",
    native: "Português (Brasil)",
    variant: "Brazilian Portuguese",
  },
  {
    code: "pt-PT",
    languageCode: "pt",
    countryCode: "PT",
    name: "Portuguese (Portugal)",
    native: "Português (Portugal)",
    variant: "European Portuguese",
  },
  {
    code: "it-IT",
    languageCode: "it",
    countryCode: "IT",
    name: "Italian (Italy)",
    native: "Italiano (Italia)",
    variant: "Standard Italian",
  },
  {
    code: "ru-RU",
    languageCode: "ru",
    countryCode: "RU",
    name: "Russian (Russia)",
    native: "Русский (Россия)",
    variant: "Standard Russian",
  },
  {
    code: "ar-SA",
    languageCode: "ar",
    countryCode: "SA",
    name: "Arabic (Saudi Arabia)",
    native: "العربية (السعودية)",
    variant: "Standard Arabic",
  },
  {
    code: "hi-IN",
    languageCode: "hi",
    countryCode: "IN",
    name: "Hindi (India)",
    native: "हिन्दी (भारत)",
    variant: "Standard Hindi",
  },
  {
    code: "nl-NL",
    languageCode: "nl",
    countryCode: "NL",
    name: "Dutch (Netherlands)",
    native: "Nederlands (Nederland)",
    variant: "Standard Dutch",
  },
  {
    code: "ko-KR",
    languageCode: "ko",
    countryCode: "KR",
    name: "Korean (South Korea)",
    native: "한국어 (대한민국)",
    variant: "Standard Korean",
  },
];

export function getLanguageName(code: string): string {
  const language = SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
  return language?.name || code.toUpperCase();
}

export function getLanguageNativeName(code: string): string {
  const language = SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
  return language?.native || code.toUpperCase();
}

export function getLocaleInfo(localeCode: string): Locale | null {
  return SUPPORTED_LOCALES.find((locale) => locale.code === localeCode) || null;
}

export function validateLocaleCode(locale?: string | null): string {
  if (!locale) return "en-US";
  const normalized = locale.trim();
  const isValid = SUPPORTED_LOCALES.some(
    (loc) => loc.code === normalized
  );
  return isValid ? normalized : "en-US";
}

export function languageToDefaultLocale(languageCode: string, country?: string): string {
  const lang = languageCode.toLowerCase().trim();
  
  // If country is provided, try to find matching locale
  if (country) {
    const countryUpper = country.toUpperCase();
    const matchingLocale = SUPPORTED_LOCALES.find(
      (loc) => loc.languageCode === lang && loc.countryCode === countryUpper
    );
    if (matchingLocale) return matchingLocale.code;
  }
  
  // Default mappings
  const defaults: Record<string, string> = {
    en: country?.toUpperCase() === "CA" ? "en-CA" : country?.toUpperCase() === "GB" ? "en-GB" : "en-US",
    fr: country?.toUpperCase() === "CA" ? "fr-CA" : "fr-FR",
    es: country?.toUpperCase() === "MX" ? "es-MX" : country?.toUpperCase() === "AR" ? "es-AR" : "es-ES",
    pt: country?.toUpperCase() === "BR" ? "pt-BR" : "pt-PT",
    de: "de-DE",
    zh: "zh-CN",
    ja: "ja-JP",
    it: "it-IT",
    ru: "ru-RU",
    ar: "ar-SA",
    hi: "hi-IN",
    nl: "nl-NL",
    ko: "ko-KR",
  };
  
  return defaults[lang] || "en-US";
}
