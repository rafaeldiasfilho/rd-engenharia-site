// Where the prerender writes each page: "<slug>.html", never "<slug>/index.html".
// Both hosts serve "<slug>.html" at "/<slug>" (Vercel through cleanUrls, Cloudflare Pages by default),
// so the address keeps no trailing slash and matches the canonical URL. A "<slug>/index.html" file
// would make Cloudflare Pages redirect "/<slug>" to "/<slug>/".
import path from "node:path";

export const ERROR_EMPTY_PAGE_SLUG = "ERROR_EMPTY_PAGE_SLUG";
export const ERROR_PAGE_SLUG_WITH_EDGE_SLASH = "ERROR_PAGE_SLUG_WITH_EDGE_SLASH";
export const ERROR_PAGE_SLUG_WITH_INVALID_PART = "ERROR_PAGE_SLUG_WITH_INVALID_PART";

export function buildPrerenderedPagePath(distDirectory, pageSlug) {
  if (typeof pageSlug !== "string" || pageSlug === "") throw new Error(ERROR_EMPTY_PAGE_SLUG);
  if (pageSlug.startsWith("/") || pageSlug.endsWith("/")) throw new Error(ERROR_PAGE_SLUG_WITH_EDGE_SLASH);
  const hasInvalidPart = pageSlug.split("/").some((slugPart) => slugPart === "" || slugPart === "." || slugPart === "..");
  if (hasInvalidPart) throw new Error(ERROR_PAGE_SLUG_WITH_INVALID_PART);
  return path.join(distDirectory, `${pageSlug}.html`);
}
