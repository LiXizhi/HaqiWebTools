'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Source-only QA: never route repository documents, credentials, or test output.
function runtimePath(relative) {
  return relative === 'Haqi.html'
    || /^(?:js\/.*\.js|css\/.*\.css|data\/.*\.(?:json|txt)|assets\/word_(?:zh|en|ja|ko)[A-Za-z0-9_-]*\.txt)$/.test(relative);
}
function sourceFiles(root, prefix = '') {
  const names = prefix ? fs.readdirSync(path.join(root, prefix), {withFileTypes:true})
    : ['Haqi.html','js','css','data','assets'].filter(name=>fs.existsSync(path.join(root,name))).map(name=>({name,isDirectory:()=>fs.statSync(path.join(root,name)).isDirectory(),isSymbolicLink:()=>fs.lstatSync(path.join(root,name)).isSymbolicLink()}));
  return names.sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(entry=>{
    if(entry.isSymbolicLink() || entry.name.startsWith('.')) return [];
    const relative = `${prefix}${entry.name}`;
    if(entry.isDirectory()) return sourceFiles(root,`${relative}/`);
    if(!runtimePath(relative)) return [];
    const bytes = fs.readFileSync(path.join(root,relative));
    return [{path:relative,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}];
  });
}
function sourceFingerprint(root) {
  return crypto.createHash('sha256').update(JSON.stringify(sourceFiles(root))).digest('hex').slice(0,16);
}
async function routeSource(context, entryUrl, root) {
  root=path.resolve(root);
  const prefix=new URL('.',entryUrl);
  const allowed=new Set(sourceFiles(root).map(file=>file.path));
  if(!allowed.has('Haqi.html')) throw new Error('Source entry Haqi.html is missing');
  await context.route(prefix.href+'**',async route=>{
    const url=new URL(route.request().url());
    let relative;
    try {relative=url.href.split('?')[0]===entryUrl.split('?')[0]?'Haqi.html':decodeURIComponent(url.pathname.slice(prefix.pathname.length));}
    catch {await route.abort();return;}
    const file=path.resolve(root,relative);
    if(!allowed.has(relative) || !file.startsWith(root+path.sep)) {await route.abort();return;}
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain'};
    await route.fulfill({path:file,contentType:mime[path.extname(file)]});
  });
  return prefix.href;
}
module.exports={runtimePath,sourceFiles,sourceFingerprint,routeSource};
