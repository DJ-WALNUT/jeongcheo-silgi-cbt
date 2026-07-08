import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" keeps asset paths relative so the built site works when served
// from a subpath or opened via a static host.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { port: 5173, host: true },
});
