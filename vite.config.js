import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { FAQ } from "./src/faqItems.js";

const root = path.dirname(fileURLToPath(import.meta.url));

// Injects the FAQPage JSON-LD into index.html from src/faqItems.js (single source of the FAQ).
const faqJsonLd = () => ({
  name: "faq-jsonld",
  transformIndexHtml(html) {
    const data = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    };
    const json = JSON.stringify(data).replace(/</g, "\\u003c");
    return html.replace("</head>", `    <script type="application/ld+json">${json}</script>\n  </head>`);
  },
});

// "@/..." points to src/ (used by the components in src/components/ui).
// Cloudflare Pages sets CF_PAGES=1 during its builds; main.jsx then skips Vercel Web Analytics.
export default defineConfig({
  plugins: [react(), faqJsonLd()],
  define: {
    __HOSTED_ON_CLOUDFLARE_PAGES__: JSON.stringify(process.env.CF_PAGES === "1"),
  },
  resolve: {
    alias: { "@": path.resolve(root, "src") },
  },
});
