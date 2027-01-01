// Build a private, portable copy from the exact same scripts that run on Pages.
const fs=require('node:fs'), path=require('node:path');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const destination=process.argv[2]||'Fairwinds-Offline.html';
const base=path.resolve(__dirname,'..','quality','previous');
const previous=Object.fromEntries(['','v02/'].flatMap(prefix=>fs.readdirSync(path.join(base,prefix)).map(f=>prefix+f)).filter(f=>/^(?:v02\/)?scene-\d\d\.jpg$/.test(f)).map(f=>
 ['quality/previous/'+f,'data:image/jpeg;base64,'+fs.readFileSync(path.join(base,f)).toString('base64')]));
const html=read('index.html')
 .replace('<link rel="stylesheet" href="src/style.css">',()=>'<style>\n'+read('src/style.css')+'\n</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
   const body=(src==='quality/diagnostics.js'?'window.FW_previous='+JSON.stringify(previous)+';\n':'')+read(src);
   if(body.toLowerCase().includes('</script'))throw Error('Inline script needs escaping in '+src);
   return '<script>\n'+(src==='vendor/three.js'?'/*\n'+read('vendor/THREE-LICENSE.txt')+'\n*/\n':'')+body+'\n</script>';
 });
if(/<script src=|rel="stylesheet"/.test(html))throw Error('External dependency');
fs.writeFileSync(destination,html);
console.log('Wrote',destination,Buffer.byteLength(html),'bytes');
