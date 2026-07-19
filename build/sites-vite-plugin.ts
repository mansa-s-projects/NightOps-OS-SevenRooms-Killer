import type { Plugin } from "vite";

/**
 * Site-creator hosting plugin (local no-op implementation).
 *
 * The original repository was bootstrapped inside an OpenAI Codex
 * site-creator environment where this plugin was provided by the host.
 * It was never committed to git, which broke `next build` type-checking
 * (vite.config.ts imports it). This minimal implementation preserves the
 * exported API so the Vite config stays valid for local dev and builds.
 * Multi-site routing is handled by the app layer (app/b/, app/book/,
 * app/v/[venueSlug]) and Supabase — no build-time virtual modules needed.
 */
export function sites(): Plugin {
  return {
    name: "nightops-sites-plugin",
  };
}

export default sites;
