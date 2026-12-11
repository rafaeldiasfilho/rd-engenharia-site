// The _headers and _redirects files for Cloudflare Pages come from vercel.json, so both hosts send
// the same headers and redirects. Host redirects stay out: Cloudflare needs a dashboard rule for them.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  addCloudflareAnalyticsToPolicy,
  buildCloudflareHeadersFile,
  buildCloudflareRedirectsFile,
  CLOUDFLARE_ANALYTICS_BEACON_HOST,
  CLOUDFLARE_ANALYTICS_SCRIPT_HOST,
  convertVercelSourceToCloudflarePath,
  ERROR_POLICY_DIRECTIVE_MISSING,
  ERROR_UNSUPPORTED_SOURCE_PATTERN,
  isCloudflareBuild,
} from "../../scripts/cloudflareConfig.mjs";

const projectVercelConfig = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));

describe("convertVercelSourceToCloudflarePath", () => {
  it("turns the Vercel wildcards into a Cloudflare splat", () => {
    expect(convertVercelSourceToCloudflarePath("/(.*)")).toBe("/*");
    expect(convertVercelSourceToCloudflarePath("/assets/(.*)")).toBe("/assets/*");
    expect(convertVercelSourceToCloudflarePath("/imprimir/:path*")).toBe("/imprimir/*");
  });

  it("keeps plain paths and named placeholders", () => {
    expect(convertVercelSourceToCloudflarePath("/cidades")).toBe("/cidades");
    expect(convertVercelSourceToCloudflarePath("/cidades/:slug")).toBe("/cidades/:slug");
  });

  it("refuses regular expressions that Cloudflare cannot read", () => {
    expect(() => convertVercelSourceToCloudflarePath("/(guias|artigos)/:slug")).toThrow(ERROR_UNSUPPORTED_SOURCE_PATTERN);
    expect(() => convertVercelSourceToCloudflarePath("/fotos/(.*).webp")).toThrow(ERROR_UNSUPPORTED_SOURCE_PATTERN);
    expect(() => convertVercelSourceToCloudflarePath("cidades")).toThrow(ERROR_UNSUPPORTED_SOURCE_PATTERN);
  });
});

describe("addCloudflareAnalyticsToPolicy", () => {
  it("allows the Cloudflare Web Analytics script and beacon", () => {
    const policy = addCloudflareAnalyticsToPolicy("default-src 'self'; script-src 'self'; connect-src 'self'");
    expect(policy).toBe(
      `default-src 'self'; script-src 'self' ${CLOUDFLARE_ANALYTICS_SCRIPT_HOST}; connect-src 'self' ${CLOUDFLARE_ANALYTICS_BEACON_HOST}`
    );
  });

  it("refuses a policy without script-src or connect-src", () => {
    expect(() => addCloudflareAnalyticsToPolicy("default-src 'self'; connect-src 'self'")).toThrow(ERROR_POLICY_DIRECTIVE_MISSING);
    expect(() => addCloudflareAnalyticsToPolicy("default-src 'self'; script-src 'self'")).toThrow(ERROR_POLICY_DIRECTIVE_MISSING);
  });
});

describe("_headers built from the project's vercel.json", () => {
  const headersFile = buildCloudflareHeadersFile(projectVercelConfig);

  it("sends the security headers on every page", () => {
    expect(headersFile).toContain("/*\n  X-Content-Type-Options: nosniff");
    expect(headersFile).toContain("  X-Frame-Options: DENY");
  });

  it("keeps the policy from vercel.json and adds only the Cloudflare analytics hosts", () => {
    const policyLine = headersFile.split("\n").find((line) => line.startsWith("  Content-Security-Policy-Report-Only:"));
    expect(policyLine).toContain(`script-src 'self' 'sha256-`);
    expect(policyLine).toContain(CLOUDFLARE_ANALYTICS_SCRIPT_HOST);
    expect(policyLine).toContain(`connect-src 'self' https://*.supabase.co wss://*.supabase.co ${CLOUDFLARE_ANALYTICS_BEACON_HOST}`);
    expect(policyLine).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  });

  it("keeps the cache rules and the noindex of the print pages", () => {
    expect(headersFile).toContain("/assets/*\n  Cache-Control: public, max-age=31536000, immutable");
    expect(headersFile).toContain("/imprimir/*\n  X-Robots-Tag: noindex, nofollow");
  });
});

describe("_redirects built from the project's vercel.json", () => {
  const redirectsFile = buildCloudflareRedirectsFile(projectVercelConfig);

  it("keeps the old city addresses pointing to the service area page", () => {
    expect(redirectsFile).toContain("/cidades /onde-atendemos 301");
    expect(redirectsFile).toContain("/cidades/:slug /onde-atendemos 301");
  });

  it("leaves out the host redirects, which _redirects cannot match", () => {
    expect(redirectsFile).not.toContain("rdibiraengenharia.com.br/:path");
    expect(redirectsFile.split("\n").filter((line) => line && !line.startsWith("#"))).toHaveLength(2);
  });

  it("uses 302 for a redirect that is not permanent", () => {
    const temporaryRedirects = buildCloudflareRedirectsFile({ redirects: [{ source: "/a", destination: "/b", permanent: false }] });
    expect(temporaryRedirects).toContain("/a /b 302");
  });
});

describe("isCloudflareBuild", () => {
  it("is true on a Cloudflare Pages build", () => {
    expect(isCloudflareBuild({ CF_PAGES: "1" })).toBe(true);
  });

  it("is true on a Workers Builds build", () => {
    expect(isCloudflareBuild({ WORKERS_CI: "1", CI: "true" })).toBe(true);
  });

  it("is false on a Vercel build", () => {
    expect(isCloudflareBuild({ VERCEL: "1", CI: "1" })).toBe(false);
  });

  it("is false with no build variables", () => {
    expect(isCloudflareBuild({})).toBe(false);
  });

  it("is false when the variables hold another value", () => {
    expect(isCloudflareBuild({ CF_PAGES: "0", WORKERS_CI: "" })).toBe(false);
  });
});
