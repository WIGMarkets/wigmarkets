import { useEffect } from "react";

export const SITE_URL = "https://wigmarkets.pl";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/api/og?type=fear-greed`;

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
export function setPageSEO({ title, description, path = "/", image = DEFAULT_OG_IMAGE, type = "website" }) {
  if (typeof document === "undefined" || !title) return;

  const normalizedPath = path === "/"
    ? "/"
    : (path.startsWith("/") ? path : `/${path}`).replace(/\/+$/, "");
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const ogImage = image || DEFAULT_OG_IMAGE;

  document.title = title;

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

  useEffect(() => {
    if (!title) return;
    setPageSEO({ title, description, path, image, type });
  }, [title, description, path, image, type]);
}
