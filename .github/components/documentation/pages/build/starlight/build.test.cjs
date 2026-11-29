'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { copyAssets, prepareSite, stageFavicon, basePath, verifyNavigationPaths, root } = require('./build.cjs');

test('Starlight site is configured as a component, not another workflow', () => {
  const site = __dirname;
  const manifest = require('./package.json');
  assert.equal(manifest.private, true);
  assert.ok(manifest.dependencies['@astrojs/starlight']);
  assert.ok(manifest.dependencies.astro);
  const astro = fs.readFileSync(path.join(site, 'astro.config.mjs'), 'utf8');
  const collection = fs.readFileSync(path.join(site, 'src/content.config.mjs'), 'utf8');
  assert.ok(astro.includes("resolve(here, 'dist')"));
  assert.ok(fs.readFileSync(path.join(site, 'build.cjs'), 'utf8').includes('build/artifacts/pages/production'));
  assert.ok(astro.includes('starlight({'));
  assert.ok(astro.includes('sidebar: ['));
  assert.ok(astro.includes("{ label: 'Overview', link: '/' }"));
  assert.ok(!astro.includes("{ label: 'Overview', link: base }"));
  assert.ok(!astro.includes("favicon: base +"));
  assert.ok(astro.includes("{ label: 'API reference', items: ["));
  assert.ok(collection.includes('docsLoader()'));
  assert.ok(!collection.includes('glob('));
  assert.ok(astro.includes('./src/styles/project.css'));
  assert.ok(astro.includes("favicon: '/images/favicon.png'"));
  const authoredFavicon = path.join(root, 'content/images/favicon.png');
  assert.ok(fs.existsSync(authoredFavicon));
  const signature = fs.readFileSync(authoredFavicon).subarray(0, 8).toString('hex');
  assert.equal(signature, '89504e470d0a1a0a');
  assert.ok(fs.existsSync(path.join(root, 'content/pages/theme.css')));
  const layout = fs.readFileSync(path.join(site, 'src/styles/layout.css'), 'utf8');
  const projectTheme = fs.readFileSync(path.join(root, 'content/pages/theme.css'), 'utf8');
  assert.ok(layout.includes('--sl-content-width: 52rem;'));
  assert.ok(layout.includes('.api-member'));
  assert.ok(layout.includes('--sl-sidebar-width: 17rem;'));
  assert.ok(!layout.includes('--sl-color-bg:'));
  assert.ok(!projectTheme.includes('--sl-color-accent:'));
  assert.ok(!astro.includes('ThemeSelect.astro'));
  assert.ok(!astro.includes('localStorage'));
  assert.ok(!collection.includes('content/i18n'));
});

test('Theme stylesheets are ordered baseline, native, project and accessibility', () => {
  const astro = fs.readFileSync(path.join(__dirname, 'astro.config.mjs'), 'utf8');
  const entries = [...astro.matchAll(/['"](\.\/src\/styles\/[^'"]+\.css)['"]/g)].map(match => match[1]);
  assert.deepEqual(entries, [
    './src/styles/layout.css',
    './src/styles/theme/fallback.css',
    './src/styles/theme/native.css',
    './src/styles/project.css',
    './src/styles/theme/forced-colors.css',
  ]);
  const read = file => fs.readFileSync(path.join(__dirname, 'src/styles/theme', file), 'utf8');
  const fallback = read('fallback.css');
  const native = read('native.css');
  const forced = read('forced-colors.css');
  assert.match(fallback, /--sl-color-bg: #141821;/);
  assert.match(fallback, /--sl-color-bg: #ffffff;/);
  assert.match(fallback, /color-scheme: dark;/);
  assert.match(fallback, /color-scheme: light;/);
  assert.ok(fallback.includes("root[data-theme='light']"));
  assert.doesNotMatch(fallback, /@supports|@media/);
  assert.match(native, /@supports \(color: Canvas\)/);
  assert.match(native, /--docs-accent: AccentColor;/);
  assert.match(native, /--sl-color-bg: Canvas;/);
  assert.match(native, /color-mix\(in srgb/);
  assert.doesNotMatch(native, /#[0-9a-f]{3,8}\b|--docs-user-accent|@media/i);
  assert.match(forced, /@media \(forced-colors: active\)/);
  assert.match(forced, /--sl-color-accent: LinkText;/);
  assert.match(forced, /--sl-color-bg-accent: Highlight;/);
  assert.doesNotMatch(forced, /#[0-9a-f]{3,8}\b|color-mix\(/i);
  const tokens = css => [...new Set([...css.matchAll(/(--sl-color-[a-z0-9-]+):/g)].map(match => match[1]))].sort();
  assert.deepEqual(tokens(native), tokens(fallback));
  assert.deepEqual(tokens(forced), tokens(fallback));
});

test('Static image copier preserves nested paths', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'starlight-assets-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const from = path.join(tmp, 'from'), to = path.join(tmp, 'to');
  fs.mkdirSync(path.join(from, 'nested'), { recursive: true });
  fs.writeFileSync(path.join(from, 'nested/logo.svg'), 'image');
  copyAssets(from, to);
  assert.equal(fs.readFileSync(path.join(to, 'nested/logo.svg'), 'utf8'), 'image');
  assert.ok(fs.existsSync(path.join(root, 'content/pages/index.md')));
});

test('Content staging creates a flat docs root, excludes repository templates and copies the project theme', t => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'starlight-stage-'));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const docs = path.join(temporary, 'authored'), output = path.join(temporary, 'staged');
  const theme = path.join(temporary, 'theme.css'), stylesheet = path.join(temporary, 'project.css');
  fs.mkdirSync(path.join(docs, 'guides'), { recursive: true });
  fs.mkdirSync(path.join(docs, 'repository'), { recursive: true });
  fs.writeFileSync(path.join(docs, 'index.md'), '---\ntitle: Home\n---\n');
  fs.writeFileSync(path.join(docs, 'guides', 'intro.mdx'), '---\ntitle: Intro\n---\n');
  fs.writeFileSync(path.join(docs, 'repository', 'README.md'), '# Generated README');
  fs.writeFileSync(theme, ':root { --sl-color-accent: blue; }');
  prepareSite({ docs, stagedDocs: output, theme, stagedTheme: stylesheet });
  assert.ok(fs.existsSync(path.join(output, 'index.md')));
  assert.ok(fs.existsSync(path.join(output, 'guides', 'intro.mdx')));
  assert.ok(!fs.existsSync(path.join(output, 'repository')));
  assert.match(fs.readFileSync(stylesheet, 'utf8'), /accent: blue/);
  fs.rmSync(path.join(docs, 'guides'), { recursive: true });
  prepareSite({ docs, stagedDocs: output, theme, stagedTheme: stylesheet });
  assert.ok(!fs.existsSync(path.join(output, 'guides')));
});

test('favicon is staged from authored assets and can be replaced per repository', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'starlight-favicon-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const source = path.join(root, 'content/images/favicon.png');
  const destination = path.join(temp, 'public/images/favicon.png');
  stageFavicon(source, destination);
  assert.deepEqual(fs.readFileSync(destination), fs.readFileSync(source));
  assert.throws(() => stageFavicon(path.join(temp, 'missing.png'), destination),
    /Missing or invalid authored favicon/);
});

test('Reference navigation lists every published Registry member', () => {
  const astro = fs.readFileSync(path.join(__dirname, 'astro.config.mjs'), 'utf8');
  const pages = [
    'reference/index.mdx',
    'reference/functions/register.md',
    'reference/registry/get.md',
    'reference/types/registry.md',
    'reference/types/resolvable.md',
  ];
  for (const page of pages) assert.ok(fs.existsSync(path.join(root, 'content/pages', page)), page);
  for (const slug of [
    'reference/functions/register', 'reference/registry/get',
    'reference/types/registry', 'reference/types/resolvable',
  ]) assert.ok(astro.includes("slug: '" + slug + "'"), slug);
  const source = fs.readFileSync(path.join(root, 'source/Registry.luau'), 'utf8');
  assert.ok(source.includes('export type Registry<Path>'));
  assert.ok(source.includes('export type Resolvable<Entries>'));
  assert.ok(source.includes('Register = register'));
  assert.ok(source.includes('Get = get'));
});

test('Authored API summary component is staged into the Astro runtime', () => {
  const builder = fs.readFileSync(path.join(__dirname, 'build.cjs'), 'utf8');
  const component = path.join(__dirname, 'src/components/ApiMember.astro');
  const reference = path.join(root, 'content/pages/reference/index.mdx');
  assert.ok(fs.existsSync(component));
  assert.ok(builder.includes("path.join(site, 'src/components')"));
  assert.ok(builder.includes('fs.cpSync(components, stagedComponents'));
  assert.ok(fs.readFileSync(reference, 'utf8').includes("import ApiMember"));
});

test('generated navigation paths use the Pages base exactly once', () => {
  assert.equal(basePath({ GITHUB_REPOSITORY: 'Kooraseru-Hub/Registry' }), '/Registry/');
  assert.equal(basePath({ GITHUB_REPOSITORY: 'owner/owner.github.io' }), '/');
  assert.equal(basePath({ GITHUB_REPOSITORY: 'Kooraseru-Hub/Registry', DOCS_BASE: '/custom/' }), '/custom/');
  const valid = '<a href="/Registry/">Overview</a><link rel="icon" href="/Registry/images/favicon.png">';
  assert.doesNotThrow(() => verifyNavigationPaths(valid, '/Registry/'));
  assert.throws(() => verifyNavigationPaths(valid.replace('/Registry/images/favicon.png', '/Registry/Registry/images/favicon.png'), '/Registry/'), /favicon URL/);
  assert.throws(() => verifyNavigationPaths(valid.replace('href="/Registry/"', 'href="/Registry/Registry/"'), '/Registry/'), /doubly-prefixed URL/);
  assert.throws(() => verifyNavigationPaths(valid.replace('href="/Registry/"', 'href="/other/"'), '/Registry/'), /homepage navigation/);
  const root = '<a href="/">Overview</a><link rel="icon" href="/images/favicon.png">';
  assert.doesNotThrow(() => verifyNavigationPaths(root, '/'));
});
