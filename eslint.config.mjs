// import js from "@eslint/js";
// import tseslint from "typescript-eslint";
// import prettier from "eslint-config-prettier";

// export default tseslint.config(
//   { ignores: ["**/dist/**", "**/node_modules/**", "**/coverage/**"] },
//   js.configs.recommended,
//   ...tseslint.configs.recommended,
//   prettier,
// );

import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**", "**/coverage/**"] },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  {
    files: ["**/*.cjs"],
    languageOptions: {
      globals: {
        module: "readonly",
        require: "readonly",
        exports: "readonly",
      },
    },
  },

  prettier,
);
