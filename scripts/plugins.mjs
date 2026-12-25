import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import YAML from 'yaml';

const layouts = ['full', 'half_horizontal', 'half_vertical', 'quadrant'];
const sources = [...layouts, 'shared'].map(name => name + '.blade.php');
const transforms = ['transform.js', 'transform.php', 'transform.py', 'transform.rb'];
const iconNames = ['icon.svg', 'icon.png', 'icon.webp', 'icon.jpg'];
const thumbnailNames = ['thumbnail.png', 'thumbnail.webp', 'thumbnail.jpg'];
const maxIconBytes = 100_000;
const maxThumbnailBytes = 500_000;
const maxFileBytes = 900_000;

const signatures = {
    png: bytes => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    jpg: bytes => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    webp: bytes => bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP',
    svg: bytes => {
        const text = bytes.toString('utf8');
        return /<svg[\s>]/i.test(text) && !/<script|<foreignObject|<!ENTITY|\son\w+\s*=|(?:href|src)\s*=\s*["']?\s*(?!["'#\s]|data:image\/)/i.test(text);
    },
};

async function names(directory) {
    return (await readdir(directory, { withFileTypes: true }).catch(() => []))
        .filter(entry => entry.isFile() && !entry.name.startsWith('.')).map(entry => entry.name).sort();
}

/** Reads one plugin folder. Problems are collected so a contributor sees all of them at once. */
export async function readPlugin(root, key) {
    const problems = [];
    const path = 'plugins/' + key;
    const directory = join(root, path);
    const found = await names(directory);
    const files = [];
    async function add(name, limit = maxFileBytes) {
        const bytes = await readFile(join(directory, name));
        if (bytes.length > limit) problems.push(name + ' is larger than ' + limit / 1000 + ' KB.');
        files.push({ path: path + '/' + name, name, size: bytes.length });
        return bytes;
    }
    async function image(candidates, label, limit) {
        const matches = found.filter(name => candidates.includes(name));
        if (!matches.length) problems.push('Add ' + label + ': ' + candidates.join(', ') + '.');
        if (matches.length > 1) problems.push('Keep only one of ' + matches.join(', ') + '.');
        if (!matches.length) return null;
        const bytes = await add(matches[0], limit);
        if (!signatures[matches[0].split('.').at(-1)](bytes)) problems.push(matches[0] + ' is not a valid image, or contains scripts or outside links.');
        return path + '/' + matches[0];
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) problems.push('Name the folder with lowercase letters, numbers and hyphens.');
    if (!found.includes('full.blade.php')) problems.push('Add full.blade.php.');
    for (const name of [...sources, ...transforms]) if (found.includes(name)) await add(name);

    let settings = {};
    if (!found.includes('settings.yml')) problems.push('Add settings.yml.');
    else {
        try { settings = YAML.parse((await add('settings.yml')).toString('utf8')) ?? {}; }
        catch (error) { problems.push('settings.yml: ' + error.message.split('\n')[0]); }
    }
    const fields = Array.isArray(settings.custom_fields) ? settings.custom_fields : [];
    const about = fields.find(field => field?.field_type === 'author_bio') ?? {};
    const title = typeof settings.name === 'string' ? settings.name.trim() : '';
    const description = typeof about.description === 'string' ? about.description.trim() : '';
    const categories = String(about.category ?? '').split(',').map(item => item.trim().toLowerCase()).filter(Boolean);
    const author = String(about.github_url ?? '').match(/^https:\/\/github\.com\/([a-z0-9-]+)(?:\/|$)/i)?.[1] ?? '';
    if (!title) problems.push('Set name in settings.yml.');
    if (!description || description.length > 200) problems.push('Describe the plugin in up to 200 characters, in the author_bio field.');
    if (!categories.length || categories.length > 2) problems.push('Set one or two categories in the author_bio field.');
    if (!author) problems.push('Set github_url in the author_bio field.');
    for (const field of fields) {
        if (field?.field_type === 'password' && (field.default || field.default_value)) problems.push('Remove the default from the password field ' + field.keyname + '.');
    }

    const samples = (await names(join(directory, 'fixtures'))).filter(name => /^[a-zA-Z0-9_-]+\.json$/.test(name));
    if (!samples.length) problems.push('Add sample data as fixtures/<name>.json.');
    for (const name of samples) {
        const bytes = await add('fixtures/' + name);
        try {
            const value = JSON.parse(bytes.toString('utf8'));
            if (value === null || typeof value !== 'object') throw new Error();
        } catch { problems.push('fixtures/' + name + ' must contain a JSON object or array.'); }
    }

    const icon = await image(iconNames, 'an icon', maxIconBytes);
    const thumbnail = await image(thumbnailNames, 'a thumbnail', maxThumbnailBytes);
    return {
        problems,
        plugin: {
            path, name: key, title, description, categories, author, icon, thumbnail,
            layouts: layouts.filter(name => found.includes(name + '.blade.php')), samples: samples.length, files,
        },
    };
}

export async function readPlugins(root) {
    const keys = (await readdir(join(root, 'plugins'), { withFileTypes: true }))
        .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
    const results = await Promise.all(keys.map(key => readPlugin(root, key)));
    return {
        plugins: results.map(result => result.plugin),
        problems: results.flatMap(({ plugin, problems }) => problems.map(problem => plugin.path + ': ' + problem)),
    };
}

/** The same list in the format of LaraPaper's recipe catalogue, which is where it reads icons from. */
export function larapaperCatalog(plugins, repository, branch = 'main') {
    const repo = 'https://github.com/' + repository;
    const raw = path => 'https://raw.githubusercontent.com/' + repository + '/' + branch + '/' + path;
    return YAML.stringify(Object.fromEntries(plugins.map(plugin => [plugin.author.toLowerCase() + '-' + plugin.name, {
        name: plugin.title,
        trmnlp: {
            repo, zip_url: repo + '/archive/refs/heads/' + branch + '.zip',
            zip_entry_path: repository.split('/')[1] + '-' + branch + '/' + plugin.path, version: branch,
        },
        logo_url: raw(plugin.icon),
        screenshot_url: raw(plugin.thumbnail),
        license: 'GPL-3.0',
        byos: { byos_laravel: { compatibility: true, compatibility_note: null, min_version: null, renderer: null } },
        author: { name: plugin.author, github: plugin.author },
        author_bio: { description: plugin.description, category: plugin.categories.join(',') },
    }])), { lineWidth: 0 });
}
