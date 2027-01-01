'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
global.window=global;
global.FW=require('../src/simulation.js');
require('../vendor/three.js');
require('../shaders/air.js');
require('../shaders/surf.js');
global.makeReefMap=()=>new THREE.Texture();
require('../shaders/sea.js');
const u={detail:{value:1}};
const sea=createSea(new THREE.Scene(),u);
function run(rate){
 const s=FW.create(),boat=new THREE.Group();
 Object.assign(s,{x:-56500,z:-4400,rate,heading:4.75,heel:-.1,sog:6});
 const start=s.x;let maxHeave=0,maxAngle=0,maxShift=0;
 sea.update(s,1,boat,false);
 for(let k=1;k<=100;k++){
  const y=boat.position.y,orientation=boat.quaternion.clone(),offset=u.anchorUV.value.clone();
  s.x-=rate*3/30;
  sea.update(s,1+k*Math.min(2.4,Math.sqrt(rate))/30,boat,false);
  maxHeave=Math.max(maxHeave,Math.abs(y-boat.position.y));
  maxAngle=Math.max(maxAngle,orientation.angleTo(boat.quaternion));
  maxShift=Math.max(maxShift,u.anchorUV.value.distanceTo(offset));
  assert.equal(u.reefOffset.value.x,s.x%32);
  assert.ok(boat.matrixWorld.elements.every(Number.isFinite));
 }
 return {maxHeave,maxAngle,maxShift,travelled:start-s.x};
}
test('real-time ripples follow actual displacement',()=>{
 const r=run(1);assert.ok(Math.abs(r.maxShift-.1)<1e-6);assert.ok(r.maxHeave>0);
});
test('fast travel keeps local wave crossings continuous while the reef follows the chart',()=>{
 for(const rate of [1000,10000]){
  const r=run(rate);
  assert.equal(r.travelled,rate*10);
  assert.ok(r.maxShift<=.31);
  assert.ok(r.maxHeave<.14);
  assert.ok(r.maxAngle<.055);
 }
});
test('switching scenes clears persisted hull motion and moving texture offsets',()=>{
 const sample=()=>{
  const s=FW.create(),boat=new THREE.Group();
  sea.update(s,2,boat,false);
  return [...boat.matrixWorld.elements,...u.anchorUV.value.toArray(),...u.rippleDrift.value.toArray()];
 };
 const first=sample();run(10000);assert.deepEqual(sample(),first);
});
test('review prompts are synchronized in both builds',()=>{
 const text=fs.readFileSync(path.join(__dirname,'../quality/diagnostics.js'),'utf8');
 assert.deepEqual(JSON.parse(text.match(/const questions=(.*);/)[1]),require('../quality/questions.json'));
});
