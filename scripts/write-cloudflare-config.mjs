// Writes dist/_headers and dist/_redirects for Cloudflare Pages from vercel.json. Runs after the prerender.
// On Vercel the two files are just unused static files; vercel.json keeps doing the work there.
import fs from "node:fs";
import path from "node:path";
import { buildCloudflareHeadersFile, buildCloudflareRedirectsFile } from "./cloudflareConfig.mjs";

const projectRoot = process.cwd();
const distDirectory = path.join(projectRoot, "dist");
const vercelConfig = JSON.parse(fs.readFileSync(path.join(projectRoot, "vercel.json"), "utf8"));

fs.writeFileSync(path.join(distDirectory, "_headers"), buildCloudflareHeadersFile(vercelConfig));
fs.writeFileSync(path.join(distDirectory, "_redirects"), buildCloudflareRedirectsFile(vercelConfig));
console.log("Wrote _headers and _redirects for Cloudflare Pages.");
