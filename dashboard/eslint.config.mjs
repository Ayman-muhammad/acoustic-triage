/*
 * ESLint flat config for the A-Triage dashboard.
 *
 * Why not `eslint-config-next`:
 *   The 15.x line publishes presets whose shape varies between minor
 *   releases, and the version installed here still carries a legacy
 *   `extends` key internally. ESLint 9 rejects that at load time.
 *
 *   Rather than pin a specific minor and hope the shape does not change,
 *   this file composes the same plugins directly. Every rule we run is
 *   visible below. That visibility is worth more than the convenience of
 *   the meta-package.
 *
 * Plugins composed:
 *   - @next/eslint-plugin-next    Next.js specific rules
 *   - typescript-eslint           TypeScript flat-config preset
 *   - eslint-plugin-react         React rules and JSX settings
 *   - eslint-plugin-react-hooks   Rules of Hooks, exhaustive deps
 *   - eslint-plugin-jsx-a11y      JSX accessibility rules
 *
 * These are the same underlying plugins `eslint-config-next` wraps.
 */

import nextPlugin from "@next/eslint-plugin-next";
import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

/** @type {import("eslint").Linter.Config[]} */
const config = [
  // Ignore build output and Next-generated type shims.
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "node_modules/**"
    ]
  },

  // Base TypeScript preset (parser + recommended rules).
  ...tseslint.configs.recommended,

  // React, hooks, JSX settings.
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    plugins: {
      react,
      "react-hooks": reactHooks
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true }
      }
    },
    settings: {
      react: { version: "detect" }
    },
    rules: {
      "react/react-in-jsx-scope": "off", // Not needed with the App Router.
      "react/prop-types": "off",         // We use TypeScript.
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "no-unused-vars": "off",           // Handled by the TS rule below.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }
      ]
    }
  },

  // Next.js specific rules, applied only to source files.
  {
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    plugins: {
      "@next/next": nextPlugin
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules
    }
  },

  // JSX accessibility. Applies to source only; test files do not need it.
  {
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    plugins: {
      "jsx-a11y": jsxA11y
    },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules
    }
  }
];

export default config;