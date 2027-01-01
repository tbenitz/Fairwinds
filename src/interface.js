(() => {
const $=id=>document.getElementById(id);
const paths={
 camera:'M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1 M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 mute:'M3 9h4l5-4v14l-5-4H3Z M16 10l5 5m-5 0 5-5',sound:'M3 9h4l5-4v14l-5-4H3Z M16 8q3 4 0 8 M19 5q6 7 0 14',
 settings:'M9.5 3l.6-1h3.8l.8 2.4 2.2 1.2 2.6-.6 2 3.4-1.8 2V13l1.8 2.6-2 3.4-2.6-.6-2.2 1.2-.8 2.4h-3.8l-.8-2.4-2.2-1.2-2.6.6-2-3.4L4.3 13v-2.5L2.5 8.4l2-3.4 2.6.6 2.2-1.2Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 wheel:'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M12 2v20M2 12h20M5 5l14 14M19 5 5 19',
 sails:'M3 17h18l-3 4H6Z M12 3 3 14h9Z M15 6v8h6Z',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
 pin:'M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 up:'M12 22V2M5 10l7-8 7 8',upSmall:'M5 15l7-7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
 pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',close:'M5 5l14 14M19 5 5 19',
 moon:'M21 15A9.4 9.4 0 1 1 9 3q-2 6 1.8 9.5Q15 17 21 15Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M4 20l1.6-1.6M18.4 5.6 20 4',
 rain:'M7 16A5 5 0 1 1 8 6a6 6 0 0 1 11 3q6 3 0 7H7M8 19l-1 2m6-2-1 2m6-2-1 2'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?3.4:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const rates=[1,2,5,10,25,50,100,250,500,1000,2500,5000,10000];
const deg=r=>((Math.round(r*180/Math.PI)%360)+360)%360;
const time=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'});
const modeNames={fair:'Trade breeze',dynamic:'Dynamic',calm:'Calm',fog:'Sea fog',storm:'Squall',forecast:'Forecast',history:'Historical'};
const put=(id,v)=>{if($(id).innerHTML!==v)$(id).innerHTML=v};
const btn=(text,id,on=false)=>'<button class="choice '+(on?'active':'')+'" id="'+id+'">'+text+'</button>';
const sel=(values,index)=>values.map((v,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+v+'</option>').join('');
const choices=(obj,k)=>Object.entries(obj).map(([key,v])=>btn(v,'choose'+key,k===key)).join('');
const field=(label,html)=>'<label>'+label+'</label>'+html;
const span=(v,u)=>v+' <span class="unit">'+u+'</span>';
const fmt=n=>n.toLocaleString('en-US')+'×';
const labels=['N','NE','E','SE','S','SW','W','NW'];
function rose(){
 let h='';
 for(let i=0;i<72;i++){
  const a=5*i,r=a*Math.PI/180,major=i%9===0;
  h+='<path transform="rotate('+a+')" stroke="'+(i===0?'#ffb454':'#d9eaf1')+'" opacity="'+(i%3===0?.92:.5)+'" stroke-width="'+(major?2.3:1)+'" d="M0-76v'+(major?10:i%3===0?7:4)+'"/>';
  if(major)h+='<text x="'+(55*Math.sin(r))+'" y="'+(-55*Math.cos(r))+'" fill="'+(i===0?'#ffd180':'#dce9ed')+'" font-size="'+(i%18===0?12:9)+'" text-anchor="middle" dominant-baseline="central" font-weight="600">'+labels[i/9]+'</text>';
 }
 $('rose').innerHTML=h+'<path id="pointer" fill="#79ebda" d="M-4-76H4L0-62Z"/>';
}
function init(app){
 const panel=$('panel'),opt=app.world.opt;
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
 rose();const turnLabels=$('rose').querySelectorAll('text');
 let toastTimer;
 app.toast=message=>{
  clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.add('show');
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3700);
 };
 const on=(id,fn)=>$(id).onclick=fn;
 app.title=t=>'<div class="between head"><h2>'+t+'</h2><button aria-label="Close" class="close" data-close>'+icon('close')+'</button></div>';
 app.hud=()=>{
  const s=app.s,w=s.weather;
  put('knots',s.speed.toFixed(1));put('heading',String(deg(s.heading)).padStart(3,'0')+'°');
  const hd=s.heading*180/Math.PI;
  $('rose').setAttribute('transform','rotate('+(-hd)+')');
  turnLabels.forEach(el=>el.setAttribute('transform','rotate('+hd+' '+el.getAttribute('x')+' '+el.getAttribute('y')+')'));
  $('pointer').setAttribute('transform','rotate('+deg(w.windDir)+')');
  $('windArrow').style.transform='rotate('+(deg(w.windDir)+180-hd)+'deg)';
  put('wind',span(w.windSpeed.toFixed(1),'kt'));put('depth',span(FW.depth(s.x,s.z).toFixed(1),'m'));
  const stop=s.route[0],dist=stop?FW.distance(s,stop)/1852:0;
  put('leg',stop?'NEXT STOP':s.anchor?'AT ANCHOR':'FREE SAIL');
  $('dest').textContent=stop?.name||(s.anchor?'Anchored':'Open water');
  put('miles',stop?(dist<.1?Math.round(dist*1852)+' m':dist.toFixed(1)+' nm'):span((s.distance/1852).toFixed(1),'nm sailed'));
  const mins=dist*60/s.sog;
  put('eta',stop&&s.sog>.2?('~'+(mins>=60?Math.floor(mins/60)+'h ':'')+Math.floor(mins%60)+'m'):'Plot route');
  $('bar').style.width=(stop?100*s.distance/(s.distance+dist*1852||1):s.anchor?100:0)+'%';
  put('clock',time.format(s.date));
  put('source',w.source);
  const wx=w.rain>.1?'rain':FW.sky(s).sun[1]>.0?'sun':'moon';
  const sun=$('weather').querySelector('i');if(sun.dataset.icon!==wx){sun.innerHTML=icon(wx);sun.dataset.icon=wx}
  $('auto').classList.toggle('on',s.auto);$('auto').setAttribute('aria-pressed',s.auto);
  $('rate').firstChild.textContent=fmt(s.rate);
  put('pause',icon(app.paused?'play':'pause'));
  $('pause').title=app.paused?'Resume (Space)':'Pause (Space)';
  if(s.notice){app.toast(s.notice);s.notice=''}
  if(app.page==='chart')app.refreshChart?.();
  if(app.page==='helm'&&$('trim')){if(s.autoTrim)$('trim').value=s.trim*100;$('angle').textContent=deg(Math.abs(s.windAngle))+'° '+(s.windAngle>0?'starboard':'port')+' · '+s.apparentSpeed.toFixed(1)+' kt';$('trimLabel').textContent=Math.round(s.trim*100)+'%'}
  if($('fps'))$('fps').textContent=app.perf?app.statsLine():'';
  if($('stats'))$('stats').textContent=app.statsLine();
 };
 app.close=()=>{
  if(app.page==='review')app.leaveReview();
  panel.hidden=true;panel.innerHTML='';app.page='';document.body.classList.remove('menu','review');app.refreshChart=null;
  app.hud();
 };
 app.open=page=>{
  if(app.page==='review'&&page!=='review')app.close();
  const s=app.s;
  app.page=page;panel.hidden=false;panel.className=page;document.body.classList.add('menu');
  const show=(title,html)=>{panel.innerHTML=app.title(title)+html};
  const repeat=()=>app.open(page);
  if(page==='chart'){showChart(app);return}
  if(page==='review'){app.startReview();return}
  if(page==='voyage'){
   const ports=FW.ports.map(p=>p.name);
   show('New voyage',field('DEPART FROM','<select id="from">'+sel(ports,s.startIndex)+'</select>')+field('SAIL TO','<select id="to">'+sel([...ports,'Free sail'],s.endIndex===-1?ports.length:s.endIndex)+'</select>')+
    '<p id="distance"></p><p>This starts a new passage and replaces the current autosave. Save your current voyage in Settings to keep a separate copy.</p><div class="row"><button data-close>Cancel</button><button class="primary" id="start">Set sail</button></div>');
   const distance=()=>{
    const p=FW.ports[$('from').value],q=FW.ports[$('to').value];$('start').disabled=p===q;
    $('distance').textContent=q?(p===q?'Choose a different destination.':(FW.distance(p,q)/1852).toFixed(1)+' nm direct · Fairwinds 36'):'Manual helm · No destination';
   };$('from').onchange=$('to').onchange=distance;distance();
   on('start',()=>{const a=+$('from').value,b=+$('to').value;app.s=FW.create(a,b);if(!FW.ports[b]){FW.setRoute(app.s,[]);app.s.endIndex=-1}app.t=1;app.paused=false;app.world.setView('chase');app.close();app.toast('Departing '+ports[a]);app.save('auto')});
  }
  if(page==='rate'){
   show('Time acceleration','<div class="grid rateGrid">'+rates.map(r=>btn(fmt(r),'r'+r,s.rate===r)).join('')+'</div><p>Approaching shallows or a stop returns you to 1×. At high speeds, open Chart to watch your passage.</p>');
   rates.forEach(r=>on('r'+r,()=>{s.rate=r;app.paused=false;app.close()}));
  }
  if(page==='camera'){
   show('On board','<div class="grid">'+choices(cameraViews,opt.view)+'</div><p>Drag to look around. Scroll to zoom. Press C to change views or H to hide the instruments.</p><div class="row"><button id="hide">Hide HUD</button><button class="primary" id="photo">2K photo</button></div>');
   Object.keys(cameraViews).forEach(k=>on('choose'+k,()=>{app.world.setView(k);app.close()}));
   on('hide',()=>{app.close();app.hideHUD()});on('photo',()=>{app.close();app.photo()});
  }
  if(page==='helm'){
   show('Sails & helm','<div class="row">'+btn(s.sails?'Lower sails':'Raise sails','sails')+btn(s.autoTrim?'Auto trim':'Manual trim','trimMode',s.autoTrim)+'</div>'+
    field('SHEET EASE &nbsp; <span id="trimLabel"></span>','<input aria-label="Sheet ease" type="range" id="trim" value="'+s.trim*100+'">')+
    '<div class="between"><small>IN</small><small>OUT</small></div>'+field('REEF','<div class="row">'+[0,.33,.66].map((r,i)=>btn(['Full sail','1 reef','2 reefs'][i],'reef'+i,s.reef===r)).join('')+'</div>')+
    '<div class="row">'+btn(s.engine?'Stop engine':'Start engine','engine',s.engine)+btn(s.anchor?'Lift anchor':'Anchor','anchor',s.anchor)+'</div>'+
    '<p>Apparent wind · <span id="angle"></span></p><div class="row"><button data-turn="-1">‹ Port</button><button data-turn="1">Starboard ›</button></div><p>Hold to steer or use A / D. Steering releases autopilot.</p>');
   for(let [id,key] of [['sails','sails'],['trimMode','autoTrim'],['engine','engine'],['anchor','anchor']])on(id,()=>{
    s[key]=!s[key];if(key==='anchor'&&s.anchor){s.rate=1;s.auto=s.engine=s.pilotMotor=false;s.speed=s.sog=0}
    if(key==='engine'&&s.engine)s.anchor=false;FW.step(s,0);repeat();
   });
   $('trim').oninput=e=>{s.autoTrim=false;s.trim=+e.target.value/100;$('trimMode').textContent='Manual trim';$('trimMode').classList.remove('active');app.hud()};
   [0,.33,.66].forEach((r,i)=>on('reef'+i,()=>{s.reef=r;repeat()}));app.hud();
  }
  if(page==='weather')weatherPage(app,show);
  if(page==='settings')settingsPage(app,show);
  panel.scrollTop=0;
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-close'))app.close();
  else if(b.dataset.open){if(app.page===b.dataset.open)app.close();else app.open(b.dataset.open)}
 });
 on('pause',()=>{app.paused=!app.paused;app.hud()});
 on('auto',()=>{
  let s=app.s;
  if(!s.route.length){app.open('chart');return}
  if(!s.auto&&!FW.setRoute(s,s.route))return;
  s.auto=!s.auto;if(s.auto){s.anchor=false;s.steer=0}else{s.pilotMotor=false;s.rate=1}
  app.toast(s.auto?'Autopilot · '+s.route[0].name:'Manual helm · A / D to steer');app.hud()
 });
 on('sound',()=>{
  try{app.audio??=createAudio();app.sound=!app.sound;app.audio.enable(app.sound);put('sound',icon(app.sound?'sound':'mute'))}catch{app.toast('Web Audio unavailable')}
 });
 app.rateStep=d=>{app.s.rate=rates[Math.max(0,Math.min(rates.indexOf(app.s.rate)+d,rates.length-1))];app.hud()};
}
function weatherPage(app,show){
 const s=app.s,w=s.weather;
 show('Weather & time','<p>'+w.source+' · '+w.windSpeed.toFixed(1)+' kt from '+deg(w.windDir)+'° · '+Math.round(w.temp)+' °C</p><div class="grid">'+choices(modeNames,s.mode)+'</div>'+
 field('SIMULATION DATE · UTC','<input type="date" id="date" value="'+new Date(s.date).toISOString().slice(0,10)+'">')+
 field('TIME · <span id="lt"></span>','<input type="range" min="0" max="1439" id="clockSet" aria-label="Time of day">')+
 '<div class="row"><button id="noon">Noon</button><button id="evening">Sunset</button><button id="night">Night</button></div><p id="wxNote">Choose a previous date before selecting Historical. Forecast uses the current date and time. Both require internet access.</p><p><a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather by Open-Meteo</a> · Interpolated wind and weather. Waves, tide and currents are simulated.</p>');
 const day=864e5,clock=$('clockSet'),date=$('date');
 const set=()=>{
   if(!date.value)return;
   s.date=Date.parse(date.value+'T00:00:00Z')+Number(clock.value)*60000;FW.step(s,0);app.hud();
   $('lt').textContent=time.format(s.date)+' KEY WEST';
 };
 clock.value=Math.floor((s.date%day+day)%day/60000);$('lt').textContent=time.format(s.date)+' KEY WEST';
 date.onchange=clock.oninput=set;
 for(let [id,h] of [['noon',16],['evening',23.96],['night',5]])$(id).onclick=()=>{
  let hour=h;
  if(id==='evening'){
   // Search on the date of the selected UTC afternoon.
   let lo=18,hi=27;
   for(let j=0;j<13;j++){hour=(lo+hi)/2;if(FW.sky({...s,date:Date.parse(date.value+'T00:00:00Z')+hour*3600000}).sun[1]>.034)lo=hour;else hi=hour}
   if(hour>=24){date.value=new Date(Date.parse(date.value)+day).toISOString().slice(0,10);hour-=24}
  }
  clock.value=Math.floor(hour*60);set();
 };
 for(let k in modeNames)$('choose'+k).onclick=async()=>{
  const note=$('wxNote');note.textContent='Loading '+modeNames[k].toLowerCase()+'…';
  const ok=await FW.weather(s,k);
  if(app.page==='weather'&&app.s===s&&note.isConnected){app.open('weather');if(!ok)$('wxNote').textContent=s.notice||'Using simulated conditions.'}
  app.hud();
 };
}
function settingsPage(app,show){
 const opt=app.world.opt;
 const slider=(id,label,min,max,v)=>field(label,'<input type="range" aria-label="'+label+'" id="'+id+'" min="'+min+'" max="'+max+'" value="'+v+'">');
 show('Settings','<div class="row"><button data-open="voyage">New voyage</button><button class="primary" data-open="review">Review graphics</button></div>'+
 '<div class="row"><button id="save">Save voyage</button><button id="load">Load save</button></div>'+
 field('GRAPHICS','<select id="quality">'+sel(['Performance','Balanced','High','Ultra'],opt.quality)+'</select>')+
 '<div class="row">'+btn('Auto resolution','adaptive',app.adaptive)+btn('Show FPS','debug',app.perf)+'</div><p id="stats"></p>'+
 slider('fov','FIELD OF VIEW',34,75,opt.fov)+slider('bob','CAMERA MOTION',0,100,opt.bob*100)+slider('sensitivity','LOOK SENSITIVITY',25,200,opt.sensitivity*100)+
 '<h3>Controls</h3><p><kbd>A</kbd> <kbd>D</kbd> steer &nbsp; <kbd>P</kbd> autopilot &nbsp; <kbd>S</kbd> sails</p><p><kbd>G</kbd> chart &nbsp; <kbd>C</kbd> camera &nbsp; <kbd>M</kbd> audio</p><p><kbd>−</kbd> <kbd>+</kbd> speed &nbsp; <kbd>Space</kbd> pause &nbsp; <kbd>H</kbd> hide</p><p><kbd>F8</kbd> graphics review &nbsp; <kbd>Esc</kbd> close</p><p>Fairwinds 0.3 · Florida Keys. Local autosave. The coast and depths are illustrative. For play only.</p>');
 $('quality').onchange=e=>{opt.quality=+e.target.value;opt.scale=1;app.world.resize()};
 $('adaptive').onclick=()=>{app.adaptive=!app.adaptive;opt.scale=1;app.world.resize();$('adaptive').classList.toggle('active',app.adaptive)};
 $('debug').onclick=()=>{$('debug').classList.toggle('active',app.perf=!app.perf)};
 for(let k of ['fov','bob','sensitivity'])$(k).oninput=e=>{opt[k]=+e.target.value/(k==='fov'?1:100)};
 $('save').onclick=async()=>{try{await app.save('manual');app.close();app.toast('Voyage saved on this device')}catch{app.toast('Storage unavailable')}};
 $('load').onclick=async()=>{app.close();if(await app.restore('manual'))app.toast('Saved voyage loaded');else app.toast('No manual save available')};
}
window.initUI=init;
window.ui={$,icon,btn,field,sel,deg,fmt};
})();
