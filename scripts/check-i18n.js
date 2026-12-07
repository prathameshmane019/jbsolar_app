const fs = require('fs');
const path = require('path');

const localeRoot = path.join(process.cwd(), 'src', 'locales');
const namespaces = ['common', 'auth', 'errors', 'validation'];
const languages = ['en', 'hi', 'mr'];

function flatten(object, prefix = '') {
  const result = new Map();
  for (const [key, value] of Object.entries(object)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [nestedKey, nestedValue] of flatten(value, fullKey)) {
        result.set(nestedKey, nestedValue);
      }
    } else {
      result.set(fullKey, value);
    }
  }
  return result;
}

let failed = false;
for (const namespace of namespaces) {
  const basePath = path.join(localeRoot, 'en', `${namespace}.json`);
  if (!fs.existsSync(basePath)) continue;

  const base = flatten(JSON.parse(fs.readFileSync(basePath, 'utf8')));
  for (const language of languages) {
    const filePath = path.join(localeRoot, language, `${namespace}.json`);
    if (!fs.existsSync(filePath)) {
      console.error(`Missing locale namespace file: ${language}:${namespace}`);
      failed = true;
      continue;
    }
    const locale = flatten(JSON.parse(fs.readFileSync(filePath, 'utf8')));
    for (const key of base.keys()) {
      if (!locale.has(key)) {
        console.error(`Missing i18n key: ${language}:${namespace}.${key}`);
        failed = true;
      }
    }
  }
}

if (failed) process.exit(1);
console.log('i18n locale keys are complete.');
