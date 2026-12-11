// Turns the headers and redirects of vercel.json into the _headers and _redirects files that
// Cloudflare Pages reads from the build output, so vercel.json stays the single source of both.
// Redirects that match on the host (old domains, www) are left out: _redirects cannot match a host,
// so those become a Redirect Rule in the Cloudflare dashboard.

export const ERROR_UNSUPPORTED_SOURCE_PATTERN = "ERROR_UNSUPPORTED_SOURCE_PATTERN";
export const ERROR_POLICY_DIRECTIVE_MISSING = "ERROR_POLICY_DIRECTIVE_MISSING";

// Cloudflare Web Analytics loads its script from one host and sends its beacon to another.
export const CLOUDFLARE_ANALYTICS_SCRIPT_HOST = "https://static.cloudflareinsights.com";
export const CLOUDFLARE_ANALYTICS_BEACON_HOST = "https://cloudflareinsights.com";

// Cloudflare Pages sets CF_PAGES=1 and Workers Builds sets WORKERS_CI=1 during a build.
export function isCloudflareBuild(environment) {
  return environment.CF_PAGES === "1" || environment.WORKERS_CI === "1";
}

const POLICY_HEADER_NAMES = ["Content-Security-Policy", "Content-Security-Policy-Report-Only"];

export function convertVercelSourceToCloudflarePath(vercelSource) {
  const cloudflarePath = vercelSource.replace(/\/\(\.\*\)$/, "/*").replace(/\/:[a-zA-Z]+\*$/, "/*");
  if (/[()*+?[\]{}|\\]/.test(cloudflarePath.replace(/\/\*$/, ""))) throw new Error(ERROR_UNSUPPORTED_SOURCE_PATTERN);
  if (!cloudflarePath.startsWith("/")) throw new Error(ERROR_UNSUPPORTED_SOURCE_PATTERN);
  return cloudflarePath;
}

function addSourceToPolicyDirective(policy, directiveName, extraSource) {
  const directives = policy.split(";").map((directive) => directive.trim());
  const directiveIndex = directives.findIndex((directive) => directive.split(/\s+/)[0] === directiveName);
  if (directiveIndex === -1) throw new Error(ERROR_POLICY_DIRECTIVE_MISSING);
  directives[directiveIndex] = `${directives[directiveIndex]} ${extraSource}`;
  return directives.join("; ");
}

export function addCloudflareAnalyticsToPolicy(policy) {
  const withScriptHost = addSourceToPolicyDirective(policy, "script-src", CLOUDFLARE_ANALYTICS_SCRIPT_HOST);
  return addSourceToPolicyDirective(withScriptHost, "connect-src", CLOUDFLARE_ANALYTICS_BEACON_HOST);
}

export function buildCloudflareHeadersFile(vercelConfig) {
  const headerRules = vercelConfig.headers || [];
  const blocks = headerRules.map((headerRule) => {
    const headerLines = headerRule.headers.map(({ key, value }) => {
      const finalValue = POLICY_HEADER_NAMES.includes(key) ? addCloudflareAnalyticsToPolicy(value) : value;
      return `  ${key}: ${finalValue}`;
    });
    return [convertVercelSourceToCloudflarePath(headerRule.source), ...headerLines].join("\n");
  });
  return ["# Generated from vercel.json by scripts/write-cloudflare-config.mjs. Do not edit.", ...blocks].join("\n\n") + "\n";
}

export function buildCloudflareRedirectsFile(vercelConfig) {
  const pathRedirects = (vercelConfig.redirects || []).filter((redirectRule) => !redirectRule.has);
  const redirectLines = pathRedirects.map((redirectRule) => {
    const statusCode = redirectRule.permanent === false ? 302 : 301;
    return `${convertVercelSourceToCloudflarePath(redirectRule.source)} ${redirectRule.destination} ${statusCode}`;
  });
  const header = [
    "# Generated from vercel.json by scripts/write-cloudflare-config.mjs. Do not edit.",
    "# Host redirects (old domains and www) are not here: they are a Redirect Rule in the Cloudflare dashboard.",
  ];
  return [...header, ...redirectLines].join("\n") + "\n";
}
