// Shared atmosphere and a periodic multiscale texture. The two slope channels
// are central differences of a band-limited height field, not white noise.
(() => {
const T=THREE;
window.makeNoise=()=>{
 const n=512,size=n*n,tex=new Uint8Array(4*size), cloud=new Float32Array(size), ripple=new Float32Array(size),chop=new Float32Array(size);
 let seed=47047;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
 for(let oct=0;oct<7;oct++){
  const w=8<<oct,h=w, f=w/n,grid=Float32Array.from({length:w*h},rnd);
  for(let j=0;j<n;j++){
   const y=j*f,b=y|0,d=b*w,e=((b+1)%h)*w; let v=y-b;v=v*v*(3-2*v);
   for(let i=0;i<n;i++){
    const k=j*n+i,x=i*f,a=x|0,c=(a+1)%w;let u=x-a;u=u*u*(3-2*u);
    const g=(grid[d+a]*(1-u)+grid[d+c]*u)*(1-v)+(grid[e+a]*(1-u)+grid[e+c]*u)*v;
    cloud[k]+=g*.68**oct;
    if(oct>0)ripple[k]+=g*.61**(oct-1);
    if(oct>=2&&oct<6)chop[k]+=g*.56**(oct-2);
   }
  }
 }
 const byte=f=>Math.max(0,Math.min(255,128+f*255));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x;
  tex[4*i]=byte(cloud[i]*.59);
  tex[4*i+1]=byte((chop[y*n+(x+1)%n]-chop[y*n+(x+n-1)%n])*.88);
  tex[4*i+2]=byte((chop[(y+1)%n*n+x]-chop[(y+n-1)%n*n+x])*.88);
  tex[4*i+3]=byte(ripple[i]*.82);
 }
 let t=new T.DataTexture(tex,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
};
// Tileable 3D cloud bank. The red channel stores the signed distance to
// softly joined ellipsoidal updrafts. Green and blue hold independent
// bands of coherent turbulence. Wrap XY horizontally, use Z for altitude.
function makeBank(){
 const W=128,H=40,Z=W*W,N=Z*H,S=.16;
 const d=new Float32Array(N).fill(.058),puffs=new Uint8Array(N*4);
 let state=74181;
 const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const clip=x=>Math.max(0,Math.min(255,x));
 const smooth=t=>t*t*(3-2*t);
 function ellipsoid(x,y,z,a,b,c){
  const l=Math.min(a,b,c),k=.0075,pad=.052;
  const X0=Math.floor((x-a-pad)*W),X1=(x+a+pad)*W;
  const Y0=Math.floor((y-b-pad)*W),Y1=(y+b+pad)*W;
  for(let i=0;i<H;i++){
   const dz=((i+.5)*S/H-z)/c;
   if(Math.abs(dz)>1+pad/c)continue;
   for(let j=Y0;j<Y1;j++){
    const dy=((j+.5)/W-y)/b,base=i*Z+(j&127)*W,r2=dz*dz+dy*dy;
    for(let f=X0;f<X1;f++){
     const dx=((f+.5)/W-x)/a,u=base+(f&127);
     const q=Math.sqrt(r2+dx*dx);
     const sd=q<1?(q-1)*l:q*(q-1)/Math.sqrt((dx/a)**2+(dy/b)**2+(dz/c)**2);
     const h=Math.max(0,k-Math.abs(d[u]-sd));
     d[u]=Math.min(d[u],sd)-h*h/(4*k);
    }
   }
  }
 }
 function cluster(x,y,r){
  const y0=.037+rnd()*.017;
  const tall=.47+.55*rnd();
  ellipsoid(x,y,y0+.19*r,r*.94,r*.86,.26*r);
  for(let j=0;j<9;j++){
   const angle=j*2.4,dist=Math.sqrt(j/9),a=x+r*Math.cos(angle)*dist*.9,b=y+r*Math.sin(angle)*dist*.85;
   const size=r*(.28+.26*rnd()),h=(1-.79*dist)*tall*r*(.54+.47*rnd());
   ellipsoid(a,b,y0+.012+h*.52,size,size*(.68+.5*rnd()),h*.48+.011);
  }
 }
 cluster(.811,.711,.067);cluster(.963,.933,.098);cluster(.96,.658,.038);
 for(let i=0;i<15;i++){
  const x=rnd(),y=rnd(),r=.038+.046*rnd();
  if((x<.18||x>.73)&&y>.37)continue;
  cluster(x,y,r);
 }
 cluster(.78,.315,.092);cluster(.185,.883,.096);cluster(.289,.487,.08);
 const turbulence=new Float32Array(N),detail=new Float32Array(N);
 for(let level=0;level<5;level++){
  const w=7<<level,h=4<<level,grid=new Float32Array(w*w*h);
  const body=[.49,.32,.21,.13,.08][level],fine=[0,0,.52,.34,.19][level];
  for(let i=0;i<grid.length;i++)grid[i]=rnd();
  for(let i=0;i<H;i++){
   const u=i*h/H,z=u|0,s=smooth(u-z),a=z*w*w,b=((z+1)%h)*w*w;
   for(let j=0;j<W;j++){
    const v=j*w/W,y=v|0,r=smooth(v-y),c=y*w,e=((y+1)%w)*w;
    for(let k=0;k<W;k++){
     const p=k*w/W,x=p|0,f=smooth(p-x),q=(x+1)%w,m=i*Z+j*W+k;
     const lo=(grid[a+c+x]*(1-f)+grid[a+c+q]*f)*(1-r)+(grid[a+e+x]*(1-f)+grid[a+e+q]*f)*r;
     const hi=(grid[b+c+x]*(1-f)+grid[b+c+q]*f)*(1-r)+(grid[b+e+x]*(1-f)+grid[b+e+q]*f)*r;
     const n=lo+s*(hi-lo)-.5;
     turbulence[m]+=n*body;
     detail[m]+=n*fine;
    }
   }
  }
 }
 for(let i=0;i<N;i++){
  puffs[i*4]=clip(128-2220*d[i]);
  puffs[i*4+1]=clip(128+375*turbulence[i]);
  puffs[i*4+2]=clip(128+390*detail[i]);
  puffs[i*4+3]=255;
 }
 const t=new T.Data3DTexture(puffs,W,W,H);
 t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;
 t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}
window.airGLSL=`
uniform vec3 sun,moon,haze;
uniform float time,cloud,day,dusk,night,moonLight,phase,fog,rain,flash;
uniform vec2 drift;
uniform sampler2D noiseMap;
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 p){return texture2D(noiseMap,p).r;}
vec3 skyColor(vec3 v){
 float h=max(0.,v.y);
 float muc=max(dot(v,sun),0.);
 float lum=pow(muc,8.);
 vec3 zenith=mix(vec3(.027,.046,.100),vec3(.045,.334,.677),day);
 zenith+=vec3(.095,.07,.043)*dusk+moonLight*.055;
 vec3 c=mix(zenith,haze,exp(-h*3.9));
 c+=vec3(.12,.16,.20)*smoothstep(.01,.63,h)*day;
 c+=vec3(.19,.125,.05)*day*lum;
 c+=vec3(.93,.31,.065)*dusk*pow(muc,4.)*exp(-h*4.);
 c+=vec3(.46,.62,.88)*moonLight*pow(max(dot(v,moon),.0),45.);
 return mix(c,haze,.65*fog+.69*rain-.44*fog*rain)+flash;
}
vec3 displayToLinear(vec3 c){return pow(max(c,vec3(.0)),vec3(2.18));}
uniform highp sampler3D cumulus;
vec3 bank(vec3 p){return textureLod(cumulus,p,0.).rgb;}
// Blend in a continuous ceiling in a squall. Tower tops and bases fluctuate
// independently of the regional wind, which advects the whole density field.
float bankCore(vec3 b,float h){
 float cap=smoothstep(.32,.9,cloud);
 return b.x-.577+cloud*.239+cap*(.27+.18*b.y)+(b.g-.5)*.22
        -cap*.73*smoothstep(.18,.48,abs(h-.47));
}
vec3 reflectClouds(vec3 rd,vec3 sky){
 vec2 p=drift+.058*rd.xz/max(.067,rd.y);
 vec3 a=bank(vec3(p,.36)),b=bank(vec3(drift+.0832*rd.xz/max(.067,rd.y),.52));
 float f=smoothstep(-.105,.115,max(bankCore(a,.36),bankCore(b,.52)));
 vec3 c=vec3(.85,.885,.94)*day*(1.-.42*rain)+vec3(.055,.077,.11)*night+vec3(.64,.25,.13)*dusk;
 return mix(sky,c,.74*f*smoothstep(.01,.18,rd.y)*(1.-fog*.62));
}
float cloudShade(vec2 localPosition){
 vec2 ground=drift+localPosition*.000092;
 vec3 b=bank(vec3(ground+sun.xz*.055/max(.1,sun.y),.35));
 return 1.-.26*smoothstep(-.1,.21,bankCore(b,.35))*smoothstep(.04,.35,sun.y);
}
`;
window.makeSky=uniforms=>{
 uniforms.cumulus={value:makeBank()};
 // A small guard band permits reprojecting the same world directions while
 // the yacht heels. Only the volume is sampled at reduced resolution.
 const cloudTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const cloudView=new T.Matrix4(),basis=new T.Matrix4(),spread=new T.Vector2();
 Object.assign(uniforms,{cloudImage:{value:cloudTarget.texture},cloudView:{value:cloudView},basis:{value:basis},spread:{value:spread}});
 const volumeScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
 // Keep the render target itself out of the generating pass.
 const volumeUniforms={...uniforms};delete volumeUniforms.cloudImage;
 const volume=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:volumeUniforms,
 vertexShader:`varying vec3 dir;
 uniform mat4 basis;
 uniform vec2 spread;
 void main(){
  dir=mat3(basis)*vec3(position.xy*spread,-1.);
  gl_Position=vec4(position.xy,0.,1.);
 }`,
 fragmentShader:window.airGLSL+`
 varying vec3 dir;
 uniform float detail;
 void main(){
  vec3 v=normalize(dir);
  if(v.y<.014){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float y=sqrt(v.y*v.y+.00035);
  float start=.019/y,finish=min(1.14,.151/y);
  if(start>=finish){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec3 source=mix(sun,moon,night);
  float silver=pow(sat(dot(v,source)),9.);
  vec3 light=day*vec3(1.06,1.032,1.)+dusk*vec3(.814,.373,.182)+night*vec3(.102,.131,.186)+vec3(.103,.127,.184)*moonLight;
  vec3 shade=day*vec3(.271,.379,.523)+dusk*vec3(.255,.137,.169)+night*vec3(.026,.054,.088)+.049*moonLight;
  light*=1.-.43*rain;shade*=1.-.37*rain;
  float count=detail<.5?25.:(detail<1.5?39.:(detail<2.5?50.:64.));
  float rnd=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  // A continuous integral over a single volume. Perturb the cloud material,
  // never the sightline. This removes the repeated contours on the skyline.
  float ds=min(.181,finish-start)/count;
  float ray=start;
  vec3 sum=vec3(0.);
  float trans=1.;
  vec3 evolution=vec3(.00145,-.00137,-.0056)*time;
  vec3 offset=source.xzy*vec3(.015,.015,.094);
  for(int i=0;i<64;i++){
   if(float(i)>=count||trans<.013||ray>finish)break;
   float stepLen=min(finish-ray,ds*(.87+1.27*(ray-start)));
   float t=ray+stepLen*(.382+.236*fract(float(i)*.381966+rnd));
   float h=t*y/.16;
   vec3 p=vec3(drift+v.xz*t,h);
   // Wind shear bends the top of a tower relative to its moist base.
   p.xy+=vec2(-.018,.011)*(h-.34)*(h+.56);
   vec3 b=bank(p);
   float f=bankCore(b,h);
   if(f<-.187){ray+=stepLen+max(0.,-f-.187)*.074;continue;}
   vec3 ed=bank(vec3(p.xy*2.73+vec2(-.154,.099)*h+p.yx*vec2(.62,-.62),h*.82)+evolution);
   float micro=bank(vec3(p.xy*7.27+vec2(p.z*.19,-p.z*.35),h*1.36)+evolution*1.82).g;
   float a=f+.31*(ed.g-.5)+.174*(b.b-.5)+.132*(ed.b-.5)+.133*(micro-.5);
   float thick=smoothstep(-.041,.112,a);
   if(thick>.001){
    float toward=bankCore(bank(p+offset),h+offset.z);
    float further=bankCore(bank(p+offset*2.39),h+2.39*offset.z);
    float visibility=exp(-2.92*max(0.,toward+.037)-1.81*max(0.,further+.008));
    float rim=1.-smoothstep(-.11,.185,toward);
    float skyLight=.077+.536*h+.123*(1.-thick);
    float illumination=sat(skyLight+.37*visibility+.20*rim+.45*(a-toward)+.41*(ed.g-.5)+.16*(micro-.5)-.069*rain);
    vec3 radiance=mix(shade,light,illumination);
    radiance+=light*silver*(.17+.41*rim)*(.24+.76*visibility)+flash;
    float alpha=(1.-exp(-thick*stepLen*117.))*smoothstep(0.,.21,1.-float(i)/count);
    float extinction=alpha*trans;
    float mist=smoothstep(.27,1.13,t)*.86;
    sum+=extinction*mix(radiance,haze,mist);
    trans-=extinction;
   }
   ray+=stepLen;
  }
  float cover=smoothstep(.018,.102,v.y)*(1.-.73*fog);
  // Pack extra headroom for forward scatter at sunset.
  gl_FragColor=vec4(sum*cover*.70,mix(1.,trans,cover));
 }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),volume);quad.frustumCulled=false;volumeScene.add(quad);
 let then=-100,prevFov=0,prevAspect=0,prevQuality=0;
 const oldRotation=new T.Quaternion();
 function prepare(renderer,camera,force){
  const time=uniforms.time.value,q=uniforms.detail.value;
  if(uniforms.fog.value>.55){then=-100;return;}
  // The projector is anchored to the world and independent of camera roll.
  const difference=1-Math.abs(oldRotation.dot(camera.quaternion));
  const shortSide=Math.min(1,camera.aspect);
  if(!force&&time>=then&&time-then<[.144,.082,.051,.032][q]&&
    difference<.000051*shortSide*shortSide&&prevFov===camera.fov&&prevAspect===camera.aspect&&q===prevQuality)return;
  then=time;prevFov=camera.fov;prevAspect=camera.aspect;prevQuality=q;
  const width=renderer.domElement.width,height=renderer.domElement.height;
  const scale=Math.min([.49,.61,.78,1][q],[584,988,1540,2400][q]/Math.max(width,height));
  cloudTarget.setSize(Math.max(2,Math.round(width*scale)),Math.max(2,Math.round(height*scale)));
  oldRotation.copy(camera.quaternion);
  basis.makeRotationFromQuaternion(camera.quaternion);
  spread.set(camera.aspect,1).multiplyScalar(1.115*Math.tan(camera.fov*Math.PI/360));
  cloudView.copy(basis).transpose();
  const last=renderer.getRenderTarget();
  renderer.setRenderTarget(cloudTarget);renderer.render(volumeScene,ortho);renderer.setRenderTarget(last);
 }

 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms,
 vertexShader:`varying vec3 sight;
 void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:window.airGLSL+`
 varying vec3 sight;
 uniform sampler2D cloudImage;
 uniform vec2 spread;
 uniform mat4 cloudView;
 uniform float detail;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+31.32);return fract((q.x+q.y)*q.z);}
 vec3 clouds(vec3 rd,vec3 col){
  if(rd.y<.006)return col;
  // A fine wind-advected warp supplies the wispy outer contour below
  // the voxel scale. Hemisphere projection stays continuous at the zenith.
  vec2 dome=rd.xz/(1.+rd.y)+drift*1.46;
  vec4 veil=textureLod(noiseMap,dome*.81+time*vec2(.00045,-.00036),0.);
  float wisp=(veil.a-.5)*.048+(veil.r-.5)*.045;
  vec2 eddy=(veil.gb-.5)*.023*smoothstep(.01,.22,rd.y);
  rd=normalize(rd+vec3(-rd.z*eddy.x,eddy.y,rd.x*eddy.x));
  float y=sqrt(rd.y*rd.y+.00078);
  float forwardScatter=pow(sat(dot(rd,sun)),7.);
  vec3 li=mix(sun,moon,night);
  vec3 light=vec3(1.,.986,.965)*day+vec3(.048,.072,.104)*night+moonLight*vec3(.085,.127,.182);
  light+=dusk*vec3(.71,.33,.124)+day*forwardScatter*vec3(.18,.153,.101);
  vec3 dark=vec3(.259,.373,.531)*day+vec3(.025,.041,.066)*night+dusk*vec3(.206,.11,.137)+moonLight*.029;
  light*=1.-.44*rain;dark*=1.-.38*rain;
  float lengthRay=.126/y;
  float ray=.024/y;
  float endRay=min(1.45,ray+lengthRay);
  float count=detail<.5?13.:(detail<1.5?20.:(detail<2.5?28.:36.));
  // SDF-guided skips through empty air and different substeps per pixel
  // prevent quantization of the near-horizontal view from the cockpit.
  vec2 pair=1.-2.*mod(floor(gl_FragCoord.xy),2.);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float stepSize=min(.195/count,(endRay-ray)/count);
  ray+=(jitter*.35+.325)*stepSize;
  vec3 acc=vec3(0.);float rem=1.;
  vec3 evolution=vec3(time*.0012,time*-.00155,-time*.006);
  for(int i=0;i<36;i++){
   if(float(i)>=count||ray>=endRay||rem<.016)break;
   float h=y*ray/.16;
   vec3 p=vec3(drift+rd.xz*ray,h);
   vec3 b=bank(p);
   float f=bankCore(b,h);
   float advance=max(stepSize,-f*.115)*(.968+.064*fract(jitter+float(i)*.618));
   if(f<-.201){ray+=advance;continue;}
   vec3 e=bank(vec3(p.xy*2.3+vec2(-.11,.08)*p.z,p.z*.74)+evolution);
   float dens=f+.218*(e.g-.5)+.145*(b.b-.5)+.148*(e.b-.5);
   float opacity=smoothstep(-.062,.102,dens+wisp);
   if(opacity>.001){
    vec3 offset=li.xzy*vec3(.019,.019,.119);
    vec3 shadow=bank(p+offset);
    float ambient=.21+.61*h;
    float towardSun=bankCore(shadow,h+li.y*.119);
    float edge=smoothstep(-.145,.16,dens-towardSun);
    float direct=1.-smoothstep(-.032,.241,towardSun);
    float illumination=sat(ambient+.51*edge+.279*direct-.29*opacity+wisp*.91);
    vec3 color=mix(dark,light,illumination);
    color+=light*(.1+.42*forwardScatter)*(1.-opacity)*direct+flash;
    float a=opacity*(1.-exp(-stepSize*127.))*sat((count-float(i))*.25);
    float hazeAmount=smoothstep(.31,1.24,ray)*.91;
    acc+=a*rem*mix(color,col,hazeAmount);
    rem*=1.-a;
   }
   ray+=advance;
  }
  // Resolve three interleaved subpixel samples in one fragment quad.
  vec4 total=vec4(acc,rem);
  total+=.26*(pair.x*dFdx(total)+pair.y*dFdy(total));
  return mix(col,total.rgb+total.a*col,smoothstep(.009,.07,rd.y)*(1.-.73*fog));
 }
 void main(){
  vec3 v=normalize(sight);vec3 c=skyColor(v);
  if(v.y>.0){
   if(night>.04){
    vec2 st=v.xz/(v.y+1.)*450.;
    float rnd=hash(floor(st));
    float star=smoothstep(.982,1.,rnd)*(1.-smoothstep(.04,.32,length(fract(st)-.5)));
    c+=vec3(.83,.92,1.)*star*night*smoothstep(.0,.23,v.y);
    vec3 mx=normalize(cross(moon,vec3(.0,1.,.0)));
    vec2 disk=vec2(dot(v,mx),dot(v,cross(mx,moon)))/.014;
    float r=length(disk);
    float t=disk.x*sqrt(max(0.,4.*phase*(1.-phase)))+sqrt(max(0.,1.-r*r))*(2.*phase-1.);
    if(dot(moon,v)>.9)c+=vec3(.92,.96,1.)*smoothstep(-.08,.08,t)*(1.-smoothstep(.93,1.06,r))*(.75+.31*noise(disk*.16));
   }
   float r=distance(v,sun);
   c+=vec3(1.,.77,.46)*(1.-smoothstep(.008,.012,r)+.42*exp(-r*22.)+.22*exp(-r*4.4))*(1.-rain);
   // Preserve the fine, veiled appearance in heavy morning fog.
   if(fog>.55)c=clouds(v,c);
   else{
    vec3 view=mat3(cloudView)*v;
    vec2 st=.5+.5*view.xy/(-view.z*spread);
    vec2 d=vec2(.54)/vec2(textureSize(cloudImage,0));
    vec4 vol=(texture2D(cloudImage,st+d)+texture2D(cloudImage,st-d)
     +texture2D(cloudImage,st+vec2(d.x,-d.y))+texture2D(cloudImage,st+vec2(-d.x,d.y)))*.25;
    // Thin filaments use world directions so turning the camera keeps them stable.
    vec2 projected=v.xz/(1.+v.y)+drift*1.43;
    float edge=4.*vol.a*(1.-vol.a);
    float warp=noise(projected*1.67+.00051*time)-.5;
    float filigree=noise(projected*5.38+.12*warp+vec2(.00032,-.00142)*time)-.5;
    float wisps=warp*.76+filigree*.57+(noise(projected*16.27-.011*time)-.5)*.24;
    vec3 mixed=c*vol.a+vol.rgb/.70;
    c=mixed+(vec3(1.,.98,.96)*day-c)*edge*wisps*.58
      +(1.-vol.a)*day*(.15*warp+.065*filigree);
   }
  }
  gl_FragColor=vec4(displayToLinear(c),1.);
  #include <colorspace_fragment>
 }`});
 let sky=new T.Mesh(new T.SphereGeometry(4500,48,24),m);sky.frustumCulled=false;sky.renderOrder=100;sky.prepare=prepare;
 return sky;
};
})();
