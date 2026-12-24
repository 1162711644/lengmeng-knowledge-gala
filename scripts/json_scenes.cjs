'use strict';
// A data-driven alternative to custom episodes. Incoming JSON is data only.
module.exports=(A,film)=>{
const {W,H,CN,EN,PI,TAU,sin,cos,pow,exp,abs,max,min,floor,round,gold,ivory,blue,mint,rose,colors,sat,mix,lin,s,pop,mod,rand,rgba,lg,save,alpha,at,rect,disc,line,arc,type,glow,star,sky,trail,dust}=A;
const {duration,captions,scenes}=film;
const life=require('./life.cjs')(A);
const {FX_KINDS,drawFx}=require('./fx.cjs');
const LIFE_KINDS=['calendar','cake','school','table','chat','card','queue'];
const ALL_KINDS=['pairs','dots','orbit','burst','plot','skyline',...LIFE_KINDS,...FX_KINDS];
function check(){require('./check.cjs')(film)}
function paint(o,t,end){
 const u=lin(o.at,end,t),p=s(0,o.kind==='pairs'?.54:.57,u),a=t-o.at,N=o.count;
 if(LIFE_KINDS.includes(o.kind)){life[o.kind](o,o.at!==undefined?t-o.at:0,u,o.endAt?Math.max(1,o.endAt-o.at):Math.max(3,end-o.at));return}
 if(FX_KINDS.includes(o.kind)){
  const span=Math.max(1.5,end-o.at);
  drawFx(o.kind,A,o,t-o.at,span,1);
  return;
 }
 if(o.kind==='pairs'){
  const partial=o.mode==='one',n=N*(partial?1:(N-1)/2)-(partial?1:0),len=max(0,min(n,p*n));
  const pts=Array.from({length:N},(_,i)=>{const a=TAU*i/N-PI*.5+t*.06;return [451+226*cos(a),419+226*sin(a)]});
  const links=[];for(let d=1;d<N;d++)for(let j=0;j<(partial?1:N-d);j++)links.push([j,j+d]);
  disc(451,419,226,'#bdd8ff50',1.2);disc(451,419,247,'#bdd8ff38',1.1);
  for(let i=0;i<len;i++){
   const [j,k]=links[i],[x,y]=pts[j],[X,Y]=pts[k],f=sat(len-i);
   line(x,y,mix(x,X,f),mix(y,Y,f),rgba(i%2?blue:gold,.29+max(0,.62-(len-i)*.046)),i>=len-1?2.5:1.1)
  }
  for(let i=0;i<N;i++)star(...pts[i],i===0?6.4:3.55+sin(i+t)*.7,i===0?gold:blue,.74);
  type(o.label||'两两配对',950,301,32,ivory,CN,600,'center',420);
  glow(952,418,199,gold,.29);type(String(floor(len)),950,411,104,gold,EN,500);
  type(o.note||'',950,516,27,'#dae4f8',CN,500,'center',453)
 }else if(o.kind==='plot'){
  const low=o.min??0,hi=o.max,x0=175,x1=1050,base=592,Y=v=>base-343*(v-low)/(hi-low);
  const fmt=v=>String(+v.toFixed(o.precision??1))+(o.unit||'');
  for(let i=0;i<=4;i++){let v=mix(low,hi,i/4),y=Y(v);line(x0,y,x1,y,'#a8c4ff34');type(fmt(v),x0-18,y,21,'#c8d7f3',EN,500,'right',116)}
  line(x0,base,x0,221,'#d1e4ffb2',1.4);line(x0,base,x1+34,base,'#d1e4ffb2',1.4);
  const labels=o.ticks??[];labels.forEach((v,i)=>{const x=mix(x0,x1,i/max(1,labels.length-1));line(x,base,x,base+7,'#c7dbfe9e');type(String(v),x,base+33,22,ivory,CN,500,'center',130)});
  if(o.label)type(o.label,612,204,27,ivory,CN,500);
  if(o.guide!=null&&o.guide>=low&&o.guide<=hi)save(()=>{A.c.setLineDash([8,7]);line(x0,Y(o.guide),x1,Y(o.guide),'#ffc054cc',1.7)});
  o.series.forEach((d,j)=>{
    const vs=d.values,m=vs.length-1,z=colors[j],f=k=>{let r=k*m,l=min(floor(r),m-1);return [mix(x0,x1,k),Y(mix(vs[l],vs[l+1],r-l))]};
    const drawP=p;const [x,y]=f(drawP);for(let k=0;k<drawP*m;k++){const a=f(k/m),b=f(min(drawP,(k+1)/m));line(...a,...b,z,3)}
    star(x,y,6.5,z);const lx=min(1165,x+79);
    type(d.label,lx,y-19,22,z,CN,600,'center',139);
    type(fmt(mix(low,hi,(base-y)/343)),lx,y+16,25,ivory,EN,500,'center',150);
    for(const mark of d.marks||[]){if(mark.index/m<=drawP){let [X,Y]=f(mark.index/m);star(X,Y,4,z);type(mark.text,X,Y-37,22,z,CN,600,'center',280)}}
  })
 }else if(o.kind==='dots'){
  const cols=o.cols||Math.ceil(Math.sqrt(2.1*N)),rows=Math.ceil(N/cols),d=min(91,1010/cols,382/rows);
  for(let i=0;i<N;i++){
    let x=640+(i%cols-(cols-1)/2)*d,y=395+(floor(i/cols)-(rows-1)/2)*d;let q=s(i/N*.66,i/N*.66+.19,u);
    let lit=i<(o.mark??0),z=lit?gold:blue;
    disc(x,y,d*(.126+.09*q),rgba(z,.18+.54*q));
    if(lit&&q>0)star(x,y,d*.225*q*(.95+.07*cos(4*t+i)),gold);
    else if(abs(i/N-p)<.018)glow(x,y,d*1.3,z,.55)
  }
  type(o.label||'',640,641,32,ivory,CN,600,'center',1024)
 }else if(o.kind==='orbit'){
  const r=201+8*sin(a*.84);
  for(let k of [1,1.13,1.18])disc(640,416,k*r,'#b1ceff46',1.2);
  for(let i=0;i<N;i++){
   const v=i*TAU/N+t*.18;
   const x=640+r*cos(v),y=416+r*sin(v);
   if(N>2||i>0)line(x,y,640+r*cos(v-TAU/N),416+r*sin(v-TAU/N),'#fbe2ae66');
   star(x,y,i===0?8:4.3,i===0?gold:blue);
   if(o.tags?.[i])type(o.tags[i],640+(r+52)*cos(v),416+(r+40)*sin(v),23,ivory,CN,600,'center',143)
  }
  glow(640,414,158,gold,.32);type(o.label||'',640,401,54,gold,CN,700,'center',340,.53);
  type(o.note||'',640,462,24,ivory,CN,500,'center',305)
 }else if(o.kind==='burst'){
  const rng=rand(54);
  for(let i=0;i<N;i++){
   let r=(230+rng()*430),delta=i*2.399963+.14*t,theta=1.3+rng()*1.65;
   let f=k=>[640+r*k*cos(delta+k*theta),421+.48*r*k*sin(delta+k*theta)];
   let q=.06+.94*s(-.24+rng()*.36,1,u);
   trail(f,q,rgba(colors[i%4],.72),1.15,2.2);if(o.tags?.[i]){
    let [x,y]=f(q);alpha(s(.25,.69,u),()=>type(o.tags[i],max(94,min(W-94,x)),min(675,max(184,y-11)),23,ivory,CN,500,'center',175))
   }
  }
  star(640,421,10,gold)
 }else{
  life.city(t);
  const x=640+200*cos(.2*t),y=327+12*sin(.8*t);
  glow(x,y,189,'#ffdb99',.65);disc(x,y,54,'#ffedc3');dust(t,gold,66);
  for(let j=0;j<4;j++){const f=k=>[80+1140*k,470+104*sin(k*PI*1.9+j*1.38+t*.27)-52*k];
    trail(f,.11+.89*s(0,.94,u),colors[j],1.76,4.1)}
  if(o.label)type(o.label,640,653,32,ivory,CN,700,'center',942)
 }
}
function draw(t){
 sky(t);
 const i=scenes.findLastIndex(o=>o.at<=t),o=scenes[i],prev=i?scenes[i-1]:null;
 const mode=o.transition||film.transition||'fade';
 if(i===0){alpha(1,()=>paint(o,t,scenes[1]?.at??duration));return}
 const b=o.at;
 if(mode==='flare'){
  // 金色光斑 match-cut：前一个镜头在光斑最亮处交棒给后一个镜头，衔接柔且有记忆点
  const w=0.48,k=s(b-w*0.55,b+w*0.45,t);
  if(k<1){alpha(1,()=>paint(prev,t,b));A.flareCut(t,b+w*0.02,w*1.05,o.flareX||640,o.flareY||400,1.05);alpha(k,()=>paint(o,t,scenes[i+1]?.at??duration));A.flareCut(t,b+w*0.02,w*1.05,o.flareX||640,o.flareY||400,0.85)}
  else alpha(1,()=>paint(o,t,scenes[i+1]?.at??duration));
 }else{
  const k=s(b,b+0.38,t);
  if(k<1)alpha(1-k,()=>paint(prev,t,b));
  alpha(k,()=>paint(o,t,scenes[i+1]?.at??duration));
 }
}
return {...film,draw,check}
}
