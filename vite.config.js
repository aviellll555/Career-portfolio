import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset URLs work at both the domain root and /Career-portfolio/.
  base: "./",
  publicDir: "public",
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: "index.html",
        accessibility: "accessibility.html",
      },
    },
  },
});
