import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Retained Playwright HTML reports contain generated third-party bundles.
    "playwright-report/**",
    // Three.js vendor bundles bundled into standalone design mockups.
    "docs/designs/mockups/vendor/**",
    // Vendored Liquid Glass library (bilalgursen/liquid-glass, MIT): copied
    // verbatim and never edited locally, so linting it only produces noise
    // we cannot act on. First-party usage in app/ and components/ is linted.
    "components/liquid-glass/**",
  ]),
]);

export default eslintConfig;
