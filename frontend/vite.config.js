
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],

    test: {
        environment: "jsdom",

        setupFiles: [
            "./src/tests/setup.js"
        ],

        include: [
            "src/tests/**/*.test.{js,jsx}"
        ],

        coverage: {
            provider: "v8",

            reporter: [
                "text",
                "html"
            ],

            include: [
                "src/utils/**/*.js",
                "src/components/products/**/*.jsx",
                "src/pages/**/*.jsx"
            ],

            exclude: [
                "src/tests/**"
            ]
        }
    }
});
