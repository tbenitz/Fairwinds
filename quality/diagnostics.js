(() => {
// Inlined for opening index.html locally without a fetch. See questions.json.
const questions=[["Does the water look real?", "Does it look too flat?", "Does it look too shiny?", "Can you see enough movement?", "Does the water look like plastic?", "Can you see the bottom in shallow areas?", "Does the water gradually get darker?", "Do the waves look repetitive?", "Does the foam look natural?", "Does the sunlight reflect realistically?", "Can you see sand between the coral heads?", "Do the reflections move with the ripples?", "Does the reef fade naturally into the distance?"], ["Can you see the wood grain?", "Does the wood look too smooth?", "Can you see individual deck boards?", "Does wet wood look different from dry wood?", "Does the metal look metallic?", "Can you see the individual rope fibers?", "Does the sail look like actual fabric?", "Does anything look like a basic shape?", "Are the textures blurry when you get close?", "Does the sail keep a steady color as it moves?", "Does the grain follow the length of each board?"], ["Does the beach look like actual sand?", "Can you see individual rocks?", "Are the rocks too repetitive?", "Does water move around the rocks naturally?", "Does the shoreline look too straight?", "Does the vegetation look real?", "Are there enough small environmental details?", "Does the land look empty?", "Can you see floating or disconnected objects?"], ["Do the clouds look three-dimensional?", "Do the clouds move naturally?", "Does the sky look too blue?", "Do the clouds look repetitive?", "Can you see shadows from the clouds?", "Does the horizon look natural?", "Does the sunlight look believable?", "Do you see repeated outlines on cloud edges?"], ["Is nighttime too dark?", "Is nighttime too bright?", "Does the moon look realistic?", "Can you see moonlight on the ocean?", "Do distant cities look convincing?", "Do the stars look natural?", "Does the transition from day to night feel smooth?"], ["Does the boat feel like it is floating?", "Does the boat move too much?", "Does the boat feel too stiff?", "Do the sails react to the wind?", "Do waves affect the boat naturally?", "Does the wake follow the boat correctly?", "Does the camera make you uncomfortable?", "Does the boat ride smoothly over waves at high speed?"], ["Does the game feel smooth?", "Does it stutter when turning?", "Do objects disappear when approaching them?", "Does the game slow down near ports?", "Does the game slow down during storms?", "Does performance get worse over time?"]];
const version='0.3.0';
const paths=[
 ['Surface normals and sky reflections','Wave amplitude and swell','Fresnel and glints','Chop speed and swell','Roughness and horizon reflection','Refraction and depth attenuation','Depth color ramp','Wave frequencies and phase','Foam threshold and decay','Sun glitter and tone response','Sand channels and reef cover','Planar reflection distortion','Water column scattering'],
 ['Teak UV scale and filtering','Varnish and roughness','Caulking and deck UVs','Wetness response','Sky probe and roughness','Rope normal map','Weave and backlighting','Hull and hardware detail','Mipmaps and anisotropy','Cloth lighting and temporal shadows','Grain orientation on joinery'],
 ['Beach material and slope','Rock scale and density','Rock shape variation','Breakers and shore depth','Coastal silhouette','Canopy and frond detail','Prop density','Tree and building placement','Terrain height and chunk seams'],
 ['Cloud density and self-shadow','Wind advection','Sky scattering','Noise spectrum','Cloud transmittance','Horizon extinction','Solar glare and exposure','Volumetric integration and erosion'],
 ['Night exposure','Ambient light','Lunar phase and disk','Moon specular','Window lights and beacons','Star distribution','Solar altitude and exposure'],
 ['Wave sampling and buoyancy','Roll and pitch amplitude','Heel response','Sail curvature and sheets','Chop and hull coupling','Wake and turbulence','Camera stabilization','Local wave phase during fast travel'],
 ['Frame time and internal resolution','Camera culling','Shore levels of detail','Draw calls at marina','Rain and cloud cost','Scene disposal and heap']
];
const topics=['Ocean','Boat','Shore','Sky','Night','Motion','Performance'];
const scenes=[
 ['Tropical shallows',0,'chase','fair',16,0],
 ['Rocky shoreline',4,'shore','dynamic',17,2],
 ['Open ocean',0,'surface','fair',17,5],
 ['Marina at sunset',0,'chase','fair',24.07,3],
 ['Teak deck',0,'deck','fair',19,1],
 ['Sails & rigging',0,'sail','fair',20,1],
 ['Offshore storm',0,'chase','storm',20,6],
 ['Moonlight',0,'surface','fair',25.05,4],
 ['Key West at night',0,'shore','fair',4,4],
 ['Morning fog',0,'bow','fog',12,3],
 ['Reef & fish',0,'reef','fair',16,0],
 ['Fort Jefferson',1,'shore','fair',18,2],
 ['Rain in the cabin',0,'cabin','storm',18,1],
 ['Calm harbor',0,'helm','calm',15,0],
 ['Accelerated passage',0,'wide','dynamic',21,6],
 ['Coral cove',4,'postcard','fair',18,0],
 ['Cloud drift',0,'skywatch','fair',19,3]
];
// Only ask about details visible at this camera. Indices refer to the
// original question bank, keeping older exported answers interpretable.
const topicsHere=[
 [0,1,2,3,5,6],[2,0,3,6],[5,0,1,3,6],[3,1,0,2,5,6],[1,0,6],[1,3,5,6],
 [6,0,1,3,5],[4,0,1,3,5,6],[4,0,2,3,6],[3,0,1,5,6],[0,6],[2,0,3,6],
 [1,5,6],[0,1,2,3,5,6],[6,5,0,3],[0,2,1,3,5,6],[3,0,6]
];
const sailQuestions=[9,6,8,7];
const order={
 '0-1':sailQuestions,'0-3':[7,0,1,3,4,5,2,6],
 '1-0':[8,5,7,0,2,11,3],'2-1':sailQuestions,'2-0':[0,3,7,9,11,1,2],
 '3-0':[11,9,0,2,3,7],'3-1':sailQuestions,'4-1':[0,10,2,1,3,4,5,8],
 '5-1':[6,9,5,4,8],'6-1':sailQuestions,'7-1':sailQuestions,'9-1':sailQuestions,
 '10-0':[12,10,0,3,6],'12-1':[0,10,1,2,4,8,7],'12-5':[0,1,2,6],
 '14-5':[7,0,1,2,4,5,6],'15-0':[10,8,5,6,0,9,11,7,2],
 '15-1':sailQuestions,'16-0':[0,3,7,9,11,1,2],'16-3':[7,0,1,3,4,5,2,6]
};
const colors=['#66dbb1','#f1d385','#ff9657','#fc7772','#8593a6'];
const choices=['Looks great','Almost there','Needs work','Looks fake','Missing'];
function setup(world,i){
 const [title,start,view,mode,hour]=scenes[i];const s=FW.create(start,start?0:1);
 s.date=Date.UTC(2026,4,30)+hour*3600000;
 s.mode=mode;
 if([2,6,7,14].includes(i)){s.x=-56500;s.z=-4400;s.heading=4.75;FW.setRoute(s,s.route)}
 if(i===15){s.x-=35.2;s.z+=34.2;s.heading=3.82;s.speed=0;s.sog=0;s.anchor=true}
 if(i===16){s.x=-24000;s.z=-2900;s.speed=0;s.anchor=true}
 if(i===13){s.speed=0;s.anchor=true}
 if(i===14)s.rate=1000;
 FW.step(s,0);s.heel=-.13*Math.sin(s.windAngle);
 world.setView(view);Object.assign(world.opt,{fov:45,bob:.78});
 if(i===15){world.opt.zoom=1.09;s.heel=-.061}
 if(i===1){world.opt.zoom=1.25;s.speed=0}
 if(i===3)world.opt.yaw=-.59;
 if(i===7){let moon=FW.sky(s).moon;world.opt.yaw=Math.atan2(-moon[0],-moon[2])+s.heading+1.11+.335}
 if(i===8)world.opt.yaw=.41;
 if(i===11)world.opt.zoom=.79;
 if(i===13){world.opt.yaw=-1.28;s.heel=0}
 return s;
}
window.initReview=app=>{
 const {world}=app,{$,sel,btn}=ui;
 let restoreClick=null,i=0,group=0,q=0,backup=null,before=null,active=0;
 const reports=new Map(),answers={};
 const available=()=>order[i+'-'+group]||questions[group].map((_,j)=>j);
 let local=null,source='v02';
 const label=()=>source==='mine'?'Compare saved':source==='v01'?'Compare v0.1':'Compare v0.2';
 // Only the repository baselines are bundled. Personal reviews stay local.
 const classic=[0,1,2,3,7,10,13];
 function initial(n,old=false){
  if(old&&!classic.includes(n))return null;
  const url='quality/previous/'+(old?'':'v02/')+'scene-'+String(n+1).padStart(2,'0')+'.jpg';
  return {version:old?'0.1.0':'0.2.0',bundled:true,image:window.FW_previous?.[url]||url};
 }
 app.previewScene=key=>{
  const views={surf:1,reef:10,cove:15,clouds:16,water:0,sunset:3,sail:5,deck:4,cabin:12,ocean:2,storm:6,night:7,harbor:13,fort:11,passage:14};
  const scene=Object.hasOwn(views,key)?views[key]:null;
  if(scene===null){app.open('review');return}
  i=scene;app.open('review');app.animateReview=true;draw();$('expand').click();
 };
 const meta=(s,t)=>({
   scene:scenes[i][0],sceneNumber:i+1,version,seed:47047,animationSeconds:t,utc:new Date(s.date).toISOString(),
   vessel:{...FW.coords(s.x,s.z),x:s.x,z:s.z,heading:s.heading,speed:s.speed,trim:s.trim,heel:s.heel,rate:s.rate},
   weather:s.weather,config:{...world.opt},camera:{position:world.camera.position.toArray(),rotation:world.camera.quaternion.toArray()},
   stats:app.stats()
 });
 const load=async()=>{
  const token=++active;local=null;source='v02';before=initial(i);
  try{const prev=await app.store('baseline-'+i);if(token===active&&prev){
    local=prev;
    if(source==='v02'){source='mine';before=prev}
   }}catch{}
  if(token===active&&$('compare')){
   $('compare').disabled=!before;
   $('compare').textContent=label();setSourceOptions();
  }
 };
 app.testScene=(index,t=1)=>{
  app.testing=true;i=index;
  Object.assign(world.opt,{quality:1,scale:1});world.resize();
  let s=setup(world,i),image=world.photo(s,t);
  return {image,...meta(s,t)};
 };
 app.startReview=()=>{
  if(!backup){
   backup={s:app.s,t:app.t,opt:{...world.opt},paused:app.paused};document.body.classList.add('review');
   app.paused=true;
  }
  reset();
 };
 app.leaveReview=()=>{
  if(restoreClick){$("restore").onclick=restoreClick;$("restore").textContent="Show controls";restoreClick=null}
  if(!backup)return;
  active++;app.resetTiming();app.s=backup.s;app.t=backup.t;app.paused=backup.paused;
  Object.assign(world.opt,backup.opt);world.resize();backup=null;app.animateReview=false;
  $('capture').hidden=true;$('capture').innerHTML='';$('restore').hidden=true;$('hud').hidden=false;
 };
 function reset(){
  app.s=setup(world,i);app.t=1;app.s.reviewPassage=i===14;app.animateReview=true;app.resetTiming();
  group=scenes[i][5];q=available()[0];load();draw();
 }
 function snap(){
  let image=world.photo(app.s,app.t);
  const frame={image,...meta(app.s,app.t)};if(reports.get(i)?.annotated)frame.annotated=reports.get(i).annotated;
  reports.set(i,frame);
  return frame;
 }
 function setSourceOptions(){
  const menu=$('source');
  if(!menu)return;
  menu.innerHTML='<option value="v02">Release 0.2</option>'+
   (classic.includes(i)?'<option value="v01">Release 0.1</option>':'')+
   (local?'<option value="mine">My saved frame</option>':'');
  menu.value=source;
  menu.onchange=()=>{
   source=menu.value;
   before=source==='mine'?local:initial(i,source==='v01');
   $('compare').textContent=label();
  };
 }
 function draw(){
  const ids=available(),step=ids.indexOf(q);
  const topicList=topicsHere[i].map(j=>'<option value="'+j+'" '+(group===j?'selected':'')+'>'+topics[j]+'</option>').join('');
  const id=i+'-'+group+'-'+q,target=answers[id],value=target?.answer;
  const panel=$('panel');
  panel.innerHTML=app.title('Graphics review')+
   '<select aria-label="Review location" id="scene">'+sel(scenes.map((a,j)=>String(j+1).padStart(2,'0')+' · '+a[0]),i)+'</select>'+
   '<div class="row"><button id="motion">'+(app.animateReview?'Freeze':'Animate')+'</button><button id="reset">Reset</button><button id="expand">Full view</button></div>'+
   '<div class="between"><label>QUESTION '+(step+1)+' / '+ids.length+'</label><select aria-label="Topic" id="topic" style="width:49%;min-height:28px;margin-top:10px;padding:4px">'+topicList+'</select></div>'+
   '<h3>'+questions[group][q]+'</h3><div class="grid">'+choices.map((a,k)=>btn('<i class="dot" style="background:'+colors[k]+'"></i>'+a,'rating'+k,value===a)).join('')+btn('Comment','comment')+'</div>'+
   '<textarea id="note" placeholder="What stands out?" rows="2" style="margin-top:8px" '+(target?.comment?'':'hidden')+'></textarea>'+
   '<div class="row"><button id="prev">‹ Back</button><button id="next">Next question ›</button></div>'+
   '<div class="row"><select id="source" aria-label="Compare against" style="width:46%"></select><button id="compare">'+label()+'</button></div>'+
   '<div class="row"><button id="baseline">Save before</button><button id="annotate">Mark image</button></div>'+
   '<div class="row"><button id="export" class="primary">Export JSON</button></div>'+
   '<p id="stats">'+app.statsLine()+'</p><p id="info">Release comparisons use the same fixed camera and time. Your ratings and saved frames stay on this device.</p>';
  setSourceOptions();
  function record(){
   if(!reports.has(i))snap();
   return answers[id]??={scene:i+1,topic:topics[group],question:questions[group][q],inspect:paths[group][q]};
  }
  $('note').value=target?.comment||'';
  $('note').oninput=e=>record().comment=e.target.value;
  $('comment').onclick=()=>{$('note').hidden=false;$('note').focus()};
  $('motion').onclick=()=>{app.animateReview=!app.animateReview;draw()};
  $('scene').onchange=e=>{i=+e.target.value;reset()};
  $('topic').onchange=e=>{group=+e.target.value;q=available()[0];draw()};
  $('reset').onclick=reset;
  $('expand').onclick=()=>{
   panel.hidden=true;$('restore').hidden=false;$('restore').textContent='Return to review';
   const old=restoreClick=$('restore').onclick;$('restore').onclick=()=>{panel.hidden=false;$('restore').hidden=true;$('restore').textContent='Show controls';$('restore').onclick=old;restoreClick=null};
  };
  choices.forEach((a,k)=>$('rating'+k).onclick=()=>{
   const r=record();r.answer=a;r.action=k===0?'Preserve':'Inspect';draw();
   $('info').textContent='Recorded · '+a+'. '+(k===0?'Preserve this detail.':'Check '+r.inspect.toLowerCase()+'.');
  });
  $('prev').onclick=()=>{q=ids[(step+ids.length-1)%ids.length];draw()};
  $('next').onclick=()=>{q=ids[(step+1)%ids.length];draw()};
  $('baseline').onclick=async()=>{
   before=local=snap();active++;source='mine';setSourceOptions();$('compare').textContent=label();$('compare').disabled=false;
   const msg=$('info');msg.textContent='Saving image…';
   try{await app.store('baseline-'+i,before);msg.textContent='Before image saved on this device.'}catch{msg.textContent='Storage unavailable. Before image is kept for this scene only.'}
  };
  $('compare').onclick=()=>{
   if(!before)return;
   if(!before.bundled){compare(before,snap());return}
   const prev={...world.opt};
   let b;
   try{
    const s=setup(world,i);
    world.opt.quality=1;
    b={image:world.photo(s,1,false,true)};
   }finally{Object.assign(world.opt,prev);world.resize()}
   compare(before,b);
  };
  $('annotate').onclick=()=>annotate(snap());
  $('export').onclick=()=>{
   if(!reports.has(i))snap();
   const url=URL.createObjectURL(new Blob([JSON.stringify({version,exported:new Date().toISOString(),answers:Object.values(answers),scenes:[...reports.values()]},null,2)],{type:'application/json'}));
   app.download('Fairwinds-review.json',url);setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
 }
 function overlay(html){
  const cap=$('capture');cap.innerHTML=html;cap.hidden=false;
  $('done').onclick=()=>{cap.hidden=true;cap.innerHTML=''};
 }
 function compare(a,b){
  overlay('<div class="comparison"><img id="afterImg"><img id="beforeImg"><div id="split"></div><span class="before">Before</span><span class="after">After</span></div><input id="mix" aria-label="Image split" type="range"><button id="done" class="btn">Done</button>');
  if(a.bundled){
   $('capture').querySelector('.before').textContent='v'+a.version.slice(0,3);
   $('capture').querySelector('.after').textContent='v'+version.slice(0,3);
  }
  $('afterImg').src=b.image;$('beforeImg').src=a.image;
  const move=v=>{$('beforeImg').style.clipPath='inset(0 '+(100-v)+'% 0 0)';$('split').style.left=v+'%';$('mix').value=v};
  $('mix').oninput=e=>move(+e.target.value);move(50);
  const el=$('split').parentElement;el.style.touchAction='none';el.style.cursor='ew-resize';
  const shift=e=>{const r=el.getBoundingClientRect();move(Math.min(100,Math.max(0,(e.clientX-r.left)/r.width*100)))};
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);shift(e)};
  el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))shift(e)};
 }
 function annotate(frame){
  overlay('<div class="comparison"><canvas id="markup"></canvas></div><div class="row"><button id="clearMarks">Reset</button><button id="done" class="primary">Save marks</button></div>');
  const c=$('markup'),ctx=c.getContext('2d'),img=new Image();
  img.onload=()=>{c.width=img.width;c.height=img.height;ctx.drawImage(img,0,0)};
  img.src=frame.image;$('clearMarks').onclick=()=>ctx.drawImage(img,0,0);
  const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e));ctx.strokeStyle='#ff4627';ctx.lineWidth=c.width/280;ctx.lineJoin=ctx.lineCap='round'};
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){ctx.lineTo(...point(e));ctx.stroke()}};
  $('done').addEventListener('click',()=>frame.annotated=c.toDataURL('image/jpeg',.9));
 }
};
})();
