import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

/**
 * Preserve the Site Creator plugin API and package the hosting manifest expected
 * by scripts/validate-artifact.sh. Application routing remains handled by the
 * app layer and Supabase; this plugin only owns the build artifact contract.
 */
export function sites(): Plugin {
  let projectRoot = process.cwd();
  let outDir = "dist";

  return {
    name: "nightops-sites-plugin",

    configResolved(config) {
      projectRoot = config.root;
      outDir = config.build.outDir;
    },

    async closeBundle() {
      const source = path.resolve(projectRoot, ".openai/hosting.json");
      const destinationDirectory = path.resolve(projectRoot, outDir, ".openai");
      const destination = path.join(destinationDirectory, "hosting.json");

      await mkdir(destinationDirectory, { recursive: true });
      await copyFile(source, destination);
    },
  };
}

export default sites;
