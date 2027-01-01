'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../src/simulation.js');
const DEG=Math.PI/180;
const near=(actual,expected,tolerance)=>assert.ok(Math.abs(actual-expected)<=tolerance,
  actual+' differs from '+expected+' by more than '+tolerance);
const clone=s=>JSON.parse(JSON.stringify(s));

function offshore(){
  const s=F.create();
  Object.assign(s,{x:-65200,z:-3700,auto:false,heading:270*DEG,trail:[]});
  F.setRoute(s,[]);
  F.step(s,0);
  return s;
}

test('chart anchors and geodesic distance match the Keys corridor',()=>{
  const start=F.ports[0],end=F.ports[1];
  assert.ok(F.depth(start.x,start.z)>2);
  near(F.distance(start,end)/1852,58.54,.2);
  near(F.bearing(start,end)/DEG,274,.3);
  for(const p of F.ports){
    const geo=F.coords(p.x,p.z),q=F.project(geo.lat,geo.lon);
    near(q.x,p.x,1e-6);near(q.z,p.z,1e-6);
    assert.ok(F.depth(p.x,p.z)>1.9);
  }
  for(const i of F.islands){
    assert.equal(F.depth(i.x,i.z),0);
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,r=F.shoreFactor(a,i.seed);
      near(F.shore(i.x+i.rx*Math.cos(a)*r,i.z+i.rz*Math.sin(a)*r),0,.0001);
    }
  }
});

test('Sun and Moon are unit directions with night, day and lunar phase changes',()=>{
  const s=F.create();
  s.date=Date.UTC(2026,4,31,5,30);
  let a=F.sky(s);
  near(Math.hypot(...a.sun),1,1e-9);near(Math.hypot(...a.moon),1,1e-9);
  assert.ok(a.sun[1]<-.6 && a.moon[1]>.5 && a.phase>.97);
  s.date+=12*3600000;
  assert.ok(F.sky(s).sun[1]>.98);
  s.date=Date.UTC(2026,5,15,5,30);
  assert.ok(F.sky(s).phase<.03);
});

test('windward stall, beam reach, trim error, reefing and auxiliary drive',()=>{
  const s=offshore();
  function sail(angle,changes){
    const p=Object.assign(clone(s),{speed:0,heading:s.weather.windDir-angle*DEG},changes);
    F.step(p,32);
    return p;
  }
  const beam=sail(90), stalled=sail(0);
  assert.ok(beam.speed>5 && beam.heel<0 && stalled.speed<.1);
  assert.ok(sail(-90).heel>0);
  assert.ok(sail(90,{reef:.65}).speed<beam.speed);
  assert.ok(sail(90,{autoTrim:false,trim:1}).speed<beam.speed*.5);
  assert.ok(sail(90,{sails:false}).speed===0);
  assert.ok(sail(0,{sails:false,engine:true}).speed>5);
});

test('simulation clock at every rate and anchored position under wind and current',()=>{
  const s=offshore();
  s.anchor=true;
  const x=s.x,z=s.z;
  for(const rate of [1,2,5,10,25,50,100,250,500,1000,2500,5000,10000]){
    const start=s.date;
    s.rate=rate;
    F.step(s,.25);
    near(s.date-start,250*rate,.1);
    assert.equal(s.x,x);assert.equal(s.z,z);assert.equal(s.speed,0);
  }
});

test('manual input cancels pilot, and a JSON save resumes deterministically',()=>{
  const s=F.create();
  const initial=s.heading;
  s.steer=1;
  F.step(s,2);
  assert.ok(!s.auto&&s.heading>initial);
  s.steer=0;
  const resumed=clone(s);
  F.step(s,4.33);F.step(resumed,4.33);
  assert.deepEqual(resumed,s);
});

test('high-speed manual course slows, then grounds safely before the smallest rock',()=>{
  const s=offshore(),rock=F.islands.find(i=>i.name==='Ballast Key');
  Object.assign(s,{x:rock.x,z:rock.z+450,heading:0,sails:false,engine:true,rate:10000});
  F.step(s,1);
  assert.equal(s.rate,1);assert.ok(s.z>rock.z && !s.anchor);
  s.rate=10000;
  F.step(s,1);
  assert.ok(s.anchor && s.z>rock.z && F.depth(s.x,s.z)>1.8);
  assert.equal(s.rate,1);
});

test('all directed port pairs arrive with no land crossings or skipped destinations',()=>{
  for(let i=0;i<F.ports.length;i++)for(let j=0;j<F.ports.length;j++)if(i!==j){
    const s=F.create(i,j);
    let slowed=false;
    for(let frame=0;frame<400&&!s.anchor;frame++){
      s.rate=10000;
      F.step(s,.05);
      if(s.rate===1&&!s.anchor)slowed=true;
      assert.ok(F.depth(s.x,s.z)>1.8);
    }
    assert.ok(slowed && s.anchor && !s.auto && s.route.length===0 && s.rate===1,
      F.ports[i].name+' → '+F.ports[j].name+': '+s.notice);
    assert.ok(F.distance(s,F.ports[j])<19);
  }
});

test('multi-stop routing rejects dry points, follows detours, tacks upwind and stops in sequence',async()=>{
  const s=F.create(1,0);
  await F.weather(s,'dynamic');
  assert.equal(F.setRoute(s,[F.islands[0]]),false);
  assert.equal(s.route[0].name,'Key West');
  assert.ok(F.setRoute(s,[F.ports[3],F.ports[0]]));
  assert.ok(F.path(s).length>s.route.length);
  const visited=[],tacks=new Set();
  for(let k=0;k<400&&!s.anchor;k++){
    const before=s.route.length;
    s.rate=10000;F.step(s,.05);
    if(s.tackSide)tacks.add(s.tackSide);
    if(before!==s.route.length){
      assert.equal(s.rate,1);
      visited.push(F.ports.filter(p=>F.distance(p,s)<19)[0]?.name);
    }
  }
  assert.deepEqual(visited,['Marquesas Keys','Key West']);
  assert.equal(tacks.size,2);
});

test('hourly weather follows UTC, interpolates across north, expires and labels fallback',async t=>{
  const s=F.create();
  const date=s.date;
  t.mock.method(globalThis,'fetch',async url=>{
    const req=new URL(url);
    assert.equal(req.hostname,'archive-api.open-meteo.com');
    assert.equal(req.searchParams.get('wind_speed_unit'),'kn');
    assert.equal(req.searchParams.get('start_date'),'2026-05-30');
    return {ok:true,json:async()=>({hourly:{
      time:[date/1000,date/1000+3600],
      wind_speed_10m:[12,12],wind_direction_10m:[350,10],cloud_cover:[30,90],precipitation:[0,4]
    }})};
  });
  s.date+=1800000;
  assert.ok(await F.weather(s,'history'));
  assert.equal(s.weather.source,'Historical');
  near(s.weather.cloud,.6,.001);
  near(F.wrap(s.weather.windDir),0,.001);
  near(s.weather.windSpeed,12*Math.cos(10*DEG),.001);
  s.date+=24*3600000;F.step(s,0);
  assert.match(s.weather.source,/Simulated/);
});

test('failed forecast request stays playable and never reports real data',async t=>{
  const s=F.create();
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline');});
  assert.equal(await F.weather(s,'forecast'),false);
  assert.equal(s.mode,'dynamic');assert.match(s.weather.source,/Simulated/);
  F.step(s,1);
  assert.ok(s.speed>0);
});
