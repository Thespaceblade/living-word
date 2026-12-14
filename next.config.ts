import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "1";
// STATIC_BASE_PATH overrides the GitHub Pages sub-path (Azure Static Web Apps serves from the root: STATIC_BASE_PATH="").
const basePath = isGithubPages ? (process.env.STATIC_BASE_PATH ?? "/living-word") : "";

const nextConfig: NextConfig = {
  output: isGithubPages ? "export" : undefined,
  trailingSlash: isGithubPages ? true : undefined,
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_STATIC_EXPORT: isGithubPages ? "1" : "",
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_READ_SHELL: isGithubPages && process.env.READ_SHELL === "1" ? "1" : "",
  },
  ...(isGithubPages
    ? {}
    : {
        async redirects() {
          return [
            {
              source: "/read/:slug/:chapter",
              destination: "/read/kjv/:slug/:chapter",
              permanent: false,
            },
          ];
        },
      }),
};

export default nextConfig;
