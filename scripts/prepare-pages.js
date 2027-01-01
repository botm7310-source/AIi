const fs = require('node:fs');
const path = require('node:path');

const distDir = path.resolve(__dirname, '..', 'dist');
const basePath = '/AIi';

function replaceAbsolutePaths(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content
    .replace(/\/_expo\//g, `${basePath}/_expo/`)
    .replace(/(["'])\/assets\//g, `$1${basePath}/assets/`);
  fs.writeFileSync(filePath, content);
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(filePath);
    } else if (/\.(html|js|json)$/.test(entry.name)) {
      replaceAbsolutePaths(filePath);
    }
  }
}

walk(distDir);
