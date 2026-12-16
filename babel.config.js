/**
 * Inlines MB_PROD_API_BASE_URL, MB_PROD_WS_BASE_URL and MB_RELEASE_CLEARTEXT
 * as string literals. A release bundle therefore contains the URLs supplied to
 * that build. An empty value stays empty and the Android release task refuses
 * to package it (scripts/require-prod-urls.mjs).
 */
const fs = require('fs');
const path = require('path');

/**
 * Same precedence as scripts/require-prod-urls.mjs: process env first, then
 * android/prod-endpoints.properties (gitignored) for any name still unset.
 * Without this fallback the release gate could pass on the properties file
 * while the bundle was inlined with empty URLs.
 */
function readProdEndpointProps() {
  const file = path.join(__dirname, 'android', 'prod-endpoints.properties');
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

function resolveMbValues() {
  const props = readProdEndpointProps();
  const read = name => {
    const fromEnv = process.env[name];
    if (fromEnv != null && fromEnv.trim() !== '') return fromEnv.trim();
    return (props[name] ?? '').trim();
  };
  return {
    MB_PROD_API_BASE_URL: read('MB_PROD_API_BASE_URL'),
    MB_PROD_WS_BASE_URL: read('MB_PROD_WS_BASE_URL'),
    MB_RELEASE_CLEARTEXT: read('MB_RELEASE_CLEARTEXT'),
  };
}

function inlineMbProdUrls({ types: t }) {
  const values = resolveMbValues();
  return {
    name: 'inline-mb-prod-urls',
    visitor: {
      Identifier(path) {
        const name = path.node.name;
        if (!Object.prototype.hasOwnProperty.call(values, name)) return;
        const parent = path.parent;
        if (!parent) return;
        if (parent.type === 'TSTypeReference' || parent.type === 'TSTypeQuery') return;
        if (parent.type === 'VariableDeclarator' && parent.id === path.node) return;
        if (parent.type === 'FunctionDeclaration' && parent.id === path.node) return;
        path.replaceWith(t.stringLiteral(values[name]));
      },
    },
  };
}

module.exports = function babelConfig(api) {
  api.cache.using(() => {
    const v = resolveMbValues();
    return [v.MB_PROD_API_BASE_URL, v.MB_PROD_WS_BASE_URL, v.MB_RELEASE_CLEARTEXT].join('\n');
  });
  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [inlineMbProdUrls],
  };
};
