(() => {
// Inlined for opening index.html locally without a fetch. See questions.json.
const questions=[["Does the water look real?", "Does it look too flat?", "Does it look too shiny?", "Can you see enough movement?", "Does the water look like plastic?", "Can you see the bottom in shallow areas?", "Does the water gradually get darker?", "Do the waves look repetitive?", "Does the foam look natural?", "Does the sunlight reflect realistically?"], ["Can you see the wood grain?", "Does the wood look too smooth?", "Can you see individual deck boards?", "Does wet wood look different from dry wood?", "Does the metal look metallic?", "Can you see the individual rope fibers?", "Does the sail look like actual fabric?", "Does anything look like a basic shape?", "Are the textures blurry when you get close?"], ["Does the beach look like actual sand?", "Can you see individual rocks?", "Are the rocks too repetitive?", "Does water move around the rocks naturally?", "Does the shoreline look too straight?", "Does the vegetation look real?", "Are there enough small environmental details?", "Does the land look empty?", "Can you see floating or disconnected objects?"], ["Do the clouds look three-dimensional?", "Do the clouds move naturally?", "Does the sky look too blue?", "Do the clouds look repetitive?", "Can you see shadows from the clouds?", "Does the horizon look natural?", "Does the sunlight look believable?"], ["Is nighttime too dark?", "Is nighttime too bright?", "Does the moon look realistic?", "Can you see moonlight on the ocean?", "Do distant cities look convincing?", "Do the stars look natural?", "Does the transition from day to night feel smooth?"], ["Does the boat feel like it is floating?", "Does the boat move too much?", "Does the boat feel too stiff?", "Do the sails react to the wind?", "Do waves affect the boat naturally?", "Does the wake follow the boat correctly?", "Does the camera make you uncomfortable?"], ["Does the game feel smooth?", "Does it stutter when turning?", "Do objects disappear when approaching them?", "Does the game slow down near ports?", "Does the game slow down during storms?", "Does performance get worse over time?"]];
const version='0.2.0';
const paths=[
 ['Surface normals and sky reflections','Wave amplitude and swell','Fresnel and glints','Chop speed and swell','Roughness and horizon reflection','Refraction and depth attenuation','Depth color ramp','Wave frequencies and phase','Foam threshold and decay','Sun glitter and tone response'],
 ['Teak UV scale and filtering','Varnish and roughness','Caulking and deck UVs','Wetness response','Sky probe and roughness','Rope normal map','Weave and backlighting','Hull and hardware detail','Mipmaps and anisotropy'],
 ['Beach material and slope','Rock scale and density','Rock shape variation','Breakers and shore depth','Coastal silhouette','Canopy and frond detail','Prop density','Tree and building placement','Terrain height and chunk seams'],
 ['Cloud density and self-shadow','Wind advection','Sky scattering','Noise spectrum','Cloud transmittance','Horizon extinction','Solar glare and exposure'],
 ['Night exposure','Ambient light','Lunar phase and disk','Moon specular','Window lights and beacons','Star distribution','Solar altitude and exposure'],
 ['Wave sampling and buoyancy','Roll and pitch amplitude','Heel response','Sail curvature and sheets','Chop and hull coupling','Wake and turbulence','Camera stabilization'],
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
 // These are actual captures of the same cameras in the first release.
 const classic=[0,1,2,3,7,10,13];
 function initial(n){
  if(!classic.includes(n))return null;
  const url='quality/previous/scene-'+String(n+1).padStart(2,'0')+'.jpg';
  return {version:'0.1.0',bundled:true,image:window.FW_previous?.[url]||url};
 }
 app.previewScene=key=>{
  const views={surf:1,reef:10,cove:15,clouds:16,water:0};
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
  const token=++active;before=initial(i);
  try{const prev=await app.store('baseline-'+i);if(token===active&&prev)before=prev}catch{}
  if(token===active&&$('compare')){
   $('compare').disabled=!before;
   $('compare').textContent=before?.bundled?'Compare v0.1':'Compare';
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
  active++;app.s=backup.s;app.t=backup.t;app.paused=backup.paused;
  Object.assign(world.opt,backup.opt);world.resize();backup=null;app.animateReview=false;
  $('capture').hidden=true;$('capture').innerHTML='';$('restore').hidden=true;$('hud').hidden=false;
 };
 function reset(){
  app.s=setup(world,i);app.t=1;app.s.reviewPassage=i===14;app.animateReview=i===1||i===15||i===16;
  q=0;group=scenes[i][5];load();draw();
 }
 function snap(){
  let image=world.photo(app.s,app.t);
  const frame={image,...meta(app.s,app.t)};if(reports.get(i)?.annotated)frame.annotated=reports.get(i).annotated;
  reports.set(i,frame);
  return frame;
 }
 function draw(){
  const id=i+'-'+group+'-'+q,target=answers[id],value=target?.answer;
  const panel=$('panel');
  panel.innerHTML=app.title('Graphics review')+
   '<select aria-label="Review location" id="scene">'+sel(scenes.map((a,j)=>String(j+1).padStart(2,'0')+' · '+a[0]),i)+'</select>'+
   '<div class="row"><button id="motion">'+(app.animateReview?'Freeze':'Animate')+'</button><button id="reset">Reset</button><button id="expand">Full view</button></div>'+
   '<div class="between"><label>QUESTION '+(q+1)+' / '+questions[group].length+'</label><select aria-label="Topic" id="topic" style="width:49%;min-height:28px;margin-top:10px;padding:4px">'+sel(topics,group)+'</select></div>'+
   '<h3>'+questions[group][q]+'</h3><div class="grid">'+choices.map((a,k)=>btn('<i class="dot" style="background:'+colors[k]+'"></i>'+a,'rating'+k,value===a)).join('')+btn('Comment','comment')+'</div>'+
   '<textarea id="note" placeholder="What stands out?" rows="2" style="margin-top:8px" '+(target?.comment?'':'hidden')+'></textarea>'+
   '<div class="row"><button id="prev">‹ Back</button><button id="next">Next question ›</button></div>'+
   '<div class="row"><button id="baseline">Save before</button><button id="compare" '+(before?'':'disabled')+'>'+(before?.bundled?'Compare v0.1':'Compare')+'</button></div>'+
   '<div class="row"><button id="annotate">Mark image</button><button id="export" class="primary">Export JSON</button></div>'+
   '<p id="stats">'+app.statsLine()+'</p><p id="info">Ratings include a scene image and diagnostics. Save a before image now to compare after an update.</p>';
  function record(){
   if(!reports.has(i))snap();
   return answers[id]??={scene:i+1,topic:topics[group],question:questions[group][q],inspect:paths[group][q]};
  }
  $('note').value=target?.comment||'';
  $('note').oninput=e=>record().comment=e.target.value;
  $('comment').onclick=()=>{$('note').hidden=false;$('note').focus()};
  $('motion').onclick=()=>{app.animateReview=!app.animateReview;draw()};
  $('scene').onchange=e=>{i=+e.target.value;reset()};
  $('topic').onchange=e=>{group=+e.target.value;q=0;draw()};
  $('reset').onclick=reset;
  $('expand').onclick=()=>{
   panel.hidden=true;$('restore').hidden=false;$('restore').textContent='Return to review';
   const old=restoreClick=$('restore').onclick;$('restore').onclick=()=>{panel.hidden=false;$('restore').hidden=true;$('restore').textContent='Show controls';$('restore').onclick=old;restoreClick=null};
  };
  choices.forEach((a,k)=>$('rating'+k).onclick=()=>{
   const r=record();r.answer=a;r.action=k===0?'Preserve':'Inspect';draw();
   $('info').textContent='Recorded · '+a+'. '+(k===0?'Preserve this detail.':'Check '+r.inspect.toLowerCase()+'.');
  });
  $('prev').onclick=()=>{q=(q+questions[group].length-1)%questions[group].length;draw()};
  $('next').onclick=()=>{q=(q+1)%questions[group].length;draw()};
  $('baseline').onclick=async()=>{
   before=snap();active++;$('compare').textContent='Compare';$('compare').disabled=false;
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
   $('capture').querySelector('.before').textContent='v0.1';
   $('capture').querySelector('.after').textContent='v0.2';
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
