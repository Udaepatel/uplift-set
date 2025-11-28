/**
 * Social Sharing Utilities
 * Generates share URLs for various social media platforms
 */

export interface ShareData {
  url: string;
  title: string;
  description?: string;
  image?: string;
  hashtags?: string[];
}

/**
 * Get the current page URL or construct from blog data
 */
export function getShareUrl(blogUrl?: string): string {
  if (typeof window !== "undefined") {
    return blogUrl || window.location.href;
  }
  return blogUrl || "";
}

/**
 * Generate Twitter/X share URL
 */
export function getTwitterShareUrl(data: ShareData): string {
  const url = encodeURIComponent(data.url);
  const text = encodeURIComponent(data.title);
  const hashtags = data.hashtags ? encodeURIComponent(data.hashtags.join(",")) : "";
  
  let shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
  if (hashtags) {
    shareUrl += `&hashtags=${hashtags}`;
  }
  return shareUrl;
}

/**
 * Generate Facebook share URL
 * Note: Facebook doesn't allow pre-filling text for security reasons.
 * The link preview will appear automatically if the page has Open Graph meta tags
 * and is publicly accessible (not localhost).
 */
export function getFacebookShareUrl(data: ShareData): string {
  const url = encodeURIComponent(data.url);
  // Facebook's share dialog only accepts the 'u' parameter
  // The link preview is generated from Open Graph meta tags on the page
  return `https://www.facebook.com/sharer/sharer.php?u=${url}`;
}

/**
 * Generate LinkedIn share URL
 */
export function getLinkedInShareUrl(data: ShareData): string {
  const url = encodeURIComponent(data.url);
  const title = encodeURIComponent(data.title);
  const summary = data.description ? encodeURIComponent(data.description) : "";
  
  let shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}&title=${title}`;
  if (summary) {
    shareUrl += `&summary=${summary}`;
  }
  return shareUrl;
}

/**
 * Generate Reddit share URL
 */
export function getRedditShareUrl(data: ShareData): string {
  const url = encodeURIComponent(data.url);
  const title = encodeURIComponent(data.title);
  return `https://reddit.com/submit?url=${url}&title=${title}`;
}

/**
 * Generate Pinterest share URL
 */
export function getPinterestShareUrl(data: ShareData): string {
  const url = encodeURIComponent(data.url);
  const description = data.description ? encodeURIComponent(data.description) : encodeURIComponent(data.title);
  const media = data.image ? encodeURIComponent(data.image) : "";
  
  let shareUrl = `https://pinterest.com/pin/create/button/?url=${url}&description=${description}`;
  if (media) {
    shareUrl += `&media=${media}`;
  }
  return shareUrl;
}

/**
 * Generate WhatsApp share URL
 */
export function getWhatsAppShareUrl(data: ShareData): string {
  const url = encodeURIComponent(data.url);
  const text = encodeURIComponent(`${data.title} ${data.url}`);
  return `https://wa.me/?text=${text}`;
}

/**
 * Generate Email share URL
 */
export function getEmailShareUrl(data: ShareData): string {
  const subject = encodeURIComponent(data.title);
  const body = encodeURIComponent(`${data.description || data.title}\n\n${data.url}`);
  return `mailto:?subject=${subject}&body=${body}`;
}

/**
 * Copy URL to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      const success = document.execCommand("copy");
      document.body.removeChild(textArea);
      return success;
    }
  } catch (error) {
    console.error("Failed to copy to clipboard:", error);
    return false;
  }
}

