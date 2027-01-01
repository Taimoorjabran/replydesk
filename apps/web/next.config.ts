import type { NextConfig } from "next";

// Set by the Pages workflow (e.g. "/replydesk") to build a static export that
// GitHub Pages serves from a project subpath. Unset for local dev and CI builds.
const pagesBasePath = process.env.PAGES_BASE_PATH;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't generate apps/web/AGENTS.md: agentRules covers Next.js's agent
  // rules, agentUpgrade its upgrade reminders.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  ...(pagesBasePath !== undefined && {
    output: "export",
    basePath: pagesBasePath,
    // Emit inbox/index.html rather than inbox.html so /inbox/ resolves on Pages.
    trailingSlash: true,
    images: { unoptimized: true },
  }),
};

export default nextConfig;
