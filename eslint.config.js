const js = require('@eslint/js'), g = require('globals');
module.exports = [{ ignores: ['release/**'] }, js.configs.recommended,
  { languageOptions: { sourceType: 'script', globals: { ...g.node, ...g.browser } } }];
