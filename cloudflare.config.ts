import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "dual-track-ai-platform",
    compatibilityDate: "2026-12-13",
    entrypoint,
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: ["/api/*"],
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "learnai-db" }),
    },
  },
});
