/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        // In development, proxy API calls so the browser talks to one origin.
        proxy: { "/api": "http://localhost:8000" },
    },
    preview: {
        proxy: { "/api": "http://localhost:8000" },
    },
    build: {
        rollupOptions: {
            output: {
                // Long-lived chunks for the big UI libraries; everything else follows the lazy routes.
                manualChunks(id: string) {
                    if (id.includes("@mui/x-charts")) return "charts";
                    if (id.includes("@mui") || id.includes("@emotion")) return "mui";
                },
            },
        },
    },
    test: {
        environment: "jsdom",
        setupFiles: ["./src/test/setup.ts"],
        css: false,
        exclude: ["e2e/**", "node_modules/**"],
    },
});
