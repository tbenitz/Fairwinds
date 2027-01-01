// npm install --no-save playwright@1.62.1
// CHROMIUM_PATH=/usr/bin/chromium node tests/review.cjs 0 4 14
// Omit indices to capture all scenes. Approval is manual: copy a reviewed JPEG
// to quality/reference-images/scene-01.jpg etc. The runner never updates references.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.REVIEW_DIR||path.join(root,'review-artifacts'));
const refs=path.join(root,'quality','reference-images');
const requested=process.argv.slice(2).flatMap(a=>a.split(','));
if(requested.some(a=>!/^\d+$/.test(a)||Number(a)>16))throw Error('Provide scene indices 0 through 16');
const indices=requested.length?[...new Set(requested.map(Number))]:Array.from({length:17},(_,i)=>i);
const view={width:960,height:540};
const report={revision:process.env.GITHUB_SHA||'local',viewport:view,scenes:[],errors:[],warnings:[]};
const save=(name,data)=>fs.writeFileSync(path.join(out,name),data);
const bytes=url=>Buffer.from(url.slice(url.indexOf(',')+1),'base64');
const error=message=>{
  if(!report.errors.includes(message)){
    report.errors.push(message);
    console.error(message);
  }
  process.exitCode=1;
};

// Run outside the game page. Use the browser's native JPEG decoder, then compare
// a small filtered image to limit sensitivity to device-specific antialiasing.
async function assess({image,baseline,band}){
  const canvas=document.createElement('canvas');
  const width=canvas.width=192,height=canvas.height=108,n=width*height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  async function decode(src){
    const img=new Image();
    img.src=src;await img.decode();
    ctx.drawImage(img,0,0,width,height);
    return {w:img.naturalWidth,h:img.naturalHeight,p:ctx.getImageData(0,0,width,height).data};
  }
  const a=await decode(image),b=baseline?await decode(baseline):null;
  let sum=0,squares=0,lo=255,hi=0,total=0,changed=0,motion=0,samples=0;
  const diff=ctx.createImageData(width,height);
  for(let i=0;i<a.p.length;i+=4){
    const luma=.2126*a.p[i]+.7152*a.p[i+1]+.0722*a.p[i+2];
    sum+=luma; squares+=luma*luma;
    lo=Math.min(lo,luma);hi=Math.max(hi,luma);
    if(!b)continue;
    const delta=(Math.abs(a.p[i]-b.p[i])+Math.abs(a.p[i+1]-b.p[i+1])+Math.abs(a.p[i+2]-b.p[i+2]))/3;
    total+=delta;changed+=Number(delta>=22);
    const y=Math.floor(i/(4*width))/height;
    if(band&&y>=band[0]&&y<band[1]){samples++;motion+=Number(delta>10)}
    diff.data.set([delta*5,delta*1.3,delta*.6,255],i);
  }
  const result={width:a.w,height:a.h,contrast:Math.sqrt(Math.max(0,squares/n-(sum/n)**2)),range:hi-lo};
  if(b){
    if(samples)result.motionPercent=100*motion/samples;
    result.meanDelta=total/n;
    result.changedPercent=100*changed/n;
    result.flag=result.meanDelta>9||result.changedPercent>12||Math.abs(a.w/a.h-b.w/b.h)>.02;
    if(result.flag){
      ctx.putImageData(diff,0,0);
      result.diff=canvas.toDataURL();
    }
  }
  return result;
}

function summarize(){
  const lines=[
    '## Fairwinds graphics review','',
    'Chromium rendered the game offline with SwiftShader. Capture time includes drawing, JPEG encoding and readback. It cannot predict frame rate on a Chromebook.','',
    '| Scene | Verdict | Capture ms | Draws | Triangles | Luma SD | Mean RGB change | Changed area |',
    '|---|---|---:|---:|---:|---:|---:|---:|'
  ];
  for(const row of report.scenes){
    const {stats={},metrics={}}=row;
    lines.push('| '+[row.number,row.verdict,row.captureMs??'–',stats.drawCalls??'–',stats.triangles??'–',
      metrics.contrast?.toFixed(1)??'–',metrics.meanDelta?.toFixed(2)??'–',
      metrics.changedPercent==null?'–':metrics.changedPercent.toFixed(1)+'%'].join(' | ')+' |');
  }
  lines.push('','Comparisons use 192 × 108 filtered images. A mean channel change above 9 out of 255, more than 12% of pixels changing by at least 22 levels on average, or a changed aspect ratio triggers review.',
    '',report.errors.length+' error'+(report.errors.length===1?'':'s')+'. See report.json and the scene captures in the workflow artifacts.','');
  save('report.json',JSON.stringify(report,null,2));
  save('report.md',lines.join('\n'));
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n'));
}

async function run(){
  fs.mkdirSync(out,{recursive:true});
  let browser;
  try{
    browser=await chromium.launch({
      headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
      args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']
    });
    report.browser=browser.version();
    const context=await browser.newContext({viewport:view,deviceScaleFactor:1,timezoneId:'America/New_York',locale:'en-US'});
    await context.route(/^https?:/,route=>route.abort('blockedbyclient'));
    const page=await context.newPage(),analysis=await context.newPage();
    page.on('pageerror',e=>error(e.stack||e.message));
    page.on('crash',()=>error('Browser tab crashed'));
    page.on('requestfailed',r=>error('Unavailable asset '+r.url().slice(0,240)+' '+r.failure()?.errorText));
    page.on('console',msg=>{
      const text=msg.text().slice(0,4000);
      if(msg.type()==='error'||/shader error|compile failed|context lost|INVALID_OPERATION/i.test(text))error(text);
      else if(msg.type()==='warning'&&report.warnings.length<50)report.warnings.push(text);
    });
    await page.goto(pathToFileURL(path.join(root,'index.html')).href,{timeout:180000});
    await page.waitForFunction(()=>window.app?.ready,null,{timeout:180000});
    for(const index of indices){
      const number=String(index+1).padStart(2,'0'),id='scene-'+number;
      const row={index,number,verdict:'Failed'};
      report.scenes.push(row);
      try{
        const t=performance.now();
        const {image,stats,...details}=await page.evaluate(i=>window.app.testScene(i),index);
        row.captureMs=Math.round(performance.now()-t);
        row.stats=stats;row.details=details;
        if(!/^data:image\/jpeg;base64,/.test(image))throw Error('Missing JPEG capture');
        save(id+'.jpg',bytes(image));
        const ref=path.join(refs,id+'.jpg');
        const baseline=fs.existsSync(ref)?'data:image/jpeg;base64,'+fs.readFileSync(ref).toString('base64'):null;
        const {diff,...metrics}=await analysis.evaluate(assess,{image,baseline});
        row.metrics=metrics;
        if(!(stats?.drawCalls>0&&stats?.triangles>0))throw Error('No rendered geometry');
        if(metrics.width<256||metrics.height<144||metrics.range<5||metrics.contrast<.5)throw Error('Blank or undersized frame');
        row.verdict=baseline?'Match':'No baseline';
        if(metrics.flag){
          save(id+'-approved.jpg',bytes(baseline));save(id+'-change.png',bytes(diff));
          row.verdict='Review change';
          error(id+' differs from the approved image');
        }
        // Hold camera and sun still. Compare only the surf band or the sky
        // so moving boats and the open sea cannot pass a frozen-cloud check.
        if(index===1||index===16){
          const seconds=index===1?1.3:20;
          const next=await page.evaluate(([i,t])=>window.app.testScene(i,t),[index,1+seconds]);
          const band=index===1?[.48,.82]:[.01,.675];
          const {motionPercent}=await analysis.evaluate(assess,{image:next.image,baseline:image,band});
          row.motion={seconds,band,motionPercent};
          save(id+'-later.jpg',bytes(next.image));
          if(!(motionPercent>2))throw Error('Insufficient motion in '+(index===1?'surf':'sky'));
          console.log(id,'after '+seconds+'s',motionPercent.toFixed(1)+'% changed in sample band');
        }
        console.log(id,row.verdict,row.captureMs+'ms',stats.drawCalls+' draws',stats.triangles+' triangles');
      }catch(e){error(id+' '+e.message);}
      if(page.isClosed())break;
    }
  }catch(e){error(e.stack||e.message);}
  finally{
    if(browser)await browser.close().catch(e=>error(e.message));
    summarize();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
