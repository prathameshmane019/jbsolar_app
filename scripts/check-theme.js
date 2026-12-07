const fs = require('fs');
const path = require('path');

const srcRoot = path.join(process.cwd(), 'src');
const rawHex = /#[0-9a-fA-F]{3,8}\b/g;
const failures = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'theme' || entry.name === 'locales') continue;
      walk(fullPath);
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      if (fullPath.endsWith(path.join('src', 'constants', 'theme.ts'))) continue;
      const text = fs.readFileSync(fullPath, 'utf8');
      const matches = text
        .replace(/&#039;/g, '')
        .match(rawHex);
      if (matches) failures.push(`${path.relative(process.cwd(), fullPath)}: ${[...new Set(matches)].join(', ')}`);
    }
  }
}

walk(srcRoot);
if (failures.length) {
  console.error('Raw hex colors found outside theme/locales:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('No raw hex colors found outside theme/locales.');
