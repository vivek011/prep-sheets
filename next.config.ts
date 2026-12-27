import type { NextConfig } from 'next';

// GitHub Pages serves the site from a folder, /prep-sheets. Everywhere else this is empty.
const basePath = process.env.BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  devIndicators: false,
  // Stop Next.js from adding its own AGENTS.md to this repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
