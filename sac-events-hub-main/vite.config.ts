import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const lanHosts = process.env["SAC_LAN_HOSTS"]?.split(",").filter(Boolean) ?? [];

export default defineConfig(({ command }) => ({
  plugins: [
    tailwindcss(),
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
      server: { entry: "server" },
    }),
    ...(command === "build"
      ? [
          nitro({
            preset: "cloudflare-module",
            output: {
              dir: ".output",
              publicDir: ".output/public",
              serverDir: ".output/server",
            },
            cloudflare: { nodeCompat: true, deployConfig: true },
          }),
        ]
      : []),
    react(),
  ],
  resolve: {
    alias: { "@": resolve(process.cwd(), "src") },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  server: {
    host: "127.0.0.1",
    port: 8083,
    strictPort: true,
    allowedHosts: ["sac.localhost", ...lanHosts],
    hmr: { clientPort: 8080 },
  },
}));
