import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Sistema de marca (docs/brand.md): los colores solo viven en src/styles/tokens.css.
  // tests/brand-system.test.mjs revisa lo mismo (más la paleta de Tailwind) en CI.
  {
    files: ["src/components/brand/**/*.{ts,tsx}", "src/app/(brand)/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b|\\b(?:rgba?|hsla?)\\(/]",
          message: "Color suelto en una página o componente de marca: usa un token vc-* (src/styles/tokens.css).",
        },
        {
          selector: "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b|\\b(?:rgba?|hsla?)\\(/]",
          message: "Color suelto en una página o componente de marca: usa un token vc-* (src/styles/tokens.css).",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
