"use strict";
// Observe only public post metadata; never fetch an unapproved image URL or log query values.
const {cookedImages,publicImageURL,imageAvailable}=require("../../../../dependencies/managed/packages/ci-packages/devforum/post.cjs");
const {destination}=require("../../../../build/resolved/devforum/main.json");
async function main(){
 const res=await fetch("https://devforum.roblox.com/posts/"+destination.postId+".json",{redirect:"error",credentials:"omit",signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error("Public post inspection HTTP "+res.status);
 const post=await res.json();
 if(post.id!==destination.postId||post.topic_id!==destination.topicId||post.post_number!==1)throw Error("Unexpected public topic identity");
 for(const [ref,urls] of cookedImages(post.raw,post.cooked)){
  for(const value of urls){
   try{const url=new URL(publicImageURL(value));if(url.pathname.startsWith('/secure-uploads/'))console.log(JSON.stringify({reference:ref,category:url.pathname.split('/').filter(Boolean).slice(0,3).map(x=>/^(secure-uploads|uploads|original|optimized)$/.test(x)?x:'[other]').join('/'),anonymous:await imageAvailable(url.href)}));}
   catch{
    let url;
    try{url=new URL(value,"https://devforum.roblox.com");}catch{console.log(ref+": malformed image URL");continue;}
    const category=url.pathname.split("/").filter(Boolean).slice(0,2).map(s=>/^(uploads|original|optimized|secure-uploads|secure-media-uploads|images)$/.test(s)?s:"[other]").join("/");
    console.log(JSON.stringify({reference:ref,host:url.hostname,category,query:!!url.search,fragment:!!url.hash}));
   }
  }
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
