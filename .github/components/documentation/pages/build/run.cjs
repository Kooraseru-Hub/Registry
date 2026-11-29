"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "../../../../..");
const config = require(path.join(root, "config/publishing/pages/main.json"));
const staged = path.join(root,"build/documentation/content");
const source = path.resolve(root,config.directory);
fs.rmSync(staged,{recursive:true,force:true});
fs.mkdirSync(path.dirname(staged),{recursive:true});
fs.cpSync(source,staged,{recursive:true});
const releaseDirectory=path.join(root,"releases");
const releases=fs.readdirSync(releaseDirectory,{withFileTypes:true}).filter(entry=>entry.isDirectory())
 .map(entry=>JSON.parse(fs.readFileSync(path.join(releaseDirectory,entry.name,"release.json"),"utf8")))
 .sort((a,b)=>b.sequence-a.sequence);
const releasePage=path.join(staged,"release-notes");
if(fs.existsSync(releasePage))throw Error("release-notes is generated from releases/");
fs.mkdirSync(releasePage,{recursive:true});
const markdown=(title,description,body)=>"---\ntitle: "+JSON.stringify(title)+"\ndescription: "+JSON.stringify(description)+"\n---\n\n"+body+"\n";
const notes=releases.map(release=>{
 if(!/^[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?$/.test(release.version)||release.notes!=="notes.md")throw Error("Invalid release record");
 const body=fs.readFileSync(path.join(releaseDirectory,release.version,release.notes),"utf8");
 return "## "+release.version+"\n\n"+body.replace(/^## Registry [^\n]+\n+/,"").replace(/^## Contributors$/gm,"### Contributors");
}).join("\n\n");
fs.writeFileSync(path.join(releasePage,"index.md"),markdown("Release notes","Registry release history.",notes));
const env = {...process.env, DOCS_ROOT:root, DOCS_DIRECTORY:path.relative(root,staged), DOCS_IMAGES:config.images, DOCS_THEME:config.theme, DOCS_NAVIGATION:config.navigation, DOCS_TITLE:config.title, DOCS_LOCALES:config.locales.join(","), DOCS_AUTO_TRANSLATE:String(config.autoTranslate===true), DOCS_OUTPUT:"build/github/pages"};
const loader = path.join(root, "dependencies/packages/core/dependencyLoader/index.ts");
const result = spawnSync(process.execPath,[loader,"--only","tools.documentation","--exec","tools.documentation",...process.argv.slice(2)],{cwd:root,env,stdio:"inherit",windowsHide:true});
if(result.error)throw result.error;
process.exitCode=result.status??1;
