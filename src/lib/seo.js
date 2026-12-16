import { useEffect } from "react";

export const SITE_URL = "https://wigmarkets.pl";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/api/og?type=fear-greed`;
export const DEFAULT_ROBOTS = "index, follow, max-image-preview:large";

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

/**
 * Updates document title, canonical link, and Open Graph / Twitter metadata
 * using the canonical https://wigmarkets.pl origin.
 */
export function setPageSEO({ title, description, path = "/", image = DEFAULT_OG_IMAGE, type = "website", robots = DEFAULT_ROBOTS }) {
  if (typeof document === "undefined" || !title) return;

  const normalizedPath = path === "/"
    ? "/"
    : (path.startsWith("/") ? path : `/${path}`).replace(/\/+$/, "");
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const ogImage = image || DEFAULT_OG_IMAGE;

  document.title = title;
  upsertMeta("name", "robots", robots || DEFAULT_ROBOTS);

  if (description) {
    upsertMeta("name", "description", description);
    upsertMeta("property", "og:description", description);
    upsertMeta("name", "twitter:description", description);
  }

  upsertMeta("property", "og:title", title);
  upsertMeta("property", "og:url", canonicalUrl);
  upsertMeta("property", "og:type", type);
  upsertMeta("property", "og:image", ogImage);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", title);
  upsertMeta("name", "twitter:image", ogImage);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", canonicalUrl);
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

  useEffect(() => {
    if (!title) return;
    setPageSEO({ title, description, path, image, type, robots });
  }, [title, description, path, image, type, robots]);
}
