(() => {
const T=THREE;
function grid(n){
 const verts=[],idx=[];
 // Exponential spacing keeps the triangle budget focused on the hull.
 const f=i=>Math.sign(i)*6*(Math.exp(Math.abs(i)*7.1)-1);
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  verts.push(f(2*x/n-1),0,f(2*y/n-1));
  if(x&&y){let i=y*(n+1)+x;idx.push(i-n-2,i-1,i,i-n-2,i,i-n-1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);return g;
}
const vertex=`
uniform vec4 waves[7];
uniform float time;
uniform vec4 islands[4];
uniform vec4 seeds;
varying vec3 waterPos;
varying vec3 normalV;
varying float shore;
void main(){
 vec2 p=position.xz;
 float d=8000.;
 for(int i=0;i<4;i++){
  vec2 r=islands[i].zw,delta=(p-islands[i].xy)/r;
  float a=atan(delta.y,delta.x)+2.04+.718*(seeds[i]-1.);
  float rad=.992+.024*sin(3.*a)+.013*sin(8.*a)+.008*sin(17.*a)+.004*sin(33.*a);
  d=min(d,(length(delta)-rad)*min(r.x,r.y));
 }
 shore=d;
 vec2 off=vec2(0.);float h=0.;vec2 slope=vec2(0.);
 for(int i=0;i<7;i++){
  vec4 wave=waves[i];float k=length(wave.xy);
  float f=dot(p,wave.xy)+wave.w;
  float amp=wave.z*(1.-smoothstep(16.,71.,length(p)*k*.16));
  h+=amp*sin(f);
  slope+=amp*wave.xy*cos(f);
  off+=wave.xy/k*amp*.34*cos(f);
 }
 float coast=smoothstep(-2.,17.,d);
 float breaker=sin(d*1.37+time*2.6)*.07;
 waterPos=vec3(p.x+off.x,h*mix(.58,1.,coast)+breaker*(1.-coast),p.y+off.y);
 normalV=normalize(vec3(-slope.x,1.,-slope.y));
 gl_Position=projectionMatrix*viewMatrix*vec4(waterPos,1.);
}`;
const fragment=window.airGLSL+`
varying vec3 waterPos;
varying vec3 normalV;
varying float shore;
uniform float seaState,boatSpeed,foamSpeed,detail,under,mirrorActive,hazeDensity;
uniform vec2 anchorUV,forward,wind;
uniform mat4 mirrorMatrix,invBoat;
uniform vec3 rocks[16];
uniform int rockCount;
uniform sampler2D mirrorMap;
vec2 slope(vec2 p){return texture2D(noiseMap,p).gb-.5;}
float froth(vec2 p){return texture2D(noiseMap,p).a;}
float caustic(vec2 uv){
 vec2 driftA=slope(uv*.039+time*.006);
 vec2 driftB=slope(uv*.058-time*.004);
 vec2 f=uv*.128+driftA*.035+driftB*.032;
 float a=abs(froth(f+time*.008)-.49);
 float b=abs(froth(f.yx*.94-time*.006)-.51);
 return pow(max(0.,1.-min(a,b)*6.8),3.);
}
void main(){
 vec3 pos=waterPos;
 vec3 local=(invBoat*vec4(pos,1.)).xyz;
 if(abs(local.x)<min(1.27,.92+.22*(local.z+2.65)) && local.z>-2.65 && local.z<1.51)discard;
 vec3 V=cameraPosition-pos;
 float range=length(V);V/=range;
 vec2 p=pos.xz+anchorUV;
 vec2 move=wind*time;
 vec2 w=slope((p-move*1.27)*.024);
 vec2 wave=w+.61*slope((p.yx-move.yx*.74)*.057+w*.0013).yx;
 vec2 fine=slope((p-move*.36)*.134)+.55*slope(p.yx*.337+move*.055);
 wave+=fine*(.53+rain*.94);
 wave*=.394*clamp(.22+seaState*.65,.23,1.16);
 vec3 N=normalize(normalV+vec3(wave.x,0.,wave.y));
 vec3 R=reflect(-V,N);
 vec3 col;
 if(under>.5){
  float rays=pow(sat(dot(normalize(V+N*.29),-sun)),19.);
  col=mix(vec3(.026,.32,.39),vec3(.51,.85,.85),sat(-V.y*.83+wave.x*1.7+rays));
  col*=.11+day;
  col=mix(col,vec3(.075,.442,.477)*(.12+day),smoothstep(9.,31.,range));
 }else{
  float depth=max(.01,min(min(.065*shore,5.+.01*shore),min(25.+.002*shore,70.)));
  float nv=clamp(dot(N,V),.012,1.);
  vec2 bottom=p-(V.xz*.63+N.xz*.5)*depth;
  float bank=noise(bottom*.0085);
  float floorDepth=depth*(.83+.39*bank)+pos.y;
  vec3 deep=vec3(.012,.144,.247);
  vec3 blue=mix(vec3(.0,.366,.505),deep,smoothstep(7.,40.,depth));
  vec3 water=mix(vec3(.006,.656,.619),blue,smoothstep(.5,11.,floorDepth));
  // Beer attenuation, interrupted hard bottom and sun caustics.
  float path=max(.05,floorDepth)/sqrt(.435+.565*nv*nv);
  vec3 trans=exp(-vec3(.42,.266,.29)*path);
  if(path<21.){
   float reef=noise(bottom*.029)*.53+froth(bottom*.038)*.24+.16*froth(bottom*.13)+.07*froth(bottom*.59);
   float rocks=smoothstep(.482,.644,reef);
   float sand=sin(bottom.y*21.+bottom.x*5.+9.*noise(bottom*.034))*.038;
   float ripple=caustic(bottom)*.47*day;
   float pores=froth(bottom*.64);
   vec3 bed=mix(vec3(.89,.92,.79)+sand+pores*.068,vec3(.105,.26,.21)+pores*.17,rocks);
   water=mix(water,bed+ripple,trans);
  }
  float shadow=1.-.32*smoothstep(.56,.87,noise(p*.00046+drift))*cloud;
  float brightness=.058+day*.982+moonLight*.135;
  water*=brightness*shadow*(1.-rain*.55);
  water+=vec3(.061,.033,.029)*dusk;
  float boatZ=-dot(pos.xz,forward),boatX=dot(pos.xz,vec2(-forward.y,forward.x));
  float hull=length(vec2(boatX/2.16,boatZ/5.78));
  water*=mix(.4,1.,smoothstep(.81,1.46,hull));
  float dS=length((pos.xz+sun.xz*2.1)/vec2(4.7,4.7));
  water*=1.-day*.21*(1.-smoothstep(.17,1.6,dS));
  vec3 reflection=skyColor(vec3(R.x,max(.005,R.y),R.z));
  float cloudRef=smoothstep(.52,.78,noise(R.xz*.096/(.17+abs(R.y))+drift));
  reflection=mix(reflection,vec3(.98,.985,1.)*day+vec3(.9,.5,.32)*dusk+.08*night,.48*cloudRef*cloud);
  float fr=.033+.959*pow(1.-nv,4.12);
  vec4 proj=mirrorMatrix*vec4(pos.x,0.,pos.z,1.);
  vec2 uv=proj.xy/proj.w*.5+.5;
  uv+=vec2(N.x*.47+N.z*.33,N.y-1.+N.z*.55+N.x*.54)*vec2(.12,.21)*clamp(33./range,.16,1.);
  if(mirrorActive>.5&&proj.w>0.&&all(greaterThan(uv,vec2(.0)))&&all(lessThan(uv,vec2(1.)))){
   vec4 refl=texture2D(mirrorMap,uv);
   vec3 env=sqrt(max(vec3(0.),refl.rgb/(refl.rgb+.71)));
   reflection=mix(reflection,env,refl.a);
   fr=max(fr,refl.a*.32);
   water*=1.-refl.a*.26;
  }
  col=mix(water,reflection,fr);
  // Unresolved sunlit facets and broken specular ribbons on the short chop.
  float facet=smoothstep(.087,.29,-dot(N.xz,normalize(V.xz+vec2(.001))));
  col+=vec3(.19,.23,.23)*facet*day*(.27+.73*pow(sat(dot(R,sun)),4.))*(1.-rain);
  col*=1.-.116*smoothstep(.038,.19,dot(N.xz,V.xz));
  // Glints are integrated over the projected normal footprint.
  float sdot=sat(dot(R,sun)),mdot=sat(dot(R,moon));
  vec3 glint=mix(vec3(1.,.47,.17),vec3(1.,.953,.847),smoothstep(.0,.44,sun.y));
  float sunG=pow(sdot,1650.)*3.4+pow(sdot,170.)*.49+pow(sdot,26.)*.18;
  col+=glint*sunG*(1.-rain)*smoothstep(-.06,.10,sun.y);
  col+=vec3(.66,.81,1.)*moonLight*(pow(mdot,610.)*3.7+pow(mdot,28.)*.61);
  // Whitecaps, shore wash and a broken turbulent V behind the moving hull.
  float froth1=froth(p*.20+wave*.039-move*.033);
  float flecks=froth(p*.64+wave*.09-move*.066);
  float eddy=.45*froth1+.27*flecks+.28*noise(p*.043+time*.009);
  float pocket=sin(shore*1.36+time*2.6+noise(p*.06)*3.);
  float foam=(1.-smoothstep(-1.,5.7,shore))*(.67+.33*pocket);
  if(shore<10.&&rockCount>0){
   float edge=20.;
   for(int i=0;i<16;i++){
    if(i>=rockCount)break;
    edge=min(edge,length(pos.xz-rocks[i].xy)-rocks[i].z);
   }
   float wash=.5+.5*sin(time*2.7+shore*1.28+froth1*2.4);
   float ring=1.-smoothstep(.04,1.42,abs(edge+.21-.52*wash+wave.y));
   foam=max(foam,ring*(.55+.81*wash));
   col*=.73+.27*smoothstep(-.12,1.41,edge);
  }
  foam+=smoothstep(.61,.985,length(normalV.xz)*1.75)*smoothstep(1.,2.9,seaState);
  float z=max(0.,boatZ+4.6),b=abs(boatX);
  float line=abs(b-1.58*min(1.,z*.31)-z*.155);
  float wake=(1.-smoothstep(.12,.38+.064*z,line))*(1.-smoothstep(6.,44.,z));
  wake+=.71*(1.-smoothstep(.23,1.3+z*.136,b))*smoothstep(7.9,10.,z)*(1.-smoothstep(10.,59.,z));
  wake+=.67*(1.-smoothstep(.0,.23,abs(hull-.87)));
  float churn=sat(wake)*.86*smoothstep(0.,2.4,boatSpeed)*smoothstep(0.,1.36,z);
  float bubble=smoothstep(.61,.91,eddy+.34*max(foam,churn));
  float coverage=sat(max(foam,churn)*(bubble*1.27+.057+.16*flecks));
  col=mix(col,vec3(.84,.969,.994)*brightness+night*churn*vec3(.02,.41,.51),coverage);
  col+=vec3(.05,.29,.27)*churn*brightness;
  col=mix(col,haze,1.-exp(-range*(hazeDensity+.00022)));
  col+=flash*.62;
 }
 gl_FragColor=vec4(displayToLinear(col),1.);
 #include <colorspace_fragment>
}`;
window.createSea=(scene,uniforms)=>{
 const waves=Array.from({length:7},()=>new T.Vector4()),islands=Array.from({length:4},()=>new T.Vector4());
 const rocks=Array.from({length:16},()=>new T.Vector3());
 const mirror=new T.WebGLRenderTarget(640,360,{depthBuffer:true});
 Object.assign(uniforms,{
  rockCount:{value:0},rocks:{value:rocks},waves:{value:waves},islands:{value:islands},seeds:{value:new T.Vector4()},mirrorMap:{value:mirror.texture},
  mirrorMatrix:{value:new T.Matrix4()},invBoat:{value:new T.Matrix4()},
  seaState:{value:1},boatSpeed:{value:0},forward:{value:new T.Vector2()},wind:{value:new T.Vector2()},
  anchorUV:{value:new T.Vector2()},under:{value:0},mirrorActive:{value:0},hazeDensity:{value:0}
 });
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,toneMapped:false,vertexShader:vertex,fragmentShader:fragment});
 const surface=new T.Mesh(grid(232),material);surface.frustumCulled=false;scene.add(surface);
 const reflected=new T.PerspectiveCamera(),target=new T.Vector3(),up=new T.Vector3();
 let last=-99,oldX,oldZ,oldT,prior;
 const h=(x,z)=>waves.reduce((y,v)=>y+v.z*Math.sin(x*v.x+z*v.y+v.w),0);
 function update(s,t,boat,under){
  const a=s.heading,w=s.weather,wind=w.windDir;
  const dir=uniforms.forward.value.set(Math.sin(a),-Math.cos(a));
  uniforms.wind.value.set(-Math.sin(wind),Math.cos(wind));
  const sea=uniforms.seaState.value=Math.min(3.8,.13+w.windSpeed*.067);
  uniforms.boatSpeed.value=s.speed;
  uniforms.under.value=under?1:0;
  const close=FW.islands.map(i=>({...i,d:Math.hypot(i.x-s.x,i.z-s.z)-Math.max(i.rx,i.rz)})).sort((a,b)=>a.d-b.d);
  islands.forEach((p,i)=>{
   const m=close[i];if(!m){p.set(5e4,5e4,1,1);return}
   p.set(m.x-s.x,m.z-s.z,m.rx,m.rz);uniforms.seeds.value.setComponent(i,m.seed);
  });
  uniforms.anchorUV.value.set(s.x%10000,s.z%10000);
  const sheltered=.48+.52*Math.min(1,FW.shore(s.x,s.z)/1100);
  const L=[38,21,11.7,6.2,3.9,2.08,1.3],A=[.242,.156,.084,.048,.033,.017,.009],D=[.14,-.57,.47,-.8,.08,.89,-.31];
  for(let i=0;i<7;i++){
   const k=Math.PI*2/L[i],x=-Math.sin(wind+D[i])*k,z=Math.cos(wind+D[i])*k;
   const reset=!(Math.abs(t-oldT)<1&&Math.hypot(s.x-oldX,s.z-oldZ)<40)||s!==prior;
   const phase=reset?s.x*x+s.z*z-t*Math.sqrt(9.81*k)+i*13.4:
     waves[i].w+(s.x-oldX)*x+(s.z-oldZ)*z-(t-oldT)*Math.sqrt(9.81*k);
   waves[i].set(x,z,A[i]*sea*sheltered,phase%(2*Math.PI));
  }
  oldX=s.x;oldZ=s.z;oldT=t;prior=s;
  const fx=dir.x,fz=dir.y;
  boat.position.y=.46*h(0,0)+.27*(h(fx*3,fz*3)+h(-fx*3,-fz*3));
  let pitch=Math.atan((h(fx*4,fz*4)-h(-fx*4,-fz*4))/8);
  let roll=Math.atan((h(-fz*1.6,fx*1.6)-h(fz*1.6,-fx*1.6))/3.2);
  boat.rotation.set(pitch,-s.heading,roll-s.heel,'YXZ');
  boat.updateMatrixWorld(true);uniforms.invBoat.value.copy(boat.matrixWorld).invert();
 }
 function reflect(renderer,camera,sky,quality,frame,force){
  if(quality===0||camera.position.y<.09){uniforms.mirrorActive.value=0;return}
  if(!force&&frame-last<(quality===1?3:quality===2?2:1))return;
  last=frame;const width=[0,576,900,1280][quality];mirror.setSize(width,Math.round(width/camera.aspect));
  reflected.position.copy(camera.position);reflected.position.y*=-1;
  camera.getWorldDirection(target);target.y*=-1;target.add(reflected.position);
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
  reflected.up.copy(up);reflected.lookAt(target);reflected.projectionMatrix.copy(camera.projectionMatrix);
  reflected.updateMatrixWorld(true);uniforms.mirrorMatrix.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
  let clear=renderer.getClearAlpha();renderer.setClearAlpha(0);surface.visible=sky.visible=false;
  renderer.setRenderTarget(mirror);renderer.render(scene,reflected);renderer.setRenderTarget(null);
  surface.visible=sky.visible=true;renderer.setClearAlpha(clear);
  uniforms.mirrorActive.value=1;
 }
 function shoreRocks(list){
  uniforms.rockCount.value=list.length;
  list.forEach((r,i)=>rocks[i].set(r.x,r.z,r.r));
 }
 return {surface,reflect,update,h,shoreRocks};
};
})();
