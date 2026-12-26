import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  devIndicators: false,
  // Stop Next.js from adding its own AGENTS.md to this repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
