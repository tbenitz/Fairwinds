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
 vec3 zenith=mix(vec3(.015,.032,.071),vec3(.045,.334,.677),day);
 zenith+=vec3(.095,.07,.043)*dusk+moonLight*.055;
 vec3 c=mix(zenith,haze,exp(-h*3.9));
 c+=vec3(.12,.16,.20)*smoothstep(.01,.63,h)*day;
 c+=vec3(.19,.125,.05)*day*lum;
 c+=vec3(.93,.31,.065)*dusk*pow(muc,4.)*exp(-h*4.);
 c+=vec3(.46,.62,.88)*moonLight*pow(max(dot(v,moon),.0),45.);
 return mix(c,haze,.65*fog+.69*rain-.44*fog*rain)+flash;
}
vec3 displayToLinear(vec3 c){return pow(max(c,vec3(.0)),vec3(2.18));}
`;
window.makeSky=uniforms=>{
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms,
 vertexShader:`varying vec3 sight;
 void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:window.airGLSL+`
 varying vec3 sight;
 uniform float detail;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+31.32);return fract((q.x+q.y)*q.z);}
 float field(vec2 p){
  return noise(p)*.81+.19*texture2D(noiseMap,p*2.34).a;
 }
 vec3 clouds(vec3 rd,vec3 col){
  float y=max(.025,rd.y);
  vec2 uv=rd.xz/(y+.047);
  vec2 coord=uv*.066+drift;
  float wisps=noise(uv*vec2(.014,.103)+drift*1.46);
  float cirrus=smoothstep(.54,.92,wisps*.74+.26*noise(uv*.29));
  vec3 lit=vec3(.987,.99,1.)*day+vec3(.08,.115,.166)*night+vec3(.8,.34,.165)*dusk;
  col=mix(col,lit,cirrus*.27*day);
  // Integrate front to back through a finite layer with drifting density
  // and a second sample along the sunlight direction for self-shadow.
  float falloff=smoothstep(.012,.135,rd.y);
  float start=.674-.445*cloud;
  float toward=pow(max(dot(rd,sun),0.),6.);
  vec3 acc=vec3(0.);float rem=1.;
  vec3 base=mix(vec3(.045,.062,.099)+moonLight*.09,vec3(.55,.647,.747),day);
  base+=dusk*vec3(.18,.113,.16);
  lit+=vec3(.27)*toward*day+flash;
  float n=detail<.5?4.:(detail<1.5?7.:11.);
  for(int i=0;i<11;i++){
   if(float(i)>=n||rem<.015)break;
   float k=(float(i)+.35)/n;
   vec2 p=coord+uv*(.039*k)+vec2(.019,.019)*k;
   float d=field(p)-start-.38*pow(abs(2.*k-1.),2.);
   float a=smoothstep(-.019,.218,d)*(1.-exp(-12./n));
   float shadow=field(p+sun.xz*.022+vec2(.004)) - start - k*.12;
   float light=.11+.8*smoothstep(-.21,.14,-shadow+.055)+.25*k;
   light*=1.-rain*.62;
   vec3 c=mix(base,lit,sat(light));
   c+=lit*(.065+.24*toward)*(1.-smoothstep(.0,.095,d));
   acc+=c*rem*a; rem*=1.-a;
  }
  return mix(col,acc+rem*col,falloff*(1.-.7*fog));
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
   c=clouds(v,c);
  }
  gl_FragColor=vec4(displayToLinear(c),1.);
  #include <colorspace_fragment>
 }`});
 let sky=new T.Mesh(new T.SphereGeometry(4500,48,24),m);sky.frustumCulled=false;sky.renderOrder=-100;
 return sky;
};
})();
