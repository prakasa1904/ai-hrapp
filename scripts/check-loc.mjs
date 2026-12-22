import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const MAX_LINES = 500;

const SCOPES = [
  { dir: 'src', excludes: new Set(['src/client/app/routeTree.gen.ts']) },
  { dir: 'scripts', excludes: new Set() },
];

const ROOT_CONFIG_FILES = [
  'AGENTS.md',
  'package.json',
  'tsconfig.json',
  'tsconfig.base.json',
  'tsconfig.client.json',
  'tsconfig.server.json',
  'vite.config.ts',
  'eslint.config.mjs',
  'index.html',
];

const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git', '.npm-cache', 'coverage', 'data', 'out']);

function countLines(content) {
  if (content.length === 0) {
    return 0;
  }
  const withoutTrailingNewline = content.endsWith('\n') ? content.slice(0, -1) : content;
  return withoutTrailingNewline.split('\n').length;
}

async function walk(dir, excludes, found) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath, excludes, found);
    } else if (!excludes.has(fullPath)) {
      found.push(fullPath);
    }
  }
}

async function main() {
  const files = [];
  for (const scope of SCOPES) {
    await walk(scope.dir, scope.excludes, files);
  }
  for (const rootFile of ROOT_CONFIG_FILES) {
    files.push(rootFile);
  }

  const violations = [];
  const checked = [];
  for (const file of files) {
    let content;
    try {
      content = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    const lines = countLines(content);
    checked.push(`${file} (${lines})`);
    if (lines > MAX_LINES) {
      violations.push(`${file}: ${lines} lines (max ${MAX_LINES})`);
    }
  }

  console.log(`Checked ${checked.length} files under src/, scripts/ and root config.`);
  if (violations.length > 0) {
    console.error(`Line-count violations (limit ${MAX_LINES}):`);
    for (const violation of violations) {
      console.error(`  ${violation}`);
    }
    process.exitCode = 1;
  } else {
    console.log('All files within the line-count limit.');
  }
}

await main();
