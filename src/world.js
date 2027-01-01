(() => {
const T=THREE,V=(...a)=>new T.Vector3(...a),PI=Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const presets={
 chase:'Chase',helm:'Helm',bow:'Bow',mast:'Mast',deck:'Teak deck',sail:'Rigging',cabin:'Cabin',
 orbit:'Cinematic',surface:'Waterline',reef:'Underwater',shore:'Shore',wide:'Aerial'
};
window.cameraViews=presets;
// Low cost image-based lighting for the metalwork. The water and sky are
// rendered separately, so the environment need not be regenerated per frame.
function studio(renderer){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256);
 for(let [y,color] of [[0,'#427eb8'],[.34,'#acd2ec'],[.49,'#ffffff'],[.51,'#324356'],[.66,'#2c8085'],[1,'#082739']])g.addColorStop(y,color);
 ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
 ctx.fillStyle='#fff';ctx.fillRect(305,25,58,60);
 let t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;
 const pmrem=new T.PMREMGenerator(renderer),rt=pmrem.fromEquirectangular(t);pmrem.dispose();t.dispose();return rt.texture;
}
window.World=function(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 renderer.setClearColor(0x000000,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.info.autoReset=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.042,6650);
 scene.environment=studio(renderer);scene.environmentIntensity=.53;scene.fog=new T.FogExp2(0xadcfd8,.00036);
 const sun=new T.DirectionalLight(0xffeaca,2.25),amb=new T.HemisphereLight(0xc6e2ff,0x99c8c4,1.27);
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00019;sun.shadow.normalBias=.019;
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:16,bottom:-10,near:1,far:92});
 sun.shadow.camera.updateProjectionMatrix();
 sun.target.position.y=3;
 scene.add(sun,amb,sun.target);
 let uniforms={};
 for(let [k,v] of Object.entries({sun:V(),moon:V(),day:1,night:0,dusk:0,haze:V(),rain:0,cloud:.44,moonLight:0,phase:.5,flash:0,drift:new T.Vector2(),fog:0,noiseMap:makeNoise(),detail:1,time:0}))uniforms[k]={value:v};
 const sky=makeSky(uniforms);scene.add(sky);
 const sea=createSea(scene,uniforms);
 let coast=createCoast(scene,FW.islands,sea),yacht=createYacht(),boat=yacht.group;
 scene.add(boat);
 const life=makeLife(scene);
 const opt={view:'chase',quality:1,scale:1,bob:.78,fov:45,sensitivity:1,yaw:0,pitch:0,zoom:1};
 let frames=0,dirty=true;
 function resize(){
  let cap=[1280,1920,2560,3840][opt.quality];
  let width=Math.min(innerWidth*devicePixelRatio,cap)*opt.scale;
  renderer.setSize(Math.round(width),Math.round(width*innerHeight/innerWidth),false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=true;
 }
 resize();addEventListener('resize',resize);
 const setView=(view)=>{Object.assign(opt,{view,yaw:0,pitch:0,zoom:1});dirty=true;};
 const tmp=V(),moonFill=new T.Color(.43,.625,1),aim=V(),rot=new T.Euler(0,0,0,'YXZ');
 const look=(s,t)=>{
  const v=opt.view,a=-s.heading;let fov=opt.fov;
  const aspect=camera.aspect;
  const aboard=(p,target,f=70)=>{
   camera.position.set(...p).applyMatrix4(boat.matrixWorld);aim.set(...target).applyMatrix4(boat.matrixWorld);
   fov=f+(opt.fov-45);camera.lookAt(aim);
   camera.rotateY(-opt.yaw);camera.rotateX(opt.pitch);
   fov*=Math.min(1.22,opt.zoom);
  };
  const around=(phi,r,y,h,relative=true)=>{
   let ang=phi+opt.yaw+(relative?a:0);
   let theta=Math.atan2(y-h,r)+opt.pitch;
   let radius=Math.hypot(r,y-h)*opt.zoom;
   if(aspect<1.24&&v==='chase')radius*=Math.min(1.45,1.24/aspect);
   let range=radius*Math.cos(theta);
   camera.position.set(range*Math.sin(ang),Math.max(.34,h+radius*Math.sin(theta)),range*Math.cos(ang));
   aim.set(0,h+boat.position.y*opt.bob*(v==='surface'?.12:.53),0);
   camera.lookAt(aim);
  };
  switch(v){
   case 'postcard':{
    camera.position.set(-32.1,3.48,-36.45);
    camera.lookAt(-2,-.75,0);camera.rotateY(-opt.yaw);camera.rotateX(opt.pitch);fov=opt.fov*opt.zoom;break;
   }
   case 'skywatch':{
    camera.position.set(-7,3.3,-4);camera.lookAt(-65,21,22);camera.rotateY(-opt.yaw);camera.rotateX(opt.pitch);fov=61*opt.zoom;break;
   }
   case 'chase':around(.79,27.7,9,5.96);break;
   case 'helm':aboard([0,2.32,4.38],[0,1.5,-3],76);break;
   case 'bow':aboard([.33,2.63,-4.35],[.33,1.35,-10]);break;
   case 'deck':aboard([.42,1.554,4.87],[.96,1.092,4.38],65);break;
   case 'mast':aboard([0,13.9,-1.41],[0,0,-4.36],79);break;
   case 'sail':aboard([1.29,2.41,2.58],[0,6,-.87],75);break;
   case 'cabin':aboard([0,.65,.56],[0,.44,-2.1],89);break;
   case 'orbit':around(.64+t*.068,29+4*Math.sin(.08*t),8+5*Math.sin(.12*t),5.4,false);break;
   case 'surface':{
    around(-1.11,28,.84,4.5);
    const lift=sea.h(camera.position.x,camera.position.z);
    camera.position.y=Math.max(lift+.28,camera.position.y+.42*opt.bob*lift);
    camera.lookAt(aim);break;
   }
   case 'shore':{
    let nearest=FW.islands.slice().sort((i,j)=>Math.hypot(s.x-i.x,s.z-i.z)-Math.max(i.rx,i.rz)-Math.hypot(s.x-j.x,s.z-j.z)+Math.max(j.rx,j.rz))[0];
    let d=V(nearest.x-s.x,0,nearest.z-s.z).normalize();
    let near=13;
    if(nearest.type==='rocks'&&FW.shore(s.x,s.z)<160){
     let q=0;
     while(q<180&&FW.shore(s.x+d.x*q,s.z+d.z*q)>13)q+=.75;
     near=Math.max(5,q);
    }
    camera.position.copy(d).multiplyScalar(near);camera.position.y=nearest.type==='rocks'?3.2:3;
    aim.copy(d).multiplyScalar(nearest.type==="rocks"?near+13:59);aim.y=.4;camera.lookAt(aim);camera.rotateY(-opt.yaw);camera.rotateX(opt.pitch);fov=opt.fov*opt.zoom;break;
   }
   case 'wide':around(.46,44,38,2);break;
   case 'reef':camera.position.set(7.75,-1.82,1.7);camera.lookAt(5.9,-3.96,-5);camera.rotateY(-opt.yaw);camera.rotateX(opt.pitch);fov=71*opt.zoom;break;
  }
  if(['helm','bow','cabin','mast','deck','sail'].includes(v)&&opt.bob<1){
   rot.setFromQuaternion(camera.quaternion,'YXZ');
   rot.z*=opt.bob;
   rot.x-=boat.rotation.x*(1-opt.bob);
   camera.quaternion.setFromEuler(rot);
  }
  camera.fov=clamp(fov,23,105);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  sky.position.copy(camera.position);
 };
 let refresh=0,previous=null,priorTime=0,wx=0,wz=0;
 const render=(s,t,force=false)=>{
  frames++;renderer.info.reset();const w=s.weather,u=uniforms,under=opt.view==='reef';
  const astro=FW.sky(s);const sunlight=u.sun.value.fromArray(astro.sun),moon=u.moon.value.fromArray(astro.moon);
  const day=smooth(sunlight.y,-.138,.22),night=1-smooth(sunlight.y,-.17,.04);
  const dusk=Math.exp(-Math.pow((sunlight.y-.007)/.136,2));
  const moonLight=night*astro.phase*smooth(moon.y,-.04,.34)*(1-w.cloud*.68);
  let rain=w.rain||0,fog=w.fog||0,cloud=w.cloud||0;
  const flash=rain>.55?Math.pow(Math.max(0,Math.cos(.742*t+.75*Math.sin(t*.8))),175)*.46:0;
  const values={time:t,day,dusk,night,rain,fog,cloud,phase:astro.phase,moonLight,flash,detail:Math.max(0,opt.quality)};
  for(let k in values)u[k].value=values[k];
  // Integrate wind offsets so a gust cannot teleport an established cloud bank.
  if(s!==previous||t<priorTime){wx=wz=priorTime=0}
  const airTravel=(t-priorTime)*.000092*w.windSpeed;
  wx+=airTravel*Math.sin(w.windDir);wz-=airTravel*Math.cos(w.windDir);priorTime=t;
  u.drift.value.set(.112+s.x*.000092+wx,.589+s.z*.000092+wz);
  const haze=u.haze.value.set(.045+.669*day+dusk*.48,.073+.791*day+dusk*.188,.139+.81*day+dusk*.082);
  haze.multiplyScalar(1-.34*rain);haze.addScalar(moonLight*.062+flash*.47);
  haze.lerp(tmp.set(.76,.79,.81).multiplyScalar(.12+day*.88),fog*.78);
  if(under)scene.fog.color.setRGB(.014,.215,.25).multiplyScalar(.14+.86*day);
  else scene.fog.color.setRGB(haze.x,haze.y,haze.z,T.SRGBColorSpace);
  u.hazeDensity.value=.00029+fog*.0061+rain*.00114;
  scene.fog.density=under?.084:u.hazeDensity.value;
  scene.environmentIntensity=.026+day*.506+night*.059+moonLight*.081;
  sun.position.copy(sunlight.y>0?sunlight:moon);sun.position.y=Math.max(.07,sun.position.y);
  sun.position.normalize().multiplyScalar(42);
  sun.color.setRGB(1,.945-.536*dusk,.83-.613*dusk).lerp(moonFill,night);
  sun.intensity=(smooth(sunlight.y,-.035,.29)*2.81+.83*moonLight)*(1-.72*rain-.22*cloud)+flash*4;
  amb.color.setRGB(.56+.22*dusk,.736-.165*dusk,1-.45*dusk);
  amb.intensity=.082+day*1.22+night*.123+moonLight*.382+flash*2.1;
  sea.update(s,t,boat,under);
  look(s,t);
  yacht.update({time:t,reset:previous!==s,windAngle:s.windAngle??FW.wrap(w.windDir-s.heading),windSpeed:s.apparentSpeed??w.windSpeed,trim:s.trim,reef:s.reef,sails:s.sails,wet:rain,night,steer:s.rudder,interior:['cabin','helm','deck','bow','sail'].includes(opt.view)||camera.position.length()<14});
  coast.update({x:s.x,z:s.z,time:t,night,windSpeed:w.windSpeed,windDir:w.windDir});
  sea.surf.update(s,camera,coast,opt.view,previous!==s||dirty);previous=s;
  sky.visible=!under;camera.far=under?38:6650;camera.updateProjectionMatrix();
  scene.background=under?scene.fog.color:null;
  life.update(t,s,camera,under,day);
  renderer.shadowMap.needsUpdate=false;
  if(!under)sky.prepare(renderer,camera,force||dirty);
  const inside=opt.view==='cabin';
  const cast=opt.quality>0&&!inside&&!under;
  renderer.shadowMap.enabled=cast;
  // Avoid scheduling an extra coast pass and the moving shadow on the
  // same frame when using Balanced or High.
  const interval=[1,3,2,1][opt.quality];
  if(force||dirty)refresh=frames;
  if(!under)sea.reflect(renderer,camera,sky,inside?0:opt.quality,frames,force||dirty);
  renderer.shadowMap.needsUpdate=cast&&(force||dirty||(frames-refresh)%interval===1%interval);

  renderer.render(scene,camera);dirty=false;
 };
 const photo=(s,t,hd=false,reference=false)=>{
  if(hd||reference){camera.aspect=16/9;renderer.setSize(hd?2560:960,hd?1440:540,false)}
  render(s,t,true);
  const url=canvas.toDataURL(hd?'image/png':'image/jpeg',.91);
  if(hd||reference){resize();if(hd)render(s,t,true)}
  return url;
 };
 const stats=()=>({width:canvas.width,height:canvas.height,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,deviceGB:navigator.deviceMemory||null,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)});
 return {opt,canvas,render,resize,setView,photo,stats,camera,renderer,scene,sea,boat,needsDraw:()=>dirty};
};
})();
