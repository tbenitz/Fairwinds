// Build a private, portable copy from the exact same scripts that run on Pages.
const fs=require('node:fs'), path=require('node:path');
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const destination=process.argv[2]||'Fairwinds-Offline.html';
const html=read('index.html')
 .replace('<link rel="stylesheet" href="src/style.css">',()=>'<style>\n'+read('src/style.css')+'\n</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
   const body=read(src);
   if(body.toLowerCase().includes('</script'))throw Error('Inline script needs escaping in '+src);
   return '<script>\n'+(src==='vendor/three.js'?'/*\n'+read('vendor/THREE-LICENSE.txt')+'\n*/\n':'')+body+'\n</script>';
 });
if(/<script src=|rel="stylesheet"/.test(html))throw Error('External dependency');
fs.writeFileSync(destination,html);
console.log('Wrote',destination,Buffer.byteLength(html),'bytes');
