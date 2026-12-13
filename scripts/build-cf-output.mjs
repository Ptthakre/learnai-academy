import fs from "node:fs";
import path from "node:path";
import {
  cleanBuildOutputDir,
  getWorkerBundleDir,
  writeAssets,
  writeRootConfig,
  writeWorkerConfig,
} from "@cloudflare/build-output-utils";
import { loadAndParseConfig } from "@cloudflare/config";

const root = process.cwd();
const configPath = path.join(root, "cloudflare.config.ts");

const { config } = await loadAndParseConfig(configPath, { isPreview: false, mode: "production" });
if (!config.worker) {
  throw new Error("Missing worker config in cloudflare.config.ts");
}

await cleanBuildOutputDir(root);
await writeRootConfig({
  root,
  settings: config.settings,
  buildContext: { isPreview: false, mode: "production" },
  producer: { name: "learnai-builder", version: "2.0.0" },
});

const bundleDir = getWorkerBundleDir(root);
fs.mkdirSync(bundleDir, { recursive: true });
fs.copyFileSync(path.join(root, ".worker-dist", "worker.js"), path.join(bundleDir, "worker.js"));

await writeAssets({
  root,
  sourceDirectory: path.join(root, "dist"),
});

await writeWorkerConfig({
  root,
  config: config.worker,
  manifest: {
    type: "complete",
    mainModule: "worker.js",
    modules: {
      "worker.js": { type: "esm" },
    },
  },
});

console.log("Cloudflare Build Output written cleanly to .cloudflare/output/v1");
