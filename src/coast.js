/* Fairwinds | Florida Keys shoreline generator. All distances are metres.
   Each island owns a coarse shell and independent stretches of shoreline.
   Wind animation only touches vertices marked by the foliage generator. */
(() => {
  'use strict';
  const {sin,cos,PI,hypot,max,min,floor,abs} = Math, tau=2*PI;
  const T=THREE;
  const rand = seed => () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=(rng,arr)=>arr[floor(rng()*arr.length)];
  // Same normalized ellipse as navigation and the water shader.
  window.shoreFactor ||= function(angle,seed){
    const a=angle+2.04+.718*(seed-1);
    return .992+.024*sin(3*a)+.013*sin(8*a)+.008*sin(17*a)+.004*sin(33*a);
  };

  // Seamless limestone atlas. R = eroded macro relief; G = fracture distance;
  // B = pitted grain; A = colonies of small encrusting shells.
  function reliefMap(){
    const n=512,r=rand(781534),bytes=new Uint8Array(4*n*n),relief=new Float32Array(n*n),fines=new Float32Array(n*n);
    const byte=v=>min(255,max(0,floor(v*255+.5)));
    for(let k=0;k<=7;k++){
      const s=4<<k,grid=Float32Array.from({length:s*s},()=>r()-.5),w=.63**k;
      for(let y=0;y<n;y++){
        const fy=y*s/n,iz=floor(fy),a=iz*s,b=((iz+1)%s)*s,py=fy-iz,v=py*py*(3-2*py);
        for(let x=0;x<n;x++){
          const fx=x*s/n,ix=floor(fx),jx=(ix+1)%s,px=fx-ix,u=px*px*(3-2*px);
          const value=(grid[a+ix]*(1-u)+grid[a+jx]*u)*(1-v)+(grid[b+ix]*(1-u)+grid[b+jx]*u)*v;
          relief[y*n+x]+=value*w;
          if(k>=4)fines[y*n+x]+=value*(.81**(k-4));
        }
      }
    }
    const m=7,sites=Float32Array.from({length:2*m*m},()=>r()*.88+.06);
    for(let i=0;i<relief.length;i++){
      const x=i%n,z=floor(i/n),w=relief[i],v=fines[i];
      const a=x*m/n+.27*w+.024*v,b=z*m/n+.28*relief[(i+178)%relief.length]+.021*v;
      let d=99,e=99;
      for(let j=floor(b)-1;j<=floor(b)+1;j++){
        for(let k=floor(a)-1;k<=floor(a)+1;k++){
          const h=2*((j+m)%m*m+(k+m)%m),q=(a-k-sites[h])**2+(b-j-sites[h+1])**2;
          if(q<d){e=d;d=q}else if(q<e)e=q;
        }
      }
      bytes[4*i]=byte(.53+.63*w);
      bytes[4*i+1]=byte(Math.sqrt(e)-Math.sqrt(d));
      bytes[4*i+2]=byte(.52+v*.54+(r()-.5)*.33);
    }
    for(let i=0;i<460;i++){
      const cx=r()*n,cy=r()*n,rad=4+12*r();
      for(let q=0;q<26;q++){
        const x=floor(cx+(r()-.5)*rad*2),y=floor(cy+(r()-.5)*rad*2),s=1.3+2.8*r();
        for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
          const d= Math.sqrt(j*j+k*k)/s;
          if(d>1)continue;
          const at=4*(((y+j+n)%n)*n+(x+k+n)%n)+3;
          bytes[at]=byte(.13+.87*max(0,1-abs(d-.64)*2.5)*(.7-.08*j));
        }
      }
    }
    const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  }
  const coastLight=`
    varying vec3 shoreCoord;
    varying vec2 localXZ;
    uniform highp sampler2D mineral;
    uniform vec3 shoreBreeze;
    uniform int shadowCount;
    uniform vec3 rockBase[24];
    uniform vec2 coastOrigin;
    vec4 stoneAt(vec3 p,vec3 weight){
      return texture2D(mineral,p.zy)*weight.x+
             texture2D(mineral,p.xz)*weight.y+
             texture2D(mineral,p.xy)*weight.z;
    }
    float comp(float v){return clamp(v,0.,1.);}
    // Screen derivatives of the island's detail field let scan-sized features
    // shade continuously across triangle edges without another normal atlas.
    vec3 roughSurface(vec3 pos,vec3 n,float h,float amount){
      vec3 x=dFdx(-pos),y=dFdy(-pos);
      vec3 a=cross(y,n),b=cross(n,x);float det=dot(x,a);
      vec3 g=(dFdx(h)*a+dFdy(h)*b)*sign(det);
      float len=max(.0000001,abs(det)+.61*amount*length(g));
      return normalize(n-amount*g/len);
    }
  `;
  const shoreShader=`
    float surfaceKind=floor(vMapUv.x*4.)+4.*(3.-floor(vMapUv.y*4.));
    float dCam=length(vViewPosition);
    vec3 p=shoreCoord;
    float seaGloss=0.;
    if(surfaceKind==11.&&dCam<230.){
      vec3 faceted=normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition)));
      normal=normalize(mix(normal,faceted,.19));
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      vec3 weight=wn*wn;weight*=weight;weight/=max(.00001,dot(weight,vec3(1.)));
      vec3 q=p+vec3(p.z*.23,p.x*.077+p.z*.16,-p.x*.28);
      vec4 base=stoneAt(q*.382,weight);
      vec4 middle=stoneAt(q*1.21+base.r*.071,weight);
      vec4 fine=stoneAt(q*3.04,weight);
      float strat=p.y*29.+p.x*.75+p.z*1.79+base.r*12.+middle.r*3.+fine.b*1.2;
      float strata=pow(max(0.,cos(strat)),7.);
      float line=(1.-smoothstep(.008,.095,base.g))*(.72+.22*middle.b);
      float crack=(1.-smoothstep(.006,.081,middle.g))*.63;
      float pores=(1.-smoothstep(.06,.255,middle.b))*.78;
      vec4 speck=texture2D(mineral,(q.xz+vec2(q.y*.49,-q.y*.83))*9.09);
      float grain=(fine.b-.5)*.74+(middle.b-.5)*.52+(speck.b-.5)*.68;
      float facing=comp(.45+.65*wn.y);
      float h=base.r*.43+middle.r*.26+.09*grain-.057*strata-.21*line-.07*crack-.04*pores;
      float lichen=smoothstep(.49,.72,base.r+.26*(middle.b-.5))*.87;
      float waterMark=p.y+(.5-middle.r)*.28+(.5-base.b)*.13;
      float splash=sin(shoreBreeze.z*1.32+dot(p.xz,vec2(.95,.48)))*.048;
      float wet=1.-smoothstep(.14,.32,waterMark+splash);
      float shell=comp((1.-smoothstep(.22,.62,waterMark))*smoothstep(-.14,.11,waterMark))*middle.a*smoothstep(.24,.53,base.r);
      normal=roughSurface(vViewPosition,normal,h+shell*.064,.068*(1.-smoothstep(20.,72.,dCam)));
      vec3 limestone=mix(vec3(.39,.375,.362),vec3(.88,.807,.656),smoothstep(.05,.88,middle.r));
      limestone*=.49+base.r*.76+.63*grain;
      limestone*=vec3(.136)+1.24*vColor.rgb;
      limestone*=.39+.62*facing;
      limestone=mix(limestone,vec3(.19,.226,.101)*(.56+1.1*fine.b),lichen*.71);
      limestone*=max(.036,1.-.71*line-.49*crack-.93*pores);
      limestone*=.69+.47*middle.r-.24*strata;
      limestone*=mix(vec3(1.),vec3(.22,.27,.245),wet);
      limestone+=shell*vec3(.61,.54,.418);
      limestone*=.62+.38*smoothstep(-.04,.21,p.y);
      diffuseColor.rgb=limestone;
      seaGloss=wet*.62;
    }else if(surfaceKind==10.&&dCam<260.){
      // The surface height follows distance along the beach. Use it as
      // the cross-shore coordinate, so wrack and low ridges follow the tide.
      vec4 bank=texture2D(mineral,p.xz*.029);
      vec4 beach=texture2D(mineral,(p.xz+.48*bank.rb)*.106);
      vec4 st=texture2D(mineral,p.xz*.51);
      vec4 grain=texture2D(mineral,p.xz*1.77);
      float ridge=p.y*81.+4.7*beach.r+.61*st.r+.85*sin(p.x*.85+p.z*.69);
      float wrinkle=sin(ridge)+.21*cos(2.*ridge);
      float run=.052*sin(1.76*shoreBreeze.z+p.x*.46+p.z*.33);
      float waterline=p.y+run+.126*(beach.r-.5)+.073*(st.r-.5);
      float wet=1.-smoothstep(.064,.484,waterline);
      float glassy=1.-smoothstep(-.016,.17,waterline);
      float height=p.y-.49-.48*(bank.r-.5)+.224*(beach.r-.5)+.09*(st.r-.5);
      float wrack=(1.-smoothstep(.017,.091,abs(height)))*smoothstep(.32,.74,beach.r+.39*(st.b-.5));
      float fleck=smoothstep(.45,.91,st.b+.17*grain.b);
      float pebble=(1.-smoothstep(.07,.213,grain.b))*.36;
      float shell=st.a*.61+pebble;
      float hummock=.57*beach.r+.43*bank.r;
      vec3 sand=mix(vec3(.675,.546,.362),vec3(.232,.153,.078),wet*.83);
      sand*=.43+.76*hummock+.22*st.r+.21*(st.b-.5)+.31*(grain.b-.5)+.057*wrinkle;
      sand*=1.-.41*glassy-.20*pebble;
      sand=mix(sand,vec3(.135,.081,.028)*(.28+.85*st.b),wrack*(.37+.63*fleck));
      sand+=vec3(.29,.26,.21)*shell;
      float grass=smoothstep(.93,1.9,p.y+.49*(bank.r-.5)+.65*(st.r-.5));
      sand=mix(sand,vec3(.153,.15,.054)*(.54+.6*beach.r+.49*st.b),grass*.89);
      sand*=1.-.32*smoothstep(.61,1.4,p.y)*smoothstep(.04,.64,st.r);
      if(p.y<1.3&&dCam<98.){
        vec2 at=localXZ+coastOrigin;
        float contact=10.;
        for(int j=0;j<24;j++){
          if(j>=shadowCount)break;
          vec3 rock=rockBase[j];
          contact=min(contact,length(at-rock.xy)/max(.1,rock.z));
        }
        sand*=.34+.66*smoothstep(.64,1.73,contact+st.r*.16);
      }
      diffuseColor.rgb=sand;
      normal=roughSurface(vViewPosition,normal,st.r*.21+grain.b*.074+wrinkle*.17+shell*.115,.038);
      seaGloss=wet*.37+glassy*.63;
    }else if((surfaceKind==6.||surfaceKind==7.)&&dCam<340.){
      vec4 patina=texture2D(mineral,p.xz*.033+p.y*vec2(.013,.027));
      vec4 mortar=texture2D(mineral,p.xz*.12+p.y*vec2(.0,.106));
      float damp=1.-smoothstep(1.6,3.46,p.y+.82*patina.r);
      float salt=smoothstep(.48,.82,patina.r+.23*(mortar.r-.5));
      diffuseColor.rgb*=.73+.52*patina.r+.32*mortar.r-.42*damp;
      diffuseColor.rgb+=vec3(.12,.097,.08)*salt*.79*smoothstep(.043,.149,diffuseColor.r);
      normal=roughSurface(vViewPosition,normal,mortar.r+.27*mortar.b,.021);

    }else if(surfaceKind==8.||surfaceKind==14.||surfaceKind==9.){
      vec4 shrub=texture2D(mineral,p.xz*.19+p.y*.13);
      float leafy=.85+.56*shrub.r+.25*shrub.b;
      diffuseColor.rgb*=leafy;
      diffuseColor.rgb*=mix(vec3(.54,.56,.49),vec3(1.13,1.09,1.03),smoothstep(1.3,4.6,p.y+shrub.r));
      diffuseColor.rgb*=vec3(1.22,.96,.78);
    }
  `;
  const sheen=`
    #if NUM_DIR_LIGHTS > 0
      if(seaGloss>0.){
        vec3 v=normalize(vViewPosition),l=directionalLights[0].direction;
        float fr=pow(1.-max(dot(normal,v),0.),4.);
        float shine=pow(max(dot(normal,normalize(v+l)),0.),36.);
        outgoingLight+=seaGloss*(directionalLights[0].color*.084*shine+vec3(.014,.026,.039)*(.2+fr));
      }
    #endif
  `;
  // A single local 2K atlas, drawn once, amortizes material changes across the port.
  function materials(breeze,stoneMap,contacts){
    const r=rand(376872), canvas=document.createElement('canvas');
    canvas.width=canvas.height=2048;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const e=document.createElement('canvas');e.height=e.width=256;
    const ec=e.getContext('2d',{willReadFrequently:true});
    ec.fillStyle='black';ec.fillRect(0,0,256,256);
    function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
    function line(x,y,u,v,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
    function tile(i,bg){
      c.setTransform(1,0,0,1,(i%4)*512,floor(i/4)*512);
      if(bg)rect(0,0,512,512,bg);
    }
    function speckle(n,k){
      for(let i=0;i<n;i++){
        const s=(.3+r()*r()*2.5)*k;
        rect(3+r()*(506-s),3+r()*(506-s),s,s*(.25+.75*r()),r()<.5?'#2816002c':'#fffff841');
      }
    }
    tile(0,'#ffffff');
    tile(1,'#f8f8f3');
    for(let y=0;y<512;y+=16){
      rect(0,y,512,1,'#9d9689');rect(0,y+1,512,2,'#c5c1b8');
      if(r()<.4)rect(0,y+4,512,10,'#edece6');
    }
    tile(2,'#ecebea');
    for(let x=0;x<512;x+=20){
      rect(x,0,2,512,'#9c9d99');rect(x+2,0,1,512,'#ffffff');
      for(let j=0;j<7;j++)rect(x+4,floor(r()*433),r()*9,45,'#645e5616');
    }
    tile(3,'#d3c8ad');
    for(let y=0;y<512;y+=32)for(let x=0;x<512;x+=32){
      const v=173+floor(r()*74);rect(x+1,y+2,30,29,'rgb('+v+','+v+','+(v-10)+')');
      rect(x+1,y,31,2,'#787464');
    }
    for(let i of [4,5]){
      tile(i,'#e5e3d3');
      rect(7,4,498,506,'#83867b');rect(10,10,495,494,'#f7efd9');
      for(let x of [28,266]){
        const g=c.createLinearGradient(0,20,0,420);
        g.addColorStop(0,'#628290');g.addColorStop(.53,'#284452');g.addColorStop(.55,'#1b343d');g.addColorStop(1,'#274349');
        rect(x,28,218,453,g);
        rect(x,28,218,40,'#14171845');
        if(i===4)for(let j=1;j<=2;j++)rect(x,23+151*j,218,10,'#e5e5dc');
        rect(x+104,28,11,453,'#deded6');
        if(i===5)rect(x,420,218,60,'#dbcdb3');
        ec.fillStyle=i===4?'#fff7dc':'#ffc88d';
        ec.fillRect((i-4)*64+x/8,64+5,27,52);
      }
      if(i===5)rect(26,25,460,182,'#15222743');
    }
    for(let i of [6,7]){
      tile(i,'#7e513a');
      for(let y=0;y<512;y+=8)for(let x=0;x<512;x+=28){
        const b=floor(r()*70);
        rect(x+1,y+1,26,7,'rgb('+(151+b)+','+(77+b*.68)+','+(50+b*.57)+')');
      }
      if(i===7){
        for(let k=0;k<2;k++){
          const x=144+k*218;
          c.beginPath();c.arc(x,225,86,PI,tau);c.lineTo(x+86,349);c.lineTo(x-86,349);c.fillStyle='#492e20';c.fill();
          c.beginPath();c.arc(x,230,68,PI,tau);c.lineTo(x+68,336);c.lineTo(x-68,336);c.fillStyle='#201d1d';c.fill();
          rect(x-86,336,172,12,'#dfb185');rect(x-86,348,172,9,'#663628');
        }
        rect(0,414,512,7,'#5b3628');rect(0,421,512,8,'#ba8462');
      }
      speckle(7000,1.4);
    }
    // Natural leaf clusters and palm leaflets use cutout silhouettes, not blended cards.
    for(let idx of [8,14]){
      tile(idx);
      for(let j=0;j<160;j++){
        const a=tau*r(),q=Math.sqrt(r()),x=256+209*cos(a)*q,y=256+186*sin(a)*q*(.93+.169*sin(6.12*a));
        const l=80+(1-y/512)*122+57*r();
        for(let k=0;k<34;k++){
          const t=r()*tau,s=r()*38,v=floor(min(251,l+(r()-.32)*129));
          c.fillStyle='rgb('+v+','+min(255,v+8)+','+v+')';c.beginPath();
          c.ellipse(x+cos(t)*s,y+sin(t)*s,idx===8?14:9,idx===8?6:4,t,0,tau);c.fill();
        }
      }
    }
    tile(9);
    for(let f of [-1,1])for(let i=0;i<93;i++){
      const p=i/95,x=8+p*436,y=256,d=(.67+.33*r())*Math.pow(sin(p*PI),.59);
      const u=min(506,x+27+92*p),v=y+f*243*d;
      const g=floor(152+r()*103);c.fillStyle='rgb('+g+','+min(g+10,255)+','+(g-17)+')';
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+11,y+f*97*d,u,v);
      c.quadraticCurveTo(x+22,y+f*93*d,x+8,y);c.fill();
    }
    line(6,256,493,256,9,'#eee7aa');
    tile(10,'#f4e9ce');speckle(37000,1.4);
    for(let j=0;j<320;j++){
      const y=r()*507,x=r()*452;
      line(x,y,x+25+r()*34,y+2,1,'#9e835b33');
    }
    tile(11,'#bab7a8');
    for(let j=0;j<4800;j++){
      const s=2+23*r()**4,x=24+r()*464,y=24+r()*464;
      c.fillStyle=r()<.5?'#40322028':'#ffffff4f';c.beginPath();c.arc(x,y,s,0,tau);c.fill();
    }
    speckle(17000,1);
    tile(12,'#a17a55');
    for(let y=0;y<512;y+=32){
      rect(0,y,512,2,'#523d2e');
      for(let j=0;j<75;j++){
        const x=425*r(),v=y+2+26*r();line(x,v,x+r()*72,v+r()*2,.7+r()*1.2,r()<.3?'#4e281a45':'#eebc9733');
      }
      for(let x=16;x<512;x+=160)rect(x,y+5,4,4,'#463429');
    }
    tile(13,'#105865');
    rect(5,127,503,260,'#144c50');rect(8,138,496,4,'#f4c86d');rect(8,371,496,4,'#f4c86d');
    c.textAlign='center';c.fillStyle='#fff5d7';c.font='bold 84px Georgia';c.fillText('KEY WEST',256,254,458);
    c.font='600 43px sans-serif';c.fillText('H A R B O R',256,323,397);
    tile(15,'#faeed0');for(let x=0;x<512;x+=85)rect(x,0,42,512,'#c14e39');
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=1;
    const emission=new T.CanvasTexture(e);emission.colorSpace=T.SRGBColorSpace;emission.generateMipmaps=false;emission.minFilter=T.LinearFilter;
    const surface=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.32,emissiveMap:emission,emissive:0xffbd6e});
    surface.onBeforeCompile=shader=>{
      shader.uniforms.shoreBreeze=breeze;
      shader.uniforms.mineral={value:stoneMap};
      Object.assign(shader.uniforms,contacts);
      shader.vertexShader='varying vec3 shoreCoord; varying vec2 localXZ; varying float windowLight; attribute float sway; uniform vec3 shoreBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        shoreCoord=position;
        localXZ=(modelMatrix*vec4(position,1.)).xz;
        windowLight=clamp(-sway,0.,1.);
        if (sway>0.) {
          float cycle=shoreBreeze.z+position.x*.33+position.z*.27;
          transformed.xz+=sway*shoreBreeze.xy*(.58+.24*sin(cycle)+.18*sin(2.3*cycle));
          transformed.y+=sway*.12*length(shoreBreeze.xy)*sin(cycle*2.);
        }`);
      shader.fragmentShader=coastLight+'varying float windowLight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=windowLight;')
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+shoreShader)
        .replace('#include <opaque_fragment>',sheen+'\n#include <opaque_fragment>');
    };
    return surface;
  }

  const colors=new Map();
  function rgb(color){
    if(!colors.has(color)) colors.set(color,new T.Color(color));
    return colors.get(color);
  }
  class Batch {
    constructor(){this.pos=[];this.uv=[];this.col=[];this.sway=[];this.ix=[];this.bulbs=[];this.rocks=[];this.frame(0,0,0)}
    frame(x,z,a){this.x=x;this.z=z;this.c=cos(a);this.s=sin(a)}
    point(x,y,z){return [this.x+x*this.c-z*this.s,y,this.z+x*this.s+z*this.c]}
    lamp(x,y,z,size=1,blinks=0,color=0xffc877){
      const [px,py,pz]=this.point(x,y,z);this.bulbs.push({px,py,pz,size,blinks,color});
    }
    face(a,b,c,d,hex,tex=0){
      const start=this.pos.length/3,color=rgb(hex);
      // Extra padding on large surfaces prevents adjacent atlas tiles leaking at oblique angles.
      const inset=tex===0?.125:tex===10||tex===11||tex===1||tex===2||tex===6?.034:.0045;
      const u0=(tex%4)*.25+inset,v0=.75+inset-floor(tex/4)*.25,uvWidth=.25-2*inset;
      const variableLight=tex===4||tex===5?max(.03,.36+.65*sin(this.x*13.63+a[0]*22.79+a[1]*17.74)):0;
      const pts=[a,b,c,d];
      for(let k=0;k<(d?4:3);k++){
        const p=pts[k],q=p[5]??1;
        this.pos.push(this.x+p[0]*this.c-p[2]*this.s,p[1],this.z+p[0]*this.s+p[2]*this.c);
        this.col.push(min(255,round255(color.r*q)),min(255,round255(color.g*q)),min(255,round255(color.b*q)));
        this.uv.push(u0+(p[3]??(k===1||k===2?1:0))*uvWidth,v0+(p[4]??(k>1?1:0))*uvWidth);
        this.sway.push(p[6]??-variableLight);
      }
      this.ix.push(start,start+1,start+2);
      if(d)this.ix.push(start,start+2,start+3);
    }
    front(x,y,z,w,h,color,t=0){
      const l=x-w*.5,r=x+w*.5;
      this.face([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],color,t);
    }
    block(x,y,z,w,h,d,color,t=0,top=true){
      const l=x-w*.5,r=x+w*.5,f=z-d*.5,b=z+d*.5,u=y+h;
      this.front(x,y,f,w,h,color,t);this.front(x,y,b,w,h,color,t);
      this.face([l,y,f],[l,y,b],[l,u,b],[l,u,f],color,t);
      this.face([r,y,f],[r,y,b],[r,u,b],[r,u,f],color,t);
      if(top)this.face([l,u,f],[r,u,f],[r,u,b],[l,u,b],color,t);
    }
    shaft(x,y,z,topX,topY,topZ,rad,endRad,color,n=7,cap=true){
      let p=[x+rad,y,z],q=[topX+endRad,topY,topZ];
      for(let i=1;i<=n;i++){
        const a=i*tau/n,b=[x+rad*cos(a),y,z+rad*sin(a)],d=[topX+endRad*cos(a),topY,topZ+endRad*sin(a)];
        this.face(p,b,d,q,color);
        if(cap)this.face(q,d,[topX,topY,topZ],null,color);
        p=b;q=d;
      }
    }
    bar(a,b,r,color){
      const f=[r,0,0],g=abs(a[1]-b[1])>abs(a[2]-b[2])?[0,0,r]:[0,r,0];
      const offset=(p,s,c)=>[p[0]+s*c[0],p[1]+s*c[1],p[2]+s*c[2]];
      for(const c of [f,g])this.face(offset(a,1,c),offset(b,1,c),offset(b,-1,c),offset(a,-1,c),color);
    }
    bake(surface,bulbMat){
      const g=new T.BufferGeometry(),o=new T.Group();
      g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      g.setAttribute('color',new T.Uint8BufferAttribute(this.col,3,true));
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('sway',new T.Float32BufferAttribute(this.sway,1));
      g.setIndex(this.ix);g.computeVertexNormals();g.computeBoundingSphere();
      const m=new T.Mesh(g,surface);
      m.receiveShadow=m.castShadow=true;o.add(m);
      if(this.bulbs.length){
        const bg=new T.BufferGeometry(),p=[],attributes=[],c=[];
        for(const {px,py,pz,size,blinks,color} of this.bulbs){
          p.push(px,py,pz);attributes.push(size,blinks);
          const v=rgb(color);c.push(v.r,v.g,v.b);
        }
        bg.setAttribute('position',new T.Float32BufferAttribute(p,3));
        bg.setAttribute('flash',new T.Float32BufferAttribute(attributes,2));
        bg.setAttribute('tint',new T.Float32BufferAttribute(c,3));o.add(new T.Points(bg,bulbMat));
      }
      return o;
    }
  }
  const round255=x=>floor(x*255+.5);
  function lamps(){
    return new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{night:{value:0},t:{value:0}},
      vertexShader:`
        attribute vec2 flash; attribute vec3 tint;
        uniform float t,night;
        varying vec3 lightColor;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(1800.*flash.x/max(1.,-p.z),3.,72.);
          float blink=flash.y==0.?1.:pow(max(cos(t*flash.y),0.),12.);
          lightColor=tint*blink*night*(1.-smoothstep(1800.,5500.,-p.z));
        }`,
      fragmentShader:`
        varying vec3 lightColor;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(lightColor,exp(-d*5.)*.65+2.7*exp(-d*25.));
        }`
    });
  }

  const crown=[0x638534,0x416c2d,0x769743,0x78aa39,0x8eaf49,0x5e8b42];
  const cloud=[0x618733,0x8fae49,0x88a553,0x67813a,0x649643,0x548f3e,0x52894a,0x8bae47];
  const stone=[0x99826a,0xc3b497,0xe0d2b0,0xa7aba3,0xd2cdaf,0x978e7a];
  const earth=dist=>min(2.15,max(-2.15,dist*.212));

  function palm(b,r,x,y,z,height,near){
    const dx=(r()-.5)*height*.42,dz=-height*(.02+r()*.23),s=height*.015+.036;
    const ring=t=>[x+dx*t*(2-t),y+height*t,z+dz*t*(2-t)];
    let last=ring(0);
    for(let i=1;i<=(near?5:1);i++){
      const t=i/(near?5:1),end=ring(t);
      b.shaft(...last,...end,s*(1.23-.53*t),s*(1.15-.52*t),i%2?0x866c4d:0x73614b,near?6:4,false);
      last=end;
    }
    const count=near?16:9,L=(3.13+1.03*r())*(height/10)**.38,phase=r()*tau;
    for(let i=0;i<count;i++){
      const a=i*2.39996+phase,arch=(i/count),length=L*(.84+r()*.39),droop=(arch-.35)*1.13;
      const h=height+y;
      const pt=(p,f)=>{
        const slide=(.87+.14*arch)*p*length;
        const width=.171*f*length;
        return [x+dx+slide*cos(a)+width*sin(a),h+length*(p*(1.14-droop)-p*p*(.78+arch*.19))+f*.08,
          z+dz+slide*sin(a)-width*cos(a),p,(f+1)/2,.54+.5*p,p*p];
      };
      const color=i>=count-2?0x887335:pick(r,crown),n=near?4:2;
      for(let j=0;j<n;j++)b.face(pt(j/n,-1),pt((j+1)/n,-1),pt((j+1)/n,1),pt(j/n,1),color,9);
    }
  }
  function bush(b,r,x,y,z,w,h,near,color=pick(r,cloud)){
    const a=tau*r(),n=near?3:2;
    for(let i=0;i<n;i++){
      const d=a+i*PI/n,l=cos(d)*w*.63,f=sin(d)*w*.63;
      const sway=.23*sin(d),slope=1+.24*cos(d*6.23);
      b.face([x-l,y,z-f,0,0,.32],[x+l,y,z+f,1,0,.32],
        [x+l+sway,y+h*slope,z+f,1,1,1.46,.22],[x-l+sway,y+h*(2-slope),z-f,0,1,1.46,.22],color,i===0?14:8);
    }
  }
  function limestone(b,r,x,y,z,radius,detail){
    const color=pick(r,stone),height=radius*(.45+r()*.485),n=detail?7:4,a=r()*tau;
    // Preserve the sequence of clumps between levels of detail.
    if(!detail){
      const ring=[];
      for(let k=0;k<n;k++){const p=a+tau*k/n,rad=radius*(.67+.4*r());ring.push([x+rad*cos(p),y-height*.46,z+rad*sin(p),r(),r(),.8])}
      for(let k=0;k<n;k++)b.face(ring[k],ring[(k+1)%n],[x,y+height,z,.5,.5,1.2],null,color,11);
      return;
    }
    for(let k=0;k<n;k++){r();r();r()}
    const ring=[],N=radius>2.86?24:12;
    const [px,,pz]=b.point(x,0,z);
    const az=Math.atan2(b.s,b.c),radiusProfile=[.76,1.04,.97,.87,.91,.73,.46,.20];
    const heightProfile=[-1.7,-.29,.018,.151,.279,.625,.84,.948];
    // Rings share every radial direction with the signed-distance mask.
    // Distort the radius and heights independently for undercuts and eroded rims.
    for(let j=0;j<8;j++){
      const row=[];
      for(let k=0;k<N;k++){
        const world=tau*k/N,u=world-az,p=u+a,dist=heightProfile[j];
        const groove=Math.pow(max(0,cos(3*p+.43*j)),11);
        const q=1+.16*cos(3*u+a)+.094*sin(5*p+2.1)+.086*sin(p*7+j*.85)+.187*cos(2*p)-.106*groove;
        const rho=radius*q*radiusProfile[j];
        const falloff=1.-.8*max(0,(j-4)/3);
        const yy=height*(dist+falloff*(.122*sin(2*p+.42*j)+.066*sin(p*4-.61*j)+.127*cos(p+a)));
        const brightness=[.33,.4,.59,.71,.83,.98,1.06,1.1][j]*(.95+.18*cos(p-.81)+.1*sin(p*3+j));
        row.push([x+rho*cos(u),y+yy,z+rho*sin(u),k/N,j/8,brightness,rho]);
      }
      ring.push(row);
    }
    // Intersect the local triangles at mean water level. The outer crossing
    // wins along a ray with multiple crossings through the eroded lip.
    const radii=[];
    for(let k=0;k<N;k+=N/12){
      let rim=0;
      const axis=[x,y+height,z,.5,1,1,0];
      for(let j=0;j<ring.length;j++){
        const lo=ring[j][k],hi=ring[j+1]?.[k]||axis;
        if((lo[1]<0)!==(hi[1]<0)){
          const v=-lo[1]/(hi[1]-lo[1]);
          rim=max(rim,lo[6]+(hi[6]-lo[6])*v);
        }
      }
      radii.push(rim);
    }
    const extent=max(...radii);
    for(let k=0;k<12;k++)radii[k]=max(.015,radii[k]);
    b.rocks.push({px,pz,r:extent,radii,base:radius});
    // The relief shader projects island coordinates, so all eight rings
    // can share vertices. This keeps rocky chunks compact even at flood tide.
    const base=b.pos.length/3,c=rgb(color);
    function vertex(p,u,v){
      b.pos.push(b.x+p[0]*b.c-p[2]*b.s,p[1],b.z+p[0]*b.s+p[2]*b.c);
      b.uv.push(.785+u*.18,.285+v*.18);
      b.col.push(min(255,round255(c.r*p[5])),min(255,round255(c.g*p[5])),min(255,round255(c.b*p[5])));
      b.sway.push(0);
    }
    for(let j=0;j<ring.length;j++)for(let k=0;k<N;k++)vertex(ring[j][k],k/N,j/8);
    const top=b.pos.length/3;
    vertex([x,y+height,z,0,0,1.22],.5,1);
    for(let k=0;k<N;k++){
      const next=(k+1)%N;
      for(let j=1;j<ring.length;j++){
        const t=base+j*N;
        b.ix.push(t-N+k,t-N+next,t+next,t-N+k,t+next,t+k);
      }
      b.ix.push(base+7*N+k,base+7*N+next,top);
    }
  }
  const paint=[0xfce2a3,0xa7cebd,0xf1bb99,0xb4d5d9,0xf5eed9,0xfff3d7,0x90c7c2,0xffcfad,0xf0d190,0xe9b4aa];
  const tin=[0xd2d6cd,0xcbd0c8,0x698989,0xb1503d,0x386a66,0x747976,0xe2e4db,0x9d553e];
  const trim=0xfff8e6,iron=0x2f4343;
  function house(b,r,x,z,w,h,near,shop=false){
    const wall=pick(r,paint),roof=pick(r,tin),d=6+w*.34,peak=1.25+w*.094,hip=r()>.35;
    const y=1.82,u=y+h,l=x-w*.5-.46,right=x+w*.5+.46,f=z-.65,back=z+d+.65,mid=z+d*.5;
    b.block(x,y-.62,z+d/2,w,h+.62,d,wall,1,false);
    const inset=hip?min(d*.37,w*.27):0;
    const ridgeL=[l+inset,u+peak,mid],ridgeR=[right-inset,u+peak,mid];
    b.face([l,u,f],[right,u,f],ridgeR,ridgeL,roof,2);
    b.face([l,u,back],[right,u,back],ridgeR,ridgeL,roof,2);
    for(let side of [l,right])b.face([side,u,f],[side,u,back],side===l?ridgeL:ridgeR,null,hip?roof:wall,hip?2:1);
    if(!near)return;
    b.block(x,u-.16,mid,w+1,.22,d+1.34,trim,0,false);
    const stories=max(1,Math.round(h/3.15)),level=h/stories,cols=max(2,floor(w/2.5));
    const verandaDepth=1.65;
    // Attic vents, corner boards and shuttered upper windows.
    for(let side of [-1,1]){
      const bx=x+side*(w/2+.04);
      for(let k=0;k<3;k++){
        const zz=z+.1+d*(k+.5)/3;
        for(let levelNo=0;levelNo<stories;levelNo++){
          const y0=y+levelNo*level+.58;
          b.face([bx,y0,zz-.61],[bx,y0,zz+.61],[bx,y0+1.78,zz+.61],[bx,y0+1.78,zz-.61],trim,4);
        }
      }
      b.block(bx,y-.16,z,.15,h+.12,.16,trim,0,false);
    }
    if(w>11.5){
      const cx=x-w*.26;
      b.block(cx,u+peak*.45,mid+1,1.1,peak*.7,1.06,wall,1);
      b.block(cx,u+peak*1.14,mid+1,1.25,.13,1.19,trim);
    }
    for(let j=0;j<stories;j++){
      const base=y+j*level;
      for(let k=0;k<cols;k++){
        const cx=x-w/2+(k+.5)*w/cols,tall=j===0||shop;
        b.front(cx,tall?base+.19:base+.58,z-.035,tall?1.65:1.25,tall?2.37:1.83,0xffffff,tall?5:4);
        if(j>0){
          b.front(cx-.78,base+.58,z-.05,.28,1.8,iron,1);
          b.front(cx+.78,base+.58,z-.05,.28,1.8,iron,1);
        }
      }
      if(j<2){
        b.block(x,base+.04,z-verandaDepth/2,w+.44,.22,verandaDepth+.07,trim,0);
        for(let k=0;k<=cols;k++){
          const cx=x-w*.5+k*w/cols;
          b.block(cx,base,z-verandaDepth+.08,.135,level,.14,trim,0,false);
        }
        if(j===0&&shop)continue;
        b.front(x,base+1.03,z-verandaDepth,w,.092,trim);
        for(let k=0;k<=cols*5;k++)b.front(x-w*.5+w*k/(cols*5),base+.2,z-verandaDepth,.056,.84,trim);
      }
    }
    const canopy=min(2,stories)*level+y;
    b.face([l,canopy-.37,z-2],[right,canopy-.37,z-2],[right,canopy+.11,z-.02],[l,canopy+.11,z-.02],shop?0xffffff:roof,shop?15:2);
    b.front(x,canopy-.53,z-2,w+.91,.17,trim);
    if(shop){
      b.front(x,y+2.27,z-2.12,min(w,8.4),1.9,0xffffff,13);
      for(let i of [-1,1])b.lamp(x+i*3.9,y+2.44,z-2.2,1);
    }else b.lamp(x,y+2.54,z-1.81,.62);
  }

  // Two recognizable Keys lighthouse profiles. The lantern rooms pulse independently.
  function beacon(b,x,z,base,height,kind){
    const logger=kind==='loggerhead',fort=kind==='fort',light=0xf6f4dd,dark=0x27302c;
    const rad=fort?1.55:height*.087,neck=fort?1.16:height*.046,mid=base+height*.48,top=base+height;
    const n=fort?8:23;
    b.shaft(x,base,z,x,mid,z,rad,(rad+neck)/2,fort?dark:light,n,false);
    b.shaft(x,mid,z,x,top,z,(rad+neck)/2,neck,logger||fort?dark:light,n);
    if(!fort)for(let i=1;i<5;i++){
      const h=base+height*i/5,depth=rad-(rad-neck)*i/5;
      b.block(x,h,z-depth,.56,1.05,.15,iron,4);
    }
    b.shaft(x,top-.4,z,x,top+.22,z,neck,neck+.79,dark,n);
    b.shaft(x,top+.22,z,x,top+1.1,z,neck+.79,neck+.79,iron,n,false);
    b.shaft(x,top+1.1,z,x,top+2.9,z,neck*.85,neck*.85,0xbce5ec,n);
    b.shaft(x,top+2.9,z,x,top+4.5,z,neck+.37,.12,dark,n);
    b.shaft(x,top+4.5,z,x,top+5.36,z,.065,.025,dark,5);
    for(let i=0;i<12;i++){
      const a=tau*i/12,rx=x+.857*neck*cos(a),rz=z+.857*neck*sin(a);
      b.shaft(rx,top+1,rz,rx,top+3,rz,.048,.048,iron,4,false);
      b.lamp(x+.96*neck*cos(a),top+2,z+.96*neck*sin(a),2.3,logger?1.16:1.47,0xffe4ad);
    }
  }

  function dock(b,x,length,near){
    const y=1.17;
    b.block(x,y-.38,(-length+6)/2,2.66,.38,length+6,0xf6f0dd,12);
    b.block(x,y-.43,-length,14,.43,2.82,0xffffff,12);
    for(let s of [-1,1]){
      for(let i=0;i<length;i+=5){
        const px=x+s*1.28,pz=-i;
        b.shaft(px,-1.24,pz,px,y+.8,pz,.165,.15,0x745944,near?7:4);
        if(near){
          b.shaft(px,y+.6,pz,px,y+.74,pz,.177,.171,0xdfd4ba,7);
          if(i+5<length){
            b.bar([px,y+.6,pz],[px,y+.31,pz-2.5],.028,0xc0af87);
            b.bar([px,y+.31,pz-2.5],[px,y+.6,pz-5],.028,0xc0af87);
          }
        }
      }
      for(let dx of [2.15,6.49])for(let dz of [-1.21,1.21]){
        const px=x+s*dx,pz=-length+dz;
        b.shaft(px,-1.3,pz,px,y+1.18,pz,.22,.19,0x655137,near?7:4);
        b.shaft(px,y+.85,pz,px,y+1.2,pz,.2,.2,0xeee9cf,5);
        if(dx>4&&dz<0){
          b.shaft(px,y+1.16,pz,px,y+1.45,pz,.14,.12,s>0?0x04755a:0xc04437,6);
          b.lamp(px,y+1.47,pz,1.16,0,s>0?0x4dffbe:0xff4737);
        }
      }
    }
  }

  function sloop(b,x,z,size,sailing,r){
    const accent=pick(r,[0x214454,0x30565b,0xf3efe0,0xd6d2c4]);
    function p(px,y,pz){return [x+px*size,y*size,z+pz*size]}
    const sections=[[-5.8,.04,1.48],[-3.32,1.43,1.1],[-.2,1.88,1.04],[3.1,1.65,1.14],[5,1.43,1.23]];
    for(let i=1;i<sections.length;i++){
      const [a,d,h]=sections[i-1],[c,e,g]=sections[i];
      for(let q of [-1,1]){
        b.face(p(d*q*.58,-.62,a),p(e*q*.58,-.62,c),p(e*q,g-.12,c),p(d*q,h-.12,a),accent);
        b.face(p(d*q,h-.12,a),p(e*q,g-.12,c),p(e*q,g,c),p(d*q,h,a),trim);
      }
      b.face(p(-d,h,a),p(-e,g,c),p(e,g,c),p(d,h,a),trim);
    }
    b.face(p(-1.1,-.5,5),p(1.1,-.5,5),p(1.43,1.22,5),p(-1.43,1.22,5),trim);
    b.block(x,.9*size,z,2.62*size,.74*size,4*size,trim);
    b.block(x,1.3*size,z,2.65*size,.24*size,3.7*size,iron);
    b.block(x,2.1*size,z+2.6*size,2.71*size,.22*size,2.2*size,0x335361);
    for(let q of [-1,1])b.bar(p(q*1.17,1,3),p(q*1.17,2.15,3),.047,iron);
    b.bar(p(0,1,-.5),p(0,14.6,-.5),.083,trim);
    b.bar(p(0,2.86,-.5),p(.3,2.9,4),sailing?.067:.205,0x2c4558);
    b.bar(p(0,14.51,-.5),p(0,1.25,-5.75),.023,0xfffcea);
    b.bar(p(0,14.51,-.5),p(0,1.15,5),.022,0xfffcea);
    if(sailing){
      b.face(p(0,2.86,-.5),p(.17,2.91,4.11),p(0,14.44,-.5),null,0xffefd1,2);
      b.face(p(0,1.69,-5.55),p(-.76,2.35,-.74),p(0,13.34,-.54),null,0xf3ebda,2);
    }
    b.lamp(x,14.7*size,z-.5*size,.84,0,0xfff0da);
  }

  // Parameterize the coast by arc length. Buildings follow the local shoreline tangent.
  function perimeter(isle){
    const {rx,rz,seed}=isle,steps=max(224,Math.ceil(PI*(rx+rz)/5));
    const path=[],offset=isle.type==='town'?-2.104:0;
    let d=0;
    for(let i=0;i<=steps;i++){
      const a=i*tau/steps+offset,f=window.shoreFactor(a,seed);
      const x=rx*cos(a)*f,z=rz*sin(a)*f;
      if(i)d+=hypot(x-path[i-1].x,z-path[i-1].z);
      path.push({x,z,d});
    }
    const sample=s=>{
      s=(s%d+d)%d;
      let l=0,h=steps;
      while(h>l+1){
        const m=(l+h)>>1;
        if(path[m].d>s)h=m;else l=m;
      }
      const p=path[l],q=path[h],v=(s-p.d)/(q.d-p.d);
      return {x:p.x+(q.x-p.x)*v,z:p.z+(q.z-p.z)*v,a:Math.atan2(q.z-p.z,q.x-p.x)};
    };
    return {d,sample};
  }
  function islandBase(isle,per){
    const b=new Batch(),r=rand(isle.seed*3347),fort=isle.type==='fort';
    const n=max(102,Math.ceil(per.d/(isle.type==="rocks"||fort?2.65:10))),length=per.d/n;
    const layer=[[-7,0x8c9173],[-.2,0xa59069],[.5,0xa59069],[1,0xcdb690],[1.8,0xdacba1],[3,0xfff0d1],[4.5,0xfff3d7],[6,0xfff3d7],[9,0xe8d9b8],[13,0x9f9e6e]];
    if(!fort&&isle.type!=='rocks'){
      // Only the small island beaches need densely subdivided wash.
      layer.splice(7,1);layer.splice(4,1);layer.splice(2,1);
    }
    function ring(i){
      const p=per.sample(i*length),a=p.a,D=sin(a),E=cos(a);
      return layer.map(([dx],j)=>{
        const t=j<2||fort?dx:dx*(.94+.08*sin(p.x*.13+p.z*.05));
        const along=(i%n)*length;
        const ripple=.35*sin(p.x*.48+p.z*.39+.51*t)+.45*sin(.62*along-.83*t)+.19*sin(p.x*1.77-p.z*1.24);
        const lift=min(1,max(0,(t+.8)*.42))*(fort?.34:.17)*ripple;
        return [p.x-t*D,earth(t)+lift,p.z+t*E];
      });
    }
    let start=ring(0);
    for(let i=1;i<=n;i++){
      const end=ring(i);
      for(let j=1;j<start.length;j++){
        const vary=p=>.95+.05*sin(p[0]*.45+p[2]*.1);
        const tint=(p,k)=>k>3?vary(p)*(1-.26*sin(p[0]*.361+p[2]*.277)**4):vary(p);
        b.face([...start[j-1],0,0,tint(start[j-1],j-1)],[...end[j-1],1,0,tint(end[j-1],j-1)],
          [...end[j],1,1,tint(end[j],j)],[...start[j],0,1,tint(start[j],j)],layer[j][1],10);
      }
      b.face(start[start.length-1],end[end.length-1],[0,2.15,0],null,fort?0xcfbb8b:0x7a9551,10);
      start=end;
    }
    if(fort){
      // Fort Jefferson's six red-brick curtain walls, two casemate tiers and corner bastions.
      for(let i=0;i<6;i++){
        const a=tau*i/6+.22,q=a+PI/3,dx=130*cos(a),dz=103*sin(a);
        const ex=130*cos(q),ez=103*sin(q),w=hypot(ex-dx,ez-dz),ang=Math.atan2(ez-dz,ex-dx);
        b.frame((dx+ex)/2,(dz+ez)/2,ang);
        b.block(0,1.2,5,w+1,12.5,10,0xab583e,6);
        const count=Math.round(w/7);
        for(let j=0;j<count;j++){
          const x=(j+.5)*w/count-w/2;
          b.front(x,2.13,-.06,w/count+.025,5.39,0xdbb19b,7);
          b.front(x,7.51,-.06,w/count+.025,5.7,0xf7c2a2,7);
        }
        b.block(0,13.4,4.4,w+.26,.66,10.6,0xc58a69,6);
        b.block(0,2.1,-.17,w,.62,.47,0xc68e71,6);
        b.block(0,7.4,-.08,w,.18,.34,0xdca889,6);
        for(let j=0;j<7;j++){
          const xx=(j-3)*w/8;
          bush(b,r,xx,1.9,-5-r()*4,4+r()*2,1+r()*1.5,true);
        }
        if(i===0){
          b.block(0,2.03,-1.3,10,6.37,3.5,0xda8354,6);
          b.front(0,2.06,-3.08,4.24,3.65,0x302829);
          b.block(0,8.21,-1.3,10.6,.31,3.9,0xe4bc9a);
          b.front(0,6.43,-3.12,4.81,.6,0xf2e2c4);
          for(let q of [-1,1])b.lamp(q*3.3,5.4,-3.22,1.5);
        }
        b.block(0,14,4.5,w+.4,.23,10.9,0xb89173);
        b.frame(dx,dz,a);
        b.shaft(0,1.8,0,0,14.25,0,10.5,9.4,0xb36346,8);
        b.shaft(0,14.25,0,0,14.6,0,9.75,9.75,0xd09c73,8);
        if(i===0)beacon(b,0,0,14.6,5.74,'fort');
        else b.lamp(0,14.81,0,.95);
      }
      b.frame(0,0,0);
      for(let i=0;i<35;i++)bush(b,r,r()*158-79,1.3,r()*88-44,8+r()*14,9+r()*8,false);
      for(let i=0;i<12;i++)palm(b,r,r()*129-65,1.6,r()*111-55,13+r()*5,false);
    }else if(isle.name==='Loggerhead Key'){
      beacon(b,0,0,2,43,'loggerhead');
      b.frame(0,0,PI*.5);house(b,r,5,14,11,4.5,true);
    }
    return b;
  }
  function decorate(isle,per,s0,span,id,level){
    const b=new Batch(),isTown=isle.type==='town',fort=isle.type==='fort',rock=isle.type==='rocks';
    const near=level===2,mid=level>0;
    const n=Math.ceil(span/21);
    const anchor=(s)=>{
      const p=per.sample(s);b.frame(p.x,p.z,p.a);
    };
    if(isTown&&id===0){
      anchor(0);beacon(b,0,14,1.9,19.8,'harbor');
      b.block(0,1.38,14,7,1.15,7,0xe5ddca,3);
    }
    for(let c=0;c<n;c++){
      const s=s0+(c-(n-1)/2)*span/n,seed=(isle.seed*15754313+22667*id+81139*c)>>>0;
      const r=rand(seed),hero=isTown&&id===0,shop=hero&&c===n-2;
      anchor(s);
      if(isTown){
        if(!hero||abs(s)>16)house(b,r,0,shop?8.9:10.7+r()*5,10+5.3*r(),shop?6.5:pick(r,[3.45,6.62,6.62,9.65]),near,shop);
        if(r()<.66)house(b,r,7.5,38+8*r(),11+7*r(),6.3+floor(r()*3)*3.34,false);
      }
      if(!fort){
        const front=4;
        for(let j=0;j<front;j++){
          const w=(rock?8:11)+r()*9,h=(rock?4.2:6)+r()*(isTown?10:5);
          const z=isTown?19+r()*20:13+r()*14;
          bush(b,r,(r()-.5)*18,1.07,z,w,h,near);
        }
      }
      if(!mid)continue;
      if((isTown&&c===n-2&&id%2===0)||(fort&&id===1&&c===2)){
        const len=fort?19:24;
        dock(b,0,len,near);
        for(let q of [-1,1])sloop(b,4.47*q,-(len*.54),.8+.27*r(),false,r);
      }
      if(!rock&&!fort&&r()<(isTown?.88:.47)){
        const z=5.6+r()*3.1;
        palm(b,r,(hero&&s>0&&s<17?1:-7)+r()*2,earth(z)-.64,z,hero?11+r()*4:8.5+r()*7.2,near);
      }
      if(!fort){
        for(let j=0;j<(isTown?3:5);j++){
          const z=5.4+r()*5.1;
          bush(b,r,(r()-.5)*19,earth(z)-.75,z,2+r()*5,1.3+r()*(isTown?2.05:4.1),near);
        }
      }
      if(!fort){
        // Seagrape and palmetto thickets with uneven treetops. Use a separate
        // random stream so canopy changes do not alter the outcrop silhouette.
        const leaf=rand(seed^157019);
        if((rock&&abs(s)>37)||(!isTown&&!rock&&leaf()<.53)||(isTown&&abs(s)>39&&leaf()<.34)){
          const z=7+leaf()*4.8;
          palm(b,leaf,1.7+leaf()*5,earth(z)-.72,z,7.4+6.2*leaf(),near);
          if(!isTown&&leaf()<.67)palm(b,leaf,-4.7+leaf()*3.7,1.15,14,8.2+8*leaf(),near);
        }
        for(let j=0;j<(isTown?1:4);j++){
          const z=5+leaf()*(isTown?1.8:4.3);
          bush(b,leaf,(leaf()-.5)*20,earth(z)-.62,z,3.2+leaf()*4,1.3+leaf()*2.94,near);
        }
      }
      if(!near)continue;
      const q=rand(seed+67839);
      if(!fort&&!rock&&q()<.5){
        const z=6.6+q()*2;
        const dx=hero&&s>0&&s<16?4:-4;
        palm(b,q,dx,earth(z)-.56,z,5.4+q()*4.7,true);
      }
      // Fan-shaped clumps of sea oats settle above the last high-water line.
      // Keep their geometry in the same opaque draw as the nearby shell bed.
      const dunes=rand(seed^725661);
      for(let k=0;k<(fort?7:2);k++){
        const x=(dunes()-.5)*20,z=3.41+dunes()*4.7,h=earth(z)-.255;
        const width=.32+dunes()*.8;
        for(let j=0;j<12;j++){
          const a=tau*dunes(),d=width*Math.sqrt(dunes());
          const X=x+d*cos(a),Z=z+d*sin(a),Y=h+(Z-z)*.215;
          const tip=.35+.54*dunes(),lean=.41*dunes();
          const col=pick(dunes,[0x858042,0x948738,0x9a963c,0xb39a54,0x717029]);
          const m=.056;
          const L=[X+.28*lean*cos(a),Y+tip*.68,Z+.21*lean*sin(a)];
          const R=[L[0]+.036,L[1],L[2]+.017];
          b.face([X-m,Y,Z-m*cos(a)],[X+m,Y,Z+m*cos(a)],R,L,col);
          b.face(L,R,[X+lean*cos(a)+.12,Y+tip,Z+lean*sin(a)],null,col);
        }
      }
      const crag=rock||sin(s*.093+isle.seed)>.37||hero&&s<0;
      if(crag){
        const cnt=rock?13:hero?9:5;
        for(let j=0;j<cnt;j++){
          const z=(q()-.53)*7.7;
          limestone(b,q,(q()-.5)*16,earth(z)-.11,z,rock?.68+q()*2.86:hero?.48+q()*1.82:.28+q()*1.54,true);
        }
      }
      const tumble=rand(seed^99178);
      for(let j=0;j<14;j++){
        const z=.12+tumble()*3.56;
        limestone(b,tumble,(tumble()-.5)*18,earth(z)-.026,z,.055+tumble()**3*.33,false);
      }
      for(let j=0;j<4;j++){
        const z=2+q()*3.4;
        limestone(b,q,(q()-.5)*18,earth(z)-.04,z,.078+q()*.23,false);
      }
      if(!fort)for(let j=0;j<17;j++){
        const z=3.8+q()*4.3;bush(b,q,(q()-.5)*20,earth(z)-.39,z,.62+q()*1.52,.61+q()*.97,false);
      }
    }
    if(isTown&&near&&(id===0||id%4===2)){
      const side=rand(id*2654363+897);
      anchor(s0+(id===0?-27:3));
      // Beach club parasols and slatted lounge chairs.
      for(let k=0;k<3;k++){
        const x=4*k-4,z=3.7+.44*k,y=earth(z),canopy=pick(side,[0xe77d51,0xfbbc68,0x317979]);
        b.shaft(x,y-.3,z,x,y+2.71,z,.047,.042,trim,5);
        for(let i=0;i<12;i++){
          const a=tau*i/12,q=tau*(i+1)/12;
          const A=[x+1.61*cos(a),y+2.07,z+1.61*sin(a)],B=[x+1.61*cos(q),y+2.07,z+1.61*sin(q)];
          b.face(A,B,[x,y+2.69,z],null,i%2?trim:canopy);
          b.face(A,B,[(A[0]+B[0])/2,y+1.95,(A[2]+B[2])/2],null,i%2?trim:canopy);
        }
        for(let s of [-.71,.71]){
          b.block(x+s,y+.21,z-.8,.77,.12,1.2,trim);
          b.face([x+s-.39,y+.29,z-.25],[x+s+.39,y+.29,z-.25],[x+s+.39,y+.84,z+.34],[x+s-.39,y+.84,z+.34],trim,15);
          for(let q of [-1,1])b.block(x+s+.32*q,y-.42,z-.81,.066,.66,1.14,trim,0,false);
        }
      }
    }
    return b;
  }

  window.createCoast=function(scene,islands,sea){
    const stoneMap=reliefMap(),contacts={
      rockBase:{value:Array.from({length:24},()=>new T.Vector3())},shadowCount:{value:0},coastOrigin:{value:new T.Vector2()}
    };
    let scanX=0,scanZ=0;
    const breeze={value:new T.Vector3()},surface=materials(breeze,stoneMap,contacts),bulbs=lamps();
    const records=islands.map(isle=>({isle,group:null}));
    const add=(group,b)=>{
      const mesh=b.bake(surface,bulbs);group.add(mesh);return mesh;
    };
    const release=o=>{
      if(!o)return;
      o.traverse(v=>{if(v.geometry)v.geometry.dispose()});
      o.removeFromParent();
    };
    function load(rec){
      const {isle}=rec;
      rec.group=new T.Group();rec.group.name=isle.name;scene.add(rec.group);
      const per=rec.per=perimeter(isle);
      add(rec.group,islandBase(isle,per));
      if(isle.type==='town'){
        const batch=new Batch();
        sloop(batch,0,0,1.04,true,rand(187382));
        rec.sloop=add(rec.group,batch);
      }
      const n=Math.ceil(per.d/122),span=per.d/n;
      rec.chunks=Array.from({length:n},(_,id)=>({id,span,s:id*span,pt:per.sample(id*span),level:-1,mesh:null}));
    }
    let prevX=Infinity,prevZ=Infinity,prevTime=-Infinity;
    function update({x,z,time,night,windSpeed,windDir}){
      // A teleported review camera always gets the same LOD for comparison screenshots.
      // A continuous voyage keeps hysteresis to avoid rebuilding a chunk on every tack.
      const teleported=hypot(x-prevX,z-prevZ)>88 || time<prevTime;
      prevX=x;prevZ=z;prevTime=time;
      contacts.coastOrigin.value.set(x-scanX,z-scanZ);
      const power=min(1,windSpeed/32);
      breeze.value.set(-power*sin(windDir),power*cos(windDir),time*(.77+power));
      surface.emissiveIntensity=1.15*night;
      bulbs.visible=night>.002;
      bulbs.uniforms.night.value=night;bulbs.uniforms.t.value=time;
      for(const rec of records){
        const i=rec.isle,dx=i.x-x,dz=i.z-z,d=hypot(dx,dz)-max(i.rx,i.rz);
        if(d>6800){
          if(rec.group){release(rec.group);rec.chunks=null;rec.group=null;rec.per=null;rec.sloop=null}
          continue;
        }
        if(!rec.group)load(rec);
        rec.group.position.set(dx,0,dz);
        if(rec.sloop){
          // A local background crossing, sampled against the same wave field as the player.
          const a=.895-.016*time,ca=cos(a),sa=sin(a);
          const sx=-328+132*ca,sz=-80+132*sa,px=sx-x,pz=sz-z;
          const wave=sea?.h || (()=>.068*sin(time*1.7));
          const fore=wave(px+sa*4,pz-ca*4),aft=wave(px-sa*4,pz+ca*4);
          const port=wave(px-ca*1.5,pz-sa*1.5),stbd=wave(px+ca*1.5,pz+sa*1.5);
          rec.sloop.position.set(sx-i.x,.5*wave(px,pz)+.25*(fore+aft),sz-i.z);
          rec.sloop.rotation.set(Math.atan((fore-aft)/8),-a,Math.atan((stbd-port)/3)-.07*sin(windDir-a),'YXZ');
        }
        for(const c of rec.chunks){
          const range=hypot(c.pt.x+dx,c.pt.z+dz);
          const prior=teleported?-1:c.level;
          const desired=range<(prior===2?406:325)?2:range<(prior===1?936:804)?1:range<(prior===0?2400:2100)?0:-1;
          if(desired===c.level)continue;
          release(c.mesh);c.mesh=null;c.rocks=null;c.level=desired;
          if(desired<0)continue;
          const batch=decorate(i,rec.per,c.s,c.span,c.id,desired);
          c.rocks=batch.rocks;
          if(batch.ix.length)c.mesh=add(rec.group,batch);
        }
      }
    }
    function scanRocks(position){
      const rocks=[];
      for(const rec of records)if(rec.chunks)for(const c of rec.chunks)if(c.rocks){
        for(const q of c.rocks){
          const x=q.px+rec.group.position.x,z=q.pz+rec.group.position.z;
          const d=(x-position.x)**2+(z-position.z)**2;
          if(d<22500)rocks.push({x,z,d,r:q.r,radii:q.radii,base:q.base});
        }
      }
      rocks.sort((a,b)=>a.d-b.d);
      scanX=prevX;scanZ=prevZ;contacts.coastOrigin.value.set(0,0);
      contacts.shadowCount.value=min(24,rocks.length);
      for(let j=0;j<contacts.shadowCount.value;j++){
        const r=rocks[j];contacts.rockBase.value[j].set(r.x,r.z,r.base);
      }
      return rocks.filter(q=>q.r>.08).slice(0,48);
    }
    return {update,scanRocks,dispose(){
      for(const rec of records)release(rec.group);
      stoneMap.dispose();surface.map.dispose();surface.emissiveMap.dispose();surface.dispose();bulbs.dispose();
    }};
  };
})();
