import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { larapaperCatalog, readPlugin, readPlugins } from './plugins.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function copy(t) {
    const target = await mkdtemp(join(tmpdir(), 'plugins-'));
    t.after(() => rm(target, { recursive: true }));
    await cp(join(root, 'plugins/family-calendar'), join(target, 'plugins/family-calendar'), { recursive: true });
    return target;
}

test('every plugin in this repository is complete', async () => {
    const { plugins, problems } = await readPlugins(root);
    assert.deepEqual(problems, []);
    assert.ok(plugins.length > 0);
});

test('missing details are all reported together', async t => {
    const target = await copy(t);
    const directory = join(target, 'plugins/family-calendar');
    await rm(join(directory, 'thumbnail.png'));
    await rm(join(directory, 'fixtures'), { recursive: true });
    await writeFile(join(directory, 'settings.yml'), 'strategy: static\n');
    const text = (await readPlugin(target, 'family-calendar')).problems.join('\n');
    for (const expected of [/thumbnail/, /sample data/, /Set name/, /Describe/, /categories/, /github_url/]) assert.match(text, expected);
});

test('icons with scripts, handlers or outside links are refused', async t => {
    const target = await copy(t);
    const icon = join(target, 'plugins/family-calendar/icon.svg');
    for (const inner of ['<script>1</script>', '<path onload="x()"/>', '<image href="https://example.com/a.png"/>']) {
        await writeFile(icon, '<svg xmlns="http://www.w3.org/2000/svg">' + inner + '</svg>');
        assert.match((await readPlugin(target, 'family-calendar')).problems.join(), /icon\.svg is not a valid image/, inner);
    }
    await writeFile(icon, '<svg xmlns="http://www.w3.org/2000/svg"><use href="#a"/></svg>');
    assert.deepEqual((await readPlugin(target, 'family-calendar')).problems, []);
});

test('the LaraPaper catalogue points at the plugin folder, icon and thumbnail', async () => {
    const { plugins } = await readPlugins(root);
    const entry = YAML.parse(larapaperCatalog(plugins, 'acme/widgets'))['simondoescode-family-calendar'];
    assert.equal(entry.trmnlp.zip_entry_path, 'widgets-main/plugins/family-calendar');
    assert.equal(entry.logo_url, 'https://raw.githubusercontent.com/acme/widgets/main/plugins/family-calendar/icon.svg');
    assert.equal(entry.byos.byos_laravel.compatibility, true);
});
