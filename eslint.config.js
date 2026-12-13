/* The linter looks for real mistakes only: names that don't exist, things never used,
   code that can't run. It has no opinion on how the code is laid out. */
import js from "@eslint/js";
import globals from "globals";

const rules = {
  ...js.configs.recommended.rules,
  "no-unused-vars": ["error", { args: "none", caughtErrors: "none", varsIgnorePattern: "^_" }],
  "no-empty": ["error", { allowEmptyCatch: true }],
};

export default [
  { ignores: ["site/vendor/**", "editor/vendor/**", "node_modules/**", "tools/shots/**"] },
  // what runs in the visitor's browser, the editor's page and the debug window
  { files: ["site/**/*.js", "editor/*.js", "debug/*.js", "experiments/**/*.js"], languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.browser }, rules },
  // what runs in Node: the tools and the editor's server
  { files: ["tools/**/*.mjs", "editor/*.mjs", "eslint.config.js"], languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.node }, rules },
  // what runs at Cloudflare beside the files: the few lines that send a wrong address to the game
  { files: ["worker/*.js"], languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { URL: "readonly", Request: "readonly", Response: "readonly" } }, rules },
  // these tools hand small functions to the browser
  { files: ["tools/check-game.mjs", "tools/make-pictures.mjs"], languageOptions: { globals: { ...globals.node, document: "readonly", localStorage: "readonly" } } },
];
