// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', 'supabase/migrations/*', 'supabase/functions/**'],
  },
  {
    rules: {
      // Reanimated shared values are mutated via `.value = ...` by design;
      // the React Compiler's generic immutability/effect-setState checks
      // don't know about that exemption and flag legitimate usage.
      'react-hooks/immutability': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
