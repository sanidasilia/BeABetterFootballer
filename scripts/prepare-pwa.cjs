const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(x => !x.name.startsWith('.'))
    .flatMap(x => {
      const file = path.join(dir, x.name);
      return x.isDirectory() ? walk(file) : [file];
    });
}

const files = walk(dist)
  .map(file => path.relative(dist, file).split(path.sep).join('/'))
  .filter(file => file !== 'sw.js' && !file.endsWith('.map'))
  .sort();

const template = fs.readFileSync(
  path.join(root, 'public', 'sw.js'), 'utf8'
);

const hash = crypto.createHash('sha256');
hash.update(template);

for (const file of files) {
  hash.update(file);
  hash.update(fs.readFileSync(path.join(dist, file)));
}

const version = hash.digest('hex').slice(0, 16);

const sw = template
  .replace('__BUILD_VERSION__', version)
  .replace('/* __PRECACHE__ */ []', JSON.stringify(files));

fs.writeFileSync(path.join(dist, 'sw.js'), sw);

console.log(`PWA version: ${version}`);
console.log(`Offline files: ${files.length}`);