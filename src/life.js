(() => {
const T=THREE,pi=Math.PI;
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
 const reef=new T.Group();scene.add(reef);
 const floor=new T.Mesh(new T.PlaneGeometry(145,145,86,86),new T.MeshStandardMaterial({color:0xd3d2a4,roughness:1}));
 floor.rotation.x=-Math.PI/2;
 let fp=floor.geometry.attributes.position;
 for(let i=0;i<fp.count;i++)fp.setZ(i,.14*Math.sin(fp.getX(i)*.76+fp.getY(i)*.12)+r()*.18);
 floor.geometry.computeVertexNormals();reef.add(floor);
 const o=new T.Object3D(),color=new T.Color();
 function batch(geom,n,mat,fn){
  let b=new T.InstancedMesh(geom,mat,n);
  for(let i=0;i<n;i++){fn(i);o.updateMatrix();b.setMatrixAt(i,o.matrix);b.setColorAt(i,color)}
  reef.add(b);return b;
 }
 const cm=new T.MeshStandardMaterial({roughness:.9,flatShading:true});
 const rockPos=Array.from({length:128},()=>[r()*28,rand()*.88+.23,r()*28]);
 batch(new T.IcosahedronGeometry(1,1),128,cm,i=>{
  let [x,m,z]=rockPos[i];o.position.set(x,.05,z);o.rotation.set(r(),r(),r());
  o.scale.set(1.2*m,m*.74,m);color.setHSL(.13+rand()*.19,.26,.22+.25*rand());
 });
 batch(new T.SphereGeometry(1,7,5),2080,cm,i=>{
  let [x,m,z]=rockPos[i%128],a=i*2.4;
  o.position.set(x+r()*.49,m*.66+rand()*.23,z+r()*.49);
  o.scale.set(.034,.12+rand()*.31,.035);o.rotation.set(.74*Math.cos(a),a,.68*Math.sin(a));
  color.setHSL([.025,.097,.14,.975,.382][i%128%5],.55,.36+.27*rand());
 });
 const fish=new T.Group();scene.add(fish);
 const head=new T.SphereGeometry(.18,12,8),tail=new T.ConeGeometry(.115,.17,3);
 const eye=new T.SphereGeometry(.017,6,4), pupil=new T.MeshBasicMaterial({color:0x0b1523});
 const fin=new T.ConeGeometry(.045,.12,3);
 tail.rotateZ(Math.PI/2);
 for(let i=0;i<36;i++){
  const g=new T.Group();fish.add(g);
  let mat=new T.MeshStandardMaterial({color:[0xffc244,0xfac34b,0x3eaddd,0x145387][i%4]});
  const b=new T.Mesh(head,mat);b.scale.set(1,.57,.25);g.add(b);
  const f=new T.Mesh(tail,mat);f.position.x=-.19;f.scale.z=.25;g.add(f);
  for(let side of [-1,1]){const e=new T.Mesh(eye,pupil);e.position.set(.102,.02,side*.034);g.add(e)}
  const top=new T.Mesh(fin,mat);top.scale.set(1.3,.81,.32);top.rotation.z=.64;top.position.set(-.04,.087,0);g.add(top);
  g.scale.setScalar(.58+.67*rand());
 }
 const shafts=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},light:{value:1}},
 vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 p;uniform float t,light;void main(){float x=p.x+sin(p.y*2.+t)*.12;float s=abs(sin(x*4.2+cos(p.y*4.2+t*.75)*1.6)+cos(p.y*3.+cos(x*3.+t*.73)));gl_FragColor=vec4(.31,.73,.64,.19*light*exp(-s*7.)*(1.-smoothstep(7.,21.,length(p))));}'}));
 shafts.rotation.x=-pi/2;shafts.position.y=.28;reef.add(shafts);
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
  fish.visible=reef.visible=under;
  if(under){
   const d=Math.max(4.6,FW.depth(s.x,s.z));reef.position.y=-d;
   shafts.material.uniforms.t.value=t;shafts.material.uniforms.light.value=day;
   fish.children.forEach((g,i)=>{
    const a=t*.18+i*.075;
    g.position.set(4+4.3*Math.sin(a)+Math.sin(i*8)*1.8,-2.7+.67*Math.sin(i*6.9+t*.7),-4+1.4*Math.cos(a)+Math.cos(i*3.6)*1.6);
    g.rotation.y=a+.13*Math.sin(t*8+i);g.children[1].rotation.y=.33*Math.sin(10*t+i);
   });
  }
 }
 return {update};
};
})();
