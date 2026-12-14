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
  // Regression rules (docs/regression-checks.md): mistakes that already
  // happened twice become lint errors whose message names the fix.
  {
    files: ["app/experimental/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.property.name=/^(add|remove|toggle)$/][callee.object.property.name='classList']",
          message:
            "REGRESSION: classList mutation in React-owned UI gets wiped on re-render. Fix: hold state in useState and derive className from it. Ledger: docs/regression-checks.md",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/components/liquid-glass/glass-badge", "**/glass-badge"],
              message:
                "REGRESSION: GlassBadge is a fixed-width marquee drop, not a tag. Fix: use a GlassCard chip for tags. Ledger: docs/regression-checks.md",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
