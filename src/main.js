(() => {
'use strict';
const $=id=>document.getElementById(id);
const db=new Promise((resolve,reject)=>{
 const req=indexedDB.open('fairwinds-keys',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('saves');
 req.onsuccess=()=>resolve(req.result);req.onerror=req.onblocked=()=>reject(Error('Storage unavailable'));
});
db.catch(()=>{});
async function store(key,data){
 let database=await db;
 return new Promise((resolve,reject)=>{
  const tx=database.transaction('saves',data===undefined?'readonly':'readwrite'),os=tx.objectStore('saves');
  const req=data===undefined?os.get(key):os.put(data,key);
  tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(Error('Unable to save'));
 });
}
function download(name,url){
 const a=document.createElement('a');a.download=name;a.href=url;a.click();
}
function controls(app){
 const {world}=app,canvas=world.canvas,opt=world.opt,keys=new Set();
 app.hideHUD=()=>{$('restore').hidden=!$('hud').hidden;$('hud').hidden=!$('hud').hidden};
 $('restore').onclick=app.hideHUD;
 app.photo=()=>download('Fairwinds-'+opt.view+'.png',world.photo(app.s,app.t,true));
 let drag=null,turn=0;
 document.addEventListener('pointerdown',e=>{
  const pad=e.target.closest('[data-turn]');
  if(pad){pad.setPointerCapture(e.pointerId);turn=Number(pad.dataset.turn);e.preventDefault();return}
  if(e.target===canvas){
   if(app.page&&app.page!=='review'){app.close();return}
   if(app.page==='review')return;
   canvas.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,az:opt.yaw,alt:opt.pitch};canvas.focus()
  }
 });
 document.addEventListener('pointermove',e=>{
  if(!drag)return;
  opt.yaw=drag.az-(e.clientX-drag.x)*.006*opt.sensitivity;
  opt.pitch=Math.max(-1.26,Math.min(1.26,drag.alt+(e.clientY-drag.y)*.005*opt.sensitivity))
 });
 const release=()=>{turn=0;drag=null};
 for(let n of ['pointerup','pointercancel'])document.addEventListener(n,release);
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();if(app.page==='review')return;
  opt.zoom=Math.max(.46,Math.min(3.4,opt.zoom*Math.exp(e.deltaY*.001)))
 },{passive:false});
 app.steer=()=>turn||Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 addEventListener('blur',()=>{keys.clear();release()});
 addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(k==='escape'){
   if(!$('capture').hidden){$('capture').hidden=true;return}
   if($('hud').hidden)app.hideHUD();
   if(app.page)app.close();return
  }
  if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(k==='f8'){e.preventDefault();app.page==='review'?app.close():app.open('review');return}
  if(app.page==='review')return;
  if(['a','d','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault();return}
  if(e.repeat)return;
  if(k===' '){e.preventDefault();$('pause').click()}
  else if(k==='m')$('sound').click();
  else if(k==='p')$('auto').click();
  else if(k==='s'||k==='g'){
   const page=k==='s'?'helm':'chart';app.page===page?app.close():app.open(page);
  }else if(k==='c'){let views=Object.keys(cameraViews);world.setView(views[(views.indexOf(opt.view)+1)%views.length]);app.toast(cameraViews[opt.view])}
  else if(k==='h'){if(app.page)app.close();app.hideHUD()}
  else if(k==='+'||k==='=')app.rateStep(1);else if(k==='-')app.rateStep(-1);
 });
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
}
async function start(){
 const world=new World($('water'));
 let samples=[],last=0,hudAt=0,resizeAt=0,lastSave=0,lastChart=0;
 const app=window.app={s:FW.create(),world,t:1,paused:false,sound:false,perf:false,adaptive:true,page:'',store,download,ready:false,
  resetTiming(){samples.length=0;last=0},
  stats(){
   const avg=samples.reduce((a,b)=>a+b,0)/(samples.length||1),sorted=[...samples].sort((a,b)=>a-b);
   return {...world.stats(),fps:avg?+(1000/avg).toFixed(1):0,frameMs:+avg.toFixed(2),p95Ms:+(sorted[Math.floor(samples.length*.95)]||0).toFixed(2),samples:samples.length};
  },
  statsLine(){const m=this.stats();return m.fps+' FPS · '+m.width+' × '+m.height+' · '+m.drawCalls+' calls'},
  save(key){
   if(this.page==='review')return Promise.resolve();
   const current={...this.s,steer:0,notice:''};
   return store(key,{s:current,t:this.t,opt:{...world.opt},adaptive:this.adaptive,version:1});
  },
  async restore(key){
   try{
    const data=await store(key);
    if(data?.version!==1)return false;
    this.s=data.s;this.s.rate=1;this.t=data.t;this.adaptive=data.adaptive;
    Object.assign(world.opt,data.opt);world.resize();this.paused=key!=='auto';return true;
   }catch{return false}
  }
 };
 initUI(app);initReview(app);controls(app);
 await app.restore('auto');
 const query=new URLSearchParams(location.search);
 if(query.has('review'))app.previewScene(query.get('review'));
 world.render(app.s,app.t,true);app.hud();$('loading').hidden=true;app.ready=true;
 function loop(now){
  if(document.hidden||app.testing){last=0;requestAnimationFrame(loop);return}
  const elapsed=last?Math.max(0,now-last):0;last=now;
  const dt=Math.min(1,elapsed*.001);
  if(elapsed>0&&app.page!=="chart"&&(app.page!=="review"||app.animateReview&&$('capture').hidden)){
   samples.push(elapsed);if(samples.length>110)samples.shift()
  }
  const review=app.page==='review',s=app.s;
  if(!app.paused&&!review){
   s.steer=app.steer();
   if(s.steer&&s.rate>10)s.rate=1;
   if(s.steer&&s.anchor){s.anchor=false;app.toast('Anchor lifted')}
   const before=s.rate;
   FW.step(s,dt);
   app.t+=dt*Math.min(2.4,Math.sqrt(before));
  }else if(review&&app.animateReview&&$('capture').hidden){app.t+=dt;if(s.reviewPassage)FW.step(s,dt)}
  if(now-hudAt>=180){
   app.hud();hudAt=now;
   app.audio?.update(s,world.opt.view,app.paused||review,app.t)
  }
  if(now-resizeAt>3000&&samples.length>=28&&!review&&app.adaptive){
   const avg=samples.slice(-28).reduce((a,b)=>a+b)/28;
   const old=world.opt.scale;
   world.opt.scale=avg>34.5?Math.max(.64,old-.075):avg<21.5?Math.min(1,old+.04):old;
   if(old!==world.opt.scale)world.resize();
   resizeAt=now
  }
  if(!review&&now-lastSave>15000){app.save('auto').catch(()=>{});lastSave=now}
  if(app.page!=="chart"||now-lastChart>=750){
   if(!review||app.animateReview&&$('capture').hidden||world.needsDraw())world.render(s,app.t);
   lastChart=now
  }
  requestAnimationFrame(loop)
 }
 addEventListener('pagehide',()=>app.save('auto').catch(()=>{}));
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){app.audio?.update(app.s,world.opt.view,true,app.t);app.save('auto').catch(()=>{})}});
 $('water').addEventListener('webglcontextlost',e=>{e.preventDefault();app.paused=true;app.toast('Graphics interrupted · recovering')});
 $('water').addEventListener('webglcontextrestored',()=>{world.opt.quality=0;world.resize();app.toast('Graphics recovered · press Space to resume')});
 requestAnimationFrame(loop)
}
setTimeout(()=>start().catch(e=>{console.error(e);$('loading').hidden=false;$('loading').querySelector('p').textContent='Unable to start the 3D view. Check WebGL 2 in Chrome. '+e.message;$('loading').querySelector('progress').hidden=true}),20);
})();
