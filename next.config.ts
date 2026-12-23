import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Margaret's character sheet is read from disk, so ship it with the server.
  outputFileTracingIncludes: {
    "/api/chat": ["./.claude/skills/margaret-persona/references/character.md"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
