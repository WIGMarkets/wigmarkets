import { useEffect } from "react";

export const SITE_URL = "https://wigmarkets.pl";
export const PUBLISHER_LOGO = `${SITE_URL}/logo-publisher.png`;
export const DEFAULT_OG_IMAGE = `${SITE_URL}/api/og?type=page&title=${encodeURIComponent("WIGmarkets.pl — Notowania GPW i Edukacja")}&subtitle=${encodeURIComponent("Akcje GPW · WIG20 · Kalkulatory · Edukacja")}`;
export const FEAR_GREED_OG_IMAGE = `${SITE_URL}/api/og?type=fear-greed`;
export const DEFAULT_ROBOTS = "index, follow, max-image-preview:large";

export function getPageOgImage(title, subtitle = "Notowania GPW · Analizy · Narzędzia") {
  if (!title) return DEFAULT_OG_IMAGE;
  return `${SITE_URL}/api/og?type=page&title=${encodeURIComponent(String(title).slice(0, 110))}&subtitle=${encodeURIComponent(String(subtitle).slice(0, 70))}`;
}

export function getArticleOgImage(article) {
  if (!article) return DEFAULT_OG_IMAGE;
  if (article.featuredImage && !article.featuredImage.startsWith("/images/edukacja/")) {
    return article.featuredImage.startsWith("http")
      ? article.featuredImage
      : `${SITE_URL}${article.featuredImage}`;
  }
  const title = article.title || "Edukacja inwestycyjna GPW";
  const category = article.category || "edukacja";
  return `${SITE_URL}/api/og?type=article&title=${encodeURIComponent(title)}&category=${encodeURIComponent(category)}`;
}

function upsertMeta(attr, key, content) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMeta(attr, key) {
  document.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

/**
 * Updates document title, canonical link, and Open Graph / Twitter metadata
 * using the canonical https://wigmarkets.pl origin.
 */
export function setPageSEO({
  title,
  description,
  path = "/",
  image,
  type = "website",
  robots = DEFAULT_ROBOTS,
  publishedTime,
  modifiedTime,
  noCanonical = false,
}) {
  if (typeof document === "undefined" || !title) return;

  const normalizedPath = path === "/"
    ? "/"
    : (path.startsWith("/") ? path : `/${path}`).replace(/\/+$/, "");
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const ogImage = image || (normalizedPath === "/" ? DEFAULT_OG_IMAGE : getPageOgImage(title.replace(/\s*[|—–-]\s*WIGmarkets\.pl$/i, "")));

  document.title = title;
  upsertMeta("name", "robots", robots || DEFAULT_ROBOTS);

  if (description) {
    upsertMeta("name", "description", description);
    upsertMeta("property", "og:description", description);
    upsertMeta("name", "twitter:description", description);
  }

  upsertMeta("property", "og:locale", "pl_PL");
  upsertMeta("property", "og:site_name", "WIGmarkets.pl");
  upsertMeta("property", "og:title", title);
  upsertMeta("property", "og:url", canonicalUrl);
  upsertMeta("property", "og:type", type);
  upsertMeta("property", "og:image", ogImage);
  upsertMeta("property", "og:image:width", "1200");
  upsertMeta("property", "og:image:height", "630");
  upsertMeta("property", "og:image:alt", title);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", title);
  upsertMeta("name", "twitter:image", ogImage);

  if (type === "article" && publishedTime) {
    upsertMeta("property", "article:published_time", publishedTime);
  } else {
    removeMeta("property", "article:published_time");
  }
  if (type === "article" && (modifiedTime || publishedTime)) {
    upsertMeta("property", "article:modified_time", modifiedTime || publishedTime);
  } else {
    removeMeta("property", "article:modified_time");
  }

  const existingCanonical = document.querySelector('link[rel="canonical"]');
  if (noCanonical) {
    existingCanonical?.remove();
  } else {
    let canonical = existingCanonical;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalUrl);
  }
}

/**
 * React hook wrapper for setPageSEO.
 */
export function useSEO(config) {
  const title = config?.title;
  const description = config?.description;
  const path = config?.path;
  const image = config?.image;
  const type = config?.type;
  const robots = config?.robots;
  const publishedTime = config?.publishedTime;
  const modifiedTime = config?.modifiedTime;
  const noCanonical = config?.noCanonical;

  useEffect(() => {
    if (!title) return;
    setPageSEO({ title, description, path, image, type, robots, publishedTime, modifiedTime, noCanonical });
  }, [title, description, path, image, type, robots, publishedTime, modifiedTime, noCanonical]);
}
