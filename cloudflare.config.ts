import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "team-scrambler",
    compatibilityDate: "2026-12-18",
    assets: {
      notFoundHandling: "single-page-application",
    },
    domains: ["team-scrambler.paularoid.me"],
  },
});
