// Writes index.json for Lara Studio and catalog.yaml for LaraPaper. With --check it only reports problems.
import { writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { larapaperCatalog, readPlugins } from './plugins.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { plugins, problems } = await readPlugins(root);
if (problems.length) {
    for (const problem of problems) console.error('✗ ' + problem);
    process.exit(1);
}
if (!process.argv.includes('--check')) {
    await writeFile(join(root, 'index.json'), JSON.stringify({ version: 1, plugins }, null, 2) + '\n');
    await writeFile(join(root, 'catalog.yaml'), larapaperCatalog(plugins, process.env.GITHUB_REPOSITORY || 'simondoescode/lara-studio-plugins'));
}
console.log('✓ ' + plugins.length + ' plugins: ' + plugins.map(plugin => plugin.title).join(', '));
