// @ts-check
import astro from "eslint-plugin-astro";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      "dist/**",
      ".astro/**",
      ".wrangler/**",
      "node_modules/**",
      "worker-configuration.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  // だれでも使えるよう、アクセシビリティの規則は strict を使う（docs/spec.md 3章：アクセシビリティの目標）
  ...astro.configs["jsx-a11y-strict"],
  {
    rules: {
      // 見えない文字（ゼロ幅文字・双方向制御文字）を、コード中に混ぜない。日本語の全角スペースは文字列・コメントでは許す
      "no-irregular-whitespace": [
        "error",
        { skipStrings: true, skipComments: true, skipTemplates: false, skipJSXText: true },
      ],
      "no-misleading-character-class": "error",
    },
  },
);
