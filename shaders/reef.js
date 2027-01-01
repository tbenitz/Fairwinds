// One 32 m patch of limestone, turtle grass and mixed hard coral. RGB is
// dry, unabsorbed surface colour. Alpha leaves the surrounding sand visible.
(() => {
'use strict';
const T=THREE,TAU=2*Math.PI, N=2048, PPM=N/32;
const {sin,cos,abs,floor,sqrt,min,max}=Math;
const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
function canvas(size){
 const c=document.createElement('canvas'); c.width=c.height=size;
 return c.getContext('2d',{willReadFrequently:true});
}
const clamp=x=>max(0,min(x,1));
function noiseField(r){
 const samples=Float32Array.from({length:65536},r);
 return (x,y)=>{
  const i=floor(x),j=floor(y),a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;
  let u=x-i,v=y-j;
  u*=u*(3-2*u);v*=v*(3-2*v);
  return ((1-u)*samples[a+c]+u*samples[b+c])*(1-v)+((1-u)*samples[a+d]+u*samples[b+d])*v;
 };
}
// Each boulder is shaded from a small signed contour / height field. Tightly
// spaced contours form the meandering ridges of a brain coral.
function head(index,r,noise){
 const n=148,c=canvas(n),img=c.createImageData(n,n),h=new Float32Array(n*n),p=img.data;
 const brain=index%4===0, plate=index%4===1;
 const base=[[137,134,70],[164,123,78],[86,95,68],[88,74,54],[181,149,82],[141,107,64],[115,107,78],[83,93,63]][index%8];
 const off=512*r(),bt=brain?.085:.047;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=y*n+x,j=k*4,u=(x-74)/61,v=(y-74)/55;
  const m=noise(off+x*.04,y*.04),a=noise(x*.14,y*.14+off);
  const d=1-sqrt(u*u+v*v)+(m-.5)*(brain?.17:.38)+(a-.5)*.093;
  if(d<=0)continue;
  const micro=noise(x*.51+off,y*.51);
  const pattern=brain?sin(25*m+2.4*a+sin(v*2)+2*u):plate?sin(d*32):a*3-1.5;
  h[k]=(plate?min(.62,sqrt(d)*1.51):sqrt(d))+.11*m+bt*pattern+.046*micro;
  const tone=(.7+.29*m+.21*pattern+.18*(r()-.5)+.15*(micro-.5))*(.44+.56*clamp(d*5));
  const edge=plate&&d<.046?58:0;
  p[j]=base[0]*tone+edge;p[j+1]=base[1]*tone+edge*.87;p[j+2]=base[2]*tone+edge*.74;
  p[j+3]=255*clamp(d*40);
 }
 for(let i=n+1;i<n*n-n-1;i++){
  if(!p[i*4+3])continue;
  const g=clamp((h[i+1]-h[i-1])*.98+(h[i+n]-h[i-n])*.86+.53);
  const light=.44+g*1.03;
  for(let j=0;j<3;j++)p[4*i+j]*=light;
 }
 c.putImageData(img,0,0);return c.canvas;
}
function thicket(index,r){
 const c=canvas(144),grass=index>10;
 c.lineCap='round';
 const tones=['#78553b','#ad8058','#876f52','#6b704b','#835949','#94734f','#947247','#9d7751','#967e50','#b0865b','#98734a'];
 const twigs=[];
 function branch(x,y,d,len,g){
  const f=d+(r()-.5)*.57,xx=x+len*cos(f),yy=y+len*sin(f);
  twigs.push([x,y,xx,yy,g]);
  if(g<1)return;
  branch(xx,yy,f+.28+r()*.44,len*(.6+r()*.21),g-1);
  branch(xx,yy,f-.26-r()*.48,len*(.5+r()*.38),g-1);
 }
 if(grass){
  for(let k=0;k<510;k++){
   let a=TAU*r(),q=sqrt(r())*55,x=66+cos(a)*q,y=72+sin(a)*q;
   c.strokeStyle=['#1c351ee6','#263524cc','#596126ba','#4f6329de','#6e7435df'][floor(5*r())];
   c.lineWidth=1+r()*2.3;c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo(x+5,y+4-8*r(),x+1+12*r(),y+11*r()-5);c.stroke();
  }
 }else{
  for(let i=0;i<13;i++)branch(72,72,i*TAU/13,r()*12+9,4);
  for(let layer=0;layer<3;layer++){
   for(const [x,y,xx,yy,g] of twigs){
    let d=layer===0?2.3:layer===1?0:-.53;
    c.beginPath();c.moveTo(x+d,y+d);c.lineTo(xx+d,yy+d);
    c.lineWidth=(layer===0?2.8:layer===1?1.9:.78)+g*(layer===2?.27:1.21);
    c.strokeStyle=layer===0?'#0b2218ac':layer===1?tones[index]:g<1?'#ffe1afbd':'#fed69878';
    c.stroke();
   }
  }
 }
 return c.canvas;
}
let atlas;
window.makeReefMap=()=>{
 if(atlas)return atlas;
 const c=canvas(N),r=rng(140277),noise=noiseField(r),art=rng(2801);
 const heads=Array.from({length:16},(_,i)=>head(i,art,noise));
 const stags=Array.from({length:15},(_,i)=>thicket(i,art));
 const shade=canvas(120);
 const glow=shade.createRadialGradient(60,60,4,60,60,60);
 glow.addColorStop(0,'#16291bf7');glow.addColorStop(.46,'#13271ad6');glow.addColorStop(.78,'#22371d56');glow.addColorStop(1,'#21341b00');
 shade.fillStyle=glow;shade.fillRect(0,0,120,120);
 // Translate across opposite tile edges before rotating. No seam can appear
 // when the chart origin moves into another repeat of the patch.
 function stamp(image,x,y,width,height,angle,alpha=1){
  const padding=max(width,height)*.65;
  x=(x%N+N)%N;y=(y%N+N)%N;
  const ix=x<padding?N:x>N-padding?-N:0,iy=y<padding?N:y>N-padding?-N:0;
  const ca=cos(angle),sa=sin(angle);
  c.globalAlpha=alpha;
  for(let j=0;j<=(iy?1:0);j++)for(let i=0;i<=(ix?1:0);i++){
   c.setTransform(ca,sa,-sa,ca,x+i*ix,y+j*iy);
   c.drawImage(image,-width/2,-height/2,width,height);
  }
 }
 const rocks=[],grass=[],branches=[];
 for(let i=0;i<36;i++){
  const x=N*r(),y=N*r(),w=57+104*r(),a=r()*TAU;
  const len=10+floor(w*.077);
  for(let j=0;j<len;j++){
   const q=j?Math.pow(r(),.68):0,theta=r()*TAU;
   const dx=cos(theta)*q*w*1.46,dy=sin(theta)*q*w*.79;
   const u=x+dx*cos(a)-dy*sin(a),v=y+dy*cos(a)+dx*sin(a);
   const width=(.66+.35*r())*(1.09-.62*q)*w;
   const kind=floor(16*r());
   rocks.push([u,v,width,width*(.64+r()*.35),kind,r()*TAU]);
   for(let l=0;l<2;l++){
    const b=TAU*r(),s=width*(.12+.4*r());
    rocks.push([u+.46*width*cos(b),v+.39*width*sin(b),s,.92*s,floor(16*r()),b]);
   }
   if(r()<.54){
    const b=r()*TAU;
    branches.push([u+width*cos(b)*.26,v+width*sin(b)*.31,28+width*.68*r(),floor(11*r()),b]);
   }
   if(q>.57&&r()<.65)grass.push([u,v,46+width*r(),11+floor(4*r()),a]);
  }
 }
 // Low coral outcrops in the anchorage and beside the cove sand channel.
 for(const [u,v,w] of [[4.74,-.65,1.77],[9.77,-2.04,1.5],[25.22,.16,1.46],[27.92,2.91,1.25],[23.48,1.6,.98]]){
  for(let k=0;k<18;k++){
   const a=k*2.4,d=k===0?0:w*(.19+.47*r()),m=w*(k===0?1.0:.20+.41*r());
   const x=(u+d*cos(a))*PPM,y=(v+d*sin(a))*PPM;
   rocks.push([x,y,PPM*m,PPM*m*.86,floor(16*r()),a,true]);
   if(k%3===0)branches.push([x,y,PPM*m*.86,floor(11*r()),a]);
  }
 }
 for(const [x,y,w,h,,a] of rocks)stamp(shade.canvas,x+w*.082,y+h*.074,w*1.39,h*1.45,a,.68);
 // Rubble apron grading into clean sand outside the patch.
 const left=rng(44277);
 for(const [x,y,w,,k] of rocks)if(w>38){
  for(let i=0;i<11;i++){
   const a=TAU*left(),d=w*(.37+.49*left()),u=x+d*cos(a),v=y+d*sin(a);
   const size=(2+12*left()**3)*min(1,w/71);
   stamp(heads[k],u,v,size*1.43,size,a,.23+.62*left());
  }
 }
 for(const [x,y,s,k,a] of grass)stamp(stags[k],x,y,s,s*.78,a);
 for(const [x,y,w,h,k,a] of rocks){
  stamp(shade.canvas,x+w*.066,y+h*.05,w*1.09,h*1.07,a);
  stamp(heads[k],x,y,w,h,a);
 }
 for(const [x,y,s,k,a] of branches){
  stamp(shade.canvas,x+s*.04,y+s*.07,s*.96,s*.96,a,.84);stamp(stags[k],x,y,s,s,a);
 }
 c.resetTransform();c.globalAlpha=1;
 atlas=new T.CanvasTexture(c.canvas);
 atlas.flipY=false;atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
 atlas.colorSpace=T.NoColorSpace;atlas.generateMipmaps=true;
 atlas.minFilter=T.LinearMipMapLinearFilter;atlas.magFilter=T.LinearFilter;
 // Placements in the same XZ frame drive the close 3D pass below water.
 atlas.userData.reefHeads=rocks.filter(t=>t[2]>58).map(([x,z,w,h,k,a,anchor=false])=>[x/PPM,z/PPM,w/PPM,h/PPM,k,a,anchor]);
 return atlas;
};
})();
