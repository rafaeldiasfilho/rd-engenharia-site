// Each prerendered page is written as "<slug>.html" so neither host adds a trailing slash to its address.
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildPrerenderedPagePath,
  ERROR_EMPTY_PAGE_SLUG,
  ERROR_PAGE_SLUG_WITH_EDGE_SLASH,
  ERROR_PAGE_SLUG_WITH_INVALID_PART,
} from "../../scripts/prerenderPaths.mjs";

const DIST_DIRECTORY = path.join("/tmp", "dist");

describe("buildPrerenderedPagePath", () => {
  it("writes a page as <slug>.html at the root of dist", () => {
    expect(buildPrerenderedPagePath(DIST_DIRECTORY, "engenharia-civil")).toBe(path.join(DIST_DIRECTORY, "engenharia-civil.html"));
  });

  it("keeps nested slugs in their folder", () => {
    expect(buildPrerenderedPagePath(DIST_DIRECTORY, "guias/o-que-e-art-anotacao-de-responsabilidade-tecnica")).toBe(
      path.join(DIST_DIRECTORY, "guias", "o-que-e-art-anotacao-de-responsabilidade-tecnica.html")
    );
  });

  it("refuses an empty or missing slug (that would overwrite the home page)", () => {
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, "")).toThrow(ERROR_EMPTY_PAGE_SLUG);
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, undefined)).toThrow(ERROR_EMPTY_PAGE_SLUG);
  });

  it("refuses a slug that starts or ends with a slash", () => {
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, "/creditos")).toThrow(ERROR_PAGE_SLUG_WITH_EDGE_SLASH);
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, "guias/")).toThrow(ERROR_PAGE_SLUG_WITH_EDGE_SLASH);
  });

  it("refuses empty or dot parts, so nothing is written outside dist", () => {
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, "guias//art")).toThrow(ERROR_PAGE_SLUG_WITH_INVALID_PART);
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, "../fora")).toThrow(ERROR_PAGE_SLUG_WITH_INVALID_PART);
    expect(() => buildPrerenderedPagePath(DIST_DIRECTORY, "guias/./art")).toThrow(ERROR_PAGE_SLUG_WITH_INVALID_PART);
  });
});
