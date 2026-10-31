import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    DISABLE_AUTH_GATE: process.env.DISABLE_AUTH_GATE,
  },
};

export default nextConfig;
