import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // JavaScript also for older phones/browsers (iOS 14, Chrome 87): newer syntax would stop the
    // whole site there with a syntax error. CSS keeps the Vite default target.
    target: ["es2020", "chrome87", "edge88", "firefox78", "safari14"],
    cssTarget: ["chrome107", "edge107", "firefox104", "safari16"],
  },
});
