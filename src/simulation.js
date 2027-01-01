/* Fairwinds • Florida Keys passage model. No renderer or network required to sail.
 * Headings clockwise from true north (radians). X east, Z south, metres, knots, UTC ms.
 * The chart is an illustrative game world, unsuitable for real vessel navigation.
 */
(function (root) {
  'use strict';
  const { PI, sin, cos, atan2, abs, hypot, min, max, sqrt, exp } = Math;
  const TAU=2*PI, DEG=PI/180, KNOT=1852/3600, R=6371008.8, DAY=86400000;
  const clamp=(a,l=0,h=1)=>max(l,min(h,a)), mix=(a,b,t)=>a+(b-a)*t;
  const norm=a=>((a%TAU)+TAU)%TAU, wrap=a=>norm(a+PI)-PI;
  const range=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const lat0=24.5632, lon0=-81.8015, lonScale=R*DEG*cos(24.59*DEG);
  const coords=(x,z)=>({lat:lat0-z/(R*DEG),lon:lon0+x/lonScale});
  const project=(lat,lon)=>({x:(lon-lon0)*lonScale,z:(lat0-lat)*R*DEG});

  // Regional equal-scale chart for collision, great-circle distances & initial course for navigation.
  function distance(a,b){
    const p=coords(a.x,a.z), q=coords(b.x,b.z);
    const h=sin((q.lat-p.lat)*DEG/2)**2+cos(p.lat*DEG)*cos(q.lat*DEG)*sin((q.lon-p.lon)*DEG/2)**2;
    return 2*R*Math.asin(sqrt(clamp(h)));
  }
  function bearing(a,b){
    const p=coords(a.x,a.z),q=coords(b.x,b.z),v=p.lat*DEG,w=q.lat*DEG,dl=(q.lon-p.lon)*DEG;
    return norm(atan2(sin(dl)*cos(w),cos(v)*sin(w)-sin(v)*cos(w)*cos(dl)));
  }

  // Approximate landmarks, hand-shaped banks & islets. Origin just off Key West Bight.
  // Reference sites: keywesthistoricseaport.com/history/ and nps.gov/drto/.
  const islands=[];
  function island(name,type,p,rx,rz){
    const i={name,type,x:p.x,z:p.z,rx,rz,seed:islands.length+1};
    islands.push(i);
    return i;
  }
  const offset=(p,x,z)=>({x:p.x+x,z:p.z+z});
  const town=island('Key West','town',{x:1100,z:845},2300,900);
  const fort=island('Garden Key','fort',project(24.6279,-82.8732),170,140);
  const boca=island('Boca Grande Key','keys',project(24.53456,-82.00508),620,430);
  const mk=project(24.57194,-82.11944);
  const marquesas=island('Marquesas Keys','keys',offset(mk,50,-2550),1130,330);
  const light=island('Loggerhead Key','rocks',project(24.63332,-82.92058),110,420);
  const sunset=island('Sunset Key','keys',{x:-1170,z:245},235,177);
  island('Wisteria Island','keys',{x:-1190,z:-770},280,224);
  island('Fleming Key','keys',{x:950,z:-1490},375,1270);
  island('Woman Key','keys',project(24.52433,-81.97372),680,305);
  island('Ballast Key','rocks',project(24.52389,-81.96417),135,75);
  island('East Key','keys',offset(mk,2550,-180),540,1350);
  island('Entrance Key','keys',offset(mk,1090,1990),1240,475);
  island('West Key','keys',offset(mk,-2650,20),495,1300);
  island('Northwest Key','keys',offset(mk,-2080,-1820),430,390);
  island('Southwest Key','keys',offset(mk,-1740,1840),560,410);
  island('Bush Key','keys',offset(fort,700,-150),440,160);
  island('Long Key','rocks',offset(fort,1210,160),95,200);
  island('Hospital Key','rocks',offset(fort,2160,-2070),120,90);
  const ports=[
    {name:'Key West',x:0,z:0},
    {name:'Dry Tortugas',...offset(fort,170,140)},
    {name:'Boca Grande Key',...offset(boca,0,-535)},
    {name:'Marquesas Keys',...offset(marquesas,0,-450)},
    {name:'Loggerhead Key',...offset(light,180,20)},
    {name:'Sunset Key',...offset(sunset,0,-260)}
  ];

  function shoreFactor(angle,seed){
    const a=angle+2.04+0.718*(seed-1);
    return .992+.024*sin(3*a)+.013*sin(8*a)+.008*sin(17*a)+.004*sin(33*a);
  }
  function gap(i,x,z){
    const u=(x-i.x)/i.rx,v=(z-i.z)/i.rz;
    return (sqrt(u*u+v*v)-shoreFactor(atan2(v,u),i.seed))*min(i.rx,i.rz);
  }
  function shore(x,z){
    let d=Infinity;
    for(const i of islands){
      const u=(x-i.x)/i.rx,v=(z-i.z)/i.rz,r=min(i.rx,i.rz);
      const rho=sqrt(u*u+v*v);
      if((rho-1.041)*r<d) d=min(d,(rho-shoreFactor(atan2(v,u),i.seed))*r);
    }
    return d;
  }
  const depth=(x,z,d=shore(x,z))=>max(0,min(.065*d,5+.01*d,25+.002*d,70));
  const draftLimit=29; // 1.885 metres over the modeled sand shelf
  const safe=(x,z,d=shore(x,z))=>d>draftLimit && (d>35 || gap(town,x,z)>35);

  // Clip an entire segment against each expanded ellipse. Check actual shore samples
  // only in the narrow interval in which a grounding or a dock collision is possible.
  function clear(a,b,margin=0) {
    for(const i of islands){
      const u=(a.x-i.x)/i.rx,v=(a.z-i.z)/i.rz,dx=(b.x-a.x)/i.rx,dz=(b.z-a.z)/i.rz;
      const r=min(i.rx,i.rz),limit=i===town?35:draftLimit;
      const speed=dx*dx+dz*dz;
      const t=speed>0?-(u*dx+v*dz)/speed:0,tc=clamp(t);
      const d2=(u+dx*tc)**2+(v+dz*tc)**2;
      const bound=1.041+(limit+margin)/r;
      if(d2>bound*bound) continue;
      if(margin){
        const end=min(u*u+v*v,(u+dx)**2+(v+dz)**2);
        if(d2<min(end,bound*bound)-1e-9) return false;
      }
      const check=1.041+limit/r;
      if(d2>check*check) continue;
      const half=speed>0?sqrt(max(0,(check*check-(u+t*dx)**2-(v+t*dz)**2)/speed)):1;
      const lo=clamp(t-half),hi=clamp(t+half);
      const n=max(1,Math.ceil((hi-lo)*range(a,b)/3));
      for(let k=0;k<=n;k++){
        const f=mix(lo,hi,k/n);
        if(gap(i,mix(a.x,b.x,f),mix(a.z,b.z,f))<=limit) return false;
      }
    }
    return true;
  }

  // Visibility graph. Route turns are separate from requested stops and do not
  // interrupt fast-forward. A* visits only the island vertices needed for a leg.
  const vertices=[];
  for(const i of islands){
    const scale=1.115+226/min(i.rx,i.rz);
    for(let j=0;j<12;j++){
      const a=j*TAU/12,p=offset(i,i.rx*scale*cos(a),i.rz*scale*sin(a));
      if(shore(p.x,p.z)>145) vertices.push({...p,turn:true});
    }
  }
  function planLeg(a,b){
    if(clear(a,b,130)) return [b];
    const pts=[a,b,...vertices], n=pts.length, closed=new Uint8Array(n);
    const cost=new Float64Array(n).fill(Infinity), f=new Float64Array(n).fill(Infinity);
    const via=new Int32Array(n);
    cost[0]=f[0]=0;
    for(let pass=0;pass<n;pass++){
      let k=-1,best=Infinity;
      for(let j=0;j<n;j++) if(!closed[j]&&f[j]<best) {best=f[j];k=j;}
      if(k<0) break;
      if(k===1){
        const out=[];
        while(k!==0){out.unshift(pts[k]);k=via[k];}
        return out;
      }
      closed[k]=1;
      for(let j=1;j<n;j++) if(!closed[j]){
        const c=cost[k]+range(pts[k],pts[j]);
        if(c<cost[j] && clear(pts[k],pts[j],130)){
          cost[j]=c; f[j]=c+range(pts[j],b); via[j]=k;
        }
      }
    }
    return null;
  }
  function setRoute(s,points){
    const stops=[],plan=[];
    let from=s;
    for(const p of points){
      if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||!safe(p.x,p.z)){
        s.notice='Choose a waypoint in deeper water';
        return false;
      }
      const stop={x:p.x,z:p.z,name:p.name||'Waypoint'};
      const leg=planLeg(from,stop);
      if(!leg){s.notice='No clear route · add a stop in open water';return false;}
      stops.push(stop);
      plan.push(...leg);
      from=stop;
    }
    s.route=stops;
    s.plan=plan;
    s.tackSide=0;
    s.pilotMotor=false;
    if(!stops.length) s.auto=false;
    return true;
  }
  const path=s=>s.plan||s.route||[];

  // Approximate geocentric Sun (USNO) and lunar elements with principal perturbations.
  // Convert ecliptic -> equatorial -> local east, up, south; compensate lunar parallax.
  // aa.usno.navy.mil/faq/sun_approx and stjarnhimlen.se/comp/ppcomp.html
  function sky(s){
    const d=s.date/DAY-10957.5, {lat,lon}=coords(s.x,s.z), phi=lat*DEG;
    const h=(280.46061837+360.98564736629*d+lon)*DEG;
    const ob=(23.4393-.000000356*d)*DEG;
    const g=(357.529+.98560028*d)*DEG,q=(280.459+.98564736*d)*DEG;
    const sunLon=q+(1.915*sin(g)+.020*sin(2*g))*DEG;
    const L=(218.31645+13.17639648*d)*DEG,M=(134.9634+13.06499295*d)*DEG;
    const F=(93.2721+13.22935024*d)*DEG,E=2*(L-q);
    const lunarLon=L+DEG*(6.289*sin(M)+1.274*sin(E-M)+.658*sin(E)+.214*sin(2*M)
      -.186*sin(g)-.114*sin(2*F)+.059*sin(E-2*M)+.057*sin(E-M-g)+.053*sin(E+M));
    const lunarLat=DEG*(5.128*sin(F)+.28*sin(M+F)+.277*sin(M-F)+.173*sin(E-F)
      +.055*sin(E-M+F)+.046*sin(E-M-F)+.033*sin(E+F)+.017*sin(2*M+F));
    function horizon(l,b,parallax){
      const x=cos(b)*cos(l),v=cos(b)*sin(l);
      const y=v*cos(ob)-sin(b)*sin(ob),z=v*sin(ob)+sin(b)*cos(ob);
      const meridian=x*cos(h)+y*sin(h);
      const east=y*cos(h)-x*sin(h),up=meridian*cos(phi)+z*sin(phi)-parallax;
      const south=meridian*sin(phi)-z*cos(phi),len=hypot(east,up,south);
      return [east/len,up/len,south/len];
    }
    return {sun:horizon(sunLon,0,0),
      moon:horizon(lunarLon,lunarLat,6371/(385001-20905*cos(M)-3699*cos(E-M)-2956*cos(E))),
      phase:clamp(.5-.5*cos(lunarLon-sunLon)*cos(lunarLat)),sidereal:norm(h)};
  }

  // Weather uses game coordinates only. User-selected downloads are retained in
  // the serializable voyage, so accelerated crossings never issue fetches per tick.
  // Open-Meteo weather data (CC BY 4.0) interpolated in time and space.
  // https://open-meteo.com/en/docs and /en/docs/historical-weather-api
  const variables=['wind_speed_10m','wind_direction_10m','cloud_cover','precipitation',
    'wind_gusts_10m','temperature_2m','pressure_msl'];
  const dayString=ms=>new Date(ms).toISOString().slice(0,10);
  const pending=new WeakMap();
  async function weather(s,mode){
    const token={};
    pending.set(s,token);
    s.fallback='';
    if(mode==='forecast'||mode==='history'){
      const hist=mode==='history',date=hist?s.date:Date.now();
      const points=[{x:s.x,z:s.z}];
      for(let t=0;t<=1;t+=.25){
        const p={x:fort.x*t,z:fort.z*t};
        if(range(p,s)>5000)points.push(p);
      }
      const geo=points.map(p=>coords(p.x,p.z));
      const params=new URLSearchParams({
        latitude:geo.map(p=>p.lat.toFixed(4)).join(','),
        longitude:geo.map(p=>p.lon.toFixed(4)).join(','),
        wind_speed_unit:'kn',hourly:variables.join(','),timeformat:'unixtime',cell_selection:'sea',
        ...(hist?{start_date:dayString(date),end_date:dayString(min(date+3*DAY,Date.now()-DAY))}:{forecast_days:'5'})
      });
      const endpoint=hist?'https://archive-api.open-meteo.com/v1/archive':'https://api.open-meteo.com/v1/forecast';
      const control=new AbortController();
      const timer=setTimeout(()=>control.abort(),12000);
      try{
        if(hist&&(date<Date.UTC(1940,0,1)||date>Date.now()-DAY)) throw Error('date');
        const response=await fetch(endpoint+'?'+params,{signal:control.signal});
        if(!response.ok)throw Error('weather');
        const raw=await response.json();
        if(pending.get(s)!==token)return false;
        const cells=(Array.isArray(raw)?raw:[raw]).slice(0,points.length).map((cell,k)=>{
          const h=cell.hourly;
          return {...points[k],t0:h.time[0]*1000,rows:h.time.map((time,j)=>variables.map(v=>h[v]?.[j]))};
        });
        if(!sampleGrid(cells,date,s))throw Error('empty');
        s.date=date; s.grid=cells;
      }catch(error){
        if(pending.get(s)!==token)return false;
        s.notice=(error.message==='date'?'Choose a past date from 1940 through yesterday':'Weather unavailable')+' · using simulation';
        mode='dynamic';
        s.fallback='unavailable';
        s.grid=null;
      }finally{clearTimeout(timer);}
    }else s.grid=null;
    s.mode=mode;
    updateWeather(s);
    apparent(s);
    return !s.fallback;
  }
  function sampleGrid(cells,date,s){
    let weight=0,east=0,north=0,cloud=0,rain=0,gust=0,temp=0,pressure=0;
    for(const cell of cells){
      const hour=(date-cell.t0)/3600000;
      if(hour<0||hour>=cell.rows.length)continue;
      const k=Math.floor(hour),frac=hour-k;
      const dist2=(cell.x-s.x)**2+(cell.z-s.z)**2;
      if(dist2>6e9)continue;
      for(let n=0;n<=1;n++){
        const row=cell.rows[min(k+n,cell.rows.length-1)];
        if(!row||!row.slice(0,4).every(Number.isFinite))continue;
        const w=(n?frac:1-frac)/(1e6+dist2);
        weight+=w;
        east+=w*row[0]*sin(row[1]*DEG); north+=w*row[0]*cos(row[1]*DEG);
        cloud+=w*row[2]*.01; rain+=w*row[3]; gust+=w*(row[4]??row[0]);
        temp+=w*(row[5]??25);pressure+=w*(row[6]??1013);
      }
    }
    if(!weight)return null;
    return {windSpeed:hypot(east,north)/weight,windDir:norm(atan2(east,north)),
      cloud:clamp(cloud/weight),rain:clamp(sqrt(rain/weight/8)),fog:0,
      gust:gust/weight,temp:temp/weight,pressure:pressure/weight};
  }
  function updateWeather(s){
    const h=(s.date-Date.UTC(2026,4,30,20))/3600000;
    const season=cos((h/24+150)*TAU/365.2422), front=sin(h*.22+s.x/37000+s.z/42000);
    const tide=(h+s.x/45000)*TAU/12.42;
    const gust=sin(h*21+s.x*.002)*.48+sin(h*173+s.z*.006)*.34;
    let source='Simulated'+(s.fallback?' · '+s.fallback:'');
    let speed=14+front*1.8+gust,dir=33+9*sin(h*.39+s.z*.00008)+front*8;
    let cloud=.34+.08*front,rain=0,fog=0;
    if(s.mode==='storm'){
      speed=31+front*6+gust*4;dir=132+front*25+gust*9;cloud=.98;rain=.88+.11*front;fog=.35;
    }else if(s.mode==='calm'){speed=3+.6*front;cloud=.16;}
    else if(s.mode==='fog'){speed=6+gust;cloud=.7;fog=.91;}
    else if(s.mode!=='fair'){
      const squall=clamp((front+.43*sin(h*.52+s.x*.000025)-.82)*2);
      speed=13+season*2+front*4+gust*1.8+squall*14;
      dir=78+front*29+season*26+sin(h*.056)*50+gust*6+squall*40;
      cloud=clamp(.49+.23*front+.42*squall);rain=squall;fog=.28*squall;
    }
    let w={windSpeed:speed,windDir:norm(dir*DEG),cloud,rain,fog,
      gust:speed*1.27,temp:26-3.9*season+1.6*cos(h*.262)-4*rain,pressure:1016-3*front-18*rain};
    if(s.grid&&(s.mode==='forecast'||s.mode==='history')){
      const data=sampleGrid(s.grid,s.date,s);
      if(data){
        w=data;
        source=s.mode==='forecast'?'Forecast':'Historical';
        s.expiredAt=null;
      }else{
        source='Simulated · outside data';
        if(s.expiredAt==null){
          s.expiredAt=s.date;s.lastGrid=s.weather;
          s.notice='Outside weather coverage · switching to simulation';
        }
        const blend=clamp(abs(s.date-s.expiredAt)/3600000);
        if(s.lastGrid&&blend<1){
          for(const key of Object.keys(w)){
            const last=s.lastGrid[key];
            w[key]=key==='windDir'?norm(last+wrap(w[key]-last)*blend):mix(last,w[key],blend);
          }
        }
      }
    }
    // All currents, tides and sea state are synthetic, including with a weather grid.
    w.currentX=.32*sin(tide)+.18; w.currentZ=.25*cos(tide+.5);
    w.currentSpeed=hypot(w.currentX,w.currentZ);
    w.currentDir=norm(atan2(w.currentX,-w.currentZ));
    w.tide=.24*sin(tide)+.08*sin(h*.26);
    w.waveHeight=.09+.0037*w.windSpeed*w.windSpeed;
    w.source=source;
    s.weather=w;
  }

  // Approximate cruising-yacht polar. Fraction of potential speed vs true wind
  // angle. Coefficients are gameplay tuning, not a manufacturer's performance data.
  const polarTable=[[0,0],[30,0],[38,.4],[45,.69],[55,.82],[75,.94],[98,1],[120,.98],[145,.88],[180,.75]];
  function polar(angle){
    const a=abs(wrap(angle))/DEG;
    for(let i=1;i<polarTable.length;i++){
      const [lo,u]=polarTable[i-1], [hi,v]=polarTable[i];
      if(a<=hi)return mix(u,v,(a-lo)/(hi-lo));
    }
    return .75;
  }
  function apparent(s){
    const w=s.weather;
    s.trueAngle=wrap(w.windDir-s.heading);
    const f=w.windSpeed*cos(s.trueAngle)+s.speed,side=w.windSpeed*sin(s.trueAngle);
    s.windAngle=atan2(side,f); s.apparentSpeed=hypot(f,side);
    s.idealTrim=clamp((abs(s.windAngle)*.55-8*DEG)/(79*DEG),.025,1);
    if(s.autoTrim)s.trim=s.idealTrim;
  }
  function desiredSpeed(s){
    const wind=s.weather.windSpeed;
    const power=wind*sqrt(1-.8*clamp(s.reef));
    const trim=exp(-4.9*(s.trim-s.idealTrim)**2);
    const overpowered=clamp((power-20)/32);
    const sail=s.sails?7.65*Math.tanh(power/10)*polar(s.trueAngle)*trim*(1-.34*overpowered):0;
    return max(sail,s.engine||s.pilotMotor?5.6:0);
  }
  function leeway(s){
    return s.sails?-.054*sin(s.windAngle)*clamp(s.weather.windSpeed/14,0,1.6)*(1-s.reef*.55):0;
  }
  function halt(s,message){
    s.rate=1;s.speed=0;s.sog=0;s.yawRate=0;s.steer=0;
    s.anchor=true;s.auto=false;s.engine=false;s.pilotMotor=false;s.tackSide=0;
    s.notice=message;
  }
  function checkStop(s){
    if(!s.plan.length)return;
    const p=s.plan[0];
    if(range(s,p)>(p.turn?55:18))return;
    s.plan.shift();
    s.tackSide=0;
    if(p.turn)return;
    s.route.shift();
    if(!s.route.length)halt(s,'Arrived at '+p.name+' · anchored');
    else {s.rate=1;s.notice=p.name+' reached · next '+s.route[0].name;}
  }
  function steerPilot(s,gapNow,dt){
    let target=s.plan[0];
    if(!target){s.auto=false;return null;}
    if(s.replan<=0){
      s.replan=12;
      if(!clear(s,target,65)){
        if(!setRoute(s,s.route)){
          halt(s,'No clear route · anchored');return null;
        }
        target=s.plan[0];
      }
    }else s.replan-=dt;
    const dest=bearing(s,target), w=s.weather, dist=range(s,target);
    const drift=Math.asin(clamp((w.currentX*cos(dest)+w.currentZ*sin(dest))/max(2.5,s.speed),-.3,.3));
    const course=dest-drift-leeway(s), rel=wrap(course-w.windDir);
    const upwind=abs(rel)<(s.tackSide?53:44)*DEG;
    const tight=gapNow<365||dist<220;
    s.pilotMotor=!s.engine&&s.sails&&(w.windSpeed<2.1||upwind&&tight);
    if(!s.engine&&s.sails&&upwind&&!s.pilotMotor){
      // Tack on alternate laylines, preserving the chosen side across small gusts.
      if(!s.tackSide) s.tackSide=Math.sign(rel)||1;
      if(rel*s.tackSide < -22*DEG)s.tackSide*=-1;
      let aim=w.windDir+s.tackSide*51*DEG;
      const lead=min(dist,660);
      const open=angle=>clear(s,offset(s,lead*sin(angle),-lead*cos(angle)),105);
      if(gapNow<870&&!open(aim)){
        if(open(w.windDir-s.tackSide*51*DEG)){
          s.tackSide*=-1;
          aim=w.windDir+s.tackSide*51*DEG;
        }else s.pilotMotor=true;
      }
      if(!s.pilotMotor)return aim;
    }
    s.tackSide=0;
    return course;
  }
  function advance(s,dt,shoreNow){
    const w=s.weather;
    const previousDanger=w.windSpeed>27||w.rain>.76;
    s.date+=dt*1000;
    updateWeather(s);
    const danger=s.weather.windSpeed>27||s.weather.rain>.76;
    if(danger&&!previousDanger&&s.rate>1){
      s.rate=1; s.notice='Squall ahead · back to 1×';
    }
    if(s.anchor){
      s.sog=s.speed=s.yawRate=0;s.pilotMotor=false;
      s.heel*=exp(-dt/2);
      return;
    }
    checkStop(s);
    if(s.anchor)return;
    if(abs(s.steer)>.001&&s.auto){s.auto=false;s.notice='Manual helm';}
    if(!s.auto){s.tackSide=0;s.pilotMotor=false;s.replan=0;}
    const aim=s.auto?steerPilot(s,shoreNow,dt):null;
    if(s.anchor)return;
    const err=aim==null?0:wrap(aim-s.heading);
    const maxYaw=(3.2+min(s.speed,7)*1.7)*DEG;
    const rudder=aim==null?clamp(s.steer,-1,1):clamp(err/(maxYaw*1.55),-1,1);
    s.rudder=rudder;
    s.yawRate=mix(s.yawRate,rudder*maxYaw,1-exp(-dt/.67));
    let turn=s.yawRate*dt;
    if(aim!=null&&dt>.6&&abs(turn)>abs(err)){turn=err;s.yawRate=0;}
    s.heading=norm(s.heading+turn);
    apparent(s);
    const desired=desiredSpeed(s)*(1-.18*abs(rudder));
    const tau=desired>s.speed?8:5;
    const old=s.speed;
    s.speed=mix(s.speed,desired,1-exp(-dt/tau));
    const average=desired+(old-desired)*tau*(1-exp(-dt/tau))/dt;
    const load=s.sails?sin(s.windAngle)*clamp((s.apparentSpeed/18)**2,0,2)*(1-.85*s.reef)*polar(s.trueAngle):0;
    s.heel=mix(s.heel,-.285*load,1-exp(-dt/2.2));
    const course=s.heading+leeway(s);
    const dx=average*sin(course)+s.weather.currentX,dz=-average*cos(course)+s.weather.currentZ;
    const next=offset(s,dx*KNOT*dt,dz*KNOT*dt);
    const d=shore(next.x,next.z);
    if(!safe(next.x,next.z,d)||!clear(s,next)){
      // Leave the hull on the wet side of the last clear position, bow toward the channel.
      s.heading=norm(atan2(shore(s.x+2,s.z)-shore(s.x-2,s.z),shore(s.x,s.z-2)-shore(s.x,s.z+2)));
      halt(s,'Shallow water · anchored facing open water');
      return;
    }
    const target=s.plan[0];
    const closeToStop=target&&!target.turn&&range(s,target)>65&&range(next,target)<=65;
    if(s.rate>1&&(shoreNow>98&&d<=98||closeToStop)){
      s.rate=1;s.notice=closeToStop?'Final approach · back to 1×':'Near shore · back to 1×';
    }
    s.sog=hypot(dx,dz);s.course=norm(atan2(dx,-dz));
    s.distance+=range(s,next);s.x=next.x;s.z=next.z;
    if(!s.trail.length||range(s.trail[s.trail.length-1],s)>110){
      s.trail.push(next);
      if(s.trail.length>1800)s.trail.splice(0,250);
    }
    checkStop(s);
  }
  function step(s,realSeconds){
    if(!(realSeconds>=0&&Number.isFinite(realSeconds)))return;
    let left=realSeconds;
    while(left>1e-9){
      const rate=clamp(s.rate,1,10000), d=shore(s.x,s.z);
      const maxStep=rate<=10?.1:rate<=100?.5:rate<=1000?3:18;
      const turnLimit=abs(s.steer)>.001||abs(s.yawRate)>.025?1:maxStep;
      const approach=s.plan.length?max(.35,range(s,s.plan[0])*.04):maxStep;
      const dt=s.anchor?min(left*rate,120):min(left*rate,maxStep,turnLimit,approach,max(.35,d*.028));
      left-=dt/rate;
      advance(s,dt,d);
    }
    if(!realSeconds)updateWeather(s);
    apparent(s);
  }
  function create(startIndex=0,endIndex=1){
    const p=ports[startIndex]||ports[0], end=ports[endIndex]||ports[1];
    const s={x:p.x,z:p.z,heading:0,speed:5.6,sog:5.6,course:0,heel:0,steer:0,rudder:0,
      trim:.5,autoTrim:true,sails:true,reef:0,engine:false,anchor:false,auto:true,
      pilotMotor:false,yawRate:0,tackSide:0,replan:0,distance:0,
      route:[],plan:[],trail:[{x:p.x,z:p.z}],date:Date.UTC(2026,4,30,20),rate:1,
      mode:'fair',weather:null,grid:null,notice:'',startIndex,endIndex};
    setRoute(s,p===end?[]:[end]);
    s.heading=s.course=bearing(s,s.plan[0]||ports[1]);
    updateWeather(s);
    apparent(s);
    s.heel=-.13*sin(s.windAngle);
    return s;
  }
  const FW={create,step,setRoute,path,weather,sky,coords,project,bearing,distance,wrap,
    shoreFactor,shore,depth,islands,ports,polar};
  root.shoreFactor=shoreFactor;
  root.FW=FW;
  if(typeof module!=='undefined'&&module.exports)module.exports=FW;
})(typeof window!=='undefined'?window:globalThis);
