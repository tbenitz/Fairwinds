/* Fairwinds • onboard sound
 * Procedural mono stems are made once on the first audio gesture. The audio
 * thread handles resampling, stereo placement, envelopes and filtering.
 * No downloads, timing intervals, worklets or per-frame audio synthesis.
 */
(() => {
  'use strict';
  const {sin,cos,PI,abs,floor,max,min,exp}=Math;
  const tau=2*PI,Hz=22050,unit=x=>min(1,max(0,x));
  window.createAudio=function createAudio(){
    let ctx,bus,cut,master,layers,rumble,active=false,suspendTimer=0;
    let previousFlash=null,lastThunder=-100,thunderSource=null;
    let seed=810104;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const white=()=>2*rand()-1;
    // Avoid redundant automation events, especially while paused or suspended.
    const targets=new WeakMap();
    function ease(param,value,seconds=.24){
      if(!Number.isFinite(value)||targets.get(param)===value)return;
      targets.set(param,value);
      param.setTargetAtTime(value,ctx.currentTime,seconds);
    }
    function buffer(seconds,paint){
      const n=Math.round(seconds*Hz),fade=504,b=ctx.createBuffer(1,n,Hz),d=b.getChannelData(0);
      const pcm=new Float32Array(n+fade);
      paint(pcm,n+fade);d.set(pcm.subarray(0,n));
      // Overlap the tail with the head so a stationary boat has no loop ticks.
      let peak=.001;
      for(let i=0;i<fade;i++){
        const t=i/fade;
        d[i]=pcm[i]*t+pcm[n+i]*(1-t);
      }
      for(let i=0;i<n;i++)peak=max(peak,abs(d[i]));
      const gain=.91/peak;
      for(let i=0;i<n;i++)d[i]*=gain;
      return b;
    }
    // Damped, rising resonances give the little air pockets in each breaker
    // separate pitches. Keep the body of the wash well below the hiss.
    function wash(seconds){
      return buffer(seconds,(d,n)=>{
        let low=0,broad=0,slow=0;
        for(let i=0;i<n;i++){
          const q=white();
          low+=.093*(q-low);broad+=.47*(q-broad);slow+=.018*(q-slow);
          d[i]=.74*low-.52*slow+.097*broad;
        }
        for(let a=.08;a<seconds;a+=.72+1.39*rand()){
          const dur=.83+rand()*1.26, hit=.55+rand()*.7;
          let l=0,p=0;
          for(let i=0;i<dur*Hz;i++){
            const t=i/Hz,env=(1-exp(-15*t))*exp(-4.2*t/dur);
            const q=white();l+=.33*(q-l);p+=.06*(q-p);
            d[(i+floor(a*Hz))%n]+=hit*env*(.86*l+.45*p+.19*q);
          }
          for(let k=0;k<55;k++){
            const start=floor((a+rand()*rand()*dur*.85)*Hz),tone=330+rand()*rand()*1730;
            const freq=tone*tau/Hz,amp=hit*(.035+.16*rand()),decay=.985+rand()*.011;
            let env=amp,phase=0;
            for(let j=0;j<780;j++){
              phase+=freq*(1+j*.00048);env*=decay;
              d[(start+j)%n]+=env*sin(phase);
            }
          }
        }
      });
    }
    function breeze(){
      return buffer(7.47,(d,n)=>{
        let high=0,mid=0,low=0;
        for(let i=0;i<n;i++){
          const q=white();
          high+=.54*(q-high);mid+=.137*(q-mid);low+=.033*(q-low);
          d[i]=.85*(mid-low)+.15*(high-mid);
        }
      });
    }
    function rain(){
      return buffer(4.83,(d,n)=>{
        let prev=0;
        for(let i=0;i<n;i++){
          const q=white();d[i]+=.17*q-.08*prev;prev=q;
          if(rand()<.018){
            const f=tau*(780+rand()*3810)/Hz,amp=.085+rand()*.36;
            for(let j=1;j<145&&i+j<n;j++)d[i+j]+=amp*sin(j*f)*exp(-j*.038);
          }
        }
      });
    }
    function sailcloth(){
      return buffer(5.32,(d,n)=>{
        let body=0,skin=0;
        for(let k=0;k<26;k++){
          const start=floor(rand()*n),dur=floor((.04+rand()*.149)*Hz),a=.21+.79*rand();
          for(let i=0;i<dur;i++){
            const q=white(),env=a*(1-exp(-.024*i))*exp(-5*i/dur);
            body+=.094*(q-body);skin+=.55*(q-skin);
            d[(start+i)%n]+=env*(1.65*body+.29*skin+.14*sin(.029*i+.000017*i*i));
          }
        }
      });
    }
    function timber(){
      return buffer(10.78,(d,n)=>{
        for(let k=0;k<5;k++){
          const start=floor((.38+2.07*k+.91*rand())*Hz),f=240+rand()*180;
          let phase=0;
          const length=.259+.395*rand();
          for(let i=0;i<length*Hz&&start+i<n;i++){
            const t=i/Hz,u=t/length;
            const env=sin(PI*u)*(.65+.35*sin(t*144+7*sin(23*t)));
            phase+=tau*f*(.91+.17*sin(PI*u)+.015*sin(t*75)+white()*.082)/Hz;
            d[start+i]=env*(.7*sin(phase)+.27*sin(2*phase)+.12*white());
          }
        }
      });
    }
    function diesel(){
      return buffer(3,(d,n)=>{
        let low=0;
        for(let i=0;i<n;i++){
          const t=i/Hz,p=tau*39*t+.22*sin(tau*3*t)+.41*sin(tau*t/3);
          low+=.16*(white()-low);
          d[i]=.52*sin(p)+.42*sin(2*p)+.16*sin(3*p)+.091*sin(4*p)+(.23+.19*cos(p))*low;
        }
      });
    }
    function thunder(){
      return buffer(5.8,(d,n)=>{
        let deep=0,slow=0,broad=0;
        for(let i=0;i<n;i++){
          const t=i/Hz,q=white();
          deep+=.031*(q-deep);slow+=.008*(q-slow);broad+=.29*(q-broad);
          const roll=.66+.17*sin(t*9.73)+.17*sin(t*13.27);
          d[i]=(1-exp(-t*48))*exp(-t*.68)*(roll*2.1*(deep-slow)+broad*(.19*exp(-13*t)+.052*exp(-1.5*t)));
        }
      });
    }
    const setupJobs=[];
    function stem(makeBuffer,pan){
      const src=ctx.createBufferSource(),vol=ctx.createGain(),stereo=ctx.createStereoPanner();
      src.loop=true;vol.gain.value=0;stereo.pan.value=pan;
      src.connect(vol).connect(stereo).connect(bus);
      setupJobs.push(()=>{
        const b=makeBuffer();
        src.buffer=b;
        src.start(0,rand()*b.duration);
      });
      return {vol:vol.gain,pan:stereo.pan,rate:src.playbackRate};
    }
    function setup(){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw new Error('Web Audio unavailable');
      ctx=new Audio({latencyHint:'playback'});
      bus=ctx.createBiquadFilter();bus.type='highpass';bus.frequency.value=32;bus.Q.value=.56;
      cut=ctx.createBiquadFilter();cut.type='lowpass';cut.frequency.value=10500;cut.Q.value=.62;
      master=ctx.createGain();master.gain.value=0;
      bus.connect(cut).connect(master).connect(ctx.destination);
      let drops;
      layers={
        wind:stem(breeze,0),
        left:stem(()=>wash(8.23),-.78),right:stem(()=>wash(9.87),.76),
        engine:stem(diesel,.14),rainL:stem(()=>drops=rain(),-.63),rainR:stem(()=>drops,.63),
        sail:stem(sailcloth,0),wood:stem(timber,-.29)
      };
      layers.rainR.rate.value=.937;
      setupJobs.push(()=>{rumble=thunder();});
      // Divide initial synthesis across frames on the Chromebook. This queue
      // runs only once, even after repeated mute/unmute gestures. Offline audio
      // renders need the complete graph before startRendering() is called.
      if(typeof ctx.startRendering==='function'){
        while(setupJobs.length)setupJobs.shift()();
      }else{
        const buildOne=()=>{
          setupJobs.shift()();
          if(setupJobs.length)requestAnimationFrame(buildOne);
        };
        requestAnimationFrame(buildOne);
      }
      return true;
    }
    function enable(on){
      clearTimeout(suspendTimer);
      active=!!on;
      if(!active){
        previousFlash=null;
        if(ctx){
          ease(master.gain,0,.028);
          suspendTimer=setTimeout(()=>{if(!active&&ctx.state==='running')ctx.suspend().catch(()=>{});},180);
        }
        return false;
      }
      if(!ctx&&!setup()){active=false;return false;}
      if(ctx.state!=='running')ctx.resume().catch(()=>{active=false;});
      return true;
    }
    function lightning(t,rain){
      // Same phase as the visible sky flash. Delay the report independently
      // of voyage acceleration, so a fast passage never queues a sound storm.
      const phase=floor((.742*t+.75*sin(.8*t))/tau);
      if(rumble&&previousFlash!==null&&phase===previousFlash+1&&rain>.55&&ctx.currentTime-lastThunder>5.6&&!thunderSource){
        const src=ctx.createBufferSource(),pan=ctx.createStereoPanner(),vol=ctx.createGain();
        const distance=350+rand()*990;
        src.buffer=rumble;src.playbackRate.value=.83+rand()*.29;
        pan.pan.value=white()*.61;vol.gain.value=.55*rain*(1-distance/2850);
        src.connect(vol).connect(pan).connect(bus);
        thunderSource=src;
        src.onended=()=>{src.disconnect();vol.disconnect();pan.disconnect();thunderSource=null;};
        src.start(ctx.currentTime+distance/343);lastThunder=ctx.currentTime;
      }
      previousFlash=phase;
    }
    function update(s,view,paused,t){
      if(!active||!ctx)return;
      if(paused||!s?.weather){ease(master.gain,0,.055);previousFlash=null;return;}
      const w=s.weather,a=layers,wind=unit((s.apparentSpeed??w.windSpeed)/31),
        rain=unit(w.rain||0),speed=unit(abs(s.speed||0)/8),
        sea=unit(Math.sqrt(max(0,w.waveHeight??.35))/2.15),
        angle=s.windAngle??(w.windDir-s.heading),pan=sin(angle);
      const cabin=view==='cabin',below=view==='reef',near=cabin||view==='helm'||view==='deck';
      const now=ctx.currentTime, gust=1+.13*sin(now*1.93)+.16*sin(now*.42+4.7*sin(now*.138));
      const swell=.91+.22*cos(.77*now)+.11*sin(1.652*now);
      ease(master.gain,below ? .51:cabin ? .57:.68,.086);
      ease(cut.frequency,below?504:cabin?1320:10500,.137);
      ease(a.wind.pan,.64*pan);ease(a.wind.rate,.61+.63*wind*gust);
      ease(a.wind.vol,(.021+.33*wind)*gust*(below ? .15:1));
      ease(a.rainL.vol,.212*rain*gust);ease(a.rainR.vol,.193*rain);
      const wake=(.117+.18*sea+.17*speed)*(below?1.28:1);
      ease(a.left.vol,wake*swell);ease(a.right.vol,wake*(1.88-swell));
      ease(a.left.rate,.72+.31*speed+.15*sea);ease(a.right.rate,.79+.24*speed+.22*sea);
      const loose=unit(1-abs(angle)/.89)+abs((s.trim||0)-(s.idealTrim??s.trim??0));
      const sail=s.sails?(.047+.23*unit(loose)+.065*wind)*(.23+wind)*(1-.83*(s.reef||0)):0;
      ease(a.sail.vol,below?0:sail);ease(a.sail.rate,.67+.65*wind);ease(a.sail.pan,-.49*pan);
      ease(a.wood.vol,(near ? .047:.021)*(.38+sea+speed*.5));
      ease(a.wood.rate,.87+.19*sea+.09*gust);
      const motor=(s.engine||s.pilotMotor)&&!s.anchor;
      ease(a.engine.vol,motor?(near ? .149:.102):0,.29);ease(a.engine.rate,.79+.48*speed,.56);
      lightning(Number.isFinite(t)?t:now,rain);
    }
    return {enable,update};
  };
})();
