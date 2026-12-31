import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't generate apps/web/AGENTS.md: agentRules covers Next.js's agent
  // rules, agentUpgrade its upgrade reminders.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
