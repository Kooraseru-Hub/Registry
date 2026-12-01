"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const packageRoot = path.resolve(process.env.CI_PACKAGES_DIR || "build/ci-packages");
const { create } = require(path.join(packageRoot,"packages/devforum/draft.cjs"));
const { upload, fingerprint } = require(path.join(packageRoot,"packages/devforum/upload.cjs"));
const { digest } = require(path.join(packageRoot,"packages/devforum/post.cjs"));
const nativeReference = /^upload:\/\/[A-Za-z0-9]+\.png$/;

// The previous content comes only from a fingerprint-verified managed draft or reply.
function previousArtwork(raw){
  if(typeof raw!=="string")return {};
  const match=raw.match(/\n<!-- ci-artwork:([A-Za-z0-9_-]+) -->$/);
  if(!match||match[1].length>16000)return {};
  try{
    const parsed=JSON.parse(Buffer.from(match[1],"base64url").toString("utf8"));
    if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return {};
    return Object.fromEntries(Object.entries(parsed).filter(([id,entry])=>/^[a-f0-9]{64}$/.test(id)&&entry&&/^[a-f0-9]{64}$/.test(entry.digest)&&nativeReference.test(entry.url)&&raw.includes('src="'+entry.url+'"')));
  }catch{return {};}
}
async function render(raw, {key,client,request=fetch,previousRaw,verified}) {
  const previous=previousArtwork(previousRaw), next={};
  if(raw.includes("<!-- ci-artwork:"))throw Error("Authored post contains reserved artwork metadata");
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),"forum-draft-"));
  try {
    const tags = [...raw.matchAll(/<img\b[^>]*>/gi)];
    if (tags.length > 12) throw Error("Too many draft images");
    const images = [];
    for (const [tag] of tags) {
      const source = /\bsrc="([^"]+)"/.exec(tag);
      if (!source) throw Error("Expected quoted image source");
      if (/^upload:\/\/[A-Za-z0-9]+\.png$/.test(source[1])) continue;
      const url = new URL(source[1].replaceAll("&amp;","&"));
      if (url.origin !== "https://shieldcn.dev" || url.username || url.password || url.hash ||
          !url.pathname.startsWith("/badge/") || !url.pathname.endsWith(".svg"))
        throw Error("Only native PNGs and ShieldCN badge SVGs are supported");
      const response = await request(url,{redirect:"error",credentials:"omit",signal:AbortSignal.timeout(20000)});
      if (!response.ok) throw Error("Badge fetch failed (HTTP "+response.status+")");
      const svg = await response.text();
      if (svg.length > 256000 || !/<svg\b/i.test(svg) ||
          /<!DOCTYPE|<!ENTITY|<\s*(?:script|foreignObject|image|iframe|style)\b|\bon\w+\s*=/i.test(svg) ||
          [...svg.matchAll(/\b(?:xlink:)?href\s*=\s*["']([^"']+)["']/gi)].some(m=>!m[1].startsWith("#")) ||
          [...svg.matchAll(/url\s*\(\s*([^)]*)\)/gi)].some(m=>!/^['"]?#[-\w]+['"]?$/.test(m[1].trim())))
        throw Error("Unsupported badge SVG");
      const name = "badge-"+images.length;
      const input = path.join(directory,name+".svg"), output = path.join(directory,name+".png");
      fs.writeFileSync(input,svg);
      execFileSync(path.resolve("dependencies/managed/bin/resvg/resvg"),["--zoom","3",input,output],{timeout:30000,stdio:"pipe"});
      const png = fs.readFileSync(output);
      if (png.length < 24 || png.length > 2000000 || png.readUInt32BE(20) === 0) throw Error("Invalid rendered badge");
      images.push({tag,source:source[1],name,png,width:Math.max(1,Math.round(png.readUInt32BE(16)*24/png.readUInt32BE(20)))});
    }
    for (const image of images) {
      const identity=digest(image.source), hash=fingerprint(image.png), prior=previous[identity];
      const reusable=prior?.digest===hash&&(verified===undefined||verified[prior.url]===true);
      const saved=reusable?prior:await upload(image.png,image.name+".png",{key,client,request,confirm:true});
      next[identity]={digest:hash,url:saved.url};
      const replacement = image.tag.replace(/\s(?:width|height)="[^"]*"/gi,"")
        .replace('src="'+image.source+'"','width="'+image.width+'" height="24" src="'+saved.url+'"');
      raw = raw.replace(image.tag,()=>replacement);
    }
    return Object.keys(next).length?raw+"\n<!-- ci-artwork:"+Buffer.from(JSON.stringify(next)).toString("base64url")+" -->":raw;
  } finally { fs.rmSync(directory,{recursive:true,force:true}); }
}

async function main() {
  const [repository,tag,configPath] = process.argv.slice(2);
  const config = JSON.parse(fs.readFileSync(configPath,"utf8"));
  if(!tag||!/^[-A-Za-z0-9_.]+$/.test(tag))throw Error("Invalid release tag");
  const result = await create(repository,tag,config,{render});
  fs.mkdirSync("build/reporting/posts",{recursive:true});
  fs.writeFileSync(path.join("build/reporting/posts",tag+".json"),JSON.stringify({tag,status:result.status,postId:result.postId??null,sequence:result.sequence??null})+"\n");
  const target=result.postId ? "public reply https://devforum.roblox.com/posts/"+result.postId+".json" : "private composer draft "+result.draftKey+" (sequence "+(result.sequence??"unknown")+")";
  console.log("DevForum post "+tag+": "+result.status+" - "+target);
  if(!result.postId&&result.status==="saved")console.log("::notice title=DevForum draft ready::Open the topic composer or your profile Drafts tab.");
  if(result.status==="existing-untracked")console.warn("::warning::Existing composer draft predates managed fingerprints; preserve it until reviewed");
}
if (require.main === module) main().catch(error=>{console.error("Native draft: "+error.message);process.exitCode=1});
module.exports={render,previousArtwork};
