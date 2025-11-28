import { XMLParser } from "fast-xml-parser";
import fetch from "node-fetch";
import puppeteer, { Browser } from "puppeteer";

// ScraperAPI configuration
const SCRAPER_API_KEY =
  process.env.SCRAPER_API_KEY || "f1673fb965acd6c9ede11614d1b80ffa";
const SCRAPER_API_URL = "https://api.scraperapi.com";

/**
 * Fetch HTML content using ScraperAPI
 */
export async function fetchWithScraperAPI(url: string): Promise<string> {
  const encodedUrl = encodeURIComponent(url);
  const scraperUrl = `${SCRAPER_API_URL}/?api_key=${SCRAPER_API_KEY}&url=${encodedUrl}`;

  console.log(`Fetching URL via ScraperAPI: ${url}`);
  const response = await fetch(scraperUrl);

  if (!response.ok) {
    throw new Error(
      `ScraperAPI failed: ${response.status} ${response.statusText}`
    );
  }

  const html = await response.text();
  return html;
}

export async function scrapeWebsite(url: string) {
  let browser: Browser | null = null;

  try {
    // Fetch HTML using ScraperAPI
    const htmlContent = await fetchWithScraperAPI(url);

    // Use puppeteer to parse the HTML content
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();

    // Load the HTML content directly into the page
    await page.setContent(htmlContent, { waitUntil: "domcontentloaded" });

    const data = await page.evaluate(() => {
      const metaTags = Array.from(document.querySelectorAll("meta")).map(
        (m) => ({
          name: m.getAttribute("name") || m.getAttribute("property"),
          content: m.getAttribute("content"),
        })
      );

      const headers: any = {};
      ["h1", "h2", "h3", "h4", "h5", "h6"].forEach((tag) => {
        headers[tag] = Array.from(document.querySelectorAll(tag)).map(
          (h) => h.textContent?.trim() || ""
        );
      });

      const canonical =
        document.querySelector("link[rel='canonical']")?.getAttribute("href") ||
        null;

      const links = Array.from(document.querySelectorAll("a")).map((a) => ({
        href: a.href,
        text: a.textContent?.trim() || "",
        rel: a.rel || "",
      }));

      const scripts = Array.from(document.querySelectorAll("script")).map(
        (s) => ({
          src: s.getAttribute("src"),
          type: s.getAttribute("type"),
          jsonLD:
            s.type === "application/ld+json" ? s.textContent?.trim() : null,
        })
      );

      const bodyText = document.body.innerText || "";
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

      return {
        title: document.title,
        metaTags,
        headers,
        canonical,
        links,
        scripts,
        wordCount,
        bodyText: bodyText.slice(0, 7000), // truncate to 7k chars for token control
      };
    });

    return data;
  } catch (error) {
    console.error(
      "Error scraping with ScraperAPI, falling back to direct puppeteer:",
      error
    );

    // Fallback to original puppeteer method if ScraperAPI fails
    if (!browser) {
      browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
    }
    const page = await browser.newPage();

    await page.goto(url, { waitUntil: "networkidle2" });

    const data = await page.evaluate(() => {
      const metaTags = Array.from(document.querySelectorAll("meta")).map(
        (m) => ({
          name: m.getAttribute("name") || m.getAttribute("property"),
          content: m.getAttribute("content"),
        })
      );

      const headers: any = {};
      ["h1", "h2", "h3", "h4", "h5", "h6"].forEach((tag) => {
        headers[tag] = Array.from(document.querySelectorAll(tag)).map(
          (h) => h.textContent?.trim() || ""
        );
      });

      const canonical =
        document.querySelector("link[rel='canonical']")?.getAttribute("href") ||
        null;

      const links = Array.from(document.querySelectorAll("a")).map((a) => ({
        href: a.href,
        text: a.textContent?.trim() || "",
        rel: a.rel || "",
      }));

      const scripts = Array.from(document.querySelectorAll("script")).map(
        (s) => ({
          src: s.getAttribute("src"),
          type: s.getAttribute("type"),
          jsonLD:
            s.type === "application/ld+json" ? s.textContent?.trim() : null,
        })
      );

      const bodyText = document.body.innerText || "";
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

      return {
        title: document.title,
        metaTags,
        headers,
        canonical,
        links,
        scripts,
        wordCount,
        bodyText: bodyText.slice(0, 7000), // truncate to 7k chars for token control
      };
    });

    return data;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

export async function scrapeWebsiteUrl(url: string) {
  let browser: Browser | null = null;

  try {
    // Fetch HTML using ScraperAPI
    const htmlContent = await fetchWithScraperAPI(url);

    // Use puppeteer to parse the HTML content
    browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();

    await page.setContent(htmlContent, { waitUntil: "domcontentloaded" });

    const data = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll("a")).map((a) => ({
        href: a.href,
        text: a.textContent?.trim() || "",
        rel: a.rel || "",
      }));

      return {
        links,
      };
    });

    return data;
  } catch (error) {
    console.error(
      "Error scraping with ScraperAPI, falling back to direct puppeteer:",
      error
    );

    // Fallback to original puppeteer method
    if (!browser) {
      browser = await puppeteer.launch({ headless: true });
    }
    const page = await browser.newPage();

    await page.goto(url, { waitUntil: "networkidle2" });

    const data = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll("a")).map((a) => ({
        href: a.href,
        text: a.textContent?.trim() || "",
        rel: a.rel || "",
      }));

      return {
        links,
      };
    });

    return data;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

export async function discoverSitemapUrl(websiteUrl: string): Promise<string | null> {
  try {
    const url = new URL(websiteUrl);
    const baseUrl = `${url.protocol}//${url.host}`;

    const commonSitemapPaths = [
      "/sitemap.xml",
      "/sitemap_index.xml",
      "/sitemap-index.xml",
      "/sitemap1.xml",
      "/sitemap/sitemap.xml",
      "/wp-sitemap.xml",
    ];

    for (const path of commonSitemapPaths) {
      try {
        const sitemapUrl = `${baseUrl}${path}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const res = await fetch(sitemapUrl, {
          method: "HEAD",
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const contentType = res.headers.get("content-type");
          if (contentType?.includes("xml") || contentType?.includes("text")) {
            const fullRes = await fetch(sitemapUrl, { signal: controller.signal });
            const text = await fullRes.text();
            if (
              text.includes("<?xml") &&
              (text.includes("sitemap") || text.includes("urlset"))
            ) {
              console.log(`✅ Found sitemap at: ${sitemapUrl}`);
              return sitemapUrl;
            }
          }
        }
      } catch (error) {
        continue;
      }
    }

    try {
      const robotsUrl = `${baseUrl}/robots.txt`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const robotsRes = await fetch(robotsUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (robotsRes.ok) {
        const robotsText = await robotsRes.text();
        const sitemapLines = robotsText
          .split("\n")
          .filter((line) => line.toLowerCase().startsWith("sitemap:"))
          .map((line) => {
            const parts = line.split(":");
            return parts.slice(1).join(":").trim();
          })
          .filter(Boolean);

        for (const sitemapUrl of sitemapLines) {
          try {
            const sitemapController = new AbortController();
            const sitemapTimeoutId = setTimeout(
              () => sitemapController.abort(),
              5000
            );

            const res = await fetch(sitemapUrl, {
              method: "HEAD",
              signal: sitemapController.signal,
            });
            clearTimeout(sitemapTimeoutId);

            if (res.ok) {
              const contentType = res.headers.get("content-type");
              if (contentType?.includes("xml") || contentType?.includes("text")) {
                const fullRes = await fetch(sitemapUrl, {
                  signal: sitemapController.signal,
                });
                const text = await fullRes.text();
                if (
                  text.includes("<?xml") &&
                  (text.includes("sitemap") || text.includes("urlset"))
                ) {
                  console.log(`✅ Found sitemap in robots.txt: ${sitemapUrl}`);
                  return sitemapUrl;
                }
              }
            }
          } catch (error) {
            continue;
          }
        }
      }
    } catch (error) {
      console.log("Could not fetch robots.txt:", error);
    }

    return null;
  } catch (error) {
    console.error("Error discovering sitemap:", error);
    return null;
  }
}

export async function fetchSitemapUrls(sitemapUrl: string): Promise<string[]> {
  const res = await fetch(sitemapUrl);
  if (!res.ok) throw new Error(`Failed to fetch sitemap: ${res.status}`);
  const xml = await res.text();

  const parser = new XMLParser();
  const parsed = parser.parse(xml);

  const urls: string[] = [];

  if (parsed.sitemapindex?.sitemap) {
    const sitemaps = Array.isArray(parsed.sitemapindex.sitemap)
      ? parsed.sitemapindex.sitemap
      : [parsed.sitemapindex.sitemap];

    for (const s of sitemaps) {
      if (s.loc) {
        const childUrls = await fetchSitemapUrls(s.loc);
        urls.push(...childUrls);
      }
    }
  } else if (parsed.urlset?.url) {
    const urlEntries = Array.isArray(parsed.urlset.url)
      ? parsed.urlset.url
      : [parsed.urlset.url];
    urlEntries.forEach((u: any) => u.loc && urls.push(u.loc));
  }

  return urls;
}
