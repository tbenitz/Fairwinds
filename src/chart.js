/* Fairwinds chart. Draft edits stay separate from the live course until applied. */
(() => {
  'use strict';
  const NM=1852,deg=Math.PI/180;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const nm=m=>(m/NM).toFixed(m<1852?2:1)+' nm';
  const heading=a=>String(Math.round(a/deg+360)%360).padStart(3,'0')+'°';
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
  const pathIcon=(d)=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  const close=pathIcon('M6 6L18 18M18 6L6 18');
  const arrow=pathIcon('M12 3v18M6 9l6-6 6 6');
  const iconFollow=pathIcon('M12 3L4 21l8-4 8 4z');
  const iconFit=pathIcon('M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5');
  const search=pathIcon('M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0');
  const css=`
  #panel.chart .head{margin-bottom:12px}
  #panel.chart .chartInfo{display:flex;align-items:center;gap:15px;font-size:12px;color:var(--soft);margin-left:auto;margin-right:10px}
  .chartInfo span,.chartControls,.portLookup,#chartStops{display:flex;align-items:center;gap:6px}
  .chartInfo i{color:var(--teal)}.chartInfo b{color:white;font-weight:550}
  .chartControls{gap:9px;flex-wrap:wrap;margin-bottom:11px}
  .portLookup{position:relative;flex:1;min-width:148px;max-width:340px}
  .portLookup>svg{position:absolute;left:11px;color:var(--soft);pointer-events:none}
  #panel.chart #portQuery{padding-left:36px}
  #portResults{position:absolute;left:0;top:calc(100% + 4px);z-index:2;background:#092b3d;border:1px solid var(--line);border-radius:10px;overflow:auto;max-height:min(250px,40vh);box-shadow:0 10px 30px #07182077;width:max(100%,228px)}
  #portResults button,#portResults div{width:100%;display:flex;justify-content:space-between;text-align:left;padding:10px 12px;font-size:13px}
  #portResults button:hover,#portResults button:focus{background:#183f52}
  #portResults span{font-size:12px;color:var(--soft);font-weight:400}
  .chartControls .btn{white-space:nowrap;min-height:38px}
  #chartMode{display:flex;gap:5px}
  #chartHint{color:var(--soft);font-size:12px;flex:1;min-width:165px;margin-left:5px}
  #chartHint.warn{color:var(--gold)}
  #chartCursor{position:absolute;bottom:10px;left:11px;pointer-events:none;color:#e2fafa;font-size:11px;background:#062130d9;border-radius:6px;padding:6px 9px;font-variant-numeric:tabular-nums}
  #panel.chart .zoom button.active{color:var(--teal);box-shadow:inset 0 0 0 1px var(--teal)}
  #chartStops{overflow:auto;flex-shrink:0;white-space:nowrap;min-height:37px;margin-top:9px;font-size:12px;color:var(--soft);scrollbar-width:thin}
  #chartStops>button{padding:6px 8px;border-radius:7px;background:#ffffff0f;color:white;font-size:12px;gap:6px}
  #chartStops button:last-child{color:var(--gold)}
  #chartStops>button svg{width:13px;height:13px}
  #chartStops>button:hover{background:#dc786a2a}
  #chartStops strong{font-weight:600;color:var(--teal)}
  #panel.chart #mapFoot{margin-top:6px;gap:8px}
  #panel.chart #routeText{flex:1;margin:0;font-size:13px;min-width:190px;font-variant-numeric:tabular-nums}
  #routeText b{font-size:16px;color:white;font-weight:600;margin-right:9px}
  #panel #chartNote{opacity:.83;font-size:11px}
  @media(max-width:850px){#chartHint{display:none}#panel.chart .chartInfo{gap:7px;margin-right:0}.chartInfo span{gap:3px}
    .portLookup{max-width:none}#chartHint.warn{display:block;flex-basis:100%;margin:0}}
  @media(max-width:690px){#panel.chart .head{flex-wrap:wrap;row-gap:6px}
    #panel.chart .chartInfo{display:flex;justify-content:space-between;width:100%;order:3;font-size:10px;gap:2px}
    #panel.chart .chartInfo svg{width:12px;height:12px}
    #panel.chart h2{font-size:22px}
    #chartMode .btn,#panel.chart .head .btn{font-size:12px;padding:6px 8px;min-height:34px}
    #panel.chart .head .btn{margin-left:auto}
    #panel.chart #routeText{flex-basis:100%}
    #panel.chart #mapFoot button{flex:auto}
    #panel.chart #mapFoot button.primary{flex:2}
    #panel.chart .zoom{top:8px;right:8px;gap:4px}
    #panel.chart .zoom button{width:31px;height:31px}
    #panel.chart #chartCursor{font-size:10px;padding:4px;left:6px;bottom:6px;max-width:calc(100% - 79px)}
    #panel.chart #chartNote{font-size:10px}
    #panel.chart .head{margin-bottom:8px}}
  @media(max-width:490px){#chartMode{width:100%}#chartMode button{flex:1}.chartControls{gap:6px;margin-bottom:7px}}
  `;
  const contours=[[40,'#0c3c52'],[25,'#104b60'],[12,'#145d6d'],[6,'#18717b'],[3,'#26898a'],[1.85,'#488f8b'],[0,'#ddce9e']];
  // Use the same hand-shaped shoreline and invert the simulation's depth function.
  const edges=FW.islands.map(i=>Array.from({length:128},(_,k)=>{
    const angle=k*Math.PI/64;
    return [Math.cos(angle)*i.rx,Math.sin(angle)*i.rz,FW.shoreFactor(angle,i.seed)];
  }));
  function nice(target){
    const power=10**Math.floor(Math.log10(target)),n=target/power;
    return (n>=5?5:n>=2?2:1)*power;
  }
  const copy=points=>points.map(({x,z,name})=>({x,z,name}));
  window.showChart=function(app){
    const panel=document.querySelector('#panel');
    panel.innerHTML=`<style>${css}</style>
      <div class="head between"><h2>Passage chart</h2>
        <div class="chartInfo">
        <span><i id="windDirIcon">${arrow}</i>Wind from <b id="chartWind"></b></span>
        <span><i id="currentIcon">${arrow}</i>Current to <b id="chartCurrent"></b></span>
        </div>
        <button class="btn" id="newVoyage">New voyage</button>
        <button class="close" data-close aria-label="Close chart" title="Close without applying">${close}</button>
      </div>
      <div class="chartControls">
        <div class="portLookup">${search}<input type="text" id="portQuery" placeholder="Find port or anchorage" aria-label="Find port or anchorage" autocomplete="off">
          <div id="portResults" hidden></div>
        </div>
        <div id="chartMode">
          <button class="btn" id="destinationMode">Set destination</button>
          <button class="btn" id="waypointMode">+ Waypoint</button>
        </div>
        <span id="chartHint" role="status"></span>
      </div>
      <div class="mapBox">
        <canvas id="map" aria-label="Florida Keys route planner. Select an anchorage or click the water. Drag to move, scroll to zoom."></canvas>
        <div id="chartCursor"></div>
        <div class="zoom">
          <button id="zoomIn" title="Zoom in" aria-label="Zoom in">+</button>
          <button id="zoomOut" title="Zoom out" aria-label="Zoom out">−</button>
          <button id="followBoat" title="Follow yacht" aria-label="Follow yacht">${iconFollow}</button>
          <button id="fitChart" title="Show region and route" aria-label="Show region and route">${iconFit}</button>
        </div>
      </div>
      <div id="chartStops" aria-label="Planned stops"></div>
      <div id="mapFoot">
        <p id="routeText"></p>
        <button class="btn" id="undoStop">Undo</button>
        <button class="btn" id="clearStops">Clear</button>
        <button class="btn primary" id="sailRoute">Start autopilot</button>
      </div>
      <p id="chartNote">Drag to pan and scroll to zoom. Gold shows the planned course. The turquoise line marks your track. Depths are simulated. For play only.</p>`;
    const el=id=>panel.querySelector('#'+id);
    const canvas=el('map'),c=canvas.getContext('2d'),query=el('portQuery'),results=el('portResults');
    let stops=copy(app.s.route),plan=FW.path(app.s),history=[],dirty=false,insert=false,editOrigin=null;
    let scale=0,cx=0,cz=0,W=0,H=0,dpr=1,following=false,autoFit=true,hover=null,targets=[];
    let invalid=false,warning='';
    const screen=p=>({x:W/2+(p.x-cx)*scale,y:H/2+(p.z-cz)*scale});
    const pos=(x,y)=>({x:cx+(x-W/2)/scale,z:cz+(y-H/2)/scale});
    const hit=(x,y)=>targets.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
    const control=(id,on)=>{el(id).classList.toggle('active',on);el(id).setAttribute('aria-pressed',String(on));};
    function updateMode(){
      if(!stops.length)insert=false;
      control('destinationMode',!insert);control('waypointMode',insert);
      el('waypointMode').disabled=!stops.length;
      el('chartHint').textContent=warning||(insert?'Select a point to visit before your destination.':'Choose a port or click the water to set your destination.');
      el('chartHint').classList.toggle('warn',!!warning);
    }
    function updateStops(){
      updateMode();
      const list=el('chartStops');
      list.innerHTML='<strong>Your yacht</strong>';
      if(!stops.length)list.append(' · No destination selected');
      stops.forEach((p,i)=>{
        const b=document.createElement('button');
        b.textContent=(i+1)+'. '+p.name;
        b.insertAdjacentHTML('beforeend',close);
        b.title='Remove '+p.name;
        b.onclick=()=>edit(stops.filter((_,index)=>index!==i));
        list.append('›',b);
      });
      list.scrollLeft=list.scrollWidth;
      el('clearStops').disabled=!stops.length;
      el('undoStop').disabled=!history.length;
      el('sailRoute').textContent=stops.length?'Start autopilot':'Clear route';
      el('sailRoute').disabled=invalid||(!stops.length&&!app.s.route.length);
    }
    function preview(points){
      const trial={x:app.s.x,z:app.s.z};
      if(!FW.setRoute(trial,points)){
        warning=trial.notice;updateMode();return false;
      }
      plan=FW.path(trial);editOrigin=trial;
      warning='';invalid=false;
      return true;
    }
    function edit(points,undo=false){
      if(!preview(points))return;
      if(!undo)history.push(copy(stops));
      stops=points;dirty=true;
      updateStops();render();
    }
    function choose(point){
      const p={x:point.x,z:point.z,name:point.name||(insert?'Waypoint':'Destination')};
      const next=copy(stops);
      if(insert)next.splice(next.length-1,0,p);
      else next.splice(Math.max(0,next.length-1),1,p);
      if(next.some((v,i)=>dist(v,i?next[i-1]:app.s)<22)){
        warning='Choose a point farther from the last stop.';updateMode();return;
      }
      edit(next);
    }
    function searchPorts(){
      results.replaceChildren();
      const text=query.value.trim().toLowerCase();
      for(const p of FW.ports){
        if(!p.name.toLowerCase().includes(text))continue;
        const b=document.createElement('button'),m=document.createElement('span');
        b.textContent=p.name;m.textContent=nm(FW.distance(app.s,p));b.append(m);
        b.onclick=()=>{
          results.hidden=true;query.value='';choose(p);
          const q=screen(p);
          if(q.x<30||q.y<30||q.x>W-30||q.y>H-30)fit();
        };
        results.append(b);
      }
      if(!results.childElementCount)results.innerHTML='<div>No matching port</div>';
      results.hidden=false;
    }
    query.oninput=query.onfocus=query.onclick=searchPorts;
    query.onkeydown=e=>{
      if(e.key==='Enter'){results.querySelector('button')?.click();query.blur();}
      if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus();}
      if(e.key==='Escape'&&!results.hidden){e.stopPropagation();results.hidden=true;query.blur();}
    };
    query.parentElement.onfocusout=e=>{
      if(!query.parentElement.contains(e.relatedTarget))results.hidden=true;
    };
    el('newVoyage').onclick=()=>app.open('voyage');
    el('destinationMode').onclick=()=>{warning='';insert=false;updateMode();};
    el('waypointMode').onclick=()=>{warning='';insert=true;updateMode();};
    el('undoStop').onclick=()=>{if(history.length)edit(history.pop(),true);};
    el('clearStops').onclick=()=>edit([]);
    el('sailRoute').onclick=()=>{
      const s=app.s;
      if(!FW.setRoute(s,stops)){warning=s.notice;updateMode();return;}
      s.rate=1;
      s.endIndex=FW.ports.findIndex(p=>stops.length&&dist(p,stops[stops.length-1])<1);
      if(stops.length){
        s.auto=true;s.anchor=false;s.steer=0;s.replan=0;
        if(!s.engine&&!s.sails)s.sails=true;
        app.paused=false;
      }
      s.notice='';app.close();
      app.toast(stops.length?'Autopilot to '+stops[stops.length-1].name:'Route cleared · manual helm');
    };

    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(2,window.devicePixelRatio||1);
      if(w!==W||h!==H||r!==dpr){
        W=w;H=h;dpr=r;
        canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
        c.setTransform(r,0,0,r,0,0);
        if(autoFit)fitBounds();
      }
    }
    function fitBounds(){
      const points=[...FW.ports,...stops,app.s,...plan],x=points.map(p=>p.x),z=points.map(p=>p.z);
      const x0=Math.min(...x),x1=Math.max(...x),z0=Math.min(...z),z1=Math.max(...z);
      cx=(x0+x1)/2;cz=(z0+z1)/2;
      scale=Math.max(.0001,Math.min((W-Math.min(184,.24*W))/(x1-x0),(H-Math.min(140,.32*H))/(z1-z0)));
    }
    function fit(){following=false;autoFit=true;fitBounds();render();}
    function zoom(f,x=W/2,y=H/2){
      autoFit=false;
      if(following){x=W/2;y=H/2;}
      const before=pos(x,y);
      scale=clamp(scale*f,Math.min(.0004,W/350000),2.5);
      const after=pos(x,y);cx+=before.x-after.x;cz+=before.z-after.z;
      render();
    }
    el('zoomIn').onclick=()=>zoom(1.8);
    el('zoomOut').onclick=()=>zoom(1/1.8);
    el('fitChart').onclick=fit;
    el('followBoat').onclick=()=>{
      following=!following;
      if(following){autoFit=false;scale=Math.max(scale,W/5600);}
      render();
    };
    const local=e=>{const box=canvas.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top};};
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();
      const p=local(e);
      zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?20:1),-360,360)*.0028),p.x,p.y);
    },{passive:false});
    const fingers=new Map();
    let moved=false,origin;
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      origin=local(e);fingers.set(e.pointerId,origin);
      canvas.setPointerCapture(e.pointerId);
      moved=fingers.size>1;
    };
    canvas.onpointermove=e=>{
      const p=local(e),last=fingers.get(e.pointerId);
      hover=p;
      if(!last){readout();return;}
      if(fingers.size===2){
        const other=[...fingers.entries()].find(([id])=>id!==e.pointerId)[1];
        const len=q=>Math.max(10,Math.hypot(q.x-other.x,q.y-other.y));
        fingers.set(e.pointerId,p);
        zoom(len(p)/len(last),(p.x+other.x)/2,(p.y+other.y)/2);
        return;
      }
      if(!moved&&Math.hypot(p.x-origin.x,p.y-origin.y)<5)return;
      moved=true;following=false;autoFit=false;
      cx-=(p.x-last.x)/scale;cz-=(p.y-last.y)/scale;
      fingers.set(e.pointerId,p);render();
    };
    canvas.onpointerup=e=>{
      if(!fingers.delete(e.pointerId))return;
      if(!moved){
        const {x,y}=local(e),label=hit(x,y);
        choose(label?.point||pos(x,y));
      }
      if(!fingers.size){hover=null;readout();}
    };
    canvas.onpointercancel=e=>{fingers.delete(e.pointerId);moved=true;};
    canvas.onpointerleave=()=>{hover=null;readout();};

    function readout(){
      const target=hover&&hit(hover.x,hover.y);
      canvas.style.cursor=fingers.size?'grabbing':target?'pointer':'crosshair';
      const p=target?.point||(hover?pos(hover.x,hover.y):app.s);
      const {lat,lon}=FW.coords(p.x,p.z),d=FW.depth(p.x,p.z);
      el('chartCursor').textContent=(app.paused?'Paused  ·  ':app.s.rate>1?app.s.rate.toLocaleString('en-US')+'×  ·  ':'')+(target?.point.name||(!hover?'Yacht':''))+
        (target||!hover?'  ·  ':'')+Math.abs(lat).toFixed(3)+'°'+(lat<0?'S':'N')+'  '+
        Math.abs(lon).toFixed(3)+'°'+(lon<0?'W':'E')+'  ·  '+(d?'~'+d.toFixed(1)+' m':'Land');
    }
    function stats(){
      const s=app.s,w=s.weather;
      el('chartWind').textContent=heading(w.windDir)+' · '+w.windSpeed.toFixed(1)+' kt';
      el('chartCurrent').textContent=heading(w.currentDir)+' · '+w.currentSpeed.toFixed(1)+' kt';
      el('windDirIcon').style.transform='rotate('+(w.windDir+Math.PI)+'rad)';
      el('currentIcon').style.transform='rotate('+w.currentDir+'rad)';
      let d=0,p=s;
      for(const q of plan){d+=FW.distance(p,q);p=q;}
      const kt=s.sog>.4?s.sog:5.6,minutes=Math.max(1,Math.round(d*60/(NM*kt)));
      const duration=(minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60)+'m';
      el('routeText').innerHTML=invalid?'Choose another waypoint':
        !plan.length?'<b>'+nm(s.distance)+'</b> sailed':
        '<b>'+nm(d)+'</b> ~'+duration+' at '+kt.toFixed(1)+' kt · ETA '+clock.format(s.date+minutes*60000);
      readout();
    }
    function line(x0,y0,x1,y1,color,width=1){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    }
    function text(content,x,y,size,col,align='center',weight=500){
      c.font=weight+' '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(content,x,y);
    }
    function dot(x,y,r,fill,stroke,width=1){
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);
      c.fillStyle=fill;c.fill();
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
    }
    function bathymetry(){
      c.fillStyle='#0b334a';c.fillRect(0,0,W,H);
      for(const [depth,color] of contours){
        const d=Math.max(depth/.065,(depth-5)*100,(depth-25)*500);
        for(let k=0;k<FW.islands.length;k++){
          const i=FW.islands[k],p=screen(i),extra=d/Math.min(i.rx,i.rz);
          if(Math.abs(p.x-W/2)>W/2+i.rx*scale*(1.05+extra)||
             Math.abs(p.y-H/2)>H/2+i.rz*scale*(1.05+extra))continue;
          c.beginPath();
          for(const [dx,dz,r] of edges[k])c.lineTo(p.x+dx*(r+extra)*scale,p.y+dz*(r+extra)*scale);
          c.closePath();c.fillStyle=color;c.fill();
          c.strokeStyle=d===0?'#fbedbe':'#8de0cc33';c.lineWidth=d===0?1:.7;c.stroke();
          if(!d&&Math.min(i.rx,i.rz)*scale>28){
            text(i.name,p.x,p.y,11,'#223a38','center',650);
          }
        }
      }
    }
    function grid(){
      const a=pos(0,0),b=pos(W,H),p=FW.coords(a.x,a.z),q=FW.coords(b.x,b.z);
      const step=nice(208/(111000*scale));
      const digits=Math.max(1,-Math.floor(Math.log10(step)));
      for(let lon=Math.ceil(p.lon/step)*step;lon<q.lon;lon+=step){
        const x=screen(FW.project(p.lat,lon)).x;
        line(x,0,x,H,'#aad8d71c');
        if(x>50&&x<W-72)text(Math.abs(lon).toFixed(digits)+'°'+(lon<0?'W':'E'),x,13,10,'#b6dee7a0');
      }
      for(let lat=Math.ceil(q.lat/step)*step;lat<p.lat;lat+=step){
        const y=screen(FW.project(lat,p.lon)).y;
        line(0,y,W,y,'#aad8d71c');
        if(y>67&&y<H-43)text(Math.abs(lat).toFixed(digits)+'°'+(lat<0?'S':'N'),9,y-9,10,'#b6dee7a0','left');
      }
      // Local true-wind direction streamlets, sampled once from the yacht.
      const w=app.s.weather,t=app.s.date*.00015;
      for(let y=65;y<H-40;y+=82)for(let x=78+(y%3)*22;x<W-36;x+=122){
        const pt=pos(x,y),d=FW.depth(pt.x,pt.z);
        if(d<1.85)continue;
        c.save();c.translate(x,y);c.rotate(w.windDir+Math.PI);
        const drift=5*Math.sin(t+x*.72+y*.16),len=clamp(w.windSpeed*.78,4,20);
        line(0,drift+len,0,drift-len,'#89ecde40',1.3);
        for(const a of [-4,4])line(a,drift-len+6,0,drift-len,'#89ecde6b',1.2);
        c.restore();
        if(d<65)text(d<10?d.toFixed(1):Math.round(d),x+15,y+9,10,'#b2dae79c','left');
      }
      if(W>590&&H>330&&W/scale>50000){
        text('F L O R I D A    S T R A I T S',W*.53,H*.815,12,'#89b8ca81','center',600);
      }
    }
    function compass(){
      text('N',26,16,11,'#dbf3fb','center',650);
      c.beginPath();c.moveTo(26,23);c.lineTo(19,42);c.lineTo(26,38);c.lineTo(33,42);
      c.closePath();c.fillStyle='#e4f6f7';c.fill();
      const length=nice((W<450?58:99)/(scale*NM)),x=W-18,y=H-17,w=length*scale*NM;
      c.fillStyle='#062130c0';c.beginPath();c.roundRect(x-w-8,y-21,w+16,29,5);c.fill();
      line(x-w,y,x,y,'#c9e2e2',1.5);
      for(const i of [x-w,x-w/2,x])line(i,y+1,i,y-5,'#c9e2e2',1.5);
      text((length<.05?Math.round(length*NM)+' m':length+' nm'),x-w/2,y-13,10,'#d7eded');
    }
    function plot(points,color,width,dash=[]){
      c.beginPath();
      for(const point of points){const p=screen(point);c.lineTo(p.x,p.y);}
      c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
    }
    function course(){
      const s=app.s,p=screen(s);
      c.lineCap='round';c.lineJoin='round';
      plot([...s.trail,s],'#72efdf',2);
      plot([s,...plan],'#062734b0',4.2);
      plot([s,...plan],'#ffce76',2,[8,5]);
      let prev=p;
      for(const point of plan){
        const q=screen(point);
        if(point.turn)dot(q.x,q.y,2.1,'#ffce76');
        if(Math.hypot(q.x-prev.x,q.y-prev.y)>74){
          c.save();c.translate((q.x+prev.x)/2,(q.y+prev.y)/2);c.rotate(Math.atan2(q.y-prev.y,q.x-prev.x));
          for(const y of [-4,4])line(-4,y,3,0,'#ffdb8b',2.6);
          c.restore();
        }
        prev=q;
      }
    }
    function labels(){
      const s=app.s,boat=screen(s),small=W<650;
      targets=[];
      const portFor=p=>FW.ports.find(t=>dist(t,p)<1);
      const marks=stops.map((p,i)=>({point:p,title:(i+1)+' · '+p.name,stop:true,port:portFor(p)}));
      for(const point of FW.ports){
        if(!marks.some(m=>m.port===point))marks.push({point,title:point.name,stop:false,port:point});
      }
      const occupied=[{x:W-55,y:0,w:55,h:192},{x:0,y:0,w:44,h:53},
        {x:0,y:H-35,w:W,h:35},{x:boat.x-15,y:boat.y-15,w:30,h:30}];
      for(const {point,title,stop,port} of marks){
        const p=screen(point);
        if(p.x<0||p.x>W||p.y<0||p.y>H)continue;
        const color=stop?'#ffce76':'#e5f2f2';
        const side=p.x>W/2?-1:1;
        const sign=[0,3,4].includes(FW.ports.indexOf(port))?-1:1;
        const size=small?10:12;
        c.font='600 '+size+'px system-ui';
        const w=Math.ceil(c.measureText(title).width)+16,h=size+12;
        let label=null;
        for(const dy of [32,59,88,114]){
          for(const dir of [sign,-sign]){
            const x=clamp(p.x+(side>0?9:-w-9),4,W-w-4),y=p.y+dy*dir-h/2;
            if(y<3||y+h>H-4||occupied.some(b=>x+w+3>b.x&&x<b.x+b.w+3&&y+h+2>b.y&&y<b.y+b.h+2))continue;
            label={x,y,w,h,point};break;
          }
          if(label)break;
        }
        if(label){
          const {x,y}=label;
          occupied.push(label);targets.push(label);
          line(p.x,p.y,clamp(p.x,x+8,x+w-8),y+h/2,color,1);
          c.beginPath();c.roundRect(x,y,w,h,7);c.fillStyle='#062233ec';c.fill();
          c.lineWidth=1;c.strokeStyle=stop?'#ffcc72':'#a3d4d754';c.stroke();
          text(title,x+w/2,y+h/2,size,color,'center',600);
        }
        targets.push({x:p.x-8,y:p.y-8,w:16,h:16,point});
        dot(p.x,p.y,stop?5:3.5,color,'#062230',1.6);
      }
      dot(boat.x,boat.y,15,'#79f8e02e','#72efdfa1');
      c.save();c.translate(boat.x,boat.y);c.rotate(s.heading);
      c.beginPath();c.moveTo(0,-12);c.lineTo(7,8);c.lineTo(0,5);c.lineTo(-7,8);c.closePath();
      c.fillStyle='#edffff';c.strokeStyle='#053449';c.lineWidth=2;c.stroke();c.fill();c.restore();
    }
    function render(){
      if(!canvas.isConnected||panel.hidden)return;
      resize();
      if(!W||!H)return;
      if(following){cx=app.s.x;cz=app.s.z;}
      control('followBoat',following);
      bathymetry();grid();course();labels();compass();stats();
    }
    app.refreshChart=()=>{
      if(!dirty){
        plan=FW.path(app.s);
        if(stops.length!==app.s.route.length){stops=copy(app.s.route);updateStops();}
      }else if(editOrigin&&dist(editOrigin,app.s)>1200){
        editOrigin={x:app.s.x,z:app.s.z};
        invalid=!preview(stops);updateStops();
      }
      render();
    };
    panel.scrollTop=0;
    updateStops();render();
  };
})();
