// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  // Build output and generated folders are not our source code.
  globalIgnores(['dist/*', '.expo/*', 'node_modules/*']),
  expoConfig,
]);
