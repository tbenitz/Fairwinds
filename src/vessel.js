/* Fairwinds 36. All geometry and material artwork generated locally.
 * Local frame in metres: centre of the waterplane, +X starboard, -Z forward. */
(() => {
  'use strict';
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), {sin,cos,PI,pow,abs,max,min,sqrt}=Math;
  const tau=PI*2, mix=(a,b,t)=>a+(b-a)*t, sat=x=>max(0,min(1,x));

  window.createYacht=function createYacht(){
    const group=new T.Group(), boom=new T.Group(), wheel=new T.Group();
    group.name='Fairwinds 36 • Key West';
    group.add(boom,wheel);
    boom.position.set(0,2.83,-.89);
    wheel.position.set(0,1.45,3.68);

    let seed=7263104;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function art(w,h,paint,wrap=false){
      const c=document.createElement('canvas'); c.width=w;c.height=h;
      paint(c.getContext('2d',{willReadFrequently:true}),w,h);
      const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
      if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;
      return t;
    }
    const stroke=(c,color,width,points)=>{
      c.beginPath();c.lineWidth=width;c.strokeStyle=color;
      for(const [x,y] of points)c.lineTo(x,y);
      c.stroke();
    };
    const patch=(c,color,points)=>{
      c.beginPath();c.fillStyle=color;for(const p of points)c.lineTo(...p);c.fill();
    };
    const emblem=(c,x,y,size,color='#122e4a',gold='#e2972c')=>{
      c.save();c.translate(x,y);c.scale(size,size);
      patch(c,color,[[-.82,.60],[-.29,-.07],[.16,-.95],[.03,.49]]);
      patch(c,gold,[[.24,-.78],[.48,-.48],[.65,-.13],[.8,.42],[.18,.48]]);
      patch(c,color,[[-1,.77],[.2,.58],[1,.52],[.51,.74],[-.26,.93]]); c.restore();
    };
    // Quarter-sawn teak. Grain bends around mineral streaks. Board ends
    // are staggered, caulked, then individually plugged at the fasteners.
    const teakMap=art(2048,2048,(c,w,h)=>{
      const pb=128, img=c.createImageData(w,h), data=img.data;
      const grain=new Float32Array(w),phase=[],tone=[],end=[];
      for(let i=0;i<w;i++)grain[i]=(rand()-.5)*42 + 9*sin(i*.42) + 8*sin(i*.15)+6*sin(i*.048);
      for(let i=0;i<16;i++){phase.push(rand()*tau);tone.push(rand()*26-13);end.push(Math.floor(rand()*h))}
      for(let y=0;y<h;y++){
        const t=y*tau/h;
        for(let i=0;i<16;i++){
          const p=phase[i], u=t+p, bend=3.5*sin(4*t+p)+10*sin(u)+2*sin(7*u)+.8*cos(11*t-p);
          const wear=7*sin(4*t+p)+4*cos(t*9+p), darker=5*sin(t-2*p);
          for(let a=0;a<pb;a++){
            const x=i*pb+a, j=(y*w+x)*4;
            const s=x+bend+.085*a*sin(2*u)+.9*sin(a*.12+t*2);
            const g=s|0, col=mix(grain[g&2047],grain[(g+1)&2047],s-Math.floor(s));
            const v=tone[i]+wear+(rand()-.5)*18+col*1.21;
            const e=min(a,pb-a,abs(y-end[i]));
            const f=e<=2 ? .19:e<=3 ? .55:e<=5?1.13:e<10 ? .96:1;
            data[j]=(175+v)*f;data[j+1]=(117+v+darker)*f;data[j+2]=(68+v*.87+darker)*f;data[j+3]=255;
          }
        }
      }
      c.putImageData(img,0,0);
      for(let i=0;i<16;i++)for(const x of [i*pb+24,i*pb+pb-24])for(const y of [end[i]-31,end[i]+31]){
        for(const dy of [-h,0,h]){
          c.fillStyle='#8d5c34aa';c.strokeStyle='#452c1a88';c.lineWidth=1.1;
          c.beginPath(); c.arc(x,y+dy,6.7,0,tau);c.fill();c.stroke();
          stroke(c,'#deac7644',2,[[x-4,y+dy-2],[x+5,y+dy+1]]);
        }
      }
      for(let i=0;i<4700;i++){
        const x=rand()*w,y=rand()*h;
        stroke(c,rand()<.5?'#522e2026':'#fff3c92a',rand()*1.8,[[x,y],[x+rand()*3-1.5,y+rand()*74]]);
      }
    },true);
    const hullMap=art(2048,256,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      for(const [p,color] of [[0,'#0a1827'],[.07,'#17334a'],[.46,'#103451'],[.88,'#08223a'],[1,'#051125']])grad.addColorStop(p,color);
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let k=0;k<6200;k++){
        const x=rand()*w,y=rand()*h;
        stroke(c,k%2?'#00030c0b':'#e7d5bd06',rand()*3,[[x,y],[x+rand()*2,y+rand()*50]]);
      }
      for(const [y,sz,col] of [[5,4,'#faf8ec'],[20,3,'#e2ad51'],[26,1,'#f3d294'],[209,2,'#e9debc'],[215,16,'#f6f4e4'],[236,2,'#bc843d']]){
        c.fillStyle=col;c.fillRect(0,y,w,sz);
      }
    });
    const nameMap=art(2048,512,(c,w,h)=>{
      c.fillStyle='#0f2b46';c.fillRect(0,0,w,h);
      for(const y of [14,h-15])stroke(c,'#d8a461',5,[[0,y],[w,y]]);
      c.fillStyle='#fff5d9';c.textAlign='center';
      c.font='251px Georgia,serif'; c.fillText('F A I R W I N D S',w/2,293,w*.88);
      c.fillStyle='#d6a354';c.font='bold 83px Arial,sans-serif';c.fillText('K E Y   W E S T',w/2,435);
      for(const x of [315,1328])stroke(c,'#d99c5c',4,[[x,409],[x+405,409]]);
    });
    const ropeMap=art(256,128,(c,w,h)=>{
      c.fillStyle='#bcbbaa';c.fillRect(0,0,w,h);
      for(let k=-8;k<14;k++)for(const s of [-1,1]){
        const x=128+(k*32-128)*s,y=s==1?0:h/2;
        for(let b=0;b<2;b++) {
          const a=x+b*s*16;
          stroke(c,'#494d47',15,[[a,y],[a+42,y+64]]);
          stroke(c,b?'#fffbee':'#e6dfc7',11,[[a,y],[a+42,y+64]]);
          stroke(c,'#a9a69f',1,[[a,y],[a+42,y+64]]);
        }
      }
    },true);
    const std=(color,roughness=.45,metalness=0,extra={})=>new T.MeshStandardMaterial({
      side:T.DoubleSide,color,roughness,metalness,...extra
    });
    const coat=std(0xf4f0e2,.32), black=std(0x14202a,.57), navy=std(0x102941,.35),
      cushion=std(0xece5d3,.83), gold=std(0xf0ad47,.29,.56), ochre=std(0xe39124,.6),
      teak=std(0xffffff,.56,0,{map:teakMap,bumpMap:teakMap,bumpScale:.008}),
      mahogany=std(0x9a5328,.36), alloy=std(0xc8d0d4,.28,.51),
      chrome=std(0xd3dce1,.18,.83), rope=std(0xffffff,.82,0,{map:ropeMap}),
      crimson=std(0xbb422d,.65), azure=std(0x29597c,.76), glass=std(0x36546a,.14,.37),
      windowMat=new T.MeshPhysicalMaterial({color:0x7294a9,transparent:true,opacity:.31,roughness:.09,side:T.DoubleSide,depthWrite:false}),
      hull=std(0xffffff,.28,.05,{map:hullMap}), keel=std(0x28363a,.75),
      transom=std(0xffffff,.32,0,{map:nameMap}),
      port=std(0xda3429,.2),starboard=std(0x52da79,.2),lamp=std(0xfde9bb,.35),
      cockpitLamp=std(0xff7b36,.25), orange=std(0xf36020,.48);
    port.emissive.set(0xff0d00);starboard.emissive.set(0x08ff81);
    lamp.emissive.set(0xffd98a);cockpitLamp.emissive.set(0xff4c09);
    // Batch fixed parts per material, preserving indexed vertices and UVs.
    const layers=new Map();
    // Bevel soft furnishings with a rounded-box projection and smooth normals.
    function upholstery(m,x,y,z,w,h,d,r,ry=0,rz=0){
      const g=new T.BoxGeometry(1,1,1,4,4,4), a=g.attributes.position,n=g.attributes.normal;
      const q=V(0,0,0),center=V(0,0,0);
      for(let i=0;i<a.count;i++){
        q.fromBufferAttribute(a,i).multiply(V(w,h,d));
        center.copy(q).clamp(V(-w/2+r,-h/2+r,-d/2+r),V(w/2-r,h/2-r,d/2-r));
        q.sub(center).normalize();
        n.setXYZ(i,q.x,q.y,q.z);
        center.addScaledVector(q,r);
        a.setXYZ(i,center.x,center.y,center.z);
      }
      include(g.rotateZ(rz).rotateY(ry).translate(x,y,z),m);
    }
    const contact=art(128,128,(c,w,h)=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(23,10,4,.83)');g.addColorStop(.41,'rgba(23,10,4,.47)');g.addColorStop(1,'rgba(23,10,4,0)');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    const shade=new T.MeshBasicMaterial({transparent:true,opacity:.83,map:contact,depthWrite:false,side:T.DoubleSide});
    function shadow(x,y,z,w,d,slope=0){
      include(new T.PlaneGeometry(w,d).rotateX(-PI/2-slope).translate(x,y,z),shade);
    }
    function include(g,m,parent=group){
      if(!layers.has(parent))layers.set(parent,new Map());
      const parts=layers.get(parent);
      if(!parts.has(m))parts.set(m,[]);
      parts.get(m).push(g);
    }
    function mesh(g,mat,parent){
      const obj=new T.Mesh(g,mat);obj.castShadow=!mat.transparent;obj.receiveShadow=true;parent.add(obj);return obj;
    }
    function combine(){
      for(const [parent,parts] of layers)for(const [m,geos] of parts){
        let size=0,num=0;
        for(const g of geos){size+=g.attributes.position.count;num+=g.index?g.index.count:g.attributes.position.count;}
        const p=new Float32Array(size*3),n=new Float32Array(size*3),uv=new Float32Array(size*2);
        const idx=size>65535?new Uint32Array(num):new Uint16Array(num);
        let a=0,b=0;
        for(const g of geos){
          const g0=g.attributes;
          p.set(g0.position.array,a*3);n.set(g0.normal.array,a*3);uv.set(g0.uv.array,a*2);
          const count=g.index?g.index.count:g0.position.count;
          for(let i=0;i<count;i++) idx[b++]=a+(g.index?g.index.getX(i):i);
          a+=g0.position.count;
          g.dispose();
        }
        const out=new T.BufferGeometry();
        out.setAttribute('position',new T.BufferAttribute(p,3));out.setAttribute('normal',new T.BufferAttribute(n,3));
        out.setAttribute('uv',new T.BufferAttribute(uv,2));out.setIndex(new T.BufferAttribute(idx,1));
        mesh(out,m,parent);
      }
      layers.clear();
    }
    function box(m,x,y,z,w,h,d,parent,rx=0,ry=0,rz=0){
      const g=new T.BoxGeometry(w,h,d);
      if(m===teak){
        const a=g.attributes.position, u=g.attributes.uv;
        for(let i=0;i<a.count;i++)u.setXY(i,(x+a.getX(i))/1.48,(z+a.getZ(i))/3.2);
      }
      include(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),m,parent);
    }
    function rod(m,p,q,r,parent,n=8,rEnd=r){
      const end=V(...q),start=V(...p),v=end.clone().sub(start),length=v.length();
      if(length<.0001)return;
      const g=new T.CylinderGeometry(rEnd,r,length,n);
      if(m===rope){
        const uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*length/(8*r));
      }
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()));
      include(g.translate(...start.lerp(end,.5).toArray()),m,parent);
    }
    function pole(m,x,y,z,r,h,parent,n=14,rEnd=r){rod(m,[x,y,z],[x,y+h,z],r,parent,n,rEnd)}
    function orb(m,x,y,z,w,h=w,d=w,parent,n=12){
      include(new T.SphereGeometry(1,n,8).scale(w,h,d).translate(x,y,z),m,parent);
    }
    function ring(m,x,y,z,R,r,parent,rotX=0,rotY=0,n=32){
      include(new T.TorusGeometry(R,r,7,n).rotateX(rotX).rotateY(rotY).translate(x,y,z),m,parent);
    }
    function path(m,points,r,steps=18,parent,loop=false){
      const p=new T.CatmullRomCurve3(points.map(a=>V(...a)),loop);
      const g=new T.TubeGeometry(p,steps,r,6,loop);
      if(m===rope){
        const uv=g.attributes.uv, scale=p.getLength()/(8*r);
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*scale);
      }
      include(g,m,parent);
    }
    function grid(nx,ny,fn){
      const g=new T.BufferGeometry(),p=[],uv=[],idx=[];
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const u=i/nx,v=j/ny,[x,y,z,s=u,t=v]=fn(u,v);
        p.push(x,y,z);uv.push(s,t);
        if(j<ny&&i<nx){
          const k=i+j*(nx+1);idx.push(k,k+1,k+nx+1,k+nx+1,k+1,k+nx+2);
        }
      }
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);g.computeVertexNormals();return g;
    }
    const sides=[-1,1];
    const BOW=-5.58, AFT=5.32;
    const beam=z=>{
      const t=sat((z-BOW)/(AFT-BOW));
      return .033+1.78*sin(pow(t,.965)*2.47)*(1-.038*sin(7.4*t))+.08*t*t;
    };
    const sheer=z=>1.023+.24*pow(z/5.58,2)-z*.019;
    const edge=(s,z,y=0,inset=0)=>[s*(beam(z)-inset),sheer(z)+y,z];
    const side=(s,z,t)=>{
      const low=sat((t-.57)/.43), bow=pow(sat((-z+1)/6.58),4);
      const x=s*beam(z)*(1-.11*t-.89*pow(low,1.65)),curve=pow(z/5.6,2);
      const y=t<=.57?sheer(z)*(1-t/.57):-(.75-.47*curve)*sin(low*PI*.5);
      return [x,y,z+bow*.77*t-.32*pow(sat(z/5.4),4)*t];
    };
    for(const s of sides){
      include(grid(54,8,(u,v)=>[...side(s,mix(BOW,AFT,u),v*.57),u,1-v]),hull);
      include(grid(54,8,(u,v)=>side(s,mix(BOW,AFT,u),.57+v*.43)),keel);
      const rails=Array.from({length:28},(_,i)=>mix(BOW,AFT,i/27));
      path(coat,rails.map(z=>edge(s,z,.005)),.036,44);
      path(chrome,rails.map(z=>edge(s,z,-.045)),.016,44);
      path(mahogany,rails.slice(1).map(z=>edge(s,z,.039,.071)),.032,42);
      // Leave a real opening for the saloon and the lowered cockpit sole.
      for(const [z0,z1,inset] of [[BOW,-2.64,0],[-2.64,1.23,.94],[1.23,5.01,.565],[5.01,AFT,0]]){
        include(grid(5,24,(u,v)=>{
          const z=mix(z0,z1,v),x=s*mix(inset,beam(z),u);
          return [x,sheer(z),z,x/1.48+.029,z/3.2];
        }),teak);
      }
      for(const z of [-4.42,-.28,4.45]){
        const x=s*(beam(z)-.17),y=sheer(z)+.02;
        box(chrome,x,y,z,.082,.023,.26);
        shadow(x,y-.013,z,.30,.544,.01542*z-.019);
        for(const a of sides)for(const b of sides){
          pole(black,x+.027*a,y+.011,z+.106*b,.006,.002,undefined,6);
          pole(chrome,x+.027*a,y+.013,z+.106*b,.004,.002,undefined,6);
        }
        for(const i of sides)pole(chrome,x,y,z+.077*i,.02,.065);
        rod(chrome,[x,y+.075,z-.17],[x,y+.075,z+.17],.02);
      }
    }
    for(const [a,m] of [[BOW,hull],[AFT,navy]]){
      include(grid(2,18,(u,v)=>side(2*u-1,a,v)),m);
    }
    include(grid(2,2,(u,v)=>[mix(-1.12,1.12,u),mix(.425,.986,v),5.225+v*.105]),transom);
    // Fin, bulb and skeg. The sail drive is tucked aft of the keel.
    include(grid(16,8,(u,v)=>[sin(u*tau)*(.154-v*.093),-.54-v*1.28,cos(u*tau)*(.91-.39*v)+.37*v]),keel);
    orb(keel,0,-1.81,.3,.16,.145,1);
    include(grid(16,4,(u,v)=>[sin(u*tau)*.068,-.29-1.17*v,4.1+cos(u*tau)*(.44-.09*v)+.11*v]),keel);
    rod(chrome,[0,-.35,1.73],[0,-.91,2.63],.038);orb(gold,0,-.9,2.65,.061,.06,.11);
    for(let k=0;k<3;k++){
      const a=k*tau/3;
      include(new T.SphereGeometry(1,9,6).scale(.068,.156,.018).rotateY(.38).translate(0,.129,0).rotateZ(a).translate(0,-.9,2.65),gold);
    }
    box(coat,0,.231,5.48,2.02,.09,.58);box(teak,0,.284,5.48,1.94,.024,.524);
    for(const s of sides){
      path(chrome,[[s*.23,.39,5.21],[s*.23,.388,5.677],[s*.23,.33,5.8],[s*.23,-.37,5.79]],.021);
      rod(chrome,[s*.84,.36,5.214],[s*.84,.286,5.47],.026);
    }
    for(let k=0;k<3;k++)rod(alloy,[-.23,.17-k*.22,5.79],[.23,.17-k*.22,5.79],.024);
    // Cabin, with open companionway, hatches, glazing and a small chart table.
    box(teak,0,-.541,-.63,1.84,.05,3.91);
    box(mahogany,0,.267,-2.545,1.865,1.7,.075);
    box(coat,0,1.295,-2.555,1.888,.49,.09);
    box(mahogany,0,.62,-2.484,1.45,.89,.07);
    const chart=std(0xffffff,.8,0,{map:art(1024,688,(c,w,h)=>{
      c.scale(2,2);w/=2;h/=2;
      c.fillStyle='#badce0';c.fillRect(0,0,w,h);
      for(let i=0;i<11;i++){
        stroke(c,'#6b93988f',1,[[i*50,0],[i*50,h]]);stroke(c,'#6b93988f',1,[[0,i*50],[w,i*50]]);
      }
      const fw=window.FW;
      if(fw?.islands && fw?.shoreFactor){
        const chartScale=.072;
        const project=(x,z)=>[259+chartScale*x,189+chartScale*z];
        for(const i of fw.islands){
          if(i.x< -5000)continue;
          for(const d of [345,170,0]){
            const pts=[];
            for(let n=0;n<=192;n++){
              const a=n*tau/192,r=fw.shoreFactor(a,i.seed);
              pts.push(project(i.x+(i.rx+d)*r*cos(a),i.z+(i.rz+d)*r*sin(a)));
            }
            patch(c,d===345?'#b4d9de':d?'#a9ced3':'#ede8c6',pts);
            stroke(c,d?'#96b8bd':'#546951',d ? .7:1.3,pts);
          }
        }
        for(let i=0;i<157;i++){
          const x=rand()*w,y=rand()*h;
          const xx=(x-259)/chartScale,zz=(y-189)/chartScale;
          if(!fw.depth||fw.shore(xx,zz)<120)continue;
          c.fillStyle='#37505b';c.font='italic 7px serif';c.fillText(fw.depth(xx,zz).toFixed(1),x,y);
        }
        const course=[project(0,0),project(-555,25),project(-1704,-167),project(-3820,-687)];
        stroke(c,'#bd564e',1.8,course);
        for(const [x,y] of course){c.beginPath();c.arc(x,y,3,0,tau);c.fillStyle='#b74d43';c.fill()}
        c.fillStyle='#48564c';c.font='bold 11px Georgia,serif';c.fillText('KEY WEST',306,251);
        c.fillText('Sunset Key',132,241);c.fillText('Fleming Key',353,76);
      }
      c.fillStyle='#2b4d55';c.font='19px Georgia,serif';c.fillText('Florida Keys',24,29);
      c.font='9px Arial';c.fillText('KEY WEST   /   WESTERN APPROACH',24,46);
      for(let i=0;i<16;i++){
        const a=i*tau/16,r=i%4?11:23;
        stroke(c,'#364e54',1.1,[[66,277],[66+cos(a)*r,277+sin(a)*r]]);
      }
      c.beginPath();c.arc(66,277,17,0,tau);c.stroke();
      c.fillText('N',63,251);
    })});
    include(grid(1,1,(u,v)=>[mix(-.64,.64,u),mix(.247,.99,v),-2.446]),chart);
    for(const s of sides){
      box(mahogany,s*.924,.206,-.67,.058,1.57,3.93);
      box(mahogany,s*.654,-.306,-1.21,.52,.52,2.4);
      for(let k=0;k<3;k++){
        upholstery(navy,s*.646,.006,-2.008+.798*k,.507,.125,.795,.044);
        upholstery(cushion,s*.808,.294,-2.008+.798*k,.146,.49,.797,.046,0,-s*.12);
        shadow(s*.742,.072,-2.008+.798*k,.362,1.312);
      }
      upholstery(ochre,s*.57,.247,-2.244,.321,.35,.151,.064,.26*s,.078*s);
      upholstery(azure,s*.655,.258,-.84,.176,.37,.351,.071,-.11*s,.254*s);
      rod(mahogany,[s*.653,.693,-2.463],[s*.653,.693,.48],.023);
      rod(gold,[s*.84,1.049,-2.463],[s*.84,1.049,.586],.013);
      for(const z of [-2.107,-1.362,-.615,.142]){
        box(mahogany,s*.95,.418,z,.124,.652,.036);
        box(gold,s*.831,.582,z,.083,.113,.066);
        box(lamp,s*.811,.536,z,.059,.023,.054);
      }

      box(mahogany,s*.79,.89,-.67,.295,.28,3.75);
      for(let i=0;i<5;i++){
        const z=i*.686-2.013;
        box(teak,s*.64,.91,z,.018,.216,.654);
        orb(gold,s*.62,.89,z-.23,.018);
      }
      box(coat,s*.644,.225,1.192,.56,1.655,.072);
      box(mahogany,s*.401,.216,.896,.064,1.45,.69);
      box(mahogany,s*.383,.97,1.245,.058,1.077,.095);
      for(let j=0;j<4;j++)box(teak,0,-.309+j*.252,.695+j*.149,.771,.053,.187);
      // Side windows taper inward with the coach roof.
      const pane=(u,v)=>[s*(1.013-.114*v),1.045+v*.464,mix(-2.583,1.245,u)];
      for(const [y0,y1,m] of [[0,.32,coat],[.32,.853,windowMat],[.853,1,coat]]){
        include(grid(1,1,(u,v)=>pane(u,mix(y0,y1,v))),m);
      }
      for(const v of [.32,.853])rod(black,pane(0,v),pane(1,v),.019);
      for(const t of [0,.355,.694,1])rod(coat,pane(t,0),pane(t,1),.055);
      box(coat,s*.665,1.519,.934,.512,.087,.65);
      box(coat,s*.691,1.28,1.198,.549,.525,.089);
      path(mahogany,[[s*.66,1.55,-2.27],[s*.66,1.647,-2.124],[s*.66,1.65,.327],[s*.66,1.547,.441]],.027);
      for(let i=0;i<3;i++)pole(chrome,s*.66,1.55,-1.89+i*.916,.018,.1);
      for(let k=0;k<3;k++){
        const x=s*(.746+.042*k);
        path([azure,rope,crimson][k],[[s*.148,1.639,-1.032],[x,1.615,-.808],[x,1.605,.971],[x,1.589,1.27],[s*1.156,1.42,1.508]],.011,19);
        box(black,x,1.596,.784,.038,.073,.223);
      }
      box(coat,s*.812,1.45,1.271,.152,.068,.066);
      box(cockpitLamp,s*.812,1.45,1.308,.119,.047,.021);
    }
    box(coat,0,1.521,-.998,1.849,.086,3.221);
    // Saloon headliner and mahogany deck beams.
    for(let i=0;i<9;i++)box(mahogany,-.8+i*.20,1.476,-.948,.008,.016,3.003);
    for(const z of [-2.38,-1.49,-.214,.569]){
      box(mahogany,0,1.458,z,1.821,.048,.079);
      for(const s of sides)rod(mahogany,[s*.827,1.459,z],[s*.965,1.039,z],.045);
    }
    box(mahogany,0,1.283,-2.493,1.861,.285,.048);
    for(const x of [-.48,.48]){
      rod(gold,[x,1.27,-2.471],[x,1.27,-2.416],.102,undefined,22);
      rod(glass,[x,1.27,-2.414],[x,1.27,-2.399],.085,undefined,22);
      for(let i=0;i<12;i++)orb(coat,x+.071*cos(i*tau/12),1.27+.071*sin(i*tau/12),-2.398,.004,.004,.004,undefined,6);
      rod(coat,[x,1.27,-2.397],[x+.051,1.304,-2.397],.004);
      rod(coat,[x,1.27,-2.397],[x-.041,1.273,-2.397],.004);
    }
    box(mahogany,0,1.587,.444,.929,.057,.476);
    box(teak,0,1.62,.443,.868,.012,.424);
    for(const z of [-2.01,-.252]){
      box(alloy,0,1.58,z,.715,.047,.568);box(black,0,1.602,z,.66,.028,.52);
      box(glass,0,1.619,z,.616,.015,.475);
      for(const s of sides)box(chrome,s*.208,1.641,z-.226,.083,.032,.037);
    }
    for(const z of [-1.95,-.65,.31]){
      pole(gold,0,1.433,z,.113,.041);pole(lamp,0,1.413,z,.088,.025);
    }
    pole(chrome,0,-.55,-1.54,.046,.677);
    box(mahogany,0,.163,-1.54,.569,.058,1.092);box(teak,0,.199,-1.54,.53,.016,1.056);
    shadow(.122,.21,-1.46,.212,.214);
    pole(navy,.122,.208,-1.46,.042,.099);ring(navy,.164,.264,-1.46,.026,.007);
    ring(coat,.122,.308,-1.46,.042,.004,undefined,PI/2);pole(mahogany,.122,.308,-1.46,.038,.001);
    shadow(-.096,.211,-1.83,.358,.433);
    box(navy,-.096,.226,-1.83,.163,.041,.225,undefined,0,.14);
    box(cushion,-.096,.232,-1.83,.157,.033,.211,undefined,0,.14);
    box(mahogany,-.096,.251,-1.83,.163,.008,.225,undefined,0,.14);
    rod(gold,[-.176,.258,-1.774],[-.046,.258,-1.857],.006);
    for(const s of sides){
      box(mahogany,s*.282,.213,-1.54,.013,.036,1.103);
      for(let i=0;i<4;i++)pole(gold,s*.253,.207,-2.002+i*.309,.009,.007);
    }
    box(mahogany,0,1.05,-2.856,1.39,.121,.73);
    box(glass,0,1.129,-2.849,1.061,.047,.585);
    // Binnacle, leather wrapped wheel, brass compass and navigation repeater.
    box(teak,0,.702,3.13,1.158,.058,3.808);
    box(coat,0,.897,5.044,1.166,.389,.071);
    pole(chrome,0,.732,3.455,.237,.076);
    pole(coat,0,.8,3.455,.182,.765,undefined,16,.145);
    pole(black,0,1.558,3.455,.178,.083);
    pole(gold,0,1.637,3.455,.17,.031);
    orb(glass,0,1.66,3.455,.14,.105,.14);
    path(chrome,[[-.236,.74,3.25],[-.236,2.024,3.25],[-.196,2.100,3.25],[0,2.106,3.25],[.196,2.100,3.25],[.236,2.024,3.25],[.236,.74,3.25]],.021,24);
    upholstery(black,0,2.03,3.317,.407,.213,.076,.015);
    for(const s of sides)for(const j of sides)orb(alloy,s*.183,2.03+j*.082,3.355,.005);
    const dial=art(512,224,(c,w,h)=>{c.fillStyle='#0d1b20';c.fillRect(0,0,w,h)});
    const lcd=new T.MeshBasicMaterial({map:dial,side:T.DoubleSide,toneMapped:false});
    include(grid(1,1,(u,v)=>[mix(-.174,.174,u),mix(1.959,2.108,v),3.356]),lcd);
    ring(chrome,0,0,0,.547,.025,wheel,0,0,64);
    ring(mahogany,0,0,.003,.552,.027,wheel,0,0,64);
    for(let i=0;i<9;i++){
      const a=tau*i/9,x=sin(a),y=cos(a);
      rod(chrome,[0,0,0],[x*.542,y*.542,0],.014,wheel);
      orb(gold,x*.53,y*.53,0,.026,.026,.026,wheel,8);
    }
    for(let i=-2;i<=2;i++)ring(rope,i*.017,.549,0,.029,.007,wheel,0,PI*.5,12);
    rod(chrome,[0,0,-.17],[0,0,.066],.074,wheel,20);
    rod(gold,[0,0,.065],[0,0,.087],.052,wheel,20);
    rod(chrome,[.155,1.437,3.426],[.27,1.532,3.392],.014);
    orb(crimson,.274,1.54,3.395,.028);
    for(const s of sides){
      box(coat,s*.565,.914,3.144,.055,.466,3.81);
      box(coat,s*.881,1.041,2.38,.634,.219,2.221);
      box(teak,s*.87,1.162,2.399,.602,.045,2.158);
      box(coat,s*1.23,1.212,2.396,.176,.387,2.237);
      upholstery(navy,s*1.116,1.296,2.363,.096,.208,1.998,.031);
      for(let i=0;i<3;i++){
        const z0=1.706+i*.647;
        upholstery(cushion,s*.852,1.235,z0,.47,.104,.628,.029);
        shadow(s*.612,1.187,z0,.18,.964);
        shadow(s*1.078,1.289,z0,.265,1.123);
        for(const j of sides)for(const k of sides)orb(cushion,s*.852+j*.117,1.285,z0+k*.168,.011,.004,.011);
        rod(navy,[s*.617,1.25,z0-.28],[s*.617,1.25,z0+.28],.004);
      }
      for(const z of [1.54,3.22]){
        const x=s*1.23;
        pole(black,x,1.399,z,.122,.046);
        pole(chrome,x,1.427,z,.11,.14,undefined,12,.081);
        pole(black,x,1.558,z,.106,.05);
        pole(alloy,x,1.605,z,.058,.019);
        for(let i=0;i<3;i++)ring(rope,x,1.453+i*.025,z,.11-i*.005,.014,undefined,PI/2,0,16);
      }
      for(let i=0;i<4;i++)include(new T.TorusGeometry(.145+i*.016,.01,6,20).scale(1,1.25,1).rotateY(s*PI*.5).translate(s*(.531-i*.009),.969,1.67),rope);
      path(rope,[[s*1.23,1.519,1.65],[s*1.023,1.448,1.551],[s*.624,1.362,1.466],[s*.507,1.109,1.511],[s*.509,.903,1.653]],.012);
      // Pulpits and lifelines follow the changing beam and sheer.
      const stops=[-5.305,-4.184,-2.768,-1.15,.48,2.141,3.724,4.796,5.189];
      for(const z of stops){
        const p=edge(s,z,.025,.081);
        pole(chrome,...p,.047,.033);
        rod(chrome,p,edge(s,z,.687,.081),.018);
      }
      for(const h of [.385,.682])for(let i=1;i<stops.length;i++){
        const a=stops[i-1],b=stops[i],loose=i>1&&i<7;
        path(chrome,[edge(s,a,h,.081),edge(s,(a+b)*.5,h-(loose ? .048:0),.081),edge(s,b,h,.081)],loose ? .0075:.019,5);
      }
      const stern=edge(s,5.189,.682,.081);
      path(chrome,[stern,[s*1.035,1.777,5.279],[s*.566,1.777,5.28],[s*.481,1.691,5.282],[s*.481,1.117,5.283]],.021,15);
      rod(chrome,edge(s,5.189,.385,.081),[s*.481,1.47,5.28],.019);
      const bow=edge(s,-5.305,.682,.081);
      rod(chrome,bow,[0,2.053,-5.72],.021);
      const x=s*(beam(-4.646)-.081);
      box(black,x,1.946,-4.646,.097,.145,.115);
      box(s>0?starboard:port,x+s*.035,1.942,-4.675,.056,.095,.094);
    }
    pole(chrome,0,1.07,5.125,.026,.337);pole(lamp,0,1.4,5.125,.046,.095);
    path(chrome,[[0,1.323,-5.301],[0,1.373,-5.757],[0,1.285,-5.765],[0,1.036,-5.672]],.042);
    ring(orange,-.858,1.496,5.333,.251,.065);
    ring(rope,-.858,1.496,5.335,.339,.012);
    for(let i=0;i<4;i++){
      const a=tau*i/4+PI*.25;
      include(new T.TorusGeometry(.251,.067,8,4,.392).rotateZ(a-.196).translate(-.858,1.496,5.333),coat);
      rod(rope,[-.858+.287*cos(a),1.496+.287*sin(a),5.334],[-.858+.346*cos(a),1.496+.346*sin(a),5.334],.012);
    }
    rod(mahogany,[.931,1.123,5.192],[.931,2.63,5.77],.022);
    orb(gold,.931,2.636,5.77,.043);
    // Double-spreader fractional sloop rig, including running sheets and stays.
    pole(alloy,0,1.56,-1,.099,13.086,undefined,12,.065);
    pole(chrome,0,14.612,-1,.024,.427);pole(lamp,0,14.645,-1,.055,.109);
    for(const y of [5.9,9.94]){
      const b=y<8?1.342:.899;
      for(const s of sides){
        rod(alloy,[0,y,-1],[s*b,y+.117,-.791],.046,undefined,8,.021);
        rod(chrome,[s*b,y+.117,-.791],[0,y+4.208,-1],.009);
      }
    }
    rod(chrome,[0,14.365,-1],[0,1.41,-5.345],.011);
    for(const s of sides){
      const p=edge(s,-.511,.053,.205);
      const ax=p[0],x=s*1.342;
      rod(chrome,p,[ax,1.381,-.511],.024);
      rod(chrome,[ax,1.381,-.511],[x,6.017,-.791],.012);
      rod(chrome,[ax,1.381,-.511],[0,6.017,-1],.009);
      rod(chrome,[x,6.017,-.791],[s*.899,10.057,-.791],.012);
      rod(chrome,[s*.899,10.057,-.791],[0,14.46,-1],.012);
      rod(chrome,[0,14.568,-1],[s*.995,1.111,5.19],.009);
      rod(alloy,[s*.944,1.771,4.91],[s*.995,1.111,5.19],.021);
      rod(s>0?crimson:azure,[s*.093,1.592,-.996],[s*.073,14.531,-.975],.01);
    }
    rod(alloy,[0,0,0],[0,0,4.327],.083,boom,8);
    for(const z of [.266,2.84,4.204])rod(black,[0,0,z],[0,0,z+.103],.091,boom);
    rod(chrome,[0,-1.171,0],[0,-.053,1.592],.041,boom);
    rod(rope,[0,-.943,0],[0,-.08,1.98],.018,boom);
    // Dacron panels. The leech and reinforcement art use the same
    // normalized sail planform as the corresponding dynamic mesh.
    const chord=(v,jib)=>jib?(1-.992*v):(1-.972*v+.063*sin(v*PI));
    function cloth(jib){
      const map=art(jib?1024:2048,2048,(c,w,h)=>{
        const plan=(u,v)=>[w*(u*chord(v,jib)+(jib ? .983*v:0)),h*(1-v)];
        const grad=c.createLinearGradient(0,h,w,h*.22);
        grad.addColorStop(0,'#d0c9b5');grad.addColorStop(.19,'#f8f3e3');grad.addColorStop(.57,'#fffdf3');grad.addColorStop(1,'#e9e8dc');
        c.fillStyle=grad;c.fillRect(0,0,w,h);
        let count=jib?11:13;
        for(let k=0;k<count;k++){
          const p=k/count,q=(k+1)/count;
          patch(c,'rgba(131,104,55,'+(rand()*.078)+')',[plan(0,p),plan(0,q),plan(1,q+.069),plan(1,p+.069)]);
          stroke(c,'#76664f45',3,[plan(0,p),plan(1,p+.069)]);
          stroke(c,'#fffefaeb',2,[plan(0,p+.002),plan(1,p+.071)]);
          c.setLineDash([4,4]);
          stroke(c,'#645b4959',2,[plan(0,p+.005),plan(1,p+.074)]);c.setLineDash([]);
        }
        // Individual threads and small in-weave variations.
        for(let i=0;i<w;i+=3)stroke(c,'#80603813',1,[[i,0],[i,h]]);
        for(let j=0;j<h;j+=3)stroke(c,'#80603810',1,[[0,j],[w,j]]);
        for(let k=0;k<4200;k++){
          c.fillStyle='#73664c17';c.fillRect(rand()*w,rand()*h,.65+rand()*1.4,rand()*7);
        }
        for(const u of [0,1]){
          for(let i=0;i<5;i++) {
            const p=.13-i*.024;
            patch(c,'#b7ad9033',[plan(u,0),plan(u+(u?-2:2)*p,0),plan(u,p)]);
          }
          for(let i=0;i<=5;i++)stroke(c,'#8d775e47',2,[plan(u,0),plan(u+(u?-1:1)*i*.058,.121-i*.017)]);
        }
        for(const [k,w0,col] of [[0,24,'#d4c9a9'],[.012,4,'#7c6d5070'],[.017,3,'#7c6d5066']]){
          const pts=Array.from({length:34},(_,i)=>plan(1-k,i/33));
          stroke(c,col,w0,pts);stroke(c,col,w0,[plan(k,0),plan(k,1)]);
        }
        if(!jib){
          for(let j=0;j<5;j++){
            const v=.21+j*.154;
            stroke(c,'#bda97756',12,[plan(.55,v),plan(1,v+.01)]);
            stroke(c,'#fffdf36b',5,[plan(.55,v),plan(1,v+.01)]);
          }
          c.save();c.translate(...plan(.436,.662));c.scale(2.6,1);emblem(c,0,0,91);c.restore();
          c.save();c.translate(...plan(.425,.551));c.scale(2.6,1);
          c.fillStyle='#1d3850';c.textAlign='center';c.font='bold 60px Arial,sans-serif';c.fillText('FW  36',0,0);c.restore();
          for(const v of [.085,.175])for(let n=0;n<8;n++){
            const [x,y]=plan(.057+n*.117,v);
            c.strokeStyle='#85653c';c.lineWidth=5;c.beginPath();c.ellipse(x,y,11,4.4,0,0,tau);c.stroke();
          }
        }
        const stripe=(v,w0,slope,color)=>{
          const pts=Array.from({length:33},(_,i)=>plan(i/32,v+pow(i/32,2)*slope));
          stroke(c,color,w0,pts);
        };
        stripe(.011,51,.029,'#102e47');stripe(.03,8,.027,'#d79934');
        stripe(.039,2,.027,'#5c6a6c');
        if(!jib)stripe(.06,9,.006,'#1c3445');
        if(jib){
          stroke(c,'#193649',11,[plan(.008,0),plan(.008,1)]);
          stroke(c,'#d59a44',4,[plan(.025,0),plan(.025,.995)]);
        }
      });
      const m=std(0xffffff,.86,0,{map});
      // Thin cloth transmits part of the incident light on its shadow side.
      m.customProgramCacheKey=()=>jib?"jib":"main";
      m.onBeforeCompile=shader=>{
        const code=T.ShaderChunk.lights_physical_pars_fragment;
        // Stencil the sail number separately on each face of the cloth.
        if(!jib){
          const stamp=T.ShaderChunk.map_fragment.replace(
            'vec4 sampledDiffuseColor = texture2D( map, vMapUv );',
            'vec2 clothUv=vMapUv; if(!gl_FrontFacing && abs(clothUv.y-.561)<.016 && abs(clothUv.x-.224)<.14) clothUv.x=.448-clothUv.x; vec4 sampledDiffuseColor=texture2D(map,clothUv);'
          );
          shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',stamp);
        }
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',code.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          'vec3 irradiance = (dotNL + 0.42 * max(0.0, -dot(geometryNormal, directLight.direction))) * directLight.color;'
        ));
      };
      return m;
    }
    const NX=26,NY=34;
    function makeSail(jib){
      const geom=grid(NX,NY,(u,v)=>[0,v,u,u*chord(v,jib)+(jib ? .983*v:0),v]);
      geom.attributes.position.setUsage(T.DynamicDrawUsage);
      geom.boundingSphere=new T.Sphere(V(0,6,0),10);
      return mesh(geom,cloth(jib),jib?group:boom);
    }
    const mainsail=makeSail(false),jib=makeSail(true);
    function movingLine(m,r){
      const g=new T.CylinderGeometry(r,r,1,6);
      const obj=mesh(g,m,group),up=V(0,1,0),vec=V(0,0,0);
      if(m===rope){
        const uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*35);
      }
      return (a,b)=>{
        obj.scale.y=vec.subVectors(b,a).length();
        obj.quaternion.setFromUnitVectors(up,vec.normalize());
        obj.position.lerpVectors(a,b,.5);
      };
    }
    const mainSheet=movingLine(rope,.017),foreSheet=movingLine(rope,.016);
    const mainBlock=V(0,1.711,.431);
    box(chrome,0,1.673,.431,1.136,.061,.07);
    orb(black,0,1.722,.431,.084,.06,.057);
    const flagMap=art(512,320,(c,w,h)=>{
      c.fillStyle='#10314c';c.fillRect(0,0,w,h);
      for(const x of [29,475])stroke(c,'#f1af47',11,[[x,0],[x,h]]);
      emblem(c,244,157,121,'#fffadf','#e49b2c');
    });
    const ensign=mesh(grid(12,5,(u,v)=>[u,v,0]),std(0xffffff,.78,0,{map:flagMap}),group);
    const vane=mesh(grid(9,2,(u,v)=>[u,v,0]),ochre,group);
    for(const flag of [ensign,vane])flag.frustumCulled=false;
    combine();
    const teakDry=new T.Color(0xffffff),teakWet=new T.Color(0xb39276);
    let gaugeState='',sheetAngle=0,prevTime=null;
    function update({time=0,reset=false,windAngle=1,windSpeed=12,trim=.5,reef=0,sails=true,wet=0,night=0,steer=0}={}){
      const dt=reset||prevTime===null||time<prevTime?Infinity:time-prevTime;prevTime=time;
      const side=windAngle<0?1:-1,pressure=sat(windSpeed/11)*sat((abs(windAngle)-.1)/.65),flap=1-pressure;
      const t=time%2000,area=sails?max(.02,1-.86*reef):.012;
      const target=side*min(abs(windAngle)*.8,.057+trim*1.256)*sat(windSpeed*.24)*area;
      sheetAngle=mix(sheetAngle,target,1-Math.exp(-dt*4));
      boom.rotation.y=sheetAngle+.018*sin(t*2.3)+.021*flap*sin(6*t);
      const beta=sheetAngle*.707,ca=cos(beta),sa=sin(beta);
      for(const fore of [false,true]){
        const g=(fore?jib:mainsail).geometry,p=g.attributes.position;
        for(let j=0;j<=NY;j++){
          const v=j/NY,span=chord(v,fore),height=fore?12.953:11.398;
          const w=span*(fore?4.24*area:4.222);
          const bulge=w*(.042+.116*pressure)*side*(fore?1:area)*(.82+.18*sin(PI*v));
          for(let i=0;i<=NX;i++){
            const u=i/NX;
            const luff=sin(u*PI)*(.91+.26*cos(PI*u));
            const ripple=sin(27*v+5*u+sin(2*t))*sin(PI*u)*.014+sin(99*v-3*u+t)*.006;
            const flutter=(.021+.16*flap)*u*u*u*sin(35*v-6.04*t+sin(46*v-t*2.9));
            const x=bulge*luff+(ripple+flutter)*span*area,idx=j*(NX+1)+i;
            if(fore){
              const h=height*v+.622*u*span*area+.027*luff;
              p.setXYZ(idx,x*ca+u*w*sa,1.413+h,-5.345+v*4.345+u*w*ca-x*sa);
            }else{
              const h=v*height*area+.012*luff*area;
              const folds=(1-area)*sin(PI*v*8+sin(u*13));
              p.setXYZ(idx,x*(1-Math.exp(-v*13))+.066*folds,.055+h+.032*folds,.013+u*w);
            }
          }
        }
        p.needsUpdate=true;g.computeVertexNormals();
      }
      const end=V(0,-.089,2.069).applyQuaternion(boom.quaternion).add(boom.position);
      mainSheet(mainBlock,end);
      const clew=V(0,0,0).fromBufferAttribute(jib.geometry.attributes.position,NX);
      foreSheet(clew,V(side*1.242,1.515,1.541));
      for(const flag of [ensign,vane]){
        const high=flag===vane,nx=high?9:12,ny=high?2:5;
        const p=flag.geometry.attributes.position;
        for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
          const u=i/nx,v=j/ny;
          const l=(high ? .73:.898)*u,amplitude=sat(windSpeed/6);
          const lift=v*(high ? .149*(1-u*.977):.49);
          const flutter=amplitude*.099*u*sin(11*u-7.1*t-1.1*v);
          const dx=-sin(windAngle)*l*amplitude+cos(windAngle)*flutter;
          const dz=cos(windAngle)*l*amplitude+sin(windAngle)*flutter;
          const dy=lift-u*.164*(1-amplitude)-.726*l*(1-amplitude)+.027*u*cos(14*u-6.91*t);
          p.setXYZ(j*(nx+1)+i,(high?0:.931)+dx,(high?14.873:2.103)+dy,(high?-1:5.568+.188*v)+dz);
        }
        p.needsUpdate=true;flag.geometry.computeVertexNormals();
      }
      wheel.rotation.z=-steer*1.296;
      teak.color.copy(teakDry).lerp(teakWet,wet);teak.roughness=.58-.38*wet;
      coat.roughness=.32-.14*wet;navy.roughness=.34-.12*wet;
      lamp.emissiveIntensity=.06+night*3;cockpitLamp.emissiveIntensity=.05+night*2;
      port.emissiveIntensity=starboard.emissiveIntensity=.062+night*3.42;
      const knots=windSpeed.toFixed(1),degree=Math.round(abs(windAngle)*180/PI),s=windAngle<0?'P':'S';
      const key=[knots,degree,s,night>.54].join(',');
      if(key!==gaugeState){
        gaugeState=key; const c=dial.image.getContext('2d',{willReadFrequently:true});
        c.fillStyle='#07171c';c.fillRect(0,0,512,224);
        c.textAlign='center';c.fillStyle=night>.54?'#ff5932':'#8bc4c6';c.font='bold 25px Arial';
        c.fillText('WIND  /  KT',127,54);c.fillText('ANGLE  /  '+s,382,54);
        c.fillRect(254,23,2,171);c.fillStyle=night>.54?'#ff8854':'#f3fce6';c.font='bold 74px monospace';
        c.fillText(knots,127,154);c.fillText(degree+'°',382,154);dial.needsUpdate=true;
      }
    }
    update();prevTime=null;
    return {group,update};
  };
})();
