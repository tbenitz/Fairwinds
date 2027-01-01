// World-locked local field of boulder waterlines. The cached tile is in metres,
// so moving the camera or sailing past a rock never moves the breaker with it.
(() => {
'use strict';
const T=THREE,N=512,span=64,unit=span/N,tau=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function texture(buffer,n,repeat){
 const t=new T.DataTexture(buffer,n,n,T.RGBAFormat,T.UnsignedByteType);
 t.generateMipmaps=repeat;t.minFilter=repeat?T.LinearMipMapLinearFilter:T.LinearFilter;
 t.magFilter=T.LinearFilter;
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.needsUpdate=true;return t;
}
// Cellular ridge, light focussing, bubble and sediment fields. Store the
// expensive nearest-cell queries once and advect the results in the shader.
function cells(){
 const n=512,bytes=new Uint8Array(4*n*n);
 let seed=9137;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const w=16,ax=Float32Array.from({length:w*w},rand),az=Float32Array.from({length:w*w},rand);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i*w/n,y=j*w/n,k=(i+j*n)*4;
  let a=9,b=9,c=9;
  for(let z=(y|0)-1;z<=(y|0)+1;z++)for(let u=(x|0)-1;u<=(x|0)+1;u++){
   const idx=(z&15)*16+(u&15),dx=u+.06+.88*ax[idx]-x,dz=z+.06+.88*az[idx]-y,d=dx*dx+dz*dz;
   if(d<a){c=b;b=a;a=d}else if(d<b){c=b;b=d}else c=Math.min(c,d);
  }
  a=Math.sqrt(a);b=Math.sqrt(b);c=Math.sqrt(c);
  const edge=Math.max(0,b-a);
  bytes[k]=255*Math.exp(-edge*5.6);
  bytes[k+1]=255*Math.exp(-edge*edge*144)*(.65+.35*Math.exp(-5*(c-b)));
  bytes[k+2]=255*clamp(1-a*1.38,0,1);
  bytes[k+3]=255*rand();
 }
 return texture(bytes,n,true);
}
function contactField(){
 const rgba=new Uint8Array(N*N*4),dist=new Float32Array(N*N);
 const map=texture(rgba,N,false);
 const px=new Float32Array(12),pz=new Float32Array(12),dx=new Float32Array(12),dz=new Float32Array(12),inv=new Float32Array(12);
 function fill(rocks,x0,z0){
  dist.fill(4.75);
  for(const rock of rocks){
   let extent=0;
   for(let i=0;i<12;i++){
    const a=i*tau/12,r=rock.radii?.[i]??rock.r;
    px[i]=Math.cos(a)*r;pz[i]=Math.sin(a)*r;
    extent=Math.max(extent,r);
   }
   const x=rock.x-x0,z=rock.z-z0,e=extent+3.9;
   const l=Math.max(0,Math.floor((x-e)/unit)),r=Math.min(N-1,Math.ceil((x+e)/unit));
   const t=Math.max(0,Math.floor((z-e)/unit)),b=Math.min(N-1,Math.ceil((z+e)/unit));
   for(let k=0;k<12;k++){
    dx[k]=px[(k+1)%12]-px[k];dz[k]=pz[(k+1)%12]-pz[k];
    inv[k]=1/Math.max(.00001,dx[k]**2+dz[k]**2);
   }
   for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
    const u=(i+.5)*unit-x,v=(j+.5)*unit-z;
    if(u*u+v*v>e*e)continue;
    let nearest=36,inside=false;
    for(let k=0;k<12;k++){
     const a=u-px[k],b=v-pz[k];
     const param=clamp((a*dx[k]+b*dz[k])*inv[k],0,1);
     const q=a-dx[k]*param,w=b-dz[k]*param;
     nearest=Math.min(nearest,q*q+w*w);
     if((b<0)!==(b<dz[k])&&a<b*dx[k]/dz[k])inside=!inside;
    }
    const index=j*N+i;
    dist[index]=Math.min(dist[index],Math.sqrt(nearest)*(inside?-1:1));
   }
  }
  for(let k=0;k<N*N;k++){
   const x=k%N,y=(k/N)|0;
   const gx=dist[x<N-1?k+1:k]-dist[x>0?k-1:k];
   const gz=dist[y<N-1?k+N:k]-dist[y>0?k-N:k];
   const norm=1/Math.max(.18,Math.sqrt(gx*gx+gz*gz));
   rgba[4*k]=clamp(Math.round(64+40*dist[k]),0,255);
   rgba[4*k+1]=128+126*gx*norm;
   rgba[4*k+2]=128+126*gz*norm;
   // Intersecting gradients mark sheltered pockets between rocks.
   rgba[4*k+3]=dist[k]<2.9?255*clamp(1-3.5*Math.sqrt(gx*gx+gz*gz),0,1):0;
  }
  map.needsUpdate=true;
 }
 return {fill,map,dist};
}
window.breakerGLSL=`
uniform sampler2D contactMap;
uniform vec2 fieldOrigin;
uniform float fieldLive;
vec4 shoreField(vec2 xz){
 vec4 farField=vec4(4.75,0.,0.,0.);
 if(fieldLive<.5)return farField;
 vec2 uv=(xz-fieldOrigin)/64.;
 float edge=max(abs(uv.x-.5),abs(uv.y-.5));
 if(edge>=.5)return farField;
 vec4 f=texture2D(contactMap,uv);
 return mix(vec4((f.r*255.-64.)/40.,(f.gb*255.-128.)/126.,f.a),farField,smoothstep(.416,.495,edge));
}
float surgePhase(float d,vec2 p,float seconds){
 return .83*d+1.91*seconds+.57*sin(dot(p,vec2(.236,.319))-.61*seconds)+.43*sin(dot(p,vec2(-.412,.124))+.34*seconds);
}
float pulse(float phase){
 return pow(.5+.5*cos(phase),4.);
}
`;
window.makeSurf=function(scene,u){
 const field=contactField();
 const origin=new T.Vector2(),anchor=new T.Vector2();
 Object.assign(u,{contactMap:{value:field.map},fieldOrigin:{value:origin},fieldLive:{value:0},surfMap:{value:cells()},focus:{value:new T.Vector2()}});
 // Contact spray follows exposed points on the waterline. Each small jet
 // rises ballistically at the crest then breaks into falling droplets.
 const maxJets=72,per=20,attr=new Float32Array(maxJets*per*3),data=new Float32Array(maxJets*per*4);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(attr,3));
 geometry.setAttribute('jet',new T.BufferAttribute(data,4));
 const mat=new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:window.breakerGLSL+`
  uniform vec2 anchorUV;
  uniform float time,seaState,detail;
  attribute vec4 jet;
  varying float opacity;
  void main(){
   vec2 pt=fieldOrigin+position.xz;
   vec2 p=pt+anchorUV;
   float cycle=surgePhase(position.y,p,time);
   float age=fract((cycle+.37-jet.z*.72)/6.2831853)*3.29;
   float speed=(1.3+2.1*jet.w)*clamp(.18+seaState*.91,.14,1.64);
   float y=.16+speed*age-4.905*age*age;
   vec2 vel=jet.xy*(.26+jet.z*1.73)+vec2(-jet.y,jet.x)*(jet.w-.5)*2.05;
   vec3 xyz=vec3(pt.x+vel.x*age,y,pt.y+vel.y*age);
   vec4 clip=projectionMatrix*viewMatrix*vec4(xyz,1.);
   opacity=smoothstep(.0,.098,y)*smoothstep(.06,.46,seaState)*(1.-smoothstep(22.,65.,clip.w))*(.34+.56*jet.w);
   gl_Position=clip;
   gl_PointSize=clamp((18.+72.*jet.z)*(1.-.61*jet.w)/max(1.,clip.w),1.,19.);
   if(age>1.25||opacity<.008)gl_Position=vec4(0.,0.,2.,1.);
  }`,
  fragmentShader:`
  uniform float day,moonLight;
  varying float opacity;
  void main(){
   vec2 q=gl_PointCoord*2.-1.;
   gl_FragColor=vec4(vec3(.78,.932,1.)*(.008+.95*day+.068*moonLight),opacity*max(0.,1.-dot(q,q)));
   #include <colorspace_fragment>
  }`
 });
 const spray=new T.Points(geometry,mat);spray.frustumCulled=false;spray.visible=false;spray.renderOrder=5;scene.add(spray);
 function jets(list){
  let count=0;
  for(let rock of list){
   for(let k=0;k<12;k++){
    const a=k*tau/12,dx=Math.cos(a),dz=Math.sin(a),r=rock.radii?.[k]??rock.r;
    const x=rock.x+r*dx,z=rock.z+r*dz;
    const l=x-anchor.x,m=z-anchor.y;
    if(l<5||l>59||m<5||m>59)continue;
    const d=FW.shore(x,z);
    if(d<0||d>9||field.dist[(m/unit|0)*N+(l/unit|0)]<-.1)continue;
    const slope=FW.shore(x+dx,z+dz)-d;
    if(slope<.12)continue;
    let seed=(Math.round(x*2611)^Math.round(z*2921))>>>0;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let j=0;j<per;j++){
     let i=count*per+j,shift=(rand()-.5)*Math.min(1,r*.6);
     attr[i*3]=l-dz*shift;attr[i*3+1]=d;attr[i*3+2]=m+dx*shift;
     data[i*4]=dx;data[i*4+1]=dz;data[i*4+2]=rand();data[i*4+3]=rand();
    }
    if(++count>=maxJets)break;
   }
   if(count>=maxJets)break;
  }
  geometry.setDrawRange(0,count*per);
  geometry.attributes.position.needsUpdate=geometry.attributes.jet.needsUpdate=true;
 }
 let last='';
 function update(s,camera,coast,view,force){
  const cam=camera.position;
  const px=s.x+cam.x,pz=s.z+cam.z;
  u.focus.value.set(0,0);
  if((view==='shore'||view==='postcard')&&FW.shore(px,pz)<27){
   const look=camera.getWorldDirection(new T.Vector3());
   u.focus.value.set(cam.x+look.x*11,cam.z+look.z*11);
  }
  if(view==='reef'||FW.shore(px,pz)>145){u.fieldLive.value=0;spray.visible=false;return}
  const list=coast.scanRocks(cam);
  if(!list.length){u.fieldLive.value=0;spray.visible=false;return}
  const rx=px+clamp((list[0].x-cam.x)*.86,-115,115),rz=pz+clamp((list[0].z-cam.z)*.86,-115,115);
  const x=Math.round(rx/12)*12-32,z=Math.round(rz/12)*12-32;
  const key=x+','+z;
  if(key!==last||force){
   const visible=list.map(o=>({...o,x:o.x+s.x,z:o.z+s.z})).filter(o=>o.x>=x-8&&o.x<x+72&&o.z>=z-8&&o.z<z+72);
   anchor.set(x,z);field.fill(visible,x,z);jets(visible);last=key;
  }
  origin.set(anchor.x-s.x,anchor.y-s.z);
  u.fieldLive.value=1;
  spray.visible=u.detail.value>0&&u.seaState.value>.34&&cam.y>0&&list[0].d<4900;
 }
 return {update,spray,field};
};
})();
