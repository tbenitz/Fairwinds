(() => {
const T=THREE,pi=Math.PI,{sin,cos}=Math;
// Underwater detail is allocated on first entry. The repeats are wrapped
// around the camera in the vertex shader so the seabed stays fixed in XZ.
function makeDiving(scene){
 const root=new T.Group(),map=makeReefMap(),list=map.userData.reefHeads;
 let seed=471;const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 scene.add(root);
 const tint=new T.Color(),obj=new T.Object3D(),M=32,tau=Math.PI*2;
 const u={reefMap:{value:map},offset:{value:new T.Vector2()},clock:{value:0},
  light:{value:1},bedDepth:{value:0},sunDir:{value:new T.Vector3()}};
 const noise=document.createElement('canvas');noise.width=noise.height=256;
 const context=noise.getContext('2d',{willReadFrequently:true}),data=context.createImageData(256,256);
 for(let i=0;i<data.data.length;i++)data.data[i]=r()*255;
 context.putImageData(data,0,0);
 const grains=new T.CanvasTexture(noise);grains.wrapS=grains.wrapT=T.RepeatWrapping;
 u.grains={value:grains};
 const haze=new T.Mesh(new T.SphereGeometry(31,24,14),new T.ShaderMaterial({
  depthWrite:false,toneMapped:false,side:T.BackSide,uniforms:u,
  vertexShader:`varying vec3 sight;
   void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:window.diveGLSL+`varying vec3 sight;
   uniform vec3 sunDir;uniform float clock,light;
   void main(){
    gl_FragColor=vec4(pow(max(vec3(.0),light*waterColumn(normalize(sight),sunDir,clock)),vec3(2.2)),1.);
    #include <colorspace_fragment>
   }`
 }));
 haze.frustumCulled=false;haze.renderOrder=100;root.add(haze);
 function material(type){
  return new T.ShaderMaterial({toneMapped:false,side:T.DoubleSide,uniforms:u,defines:{[type]:1},
   vertexShader:`
    varying vec3 xyz,norm,tint,loc;
    varying float edge,tag;
    uniform float clock,bedDepth;
    uniform vec2 offset;
    float elevation(vec2 xz){
     vec2 p=xz*.19634954;
     return .153*sin(p.x*3.+sin(p.y*5.))+.126*cos(p.y*4.-p.x*2.)+.073*sin(p.x*7.+p.y*6.);
    }
    void main(){
     loc=position;edge=1.;tag=0.;
     #ifdef FLOOR
      xyz=position+vec3(0.,-bedDepth,0.);
      xyz.y+=elevation(position.xz+offset);
      tint=vec3(.88,.848,.731);
      norm=vec3(0.,1.,0.);
     #else
      tint=instanceColor;
      vec3 pos=position;
      #ifdef SHOAL
       tag=uv.x;
       float kick=sin(clock*8.+instanceMatrix[3].x*1.4+pos.x*3.6);
       pos.z+=kick*pow(max(0.,.59-pos.x),2.)*.123;
       xyz=(instanceMatrix*vec4(pos,1.)).xyz;
      #else
       vec3 center=instanceMatrix[3].xyz;
       #ifdef ANTLER
        float size=fract(sin(dot(center.xz,vec2(1.45,3.13)))*356.);
        float taper=1.-.48*size;
        pos.y*=taper;
        pos.xz*=1.+.47*size;
        pos.x+=.115*pos.y*sin(17.*loc.z+center.x);
        pos.z+=.117*pos.y*sin(22.*loc.x+center.z);
       #endif
       vec2 rel=mod(center.xz-offset-cameraPosition.xz+16.,32.)-16.;
       float dist=length(rel);
       if(dist>=15.9){gl_Position=vec4(0.,0.,2.,1.);return;}
       edge=1.-smoothstep(11.5,15.9,dist);
       #ifdef PLANT
        pos.x+=.16*sin(clock*1.7+center.z*2.)*pos.y*pos.y;
       #endif
       xyz=mat3(instanceMatrix)*pos;
       xyz.xz+=rel+cameraPosition.xz;
       xyz.y+=center.y+elevation(center.xz)-bedDepth-(1.-edge)*1.31;
      #endif
      norm=normalize(mat3(instanceMatrix)*normal);
     #endif
     gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
    }`,
   fragmentShader:window.diveGLSL+`
    varying vec3 xyz,norm,tint,loc;
    varying float edge,tag;
    uniform sampler2D reefMap,grains;
    uniform vec3 sunDir;
    uniform float clock,light,bedDepth;
    uniform vec2 offset;
    float pattern(vec2 p){
     return texture2D(grains,p*.018).r;
    }
    void main(){
     vec2 p=xyz.xz+offset;
     vec3 N=normalize(norm),color=tint;
     vec3 eye=cameraPosition-xyz;
     float d=length(eye);
     float causticT=clock*.69;
     vec2 grid=mod(p,32.)*6.283185/32.*24.+xyz.y*sunDir.xz*.88;
     vec2 q=grid+.85*sin(grid.yx*1.5+causticT)+.48*sin(grid.yx*2.75-causticT);
     float f=sin(q.x+causticT)+sin(q.y-causticT)+sin(.77*q.x-q.y+.68*causticT);
     float pool=.34*exp(-abs(f)*5.3)+.041*sin(q.x+q.y);
     float shadow=texture2D(reefMap,(p+sunDir.xz*.46)/32.,1.85).a;
     float depth=bedDepth+xyz.y;
     #ifdef FLOOR
      vec4 patchColor=texture2D(reefMap,p/32.);
      float rip=sin(31.5*p.y+8.*p.x+3.2*sin(p.x*2.2)+cos(p.y*3.9))*.048;
      float grain=(texture2D(grains,p*.85).g-.5)*.18;
      color+=grain+rip+.083*(pattern(p*.42)-.5);
      color=mix(color,patchColor.rgb*.78,patchColor.a);
      color*=1.-.47*shadow;
      color*=.92+.09*sin(.78*p.x+sin(.93*p.y));
      color*=.96-.45*exp(-.082*dot(xyz.xz,xyz.xz));
     #endif
     #ifdef BOULDER
      vec2 st=p+xyz.y*vec2(.44,.67);
      float g=pattern(st*2.8),v=pattern(st*11.8);
      float ridges=sin(29.*pattern(.9*st)+3.*g);
      float crust=pattern(st*18.5+vec2(.2,1.));
      float tone=.45+.73*g+.31*v+.26*ridges+.38*crust;
      color*=tone*(.34+.89*smoothstep(.0,.64,depth))*(.76+.45*max(0.,dot(N,sunDir)));
      color+=.095*smoothstep(.54,.89,loc.y);
     #endif
     #if defined(PLANT) || defined(ANTLER)
      color*=.35+.81*max(0.,loc.y)+.25*abs(dot(N,sunDir));
      color+=vec3(.28,.24,.163)*smoothstep(.69,.97,loc.y);
     #endif
     #ifdef SHOAL
      if(tag>.67){
       color=vec3(.97,.71,.15)*(.84+.14*sin(66.*loc.y));
      }else{
       float dorsal=smoothstep(-.14,.18,loc.y);
       color=mix(color+.33,color*.78,dorsal);
       float bars=smoothstep(.22,.31,cos((loc.x-.22*loc.y)*30.));
       float striped=step(.53,tint.r);
       float flank=sin(68.*loc.y+1.3*sin(7.*loc.x));
       bars=mix(.21+.29*flank,bars,striped);
       if(striped<.5)color=mix(color,vec3(.121,.511,.855),.53);
       color+=vec3(.08,.07,.055)*pow(max(.0,cos(loc.x*125.+sin(loc.y*167.))),6.);
       float mask=smoothstep(-.24,.0,loc.y)*(1.-smoothstep(.21,.29,abs(loc.x)));
       color=mix(color,vec3(.043,.084,.12),bars*mask*.93);
       if(tag>.29)color*=vec3(1.,.98,.51);
       float pupil=length((loc.xy-vec2(.276,.049))*vec2(.86,1.));
       color=mix(color,vec3(1.,.91,.44),1.-smoothstep(.03,.042,pupil));
       color=mix(color,vec3(.016,.026,.051),1.-smoothstep(.02,.028,pupil));
       color+=.71*(1.-smoothstep(.001,.011,length(loc.xy-vec2(.285,.058))));
       color*=.73+.23*max(0.,N.y)+.26*abs(dot(N,sunDir));
      }
     #endif
     float distanceTint=1.-exp(-d*.096);
     float ray=p.x+xyz.y*.37+.36*p.y;
     float shafts=.069*sin(1.6*ray+2.5*sin(ray*.83+clock*.24))+.031*sin(ray*3.65+clock*.16);
     shafts+=.085*pow(.5+.5*cos(ray*4.8+sin(clock*.72+ray)),6.);
     color*=vec3(.78,.953,.965)*(1.+pool+shafts);
     vec3 medium=mix(vec3(.014,.307,.384),vec3(.12,.69,.76),smoothstep(-9.,0.,xyz.y));
     color=mix(color,medium,vec3(1.)-exp(-d*vec3(.157,.091,.085)));
     color+=vec3(.14,.52,.62)*shafts*distanceTint;
     color=mix(color,waterColumn(-eye/d,sunDir,clock),smoothstep(5.,17.,d)*.94+.06*distanceTint);
     color*=light;
     gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(2.2)),1.);
     #include <colorspace_fragment>
    }`});
 }
 const floor=new T.Mesh(new T.PlaneGeometry(68,68,96,96).rotateX(-pi/2),material('FLOOR'));
 floor.frustumCulled=false;root.add(floor);
 function instances(g,type,n,fill){
  let b=new T.InstancedMesh(g,material(type),n);
  for(let i=0;i<n;i++){
   fill(i);
   obj.updateMatrix();b.setMatrixAt(i,obj.matrix);b.setColorAt(i,tint);
  }
  b.frustumCulled=false;root.add(b);
  return b;
 }
 const rock=new T.IcosahedronGeometry(1,1),pt=rock.attributes.position;
 for(let i=0;i<pt.count;i++){
  const x=pt.getX(i),y=pt.getY(i),z=pt.getZ(i);
  let m=1+.19*Math.sin(x*8+y*3)+.11*Math.cos(z*8+x*6+y*7);
  pt.setXYZ(i,x*m,y*m,z*m);
 }
 rock.computeVertexNormals();
 const palette=[0x806948,0x997558,0x4e674c,0x807147,0x8b7755,0x53392a];
 instances(rock,'BOULDER',list.length,i=>{
  const [x,z,w,h,k,a]=list[i];
  obj.position.set(x,-.089,z);obj.rotation.set(.13*r(),-a,.15*r());
  obj.scale.set(w*.435,.28*h+.13,h*.453);tint.setHex(palette[k%6],T.NoColorSpace);
 });
 // A branching staghorn and a current-bent grass tuft, batched by species.
 function growth(grass){
  const xyz=[],idx=[];
  function stem(x,y,z,a,b,c,rad){
   let start=xyz.length/3,N=grass?2:4;
   for(let j=0;j<2;j++)for(let k=0;k<N;k++){
    const dy=rad*(j?(grass?.13:.56):1),u=k*tau/N;
    xyz.push((j?a:x)+cos(u)*dy,j?b:y,(j?c:z)+sin(u)*dy);
   }
   for(let k=0;k<(grass?1:N);k++){
    let e=start+k,f=start+(k+1)%N;
    idx.push(e,f,e+N,e+N,f,f+N);
   }
  }
  const count=grass?20:8;
  for(let i=0;i<count;i++){
   const u=tau*i/count,w=r()*.42,dx=Math.cos(u),dz=Math.sin(u),h=.37+r()*.54;
   if(grass){
    const x=w*dx,z=w*dz;
    stem(x,0,z,x+.12+dx*.23,h,z+.19*dz,.025);
   }else{
    const x=.54*dx*h,z=.54*dz*h;
    stem(0,.02,0,x,.5*h,z,.072);
    for(let j=-1;j<=1;j++){
     const a=u+j*1.31;
     const px=x+.18*cos(a),py=h*.85+.16*r(),pz=z+.18*sin(a);
     stem(x,.5*h,z,px,py,pz,.045);
     for(let f of [-1,1])stem(px,py,pz,px+cos(a+f)*.087,py+.145+.09*sin(u*19.),pz+.096*sin(a+f),.024);
    }
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 for(const grass of [true,false]){
  const colonies=list.filter((head,i)=>grass?i%3===1:(i%4===0||head[6]));
  instances(growth(grass),grass?'PLANT':'ANTLER',colonies.length,i=>{
   const [x,z,w,h,k,a]=colonies[i],m=grass?.32+.32*r():.31+w*.21;
   obj.position.set(x+(grass?.57*w:0),grass?-.09:.207*h,z);obj.rotation.set(0,a,0);obj.scale.set(m,m*1.35,m);
   tint.setHex(grass?0x628037:[0xd68354,0xe7b478,0xd06275,0xa66c4a][k%4],T.NoColorSpace);
  });
 }
 // A tapered body with a narrow peduncle, forked caudal fin and dorsal rays.
 const xyz=[],uv=[],idx=[];
 const section=[[-.363,.025,.01],[-.28,.056,.031],[-.16,.145,.062],[-.05,.192,.083],[.114,.186,.086],[.215,.142,.065],[.304,.086,.043],[.391,.017,.019],[.406,.003,.007]];
 for(let j=0;j<section.length;j++)for(let i=0;i<12;i++){
  const [x,h,w]=section[j],a=tau*i/12;
  xyz.push(x,Math.cos(a)*h,Math.sin(a)*w);uv.push(0,0);
  if(j){let u=j*12+i,v=j*12+(i+1)%12;idx.push(u,v,u-12,u-12,v,v-12)}
 }
 function fin(tag,points){
  const n=xyz.length/3;
  points.forEach((p,i)=>{xyz.push(...p);uv.push(tag,0);if(i>1)idx.push(n,n+i-1,n+i)});
 }
 for(let sign of [-1,1]){
  fin(1,[[-.307,0,0],[-.55,.166*sign,0],[-.49,.09*sign,0],[-.435,0,0]]);
  fin(.44,[[.13,.157*sign,0],[-.015,.251*sign,0],[-.285,.172*sign,0],[-.21,.068*sign,0]]);
  fin(.77,[[.17,.009,.065*sign],[-.074,-.057,.128*sign],[.11,-.037,.06*sign]]);
 }
 const model=new T.BufferGeometry();model.setAttribute('position',new T.Float32BufferAttribute(xyz,3));model.setAttribute('uv',new T.Float32BufferAttribute(uv,2));model.setIndex(idx);model.computeVertexNormals();
 const swimmers=Array.from({length:54},(_,i)=>[r(),r(),r(),r()]);
 const school=instances(model,'SHOAL',swimmers.length,i=>{
  tint.setHex([0xe5cd7a,0x5cbbce,0xacb9b2,0x74c5d1][i%5===1?1:Math.floor(i/14)],T.NoColorSpace);
 });
 const dustPos=Float32Array.from({length:2700},()=>r()*28-14);
 const particles=new T.BufferGeometry();particles.setAttribute('position',new T.BufferAttribute(dustPos,3));
 const dust=new T.Points(particles,new T.PointsMaterial({color:0xbbedd9,size:.009,transparent:true,opacity:.26,depthWrite:false}));
 root.add(dust);
 function update(t,s,cam,day){
  haze.position.copy(cam.position);
  const d=Math.max(4.16,FW.depth(s.x,s.z));
  u.bedDepth.value=d;u.light.value=.09+day*(.97-s.weather.rain*.56);u.clock.value=t;
  u.sunDir.value.fromArray(FW.sky(s).sun);u.offset.value.set(s.x%M,s.z%M);
  dust.position.set(cam.position.x+sin(t*.09)*2,-3,cam.position.z+cos(t*.091));dust.material.opacity=u.light.value*.22;
  for(let i=0;i<swimmers.length;i++){
   const [a,b,c,w]=swimmers[i],group=Math.floor(i/14);
   const phase=t*.148+group*2.03+c*.76;
   const x=5.15+4.22*sin(phase)+(a-.5)*4.55, z=-3.48-group*2.71+1.75*cos(phase)+3.3*(c-.5);
   obj.position.set(x,-2.21+(b-.5)*1.46+.19*sin(t*1.21+a*7+group),z);
   obj.rotation.set(.05*sin(t+c),Math.atan2(1.75*sin(phase),4.22*cos(phase))+.09*sin(3.9*t+w),.063*sin(2.1*t+a));
   obj.scale.setScalar((.374+.371*w)*(group===0?1:.82));
   obj.updateMatrix();school.setMatrixAt(i,obj.matrix);
  }
  school.instanceMatrix.needsUpdate=true;
 }
 return {root,update};
}
window.makeLife=scene=>{
 let seed=33947;const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296),r=()=>rand()-.5;
 const rainN=1500,buf=new Float32Array(rainN*6),pos=Array.from({length:rainN},()=>[r()*39,rand()*19,r()*39]);
 const line=new T.BufferGeometry();line.setAttribute('position',new T.BufferAttribute(buf,3));
 const rain=new T.LineSegments(line,new T.LineBasicMaterial({color:0xb6d9ef,transparent:true,opacity:.26,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
 const gulls=new T.Group();scene.add(gulls);
 const wingMat=new T.MeshStandardMaterial({color:0xfcf8eb,side:T.DoubleSide,roughness:.86});
 const wing=new T.BufferGeometry();
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.16,.4,.16,-.12,.85,.06,.13,.44,.12,.092,0,0,.11],3));
 wing.setIndex([0,1,3,0,3,4,1,2,3]);wing.computeVertexNormals();
 for(let i=0;i<10;i++){
  const g=new T.Group();gulls.add(g);
  for(let j of [-1,1]){const m=new T.Mesh(wing,wingMat);m.scale.x=j;g.add(m)}
  let body=new T.Mesh(new T.SphereGeometry(.085,8,5),wingMat);body.scale.set(.84,1,3.1);g.add(body);
 }
 let diving=null;
 function update(t,s,cam,under,day){
  const w=s.weather;
  rain.visible=!under&&w.rain>.015;
  if(rain.visible){
   line.setDrawRange(0,Math.floor(rainN*w.rain)*2);rain.position.copy(cam.position);
   for(let i=0;i<rainN;i++){
    let [x,y,z]=pos[i],k=i*6,h=(y+t*18)%19;
    buf[k]=x;buf[k+1]=10-h;buf[k+2]=z;buf[k+3]=x-.18*Math.sin(w.windDir);buf[k+4]=9.48-h;buf[k+5]=z+.18*Math.cos(w.windDir);
   }
   line.attributes.position.needsUpdate=true;
  }
  gulls.visible=!under&&day>.12&&FW.shore(s.x,s.z)<5600;
  if(gulls.visible)gulls.children.forEach((g,i)=>{
   let a=t*.104+i*.31,b=29+6*Math.sin(i*3.64);
   g.position.set(-48+b*Math.cos(a),14+Math.sin(i*5)*4+2*Math.sin(t*.43+i*4),28+b*Math.sin(a));
   g.rotation.set(0,Math.PI-a,.17);
   g.children[0].rotation.z=-(g.children[1].rotation.z=Math.sin(7*t+i)*.46*Math.max(0,Math.cos(i+t*.69)));
  });
  if(under&&!diving)diving=makeDiving(scene);
  if(diving)diving.root.visible=under;
  if(under)diving.update(t,s,cam,day);
 }
 return {update};
};
})();
