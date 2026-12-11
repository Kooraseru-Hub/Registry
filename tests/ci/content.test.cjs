"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const documentation = path.join(root, "content/pages");
const repositoryTemplates = path.join(root, "content/repo");

function sitePages(directory = documentation, pages = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const location = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (location !== repositoryTemplates) sitePages(location, pages);
    } else if (entry.isFile() && /\.(?:mdx?|api\.yaml)$/.test(entry.name)) {
      pages.push(location);
    }
  }
  return pages.sort();
}

test("published documentation has predictable Markdown metadata", () => {
  const pages = sitePages();
  const routes = new Map(pages.map(file => {
    const source = fs.readFileSync(file, "utf8");
    const slug = source.split("---")[1]?.match(/^slug: ([^\r\n]+)$/m)?.[1];
    const relative = path.relative(documentation, file).split(path.sep).join("/");
    const route = "/" + (slug ? slug + "/" : relative.replace(/(?:^|\/)index\.(?:mdx?|api\.yaml)$/, "/").replace(/\.(?:mdx?|api\.yaml)$/, "/")).replace(/^\/+/, "");
    return [file, route];
  }));
  assert.equal(new Set(routes.values()).size, routes.size, "Duplicate documentation route");
  assert.ok(pages.length >= 4, "Expected overview, guides and API reference");
  assert.ok(pages.includes(path.join(documentation, "index.md")));
  for (const file of pages) {
    const source = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    if (file.endsWith(".api.yaml")) {
      const npm = path.join(root, "dependencies/managed/npm/node_modules");
      const Ajv = require(path.join(npm,"ajv/dist/2020")).default;
      const data = require(path.join(npm,"yaml")).parse(source);
      const schema = JSON.parse(fs.readFileSync(path.join(root,"schemas/content/api.schema.json"),"utf8"));
      const ajv = new Ajv({strict:true});
      const check = ajv.compile(schema);
      assert.ok(check(data), ajv.errorsText(check.errors));
      assert.equal(check({...data,unexpected:true}),false);
      for(const item of [...data.functions,...data.methods]) for(const sample of item.code_samples)
        assert.ok(Object.hasOwn(data.sampleDefinitions,sample),"Unresolved code sample: "+sample);
      continue;
    }
    const metadata = source.match(/^---\ntitle: ([^\n]+)\ndescription: ([^\n]+)\n[\s\S]*?^---\n/m);
    assert.ok(metadata, file + ": requires title/description YAML front matter");
    assert.ok(metadata[1].trim() && metadata[2].trim(), file + ": empty metadata");
    assert.equal((source.match(/^# /gm) || []).length, 0, file + ": Documentation renders the frontmatter title as H1");
    // Documentation emits directory URLs, not raw Markdown source filenames.
    const route = routes.get(file);
    for (const match of source.matchAll(/(?:\]\(|\bhref=")([^)"\s]+)(?:\)|")/g)) {
      const link = match[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(link)) continue;
      assert.ok(!/\.mdx?(?:$|[?#])/.test(link), file + ": raw Markdown URL " + link);
      if (!link.startsWith('.')) continue;
      const resolved = new URL(link, 'https://docs.example' + route);
      const unlocalized=resolved.pathname.replace(/^\/(?:ja-jp|es-es|pt-br)(?=\/)/,"");
      assert.ok([...routes.values()].includes(resolved.pathname) || [...routes.values()].includes(unlocalized) || unlocalized==="/release-notes/", file + ": broken guide route " + link);
    }
  }
});

test("source content is top-level and legacy docs directories are gone", () => {
  assert.ok(fs.existsSync(path.join(root, "content/images")));
  assert.ok(!fs.existsSync(path.join(root, "content/i18n")));
  assert.ok(fs.existsSync(path.join(repositoryTemplates, "README.md")));
  assert.ok(!fs.existsSync(path.join(root, ".github/docs")));
  assert.ok(!fs.existsSync(path.join(root, "docs")));
  assert.ok(!fs.existsSync(path.join(root, "content/templates")));
  assert.ok(!fs.existsSync(path.join(root, "content/docs")));
  assert.ok(!fs.existsSync(path.join(root, "content/readme")));
  assert.ok(fs.existsSync(path.join(root, "content/devforum/main/topic.md")));
  assert.ok(!fs.existsSync(path.join(repositoryTemplates, "config.json")));
});

test("builders stage the authored docs into branch and Pages outputs", () => {
  const site = fs.readFileSync(path.join(root, ".github/components/documentation/pages/build/run.cjs"), "utf8");
  const branches = fs.readFileSync(path.join(root, ".github/components/governance/branches/build/branchBuilder.luau"), "utf8");
  assert.match(site, /tools\.documentation/);
  assert.ok(!fs.existsSync(path.join(root, ".github/components/documentation/pages/build/starlight")));
  assert.ok(fs.existsSync(path.join(root, "content/pages/theme.css")));
  assert.match(branches, /CONTENT_ROOT = "content\/repo"/);
  assert.doesNotMatch(branches, /TagRenderer|overlayTranslations/);
  assert.match(branches, /OUTPUT_ROOT = "build\/github\/branches"/);
});

test("Repository README and DevForum topic are independently authored with shared assets", () => {
  const github = fs.readFileSync(path.join(repositoryTemplates, "README.md"), "utf8");
  const body = fs.readFileSync(path.join(root, "content/devforum/main/topic.md"), "utf8");
  assert.ok(!fs.existsSync(path.join(repositoryTemplates, "README.devforum.md")));
  assert.ok(!github.includes("{{registry.body}}"));
  assert.ok(!body.includes("{{registry.body}}"));
  assert.equal(github.split("{{registry.benchmarks}}").length, 2);
  assert.equal(body.split("{{registry.benchmarks}}").length, 2);
  assert.match(body, /Registry\.rbxm/);
  assert.match(body, /ReplicatedFirst/);
  const assets = JSON.parse(fs.readFileSync(path.join(root, "content/images/badges/sources.json"), "utf8"));
  assert.deepEqual(Object.keys(assets).sort(), ["contribute", "creatorstore", "documentation", "download", "forks", "license", "sponsor", "stars"]);
  assert.equal(assets.stars.label, "validate my ego");
  assert.equal(assets.forks.label, "steal mah source code");
  for (const name of ["banner", ...Object.keys(assets)]) assert.equal(github.split("{{readme.image." + name + "}}").length, 2);
  assert.equal(assets.download.slot, "distribution.1");
  assert.equal(assets.creatorstore.slot, "distribution.2");
  assert.doesNotMatch(github + body, /TRUE robloxian patriots|How to benchmark/);
  assert.doesNotMatch(github, /\b(?:width|height)="/);
});
test("release records preserve historical sources and publish both assets", () => {
  const directory = path.join(root, "releases");
  const record = v => JSON.parse(fs.readFileSync(path.join(directory, v, "release.json"), "utf8"));
  assert.equal(record("1.0.0").source, "a0cdd83dc558daae263b0d8cf1c7f8266faf3180");
  assert.equal(record("1.1.0").source, "dd2ed7645fde9985ce9637666461af697fab6edd");
  assert.equal(record("2.0.0").sequence, 3);
  assert.equal(record("2.0.0").source, "9526ea1ea7b290800d6784af3fcb68f01fb6354b");
  for (const version of ["1.0.0", "1.1.0", "2.0.0"]) assert.equal(record(version).on_existing, undefined);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, "config/publishing/releases/settings.json"), "utf8")).release.assets,
    ["build/artifacts/source/Registry.zip", "build/artifacts/source/Registry.rbxm"]);
});
test("binary model writes a root ModuleScript with exact source bytes", () => {
  const { encode } = require(path.resolve(root, process.env.CI_PACKAGES_DIR || "dependencies/managed/packages/ci-packages", "roblox/model.cjs"));
  const source = Buffer.from("return { example = 'é' }\n");
  const model = encode({ name: "Registry", children: new Map(), source });
  assert.equal(model.subarray(0, 8).toString(), "<roblox!");
  assert.equal(model.readUInt32LE(16), 1);
  assert.equal(model.readUInt32LE(20), 1);
  const chunks = [];
  for (let at = 32; at < model.length;) {
    const type = model.subarray(at, at + 4).toString();
    assert.equal(model.readUInt32LE(at + 4), 0);
    const size = model.readUInt32LE(at + 8);
    chunks.push([type, model.subarray(at + 16, at + 16 + size)]);
    at += 16 + size;
  }
  assert.deepEqual(chunks.map(([type]) => type), ["INST", "PROP", "PROP", "PRNT", "END\0"]);
  const [, name, code, parents] = chunks.map(([, data]) => data);
  assert.ok(name.includes(Buffer.from("Registry")));
  assert.ok(code.subarray(-source.length).equals(source));
  assert.equal(parents.readUInt32LE(1), 1);
  assert.equal(parents.readUInt32BE(9), 1);
});

test("README image processing uses the existing Luau branch components", () => {
  const directory = path.join(root, ".github/components/governance/branches");
  const helper = fs.readFileSync(path.join(directory, "build/svgAssets.luau"), "utf8");
  assert.match(helper, /require\("@std\/net"\)/);
  assert.match(helper, /require\("@std\/fs"\)/);
  assert.ok(!fs.existsSync(path.join(directory, "build/prepare-images.py")));
  assert.match(fs.readFileSync(path.join(directory, "publish/forumPublisher.luau"), "utf8"), /SvgAssets\.StageBadges/);
  const publisher = fs.readFileSync(path.join(directory, "publish/run.luau"), "utf8");
  assert.match(publisher, /SvgAssets\.StageCharts/);
  assert.match(publisher, /require\("@components\/governance\/branches\/build\/svgAssets"\)/);
  assert.doesNotMatch(fs.readFileSync(path.join(directory, "publish/benchmark-readme.cjs"), "utf8"), /python/);
});

test("DevForum uses native uploads with pinned measurement provenance", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "build/state/devforum/main.json"), "utf8"));
  const names = ["banner", "sponsor", "stars", "forks", "patriots", "documentation", "benchmark", "contribute", "license",
    "require-cold-matrix", "require-warm-matrix", "registry-cold-matrix", "registry-warm-matrix"];
  const required = names.filter(name => !["patriots","benchmark"].includes(name));
  assert.ok(required.every(name => Object.hasOwn(manifest.uploads,name)));
  assert.notEqual(manifest.uploads.patriots, "upload://5dNUIGmLIvoAW6l4Uk76DW2YMNd.png");
  for (const url of Object.values(manifest.uploads)) assert.match(url, /^upload:\/\/[A-Za-z0-9]+\.png$/);
  assert.match(manifest.measurement.commit, /^[a-f0-9]{40}$/);
  assert.match(manifest.benchmarkRevision, /^[a-f0-9]{40}$/);
  const directory = path.join(root, ".github/components/governance/branches");
  const helper = fs.readFileSync(path.join(directory, "build/svgAssets.luau"), "utf8");
  const builder = fs.readFileSync(path.join(directory, "build/branchBuilder.luau"), "utf8");
  const publisher = fs.readFileSync(path.join(directory, "publish/run.luau"), "utf8");
  const cloud = fs.readFileSync(path.join(directory, "publish/benchmark-readme.cjs"), "utf8");
  assert.doesNotMatch(helper + builder + publisher, /EmbedReadme|function SvgAssets\.DataUri/);
  const forumRenderer = fs.readFileSync(path.join(directory, "build/forumReadme.luau"), "utf8");
  assert.match(forumRenderer, /config\/publishing\/devforum\/main\.json/);
  assert.match(forumRenderer, /\[grid mode="carousel"\]/);
  assert.doesNotMatch(cloud, /README\.devforum\.md/);
  assert.match(forumRenderer, /content\/devforum\/main\/measurement\.html/);
  assert.match(cloud, /config\/branches\/measurement\.html/);
  const template = fs.readFileSync(path.join(root, "content/devforum/main/measurement.html"), "utf8");
  assert.equal((template.match(/<p>/g) || []).length, 4);
  assert.doesNotMatch(template, /<br\b/);
});

test("DevForum publisher uses named credentials, native uploads and content fingerprints", () => {
  const directory = path.join(root, ".github/components/governance/branches");
  const publisher = fs.readFileSync(path.join(directory, "publish/forumPublisher.luau"), "utf8");
  assert.match(publisher, /dependencies\/managed\/packages\/ci-packages/);
  assert.match(publisher, /\{PACKAGE_ROOT\}\/devforum\/post\.cjs/);
  assert.match(publisher, /git", "hash-object"/);
  assert.match(publisher, /PNG_ROOT = "content\/images\/devforum"/);
  assert.match(publisher, /record\.pngs = pngs/);
  assert.match(publisher, /const blob = fingerprint\(png\)/);
  assert.match(publisher, /entry\.blob == published/);
  assert.match(publisher, /AssetCache\.Upload\(blob, published, uploads\[name\]\)/);
  assert.match(publisher, /status == "429"/);
  assert.match(publisher, /https:\/\/devforum\.roblox\.com\/uploads\.json/);
  assert.doesNotMatch(publisher, /--location|\.ROBLOSECURITY|csrf-token/);
  assert.match(publisher, /ForumReadme\.Render\(record, directory\)/);
  assert.match(publisher, /validUploads\[existing\] ~= true/);
  assert.match(publisher, /record\.destination = destination/);
  assert.match(publisher, /postCommand\(\{ "publish", readme, digest \}/);
  const target = JSON.parse(fs.readFileSync(path.join(root, "build/state/devforum/main.json"), "utf8")).destination;
  assert.ok(Number.isSafeInteger(target.topicId) && target.topicId > 0);
  assert.ok(Number.isSafeInteger(target.postId) && target.postId > 0);
  const spec = JSON.parse(fs.readFileSync(path.join(root, "dependencies/dependencies.json"), "utf8"));
  const lock = JSON.parse(fs.readFileSync(path.join(root, "dependencies/dependencies.lock"), "utf8"));
  assert.equal(spec.dependencies["tools.resvg"].options.version, lock.entries["tools.resvg"].resolution.version);
});

test("new DevForum helpers use supported component aliases", () => {
  const directory = path.join(root, ".github/components/governance/branches");
  const init = fs.readFileSync(path.join(directory, "publish/run.luau"), "utf8");
  const builder = fs.readFileSync(path.join(directory, "build/branchBuilder.luau"), "utf8");
  assert.match(init, /require\("\.\/forumPublisher"\)/);
  assert.match(builder, /require\("@components\/governance\/branches\/build\/readmeTemplate"\)/);
});

test("DevForum inventories and Pages configuration are valid authored data", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "config/publishing/devforum/main.json"), "utf8"));
  assert.deepEqual(manifest.charts, ["require-cold-matrix", "require-warm-matrix", "registry-cold-matrix", "registry-warm-matrix"]);
  const Ajv = require(path.join(root,"dependencies/managed/npm/node_modules/ajv/dist/2020")).default;
  const ajv = new Ajv({strict:true,strictRequired:false});
  for(const [config,schema] of [["config/publishing/pages/main.json","pages"],["config/publishing/pages/navigation.json","navigation"]]){
    const validate=ajv.compile(JSON.parse(fs.readFileSync(path.join(root,"schemas/publishing/"+schema+".schema.json"),"utf8")));
    const value=JSON.parse(fs.readFileSync(path.join(root,config),"utf8"));
    assert.ok(validate(value),ajv.errorsText(validate.errors));
    assert.equal(validate({...value,unexpected:true}),false);
  }
});


test("DevForum uses compact badges and declared environment bindings", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "config/publishing/devforum/main.json"), "utf8"));
  assert.equal(manifest.render.badgeHeight, 24);
  assert.equal(manifest.render.chartDisplay, 690);
  assert.equal(manifest.render.chartZoom, 2);
  assert.equal(manifest.badgeWidths, undefined);
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/publish.yml"), "utf8");
  const delivery = fs.readFileSync(path.join(root, ".github/workflows/forum.yml"), "utf8");
  assert.ok(delivery.includes("DEVFORUM_UPLOAD_KEY: ${{ secrets.DEVFORUM_USER_API_KEY }}"));
  assert.doesNotMatch(workflow, /secrets: inherit|CI_SLOT_/);
  const forum = delivery.split("\n  forum-draft:\n")[1].split("\n  branches:\n")[0];
  assert.doesNotMatch(forum, /CLOUDFLARE_API_TOKEN|APP_PRIVATE_KEY/);
  const verification = workflow.split("\n  shared-app:\n")[1].split("\n  initialize-state:\n")[0];
  assert.match(verification, /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_PAGES_API_TOKEN \}\}/);
});

test("the real Luau forum renderer applies compact badge and carousel sizes", t => {
  const { spawnSync } = require("node:child_process");
  const lute = path.join(root, "dependencies/managed/bin/lute", process.platform === "win32" ? "lute.exe" : "lute");
  fs.mkdirSync(path.join(root, "build"), { recursive: true });
  const temporary = fs.mkdtempSync(path.join(root, "build/forum-render-test-"));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const script = path.join(temporary, "test.luau");
  const renderer = path.join(root, "dependencies/managed/bin/resvg", process.platform === "win32" ? "resvg.exe" : "resvg");
  const pngRoot = path.join(temporary, "content/images/devforum");
  fs.mkdirSync(pngRoot, { recursive: true });
  const widths = { sponsor: 570, stars: 456, forks: 594, download: 420, documentation: 1341, contribute: 426, license: 513, creatorstore: 480 };
  for (const [name, width] of Object.entries(widths)) {
    const source = path.join(temporary, name + ".svg");
    fs.writeFileSync(source, '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="96"><rect width="' + width + '" height="96" fill="red"/></svg>');
    const render = spawnSync(renderer, [source, path.join(pngRoot, name + ".png")], { encoding: "utf8", timeout: 20000 });
    assert.ifError(render.error);
    assert.equal(render.status, 0, render.stdout + render.stderr);
  }
  const invalid = path.join(temporary, "invalid.png");
  fs.writeFileSync(invalid, "not a png");
  const fixture = path.relative(root, temporary).split(path.sep).join("/");
  fs.writeFileSync(script, [
    'local F=require("@components/governance/branches/build/forumReadme")',
    'local T=require("@components/governance/branches/build/readmeTemplate")',
    'local root=' + JSON.stringify(fixture),
    'local r=F.Read()',
    'r.uploads.download="upload://TestDownload.png"',
    'r.uploads.creatorstore="upload://TestCreatorStore.png"',
    'assert(T.PngWidth(root .. "/content/images/devforum/sponsor.png", 24) == 143)',
    'assert(not pcall(T.PngWidth, root .. "/invalid.png", 24))',
    'print(F.Render(r, root))'
  ].join("\n"));
  const result = spawnSync(lute, ["run", script], { cwd: root, encoding: "utf8", timeout: 20000, windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal((result.stdout.match(/height="24"/g) || []).length, Object.keys(widths).length);
  assert.equal((result.stdout.match(/\|690x690\]\(upload:\/\//g) || []).length, 4);
  assert.match(result.stdout, /alt="Download"/);
  assert.equal((result.stdout.match(/width="\d+" height="24"/g) || []).length, Object.keys(widths).length);
  for (const [name, width] of Object.entries(widths)) {
    const url = name === "download" ? "upload://TestDownload.png" : name === "creatorstore" ? "upload://TestCreatorStore.png" : JSON.parse(fs.readFileSync(path.join(root, "build/state/devforum/main.json"), "utf8")).uploads[name];
    assert.ok(result.stdout.includes('width="' + Math.round(width * 24 / 96) + '" height="24" src="' + url + '"'), name);
  }
  assert.doesNotMatch(result.stdout, /shieldcn\.dev|href="(?!https?:|#)/);
  assert.match(result.stdout, /https:\/\/github\.com\/Kooraseru-Hub\/Registry\/blob\/main\/LICENSE/);
  assert.doesNotMatch(result.stdout, /{{[\w.-]+}}/);
});

test("the real Luau cache verifies SVG provenance and final PNG identity", t => {
  const { spawnSync } = require("node:child_process");
  const lute = path.join(root, "dependencies/managed/bin/lute", process.platform === "win32" ? "lute.exe" : "lute");
  fs.mkdirSync(path.join(root, "build"), { recursive: true });
  const temporary = fs.mkdtempSync(path.join(root, "build/forum-cache-test-"));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const script = path.join(temporary, "test.luau");
  fs.writeFileSync(script, `
local C = require("@components/governance/branches/publish/assetCache")
local H = require("@formats/hash")
local url = "https://shieldcn.dev/badge/example.svg"
local svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="24"><rect width="100" height="24"/></svg>'
local hash = H.sha256(svg)
assert(C.Source(url, url, svg, hash) == svg)
assert(C.Source(url, url .. "?changed", svg, hash) == nil)
assert(C.Source(url, url, svg .. " ", hash) == nil)
assert(C.Source(url, url, nil, hash) == nil)
assert(C.Source(url, url, svg, nil) == nil)
local invalid = '<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'
assert(C.Source(url, url, invalid, H.sha256(invalid)) == nil)
assert(C.Upload("png-blob-a", "png-blob-a", "upload://Example.png") == "upload://Example.png")
assert(C.Upload("png-blob-a", "png-blob-b", "upload://Example.png") == nil)
assert(C.Upload("png-blob-a", "png-blob-c", "upload://Example.png") == nil)
assert(C.Upload("png-blob-a", "png-blob-a", "https://example.com/image.png") == nil)
assert(C.PublicBadgeZoom(3, nil, false) == 4)
assert(C.PublicBadgeZoom(3, 3, true) == 3)
assert(C.PublicBadgeZoom(3, 3, false) == 4)
assert(C.PublicBadgeZoom(3, 4, true) == 4)
assert(C.PublicBadgeZoom(3, 4, false) == 4)
print("cache fixtures passed")
`);
  const result = spawnSync(lute, ["run", script], { cwd: root, encoding: "utf8", timeout: 20000, windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /cache fixtures passed/);
});

test("equivalent SVG sources generate identical PNGs using the pinned renderer", t => {
  const { spawnSync } = require("node:child_process");
  const renderer = path.join(root, "dependencies/managed/bin/resvg", process.platform === "win32" ? "resvg.exe" : "resvg");
  fs.mkdirSync(path.join(root, "build"), { recursive: true });
  const temporary = fs.mkdtempSync(path.join(root, "build/png-identity-"));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="24"><rect width="100" height="24" fill="red"/></svg>';
  const inputs = [svg, svg.replace("<rect", "\n  <rect"), svg.replace('fill="red"', 'fill="blue"')];
  const blobs = inputs.map((input, i) => {
    const source = path.join(temporary, i + ".svg"), png = path.join(temporary, i + ".png");
    fs.writeFileSync(source, input);
    const render = spawnSync(renderer, ["--zoom", "3", source, png], { encoding: "utf8", timeout: 20000 });
    assert.ifError(render.error);
    assert.equal(render.status, 0, render.stdout + render.stderr);
    const result = spawnSync("git", ["hash-object", png], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  });
  assert.notEqual(inputs[0], inputs[1]);
  assert.equal(blobs[0], blobs[1]);
  assert.notEqual(blobs[0], blobs[2]);
});

test("benchmark rasterization retains ordinary and bold text using the real publication renderer", t => {
  const { spawnSync } = require("node:child_process");
  const lute = path.join(root, "dependencies/managed/bin/lute", process.platform === "win32" ? "lute.exe" : "lute");
  const renderer = path.join(root, "dependencies/managed/bin/resvg", process.platform === "win32" ? "resvg.exe" : "resvg");
  fs.mkdirSync(path.join(root, "build"), { recursive: true });
  const temporary = fs.mkdtempSync(path.join(root, "build/chart-font-test-"));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const fixture = path.relative(root, temporary).split(path.sep).join("/");
  const svg = body => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><g font-family="sans-serif" fill="white">' + body + '</g></svg>';
  const fixtures = {
    blank: "",
    regular: '<text x="45" y="95" font-size="18">Direct require – µs</text>',
    bold: '<text x="45" y="65" font-size="36" font-weight="bold">First loads</text>'
  };
  for (const [name, body] of Object.entries(fixtures)) fs.writeFileSync(path.join(temporary, name + ".svg"), svg(body));
  const script = path.join(temporary, "test.luau");
  fs.writeFileSync(script, [
    'local A = require("@components/governance/branches/build/svgAssets")',
    'local renderer = ' + JSON.stringify(path.relative(root, renderer).split(path.sep).join("/")),
    'local root = ' + JSON.stringify(fixture),
    'local font = A.ChartFont(renderer)',
    'for _, name in {"blank", "regular", "bold"} do',
    '  A.Rasterize(renderer, root .. "/" .. name .. ".svg", root .. "/" .. name .. ".png", 2, font)',
    'end'
  ].join("\n"));
  const result = spawnSync(lute, ["run", script], { cwd: root, encoding: "utf8", timeout: 60000, windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const blank = fs.readFileSync(path.join(temporary, "blank.png"));
  for (const name of ["regular", "bold"]) {
    assert.notDeepEqual(fs.readFileSync(path.join(temporary, name + ".png")), blank, name + " text disappeared");
  }
});


test("benchmarked releases and DevForum synchronization stay behind trusted source gates", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/publish.yml"), "utf8");
  const entry = fs.readFileSync(path.join(root, ".github/components/governance/branches/publish/run.luau"), "utf8");
  assert.match(fs.readFileSync(path.join(root, ".github/workflows/source.yml"), "utf8"), /^  push:\n    branches: \[source\]/m);
  const delivery = fs.readFileSync(path.join(root, ".github/workflows/forum.yml"), "utf8");
  assert.ok(delivery.includes("github.ref_name == github.event.repository.default_branch"));
  assert.doesNotMatch(workflow,/benchmark_universe:|benchmark_place:|inputs\.target == 'benchmark'/);
  const benchmark = workflow.split("\n  benchmark:\n")[1].split("\n  forum:\n")[0];
  assert.match(benchmark,/needs: \[required, authorize, initialize-state\]/);
  assert.ok(benchmark.includes("github.ref_name == github.event.repository.default_branch"));
  assert.ok(benchmark.includes("github.event_name == 'push' && needs.authorize.outputs.automatic == 'true'"));
  assert.ok(benchmark.includes("github.event_name == 'workflow_dispatch' && inputs.target == 'releases'"));
  const publishGitHub = workflow.split("\n  github:\n")[1].split("\n  benchmark:\n")[0];
  assert.match(publishGitHub,/needs: \[required, authorize, initialize-state, benchmark\]/);
  assert.ok(publishGitHub.includes("needs.benchmark.outputs.verified == 'true'"));
  assert.ok(delivery.includes("github.event_name == 'push' && inputs.sync_on_source"));
  assert.doesNotMatch(delivery,/CI_BENCHMARK_SYNC|inputs\.target == 'benchmark'/);
  assert.ok(delivery.includes("drive.cjs publish"));
  assert.ok(delivery.includes("mode: load"));
  assert.doesNotMatch(delivery,/refs\/heads\/ci-state/);
  assert.ok(entry.includes('if mode == "sync" then "push" else "workflow_dispatch"'));
  assert.ok(entry.includes('Process.env.GITHUB_EVENT_NAME ~= event'));
  assert.ok(entry.includes('Manual forum delivery requires exact draft approval'));
});


test("PR validation and source publication have disjoint top-level triggers", () => {
  const read = name => fs.readFileSync(path.join(root, ".github/workflows", name), "utf8");
  const ci = read("ci.yml");
  const publish = read("publish.yml");
  const review = read("review.yml");
  assert.match(ci, /^  pull_request:$/m);
  assert.doesNotMatch(ci, /^  workflow_call:$/m);
  assert.doesNotMatch(ci, /^  (push|workflow_dispatch):$/m);
  assert.match(read("source.yml"), /^  push:\n    branches: \[source\]$/m);
  assert.doesNotMatch(publish, /^  pull_request:$/m);
  assert.ok(publish.includes("uses: ./.github/workflows/validate.yml"));
  assert.ok(publish.includes("uses: ./.github/workflows/build.yml"));
  assert.ok(!publish.includes("uses: ./.github/workflows/ci.yml"));
  assert.ok(read("build.yml").includes("name: devforum-topic-draft"));
  assert.ok(review.includes("workflows: [CI, PR-Update, Pull Request]"));
  assert.doesNotMatch(review, /workflows:.*Publish|\n  shared-app:/);
  const resolve = review.split("\n  resolve:\n")[1].split("\n  preview:\n")[0];
  const verify = publish.split("\n  shared-app:\n")[1].split("\n  initialize-state:\n")[0];
  assert.ok(resolve.includes("resolve.cjs open"));
  assert.ok(resolve.includes("workflow_run.event == 'pull_request'"));
  assert.ok(verify.includes("needs: required"));
  assert.ok(verify.includes("github.event_name == 'push'"));
  assert.ok(verify.includes("github.ref_name == github.event.repository.default_branch"));
});


test("accepted source pushes deploy the validated documentation artifact", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/github.yml"), "utf8");
  const trigger = "if: github.ref_name == github.event.repository.default_branch && (github.event_name == 'push' || (github.event_name == 'workflow_dispatch' && inputs.target == 'pages'))";
  for (const [job, dependency] of [["pages-artifact", null], ["pages", "pages-artifact"]]) {
    const block = workflow.split("\n  " + job + ":\n")[1]?.split(/\n  [a-z][a-z-]*:\n/)[0];
    assert.ok(block, "Missing " + job);
    if (dependency) assert.ok(block.includes("needs: " + dependency));
    assert.ok(block.includes(trigger));
  }
});


test("reference catalog corresponds to authored API records", () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(documentation,"reference-index.json"),"utf8"));
  const npm = path.join(root,"dependencies/managed/npm/node_modules");
  const Ajv = require(path.join(npm,"ajv/dist/2020")).default;
  const check = new Ajv({strict:true}).compile(JSON.parse(fs.readFileSync(path.join(root,"schemas/content/reference-index.schema.json"),"utf8")));
  assert.ok(check(catalog),JSON.stringify(check.errors));
  for (const entry of catalog.libraries) {
    const file = path.join(documentation,entry.href.slice(1).replace(/\/$/,"")+".api.yaml");
    const data = require(path.join(npm,"yaml")).parse(fs.readFileSync(file,"utf8"));
    assert.equal(data.name,entry.name);
    assert.equal(data.type,"library");
  }
});

test("accepted source pushes reconcile releases; dispatch is an explicit retry", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/github.yml"), "utf8");
  const job = workflow.split("\n  releases:\n")[1].split("\n  release-drafts:\n")[0];
  assert.ok(job.includes("github.ref_name == github.event.repository.default_branch && (github.event_name == 'push' || (github.event_name == 'workflow_dispatch' && inputs.target == 'releases'))"));
  assert.ok(job.includes("environment: ci-publication"));
  assert.ok(job.includes("verify accepted source revision"));
  assert.ok(job.includes("git ls-remote"));
  assert.ok(job.includes("confirm: 'true'"));
  assert.ok(job.includes("index: build/github/releases/index.json"));
  const config = JSON.parse(fs.readFileSync(path.join(root, "config/publishing/releases/settings.json"), "utf8"));
  assert.equal(config.release.on_existing, "skip");
  const drafts = workflow.split("\n  release-drafts:\n")[1].split("\n  pages-artifact:\n")[0];
  assert.ok(drafts.includes("needs.releases.outputs.tags"));
  assert.ok(!drafts.includes("__no_release__"));
  assert.ok(drafts.includes("No new releases; no post changes required"));
});

require("../../.github/components/governance/branches/publish/upload-journal.test.cjs");

test("quickstart examples and type solver callouts are platform appropriate",()=>{
 const read=p=>fs.readFileSync(path.join(root,p),"utf8");
 const github=read("content/repo/README.md"),forum=read("content/devforum/main/topic.md");
 assert.match(github,/> \[!IMPORTANT\]/);assert.match(forum,/> \*\*Important\*\*/);assert.match(forum,/<mark>new Luau type solver<\/mark>/);assert.match(forum,/<mark>narrow the returned value<\/mark>/);assert.doesNotMatch(forum,/<mark>(?:Important|Note)<\/mark>/);assert.doesNotMatch(forum,/\[!IMPORTANT\]|\[!NOTE\]/);
 const examples=s=>[...s.matchAll(/^```([^\r\n]*)\r?\n([\s\S]*?)^```[ \t]*$/gm)].filter(m=>m[1]==="luau"||m[1]==="").map(m=>m[2]);
 const quick=s=>s.split("## Quick start\n")[1].split("## Why use Registry?")[0];
 const reference=examples(quick(github));
 assert.equal(reference.length,3);assert.deepEqual(reference.map(code=>code.split('\n')[0]),['-- ReplicatedStorage/Settings','-- ReplicatedStorage/Registrations','-- ServerScriptService/Example']);assert.deepEqual(examples(quick(forum)),reference);
 for(const locale of ["","es-es/","ja-jp/","pt-br/"]){
  const base="content/pages/"+locale+"getting-started/";
  assert.deepEqual(examples(read(base+"quickstart.mdx")),reference);
  assert.match(read(base+"installation.mdx"),/<Aside type="caution"/);
  assert.doesNotMatch(read(base+"quickstart.mdx"),/@game\/ReplicatedFirst\/Registry/);
 }
});

test("README placement and runtime dispatch examples stay consistent",()=>{
 const github=fs.readFileSync(path.join(root,"content/repo/README.md"),"utf8");
 const forum=fs.readFileSync(path.join(root,"content/devforum/main/topic.md"),"utf8");
 for(const text of [github,forum]){
  assert.match(text,/outside \[`ReplicatedFirst`\]\(https:\/\/create\.roblox\.com\/docs\/reference\/engine\/classes\/ReplicatedFirst\)/);
  assert.match(text,/Modes:Get\(path\)/);
  assert.match(text,/type\(mode\) == "function"/);
 }
 const example=text=>text.split("### Selecting modules at runtime")[1].split("## Benchmarks")[0];
 assert.equal(example(github).replace(/^(`{3,})luau$/gm,"$1"),example(forum));
 assert.doesNotMatch(forum,/^```luau$/m);
});
