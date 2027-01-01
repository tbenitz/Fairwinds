// The geometry cache uses world coordinates. Only rendering uses boat-local positions.
const {test}=require('node:test'),assert=require('node:assert/strict');
global.window=global;
require('../vendor/three.js');
require('../shaders/surf.js');
global.FW={shore:(x,z)=>x+5};
const u={detail:{value:1},seaState:{value:1}},scene=new THREE.Scene();
const surf=makeSurf(scene,u),camera=new THREE.PerspectiveCamera();
camera.position.set(3,1,0);
const rock={x:0,z:0,r:1,d:9,radii:[2,1.75,1.38,1,1,1,1,1,1,1,1.38,1.75]};
const coast={scanRocks:()=>[rock]};
const sample=(x,z)=>512*Math.floor((z+32)*8)+Math.floor((x+32)*8);
test('wet perimeter uses signed distance to the irregular rock contour',()=>{
 surf.field.fill([rock],-32,-32);
 const {dist,map}=surf.field;
 assert(dist[sample(1.5,0)]<0);
 assert(dist[sample(-1.5,0)]>0);
 assert(Math.abs(dist[sample(2.5,0)]-.56)<.06);
 assert(Math.abs(dist[sample(0,-2)]-.94)<.06);
 assert(map.image.data[4*sample(2.5,0)+1]>230);
 assert(map.image.data[4*sample(-1.5,0)+1]<25);
 assert.equal(map.image.data[4*sample(20,20)+3],0);
});
test('overlapping rocks keep both interiors and do not expose a seam',()=>{
 surf.field.fill([rock,{...rock,x:2}],-32,-32);
 for(let x=0;x<3.8;x+=.125)assert(surf.field.dist[sample(x,0)]<0);
});
test('sailing within the same tile keeps spray and foam anchored to the rocks',()=>{
 surf.update({x:0,z:0},camera,coast,'shore',true);
 const version=surf.field.map.version;
 assert(u.fieldLive.value&&surf.spray.visible&&surf.spray.geometry.drawRange.count>0);
 const start=u.fieldOrigin.value.clone();
 surf.update({x:1,z:.5},camera,{scanRocks:()=>[{...rock,x:-1,z:-.5}]},'shore',false);
 assert.equal(surf.field.map.version,version);
 assert.equal(start.x,u.fieldOrigin.value.x+1);
 assert.equal(start.y,u.fieldOrigin.value.y+.5);
 surf.update({x:0,z:0},camera,coast,'reef',false);
 assert(!surf.spray.visible&&!u.fieldLive.value);
 surf.update({x:200,z:0},camera,coast,'chase',false);
 assert(!surf.spray.visible&&!u.fieldLive.value);
});
