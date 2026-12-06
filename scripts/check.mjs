import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
let checked = 0;
for (const directory of ['', 'scripts/', 'tests/']) {
  let entries;
  try {
    entries = await readdir(new URL(directory, root), { withFileTypes: true });
  } catch (error) {
    // Production builds do not include the test suite.
    if (directory === 'tests/' && error.code === 'ENOENT') continue;
    throw error;
  }
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(?:js|mjs)$/.test(entry.name)) continue;
    const file = fileURLToPath(new URL(directory + entry.name, root));
    const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
    checked++;
  }
}
console.log(
  `JavaScript syntax checks passed for ${checked} files. No lint configuration is installed.`,
);
