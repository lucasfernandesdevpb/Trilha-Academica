import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Regra de camadas (docs/ARCHITECTURE.md): o core não importa nada de fora dele.
  {
    files: ["src/core/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "!@/core", "!@/core/*"],
              message: "O core não importa nada de fora dele (use caminhos relativos dentro de src/core).",
            },
            { group: ["react", "react-dom", "next", "next/*"], message: "O core é independente de framework." },
          ],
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
    "coverage/**",
    "test-results/**",
    // worker do pdf.js copiado de node_modules (código de terceiros, minificado)
    "public/pdfjs/**",
  ]),
]);

export default eslintConfig;
