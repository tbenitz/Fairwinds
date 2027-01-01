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
const vertex=window.breakerGLSL+`
uniform vec4 waves[7];
uniform vec2 focus,anchorUV;
uniform float time,seaState;
uniform vec4 islands[4];
uniform vec4 seeds;
varying vec3 waterPos;
varying vec3 normalV;
varying float shore;
void main(){
 vec2 p=position.xz+focus;
 float d=8000.;
 vec2 outward=vec2(0.,1.);
 for(int i=0;i<4;i++){
  vec2 r=islands[i].zw,delta=(p-islands[i].xy)/r;
  float a=atan(delta.y,delta.x)+2.04+.718*(seeds[i]-1.);
  float rad=.992+.024*sin(3.*a)+.013*sin(8.*a)+.008*sin(17.*a)+.004*sin(33.*a);
  float across=(length(delta)-rad)*min(r.x,r.y);
  if(across<d){d=across;outward=normalize(delta/r+vec2(.0000001));}
 }
 shore=d;
 vec2 off=vec2(0.);float h=0.;vec2 slope=vec2(0.);
 for(int i=0;i<7;i++){
  vec4 wave=waves[i];float k=length(wave.xy);
  float f=dot(p,wave.xy)+wave.w;
  float amp=wave.z*(1.-smoothstep(16.,71.,length(position.xz)*k*.16));
  h+=amp*sin(f);
  slope+=amp*wave.xy*cos(f);
  off+=wave.xy/k*amp*.36*cos(f);
 }
 // Shoaling, local run-up and the smaller wave that travels away from the rock.
 float coast=1.-smoothstep(2.,19.,d);
 if(coast>0.){
  vec4 field=shoreField(p);
  float edge=max(0.,field.r);
  float rock=1.-smoothstep(.0,1.91,edge);
  float power=min(1.86,seaState)*coast;
  float phase=surgePhase(d,p+anchorUV,time),crash=pulse(phase);
  float returnWave=phase-2.92*edge;
  float shoal=.096*cos(phase)+crash*.115-.043;
  h=h*(1.-.46*coast)+power*(shoal+rock*(crash*.29+.067*cos(returnWave)));
  slope-=power*(outward*.18*sin(phase)+field.gb*rock*(.16*crash-.16*sin(returnWave)));
  off+=power*(rock*field.gb*crash*.082+outward*sin(phase)*.076);
 }
 waterPos=vec3(p.x+off.x,h,p.y+off.y);
 normalV=normalize(vec3(-slope.x,1.,-slope.y));
 gl_Position=projectionMatrix*viewMatrix*vec4(waterPos,1.);
}`;
// Use the same distant scattering at the seafloor, surface and horizon.
window.diveGLSL=`
vec3 waterColumn(vec3 sight,vec3 source,float t){
 float elevation=smoothstep(-.54,.43,sight.y);
 vec3 tint=mix(vec3(.015,.234,.312),vec3(.062,.568,.63),elevation);
 float angle=dot(sight,normalize(vec3(source.x,.78,source.z)));
 float through=pow(max(0.,angle),4.);
 vec2 dir=sight.xz/(1.11-sight.y*.66);
 float p=dir.x+.43*dir.y+.33*source.x;
 float rays=sin(p*53.+1.45*sin(p*21.+t*.36)+.83*sin(dir.y*5.1-t*.17));
 float streak=pow(.5+.5*cos(93.*p+1.59*sin(81.*dir.y+1.48*p+.19*t)+.42*t),5.);
 tint+=vec3(.056,.144,.16)*(.28+.72*through)*(.38*rays+.34*streak);
 return tint+vec3(.095,.174,.151)*through;
}
`;
const fragment=window.airGLSL+window.breakerGLSL+window.diveGLSL+`
varying vec3 waterPos;
varying vec3 normalV;
varying float shore;
uniform float seaState,boatSpeed,detail,under,mirrorActive,hazeDensity;
uniform vec2 anchorUV,forward,rippleDrift,reefOffset;
uniform mat4 mirrorMatrix,invBoat;
uniform sampler2D mirrorMap,reefMap,surfMap;
vec2 slope(vec2 p){return texture2D(noiseMap,p).gb-.5;}
float froth(vec2 p){return texture2D(noiseMap,p).a;}
float caustic(vec2 bed,vec2 ripples,float seconds){
 vec2 p=bed*.077;
 vec2 swell=vec2(noise(p*.91+seconds*.02),noise(p.yx*.83-seconds*.027))-.5;
 vec2 veil=p+vec2(.0032,-.0019)*seconds+swell*.053+ripples*.013;
 veil+=vec2(sin(55.*p.y+seconds*.73),sin(34.*p.x-seconds*.45))*.0025;
 vec2 f=texture2D(surfMap,veil).rg;
 vec2 g=texture2D(surfMap,veil.yx*1.29-.005*seconds+.011*swell).rg;
 return f.g*.61+f.r*.123+g.g*.245+.77*f.r*g.r;
}
vec3 shallowLight(vec2 pos,vec3 N,vec3 V,float depth,float range,vec2 chop){
 vec3 ray=refract(-V,N,.7502);
 vec2 below=pos+ray.xz*depth/max(.52,-ray.y);
 vec2 p=below+anchorUV;
 vec2 undulate=vec2(noise(p*.027),noise(p.yx*.056))-.5;
 float banks=noise(p*.009);
 // Sand ridges turn gently across the shelf. Their crests face the sun.
 float theta=26.*(p.x*.26+p.y)+5.41*undulate.x+1.28*undulate.y;
 float grain=texture2D(surfMap,p*.314).a;
 float grit=froth(p*.18);
 float ridges=(sin(theta)+.33*sin(2.*theta-.83))*(1.-smoothstep(14.,53.,range));
 float flecks=.12*(grain-.5)+.095*(grit-.5)+.067*undulate.y;
 vec3 sand=vec3(.921,.887,.743)+ridges*.038+flecks;
 sand*=.935+.154*banks;
 vec4 reef=texture2D(reefMap,(below+reefOffset)/32.);
 // Distinct channels across the sand interrupt the repeating reef colonies.
 float cover=smoothstep(.18,.41,banks+.14*undulate.y);
 float coral=reef.a*cover;
 vec3 stone=reef.rgb*vec3(1.02,.98,.918);
 vec2 shadeUV=(below+reefOffset+sun.xz*.43+vec2(.078,.053))/32.;
 float penumbra=texture2D(reefMap,shadeUV,1.62).a*cover;
 sand*=1.-.392*penumbra;
 vec3 bed=mix(sand,stone,coral);
 float caustics=caustic(p,undulate+chop,time);
 float strength=(1.-rain*.97)*(1.-fog*.62)*smoothstep(.015,.52,sun.y)*(.22+.78*smoothstep(.04,.76,seaState));
 float attenuation=exp(-depth*.105)*(1.-smoothstep(21.,74.,range));
 bed*=.758+.059*day+.113*undulate.x;
 bed+=vec3(.73,.94,.83)*caustics*strength*attenuation*(.535-.247*coral);
 // Absorb red first, then mix in suspended turquoise light.
 float path=max(.012,depth-.37*coral)/max(.63,-ray.y);
 vec3 transmit=exp(-vec3(.485,.247,.182)*path);
 vec3 body=mix(vec3(.009,.622,.563),vec3(.0,.335,.468),smoothstep(.92,6.1,depth+.91*undulate.x));
 vec3 result=mix(body,bed*vec3(.94,1.015,1.02),transmit);
 result*=1.-.183*coral-.085*penumbra;
 return result;
}
void main(){
 vec3 pos=waterPos;
 vec3 local=(invBoat*vec4(pos,1.)).xyz;
 if(abs(local.x)<min(1.27,.92+.22*(local.z+2.65)) && local.z>-2.65 && local.z<1.51)discard;
 vec3 V=cameraPosition-pos;
 float range=length(V);V/=range;
 vec2 p=pos.xz+anchorUV;
 vec2 move=rippleDrift;
 float gust=mix(.65,1.23,noise((p-move*.81)*.011));
 // Short directional wind waves and finer crossing ripples. Anisotropic
 // coordinates retain their shape over oblique viewing angles.
 vec2 w=slope((p-move*1.27)*.024);
 vec2 wave=w+.68*slope((p.yx-move.yx*.74)*.057+w*.0013).yx;
 vec2 fine=slope((p-move*.36)*.134)+.55*slope(p.yx*.337+move*.055);
 const mat2 skew=mat2(.588,-.809,.809,.588);
 vec2 rip=(skew*(p-move*.67)) * vec2(.049,.132);
 vec2 lobe=slope(rip+wave*.008);
 wave+=fine*(.56+rain*.94)+vec2(.588*lobe.x-.809*lobe.y,.809*lobe.x+.588*lobe.y)*.71;
 wave*=.614*gust*clamp(.294+seaState*.69,.31,1.08);
 // Small cross-wind ripples remain even in the lee of a quay.
 wave+=.082*slope((p-move*.375)*vec2(.063,.17)+.008*w);
 vec4 shoreRock=vec4(4.75,0.,0.,0.);
 if(shore<14.)shoreRock=shoreField(pos.xz);
 float edge=max(0.,shoreRock.r);
 float contact=1.-smoothstep(.01,2.4,edge);
 float phase=surgePhase(shore,p,time);
 float crest=pulse(phase);
 vec2 rad=shoreRock.gb;
 wave+=rad*contact*.142*sin(phase-4.75*edge+wave.x*5.)*min(1.7,seaState);
 vec3 N=normalize(normalV+vec3(wave.x,0.,wave.y));
 vec3 R=reflect(-V,N);
 vec3 col;
 if(under>.5){
  vec3 view=-V;
  vec3 medium=waterColumn(view,sun,time);
  float cosine=sat(dot(N,view));
  float windowLight=smoothstep(.619,.71,cosine);
  float angle=sat(dot(view,normalize(vec3(sun.x*.75,.84,sun.z*.75))));
  vec3 underSurface=vec3(.022,.232,.285)+(.10+.32*windowLight)*vec3(.27,.82,.92)
     +vec3(.071,.165,.189)*(.36+wave.x+wave.y+cosine)
     +vec3(.61,.74,.68)*pow(angle,35.);
  col=mix(underSurface,medium,smoothstep(3.,16.,range))*(.09+day*(.97-rain*.56));
 }else{
  float layer=max(.035,min(min(.065*shore,5.+.01*shore),min(25.+.002*shore,70.)));
  float depth=max(.056,layer*(.67+.74*noise(p*.006))+pos.y);
  float nv=clamp(dot(N,V),.012,1.);
  vec3 water=mix(vec3(.001,.351,.492),vec3(.006,.109,.206),smoothstep(7.,45.,depth));
  if(depth<13.&&range<280.){
   vec3 bed=shallowLight(pos.xz,N,V,depth,range,wave);
   float visible=(1.-smoothstep(5.,13.,depth))*(1.-smoothstep(60.,270.,range));
   water=mix(water,bed,visible);
  }
  float shadow=cloudShade(pos.xz);
  float brightness=.071+day*.951+moonLight*.196+night*.018;
  water*=brightness*shadow*(1.-rain*.49);
  water+=vec3(.061,.033,.029)*dusk;
  float boatZ=-dot(pos.xz,forward),boatX=dot(pos.xz,vec2(-forward.y,forward.x));
  float hull=length(vec2(boatX/2.16,boatZ/5.78));
  float sunZ=-dot(sun.xz,forward),sunX=dot(sun.xz,vec2(-forward.y,forward.x));
  float castDist=length((vec2(boatX,boatZ)+vec2(sunX,sunZ)*min(5.,depth*.72))/vec2(2.15,5.75));
  water*=mix(.33,1.,smoothstep(.84,1.33,hull));
  water*=1.-.38*day*(1.-smoothstep(.79,1.24,castDist));
  water*=mix(.46,1.,smoothstep(.0,.91,edge));
  vec3 rd=normalize(vec3(R.x,max(.006,R.y),R.z));
  vec3 reflection=reflectClouds(rd,skyColor(rd));
  float fr=.021+.928*pow(1.-nv,4.88);
  vec4 proj=mirrorMatrix*vec4(pos.x,0.,pos.z,1.);
  vec2 uv=proj.xy/proj.w*.5+.5;
  // Project perturbed rays in the actual reflected camera basis.
  // The projection also rotates with the helm, eliminating a screen-locked smear.
  vec3 level=vec3(-V.x,V.y,-V.z);
  vec4 shift=mirrorMatrix*vec4(R-level,0.);
  vec2 distortion=(shift.xy-shift.w*(2.*uv-1.))*.5*range/max(.45,proj.w);
  uv+=clamp(distortion,vec2(-.39),vec2(.39))*mix(.102,.045,smoothstep(14.,105.,range));
  if(mirrorActive>.5&&proj.w>0.&&all(greaterThan(uv,vec2(.0)))&&all(lessThan(uv,vec2(1.)))){
   vec2 edgeFade=smoothstep(vec2(.001),vec2(.044),min(uv,1.-uv));
   vec4 refl=texture2D(mirrorMap,uv);
   if(refl.a>.018){
    vec2 blur=vec2(.36,1.17)/vec2(textureSize(mirrorMap,0));
    refl=.54*refl+.23*(texture2D(mirrorMap,uv-blur)+texture2D(mirrorMap,uv+blur));
   }
   refl.a*=edgeFade.x*edgeFade.y;
   vec3 env=sqrt(max(vec3(0.),refl.rgb/(refl.rgb+.71)));
   reflection=mix(reflection,env,refl.a);
   fr=max(fr,refl.a*.254);
   water*=1.-refl.a*.225;
  }
  col=mix(water,reflection,fr);
  float facet=smoothstep(.073,.28,-dot(N.xz,normalize(V.xz+vec2(.001))));
  col+=vec3(.17,.225,.26)*facet*day*(.27+.73*pow(sat(dot(R,sun)),4.))*(1.-rain);
  col*=1.-.229*smoothstep(.025,.166,dot(N.xz,V.xz));
  float sdot=sat(dot(R,sun)),mdot=sat(dot(R,moon));
  vec3 glint=mix(vec3(1.,.47,.17),vec3(1.,.953,.847),smoothstep(.0,.44,sun.y));
  float sunG=pow(sdot,3120.)*4.5+pow(sdot,215.)*.56+pow(sdot,26.)*.176;
  col+=glint*sunG*(1.-rain)*smoothstep(-.06,.10,sun.y)*shadow;
  col+=vec3(.746,.866,1.)*moonLight*(pow(mdot,610.)*3.7+pow(mdot,28.)*.61);
  // Moving water folds over the ledge. The delayed pulse leaves a lace
  // texture in the outwash, with a longer residence time between rocks.
  float intensity=clamp(seaState,.0,1.68);
  float contactFoam=0.,baseWash=0.;
  float agitation=smoothstep(.05,.91,seaState);
  if(shore<16.){
   float coastBand=1.-smoothstep(2.1,12.,shore);
   float incoming=.5+.5*cos(phase);
   float impact=phase-.62*shore;
   float ebb=pulse(impact-1.3-edge*.62);
   float surge=pulse(impact-.35);
   float eddy=clamp(.54*contact+.49*shoreRock.a,.0,1.);
   vec2 flow=rad*min(1.,contact)*(.14*incoming-.49*ebb);
   vec2 transport=p-flow-.063*move+.083*wave;
   float patches=noise(transport*.17+time*.011);
   float fleck=froth(transport*.245-time*.033);
   vec2 fold=vec2(fleck,patches)-.5;
   vec2 lattice=(transport+fold*.127)*.235;
   vec4 filaments=texture2D(surfMap,lattice);
   vec4 bubbles=texture2D(surfMap,lattice.yx*2.63+time*.009+fold*.028);
   float net=filaments.r*.52+bubbles.r*.23+filaments.g*.21;
   float speckle=(bubbles.a-.5)*.39+(fleck-.5)*.82+(patches-.5)*.88;
   float breaker=(1.-smoothstep(.0,2.1,edge))*(.25+.68*surge);
   float recoil=ebb*(1.-smoothstep(.4,2.94,edge))*smoothstep(-.32,.67,edge);
   float lip=smoothstep(.24,.97,crest)*coastBand*(.31+.67*contact);
   float runUp=(1.-smoothstep(-1.,2.63,shore))*(.18+.29*incoming);
   float source=agitation*(breaker+recoil*.66+lip+runUp+.13*eddy);
   float lace=smoothstep(.41,.91,min(.79,source)+speckle+net*.48-.055);
   float strand=net*smoothstep(.05,.36,source+speckle*.12);
   float cells=smoothstep(.026,.4,source);
   contactFoam=sat(cells*(lace*.83+.53*strand+.064*bubbles.a))*(.73+.17*filaments.a+.10*filaments.b);
   baseWash=min(1.,source)*(.27+.57*patches);
   col=mix(col,vec3(.40,.785,.757)*brightness,baseWash*.53);
  }
  float z=max(0.,boatZ+4.6),b=abs(boatX);
  float line=abs(b-1.58*min(1.,z*.31)-z*.157);
  float wake=(1.-smoothstep(.12,.38+.064*z,line))*(1.-smoothstep(6.,44.,z));
  wake+=.69*(1.-smoothstep(.23,1.3+z*.136,b))*smoothstep(7.9,10.,z)*(1.-smoothstep(10.,59.,z));
  wake+=.67*(1.-smoothstep(.0,.23,abs(hull-.87)));
  float churn=sat(wake)*.724*smoothstep(0.,2.4,boatSpeed)*smoothstep(0.,1.36,z);
  float steep=smoothstep(.33,.72,length(normalV.xz))*smoothstep(1.,2.75,seaState);
  float wash=0.;
  if(churn+steep>.01){
   vec2 tide=p*.162+wave*.068-.02*move;
   float flake=froth(tide)*.61+froth(tide*3.4)*.39;
   float threads=texture2D(surfMap,tide+.003*time).r;
   float density=churn+steep;
   wash=sat(density*(.083+.48*threads+smoothstep(.45,.92,flake+.46*density-.12)));
  }
  vec3 white=vec3(.946,.988,1.)*(.12+day*.932+moonLight*.215)*(1.-rain*.26);
  col=mix(col,white+night*churn*vec3(.02,.36,.41),max(contactFoam,wash));
  col+=vec3(.04,.102,.089)*churn*brightness;
  col=mix(col,haze,1.-exp(-range*(hazeDensity+.00022)));
  col+=flash*.62;
 }
 gl_FragColor=vec4(displayToLinear(col),1.);
 #include <colorspace_fragment>
}`;
window.createSea=(scene,uniforms)=>{
 const waves=Array.from({length:7},()=>new T.Vector4()),islands=Array.from({length:4},()=>new T.Vector4());
 const surf=makeSurf(scene,uniforms);
 const mirror=new T.WebGLRenderTarget(640,360,{depthBuffer:true});
 Object.assign(uniforms,{
  reefMap:{value:makeReefMap()},reefOffset:{value:new T.Vector2()},waves:{value:waves},islands:{value:islands},seeds:{value:new T.Vector4()},mirrorMap:{value:mirror.texture},
  mirrorMatrix:{value:new T.Matrix4()},invBoat:{value:new T.Matrix4()},
  seaState:{value:1},boatSpeed:{value:0},forward:{value:new T.Vector2()},rippleDrift:{value:new T.Vector2()},
  anchorUV:{value:new T.Vector2()},under:{value:0},mirrorActive:{value:0},hazeDensity:{value:0}
 });
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,toneMapped:false,vertexShader:vertex,fragmentShader:fragment});
 // Dense displacement only near the wash. A smaller exponential grid
 // maintains short waves under the boat when the horizon is clear.
 const grids=[grid(120),grid(160),grid(208),grid(244)];
 const surface=new T.Mesh(grids[1],material);surface.frustumCulled=false;scene.add(surface);
 const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
 const reflected=new T.PerspectiveCamera(),target=new T.Vector3(),up=new T.Vector3();
 let last=-99,oldX,oldZ,oldT,prior;
 const h=(x,z)=>waves.reduce((y,v)=>y+v.z*Math.sin(x*v.x+z*v.y+v.w),0);
 const travel=new T.Vector2(),motion=new T.Vector3();
 function update(s,t,boat,under){
  const a=s.heading,w=s.weather,wind=w.windDir;
  const dir=uniforms.forward.value.set(Math.sin(a),-Math.cos(a));
  const ripple=uniforms.rippleDrift.value;
  const discontinuity=s!==prior||t<oldT||!Number.isFinite(oldT);
  const elapsed=discontinuity?t:t-oldT;
  if(discontinuity){ripple.set(0,0);travel.set(s.x%10000,s.z%10000)}
  // Chart speed can be 10,000x. Keep local swell crossings continuous
  // on the animation clock, leaving the depth and route in real positions.
  const dx=discontinuity?0:s.x-oldX,dz=discontinuity?0:s.z-oldZ;
  const cap=Math.max(.018,elapsed*Math.max(3.64,(s.sog||0)*.614));
  const factor=Math.min(1,cap/Math.max(.0001,Math.hypot(dx,dz)));
  const moveX=dx*factor,moveZ=dz*factor;
  travel.x+=moveX;travel.y+=moveZ;
  ripple.x-=elapsed*Math.sin(wind);ripple.y+=elapsed*Math.cos(wind);
  const sea=uniforms.seaState.value=Math.min(3.8,.13+w.windSpeed*.067);
  uniforms.boatSpeed.value=s.speed;
  uniforms.under.value=under?1:0;
  const close=FW.islands.map(i=>({...i,d:Math.hypot(i.x-s.x,i.z-s.z)-Math.max(i.rx,i.rz)})).sort((a,b)=>a.d-b.d);
  islands.forEach((p,i)=>{
   const m=close[i];if(!m){p.set(5e4,5e4,1,1);return}
   p.set(m.x-s.x,m.z-s.z,m.rx,m.rz);uniforms.seeds.value.setComponent(i,m.seed);
  });
  uniforms.anchorUV.value.copy(travel);
  const shore=FW.shore(s.x,s.z);
  const quality=uniforms.detail.value;
  surface.geometry=grids[under?0:Math.min(3,quality+(shore<135?1:0))];
  uniforms.reefOffset.value.set(s.x%32,s.z%32);
  const sheltered=.61+.39*Math.min(1,FW.shore(s.x,s.z)/1100);
  const L=[38,21,11.7,6.2,3.9,2.08,1.3],A=[.242,.156,.084,.048,.033,.017,.009],D=[.14,-.57,.47,-.8,.08,.89,-.31];
  for(let i=0;i<7;i++){
   const k=Math.PI*2/L[i],x=-Math.sin(wind+D[i])*k,z=Math.cos(wind+D[i])*k;
   const phase=discontinuity?s.x*x+s.z*z-t*Math.sqrt(9.81*k)+i*13.4:
     waves[i].w+moveX*x+moveZ*z-elapsed*Math.sqrt(9.81*k);
   waves[i].set(x,z,A[i]*sea*sheltered,phase%(2*Math.PI));
  }
  oldX=s.x;oldZ=s.z;oldT=t;prior=s;
  const fx=dir.x,fz=dir.y;
  // Sample the displacement along the waterplane. Wavelets shorter than
  // the beam have little leverage. Smooth the three axes independently.
  const waterplane=(x,z)=>.5*h(x,z)+.25*(h(x+fz*1.16,z-fx*1.16)+h(x-fz*1.16,z+fx*1.16));
  const bow=waterplane(fx*3.72,fz*3.72),stern=waterplane(-fx*3.72,-fz*3.72);
  const heave=.48*waterplane(0,0)+.265*bow+.255*stern;
  const pitch=Math.atan((bow-stern)/7.44);
  const beam=(x,z)=>.41*h(x,z)+.295*(h(x+fx*2.17,z+fz*2.17)+h(x-fx*2.17,z-fz*2.17));
  const roll=Math.atan((beam(-fz*1.55,fx*1.55)-beam(fz*1.55,-fx*1.55))/3.10);
  const response=k=>discontinuity?1:1-Math.exp(-elapsed*k);
  motion.x+=(pitch-motion.x)*response(6.56);
  motion.y+=(heave-motion.y)*response(9.35);
  motion.z+=(roll-s.heel-motion.z)*response(4.28);
  boat.position.y=motion.y;
  boat.rotation.set(motion.x,-s.heading,motion.z,'YXZ');
  boat.updateMatrixWorld(true);uniforms.invBoat.value.copy(boat.matrixWorld).invert();
 }
 function reflect(renderer,camera,sky,quality,frame,force){
  if(quality===0||camera.position.y<.09){uniforms.mirrorActive.value=0;return}
  if(!force&&frame-last<(quality===1?3:quality===2?2:1))return;
  last=frame;const width=[0,704,1000,1408][quality];mirror.setSize(width,Math.round(width/camera.aspect));
  reflected.position.copy(camera.position);reflected.position.y*=-1;
  camera.getWorldDirection(target);target.y*=-1;target.add(reflected.position);
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
  reflected.up.copy(up);reflected.lookAt(target);reflected.projectionMatrix.copy(camera.projectionMatrix);
  // Pad the planar reflection. Perturbed normals can now sample beyond
  // the visible viewport without erasing the reflected coast at the edges.
  reflected.projectionMatrix.elements[0]*=.872;
  reflected.projectionMatrix.elements[5]*=.872;
  reflected.updateMatrixWorld(true);
  // Clip the reflection pass on the waterline. Without this oblique near
  // plane a low camera on a beach sees the submerged underside of the island.
  plane.setComponents(0,1,0,-.016).applyMatrix4(reflected.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const proj=reflected.projectionMatrix.elements;
  q.set((Math.sign(clip.x)+proj[8])/proj[0],(Math.sign(clip.y)+proj[9])/proj[5],-1,(1+proj[10])/proj[14]);
  const dot=clip.dot(q);
  if(dot<.0001){uniforms.mirrorActive.value=0;return}
  clip.multiplyScalar(2/dot);
  proj[2]=clip.x;proj[6]=clip.y;proj[10]=clip.z+1;proj[14]=clip.w;
  reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert();
  uniforms.mirrorMatrix.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
  let clear=renderer.getClearAlpha();renderer.setClearAlpha(0);surface.visible=sky.visible=false;
  renderer.setRenderTarget(mirror);renderer.render(scene,reflected);renderer.setRenderTarget(null);
  surface.visible=sky.visible=true;renderer.setClearAlpha(clear);
  uniforms.mirrorActive.value=1;
 }
 return {surface,reflect,update,h,surf};
};
})();
