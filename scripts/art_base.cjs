'use strict';
// Illustrated locations, drawn on separate depth planes for multiplane camera movement.
// Part of the lengmeng-knowledge-gala Skill codebase.
module.exports=function(A){
const {W,H,CN,UI,EN,PI,TAU,sin,cos,pow,exp,sqrt,abs,max,min,floor,round,gold,ivory,blue,mint,rose,colors,sat,mix,lin,ease,s,pop,mod,rand,rgba,lg,radial,save,alpha,at,rect,disc,line,arc,poly,pathD,type,glow,star,layer,stamp,sky,trail,dust}=A;
const styles=['#ffc864','#84d4ff','#77dfc8','#ffaaa6'],dark='#242035',skin='#ffdbb7';
function head(i,blink=false,smile=true){
 const hair=['#34253b','#1e2541','#673c36','#503049'][i],girl=i===0||i===3;
 if(i===0){disc(-20,-18,10,hair);disc(-23,-17,7,'#513447');disc(-19,-13,5,'#e77c42')}
 if(i===3){disc(0,0,25,hair,0,27);rect(-23,-3,46,27,hair,7)}
 disc(0,-1,22,hair,0,23);
 for(let x of [-18,18])disc(x,4,4.4,'#f5ae8c',0,5);
 rect(-6,15,12,12,'#edac8e',3);
 disc(0,2,18.8,lg(0,-16,0,23,'#ffe4bd','#ffca9d'),0,19);
 if(i===0)pathD('M-20 6 Q-27 -16 -12 -22 Q11 -32 20 -9 L20 6 Q13 0 10 -12 Q4 -3 -20 1Z',hair);
 if(i===1)pathD('M-20 7 Q-22 -5 -26 -12 L-21 -11 L-23 -20 L-17 -18 Q-3 -31 14 -22 L11 -19 Q24 -21 20 3 L15 -8 L5 -6 L7 -12 L-10 -6 L-14 -10Z',hair);
 if(i===2)pathD('M-20 8 Q-28 -12 -17 -19 Q-7 -26 2 -23 Q20 -30 25 -14 Q24 -9 17 -5 L14 -10 Q1 -3 -13 -7Z',hair);
 if(i===3)pathD('M-21 3 L-20 -10 Q0 -35 19 -12 L20 4 L14 -4 L8 -3 L5 -9 L4 -3 L-14 -3Z',hair);
 for(let x of [-8,8]){
  disc(1.38*x,9,4,'#f48e7888',0,2.6);
  if(blink||smile)arc(x,5,3,3.45,5.98,dark,1.6);else disc(x,4.5,1.64,dark,0,2.25);
  if(i===2)disc(x,5,6,dark,1.55,5.5);
  if(i===3)disc(x*2.3,11,1.6,'#ffdf6f')
 }
 if(i===2)line(-2,5,2,5,dark,1.2);
 arc(0,10,4,.31,2.83,'#ac4841',1.6);
 if(i===0||i===3)line(14,-9,19,-5,colors[i],2.1)
}
function avatar(i,x,y,r,t,smile=false){
 at(x,y,()=>{
  glow(0,0,67,styles[i],.25);disc(0,0,40,'#101a34');disc(0,0,39.5,styles[i],1.9);disc(0,0,36,radial(-9,-16,62,rgba(styles[i],.63),rgba(styles[i],.08)));
  save(()=>{const c=A.c;c.beginPath();c.arc(0,0,36,0,TAU);c.clip();disc(0,40,28,styles[i],0,20);
    pathD('M-13 21 L0 30 L13 21 L6 19 L-6 19Z','#fff2eb');
    at(0,-2,()=>head(i,mod(t+i*1.31,3.9)<.13,smile),.05*sin(t*2+i))
  })
 },0,r/40)
}
function cityplane(i){
 let h=[210,155,104][i];
 return layer('city'+i,1610,330,()=>{
 const r=rand(11+i*348);let x=-8;
 for(let b=0;x<1610;b++){
  const w=floor(35+r()*65),high=35+floor(h*(.12+.88*r())*(.79+.27*cos(x*.01+i))),y=330-high;
  const color=['#263964','#17274b','#0d1731'][i];
  rect(x,y,w,high,lg(0,y,0,330,color,['#152448','#101936','#080d1f'][i]));rect(x,y,w,2,'#6f87ab64');
  if(b%5===0){line(x+w*.43,y-33,x+w*.43,y,'#344565',1.8);disc(x+w*.43,y-33,1.75,'#ff8975');rect(x+w*.3,y-9,w*.3,9,color)}
  if(b%7===2){rect(x+5,y-11,w-10,11,color);rect(x+13,y-18,w-25,8,color)}
  if(b%6===3)rect(x+w-6,y+4,2.3,high,'#63bdeb59');
  for(let xx=6;xx<w-5;xx+=11)for(let yy=y+10;yy<322;yy+=13){
   const lit=r();if(lit<.4)continue;
   let z=lit>.88?'#ffdc97':lit>.69?'#96cbeb':'#526793';
   rect(x+xx,yy,5.6,6.7,rgba(z,.31+.62*r()),.4);if(lit>.94)glow(x+xx+3,yy+3,11,z,.52)
  }x+=w+3
 }
 })
}
function city(t,off=0){
 glow(677,595+off,756,'#498bf3',.47,.49);
 for(let i=0;i<3;i++)stamp(cityplane(i),-155+(i+1)*16*sin(t*.2),393+i*6+off,1610,330)
 const r=rand(98);
 for(let i=0;i<40;i++){let x=r()*1280+10*sin(t*.25),y=620+r()*90+off;alpha(.6+.29*sin(i*5+t*3),()=>glow(x,y,7,i%4?gold:blue,.85))}
}
function cloud(x,y,w,z){
 at(x,y,()=>{pathD('M-99 0 Q-60 -6 -52 -17 Q-36 -29 -18 -21 Q-4 -48 24 -31 Q37 -29 43 -16 Q64 -19 74 -9 L104 0Z',z);
  pathD('M-79 4 L-31 3 L-3 5 L-55 8Z',z);pathD('M-8 2 L99 2 L68 6 L2 5Z',z)
 },0,w/200)
}
function schoolBuilding(){
 return layer('school',1510,720,()=>{
  const r=rand(333);
  for(let i=0;i<3;i++){
   let y=[373,401,428][i];const a=[0,720];for(let j=0;j<=100;j++)a.push(j*15.1,y+27*cos(j*.14+i)+12*sin(j*.29+2*i)+r()*13);
   a.push(1510,720);poly(a,['#e19568','#bd7861','#986064'][i])
  }
  function wing(x,y,w,floors){
   const ht=60*floors;rect(x,y,w,ht,lg(x,y,x+w,y,'#b65b43','#d67b51','#f0a568'));
   rect(x+3,y+6,w-6,ht-7,'#78464a');
   for(let f=0;f<floors;f++){
    const yy=y+f*60;
    rect(x+3,yy+3,w-6,49,lg(0,yy,0,yy+55,'#633b44','#bd714d'));
    for(let j=0;j<floor((w-12)/47);j++){
     let xx=x+9+j*47;
     const light=r()>.42;
     rect(xx,yy+8,35,38,light?lg(xx,yy+8,xx,yy+42,'#ffc37b','#fff1a6'):lg(xx,yy+8,xx,yy+45,'#483751','#946068'));
     line(xx+17,yy+7,xx+17,yy+45,'#975342',2.5);line(xx,yy+17,xx+34,yy+17,'#975342',2);
     if(light)poly([xx,yy+8,xx+9,yy+8,xx+4,yy+30,xx,yy+40],'#eb9653a6')
    }
    for(let j=0;j<w;j+=94)rect(x+j,yy,7,60,'#ffb970');
    rect(x-3,yy+49,w+6,10,'#f5af6d');rect(x-3,yy+57,w+6,4,'#83444a');
    for(let j=7;j<w;j+=12)line(x+j,yy+35,x+j,yy+49,'#d99767',1.3);
    line(x,yy+34,x+w,yy+34,'#ffcf81',2.5)
   }
   rect(x-6,y-4,w+12,8,'#703849');rect(x-10,y-9,w+20,6,'#ffc472');
   poly([x-5,y-9,x+14,y-29,x+w-13,y-29,x+w+5,y-9],'#9e5144');
   for(let j=6;j<w-6;j+=9)line(x+j,y-9,x+j+4,y-27,'#6e39424d',1.5)
  }
  wing(216,370,1050,3);wing(320,323,354,4);wing(805,323,356,4);
  const x=736;
  rect(x-77,285,154,277,'#a35041');rect(x-70,278,140,280,'#f3a769');rect(x-55,288,110,262,'#da7751');
  rect(x-48,385,96,164,'#703c44');rect(x-36,400,72,143,lg(0,400,0,545,'#432f4a','#f59854'));
  for(let j=-1;j<=1;j++)line(x+j*18,393,x+j*18,548,'#fcc079',5);
  for(let yy=427;yy<548;yy+=28)line(x-42,yy,x+42,yy,'#d8855a',4);
  rect(x-81,369,162,10,'#ffd488');rect(x-73,379,146,7,'#854147');
  poly([x-93,283,x,216,x+93,283],'#713b47');poly([x-69,278,x,233,x+69,278],'#f79659');line(x-88,277,x,215,'#ffe29a',4);line(x,215,x+89,277,'#fff1ab',4);
  disc(x,324,34,'#713742');disc(x,324,30,'#ffe9ab');disc(x,324,25,'#af6845',1);
  for(let j=0;j<12;j++){const a=j*PI/6;line(x+26*sin(a),324+26*cos(a),x+22*sin(a),324+22*cos(a),'#753e49',1.65)}
  line(x,324,x+3,308,'#683541',3.2);line(x,324,x-6,345,'#683541',2.5);disc(x,324,3.1,'#683541');
  for(let i=0;i<2;i++){const u=i?1175:318;line(u,340,u,527,'#734143',4);line(u-12,340,u+164,340,'#6f3c45',4);line(u+159,340,u+159,527,'#6f3c45',4);for(let j=1;j<16;j++)line(u+10*j,340,u+10*j,525,'#9d665692',1)}
  rect(0,551,1510,169,lg(0,550,0,720,'#df9c5d','#d7794c','#8b4447'));
  for(let j=0;j<7;j++){
   let yy=559+8*j+2.64*j*j;
   pathD('M-20 '+(yy+60)+' Q10 '+yy+' 480 '+yy+' L1510 '+yy,'#ffdb9d9a',1.2+j*.21)
  }
  for(let i=0;i<86;i++){let x=r()*1510,y=564+156*r();line(x,y,x+26*r(),y,'#ffdb9342',1.1)}
  function tree(x,y,h){
   const z=h>142?'#653442':'#814047';
   poly([x-4,y,x+4,y,x+3,y-h*.57,x-1,y-h*.93],z);
   for(let i=0;i<22;i++){
    const X=x+(r()-.5)*.65*h,Y=y-h*(.46+r()*.49);
    line(x,y-.27*h,X,Y,z,2.7);
    disc(X,Y,6+r()*.16*h,['#91433e','#a95232','#bc6330','#e78a35','#f3a239'][floor(4.99*r())],0,9+r()*.13*h)
   }
   for(let i=0;i<65;i++)disc(x+(r()-.5)*h*.79,y-h*(.48+r()*.58),1.3+r()*3,'#ffca52a0')
  }
  for(let i=0;i<40;i++){const X=r()*1510;if(abs(X-730)>140)tree(X,552+r()*9,50+r()*79)}
  for(let i=0;i<5;i++)for(const dir of [-1,1])tree(746+dir*(431+i*61),574,171+r()*178);
  glow(1000,370,458,'#ffb844',.59);glow(940,433,132,'#fff08a',.36);
  // Basketball hoop in the foreground.
  at(1121,523,()=>{poly([4,69,14,68,14,-58,-49,-104,-54,-98,4,-48],'#513146');rect(-72,-138,12,94,'#542f44');rect(-85,-138,13,94,'#9a5950');line(-86,-66,-140,-66,'#5e3042',5);for(let k=0;k<=6;k++){line(-89-k*8,-65,-101-k*5,-33,'#ffdfae',1.1);line(-89-k*8,-65,-129+k*5,-33,'#ffdfae',.7)}line(-129,-33,-101,-33,'#ffdfae',1.1)})
  glow(975,556,505,'#ffcd6c',.68,.11)
 },1.75)
}
function birds(x,y,t){
 for(let i=0;i<6;i++){
  const X=x+43*i,Y=y+sin(i*14.5)*31+sin(i+t)*11;
  at(X,Y,()=>{let v=sin(i*2+5*t)*6-2;pathD('M-11 '+v+' Q-7 -5 0 2 Q4 -5 10 '+v,'#753f3e',1.8)},-.17,.67+.12*(i%3))
 }
}
function plane(x,y,k,a){
 at(x,y,()=>{
  poly([-64,-22,70,0,-48,1],'#fff6d9');
  poly([-48,1,70,0,-31,25],'#c88355');poly([-39,6,70,0,-31,25],'#f8cd88');
  poly([-72,17,70,0,-38,3],'#fff6c1');line(-63,-22,69,0,'#ffffff',1.9);line(-38,3,70,0,'#e0ac69',1)
 },a,k)
}
function school(t){
 const q=t-26.25;
 rect(0,0,W,H,lg(0,0,0,655,'#532f55',[.25,'#df7560'],[.47,'#ffa756'],[.73,'#ffe9a1'],'#ffcb76'));
 const r=rand(441);
 for(let i=0;i<36;i++){const X=mod(r()*1680+q*(2+r()*6),1680)-200,Y=134+r()*240;cloud(X,Y,110+r()*380,rgba('#fff2b0',r()*.33))}
 const X=935+q*3,Y=277+q*3;glow(X,Y,387,'#fff29b',1);disc(X,Y,58,'#fffbc1');
 birds(212+q*38,221+7*q,q);
 let k=1.07+.009*q;
 at(640,506,()=>stamp(schoolBuilding(),-745,-493,1510,720),0,k);
 glow(X,Y,165,'#fff4b8',.79);glow(X,Y,285,'#fff3aa',.6,.06);
 // Four small figures in school jackets walk toward the gate.
 for(let i=3;i>=0;i--){
  let walk=sin(6*q+i*1.4),x=397+i*102+q*19,y=633+11*cos(i*1.9)+2*abs(walk),k=[.82,.94,1,.86][i];
  at(x,y,()=>{
   line(-5,-46,-7+walk*10,0,'#422d42',9);line(6,-46,10-walk*10,0,'#422d42',9);
   for(let j of [-1,1])line(j===-1?-7+walk*10:10-walk*10,-1,(j===-1?-7+walk*10:10-walk*10)+6,0,'#ffcf92',6);
   line(-17,-77,-24+walk*7,-44,'#ffe1a6',10);line(16,-77,25-walk*7,-45,'#ffe1a6',10);
   rect(-18,-87,36,51,'#f9d79d',10);rect(-19,-62,38,24,'#52435d',6);
   disc(1,-100,17,'#43283d',0,19);if(i===0)disc(-11,-116,8,'#462d3d');if(i===3)rect(-16,-104,34,28,'#48233c',6);
   rect(-17,-82,34,39,'#593944',9);rect(-15,-79,30,35,styles[i],7);rect(-13,-61,26,13,'#54293f60',3);line(-9,-60,10,-60,'#ffedd6',1.4);
   arc(1,-100,17,-1.37,.53,'#ffdb89',2.1)
  },.026*walk,k);
  poly([x-14,y,x+12,y,x-42,720,x-95,720],'#71334652')
 }
 dust(q,'#fff2a7',107);
 const p=lin(29,34.65,t);
 if(p>0&&p<1){const x=mix(-90,1510,p),y=463-227*sin(PI*p)+45*sin(2*PI*p);plane(x,y,.4+1.35*p*p,-.44*cos(PI*p)-.12)}
}

function timetable(t){
 const q=t-33.6;
 stamp(layer('desk',1280,720,()=>{
  const r=rand(98727);
  rect(0,0,W,H,lg(20,0,824,720,'#512435','#a75230','#d3843e','#764035'));
  for(let j=0;j<8;j++){rect(0,j*103-2,W,3,'#441c2580');rect(0,j*103+2,W,1,'#ffc46e7d')}
  for(let i=0;i<1650;i++){
   const x=r()*1280,y=r()*720,w=r()*260;pathD('M'+x+' '+y+' q'+w*.4+' -3 '+w+' 0',i%2?'#ffbd611f':'#50192b30',r()*1.7+.1)
  }
  at(63,433,()=>{
   for(let j=0;j<4;j++){
    rect(-139,-213+j*15,302,459,'#3816245b',5);rect(-136,-215+j*16,298,449,'#733025',4);rect(-133,-209+j*16,294,438,'#f7d69a',5)
   }
   rect(-136,-235,308,450,'#32404a',6);rect(-130,-228,296,436,'#294954',5);rect(-112,-198,260,376,'#d6b77b',3,1.5);
   type('毕业纪念册',12,-110,32,'#ffe199',CN,600,'center',250,1)
  },-.26);
  glow(920,211,750,'#ffbc62',.73)
 }));
 const angle=-.077+.006*q;
 at(651,445-q*3,()=>{
  rect(-417,-217,858,483,'#40182566',5);rect(-429,-233,858,483,'#d6a767',4);
  rect(-429,-241,858,486,lg(-335,-241,386,233,'#ffedb3','#fff1cd','#f9d490'),4);
  const r=rand(989);for(let i=0;i<1000;i++)disc(r()*844-422,r()*472-236,r()*.64,'#ba7b3c32');
  const ink='#583834';
  type('课  程  表',0,-182,47,ink,CN,700,'center',340,1.2);
  type('高三（2）班',-366,-165,19,ink,CN,500,'left');
  type('星期',-325,-106,22,ink);
  for(let i=0;i<6;i++)line(-390,-134+55*i,390,-134+55*i,'#9b704e',i===0||i===5?2:1);
  for(let i=0;i<7;i++)line(-390+130*i,-134,-390+130*i,141,'#9b704e',i===0||i===6?2:1);
  const classes=['语文 数学 英语 物理 体育','英语 历史 数学 语文 生物','数学 语文 物理 体育 英语','物理 英语 化学 数学 班会'];
  ['一','二','三','四','五'].forEach((d,i)=>type('周'+d,-195+130*i,-106,23,ink,CN,700,'center',90,.55));
  for(let j=0;j<4;j++){
   type('第'+['一','二','三','四'][j]+'节',-325,-51+55*j,21,ink);
   classes[j].split(' ').forEach((v,i)=>type(v,-195+130*i,-51+55*j,24,'#654638',CN,500))
  }
  const a=s(35.7,36.42,t);rect(-388,157,775*a,56,'#ffb74270',5);
  type('放学后',-325,185,24,ink,CN,600);
  const note='老地方，一起吃饭！';
  type(note.slice(0,floor(lin(35.9,37.68,t)*note.length)),-196,183,34,'#a6382a',CN,700,'left',520,.9);
  const p=s(37.24,38.12,t);
  if(p>0)at(-37,184,()=>arc(0,0,204,-1.47,-1.47+p*6.68,'#bf3e2e',6),-.013,1,.223);
  for(let i=0;i<4;i++)star(185+43*i,184+8*sin(i),6*s(37.25+.15*i,37.66+.15*i,t),colors[i])
 },angle,.87+.018*q);
 at(1118+q*4,478,()=>{
  rect(5,-197,33,485,'#5f292688',6);rect(-13,-202,30,449,lg(-13,0,17,0,'#a3351d','#ffbc35','#ca5021'),4);
  poly([-13,-201,2,-266,17,-201],'#ffe4a2');poly([-3,-249,2,-266,7,-249],'#4a3036');
  rect(-14,180,32,31,'#ae8571',2);rect(-14,211,32,37,'#cc6561',5)
 },.36);
 at(1132,190,()=>plane(-7,0,1.42,.36),.4);
 for(let i=0;i<3;i++)poly([-240+i*621+q*7,0,-162+i*621+q*7,0,-584+i*621+q*7,720,-664+i*621+q*7,720],'#62243a28');
 glow(963,235,550,'#ffdc87',.35);dust(q+1,'#fff7c9',66)
}
function tablePerson(i,x,y,k,t,look){
 const z=['#ed9740','#5899c6','#49ad96','#d96966'][i],r=sin(2.7*t+i)*.041;
 at(x,y,()=>{
  const skin='#ffcf98';
  rect(-52,35,104,144,'#592733',25);
  pathD('M-51 122 L-46 66 Q-44 35 -15 31 L13 31 Q46 36 49 69 L55 122 Z',lg(0,32,0,115,styles[i],z));
  pathD('M-17 33 Q-3 53 17 33 L6 28 L-12 28Z','#fff1cd');
  if(i===2)line(0,45,0,107,'#23615d',2);
  if(i===0)for(let j=0;j<5;j++)line(-41,65+11*j,43,65+11*j,'#ffeeae85',3);
  if(i===3)pathD('M-35 55 Q4 72 32 52 L35 59 Q5 82 -39 60Z','#ffab80');
  at(0,-4,()=>head(i,false,true),r+look*.092,1.93);
  const lift=s(47.91+i*.08,49.12+i*.08,t)*(1-.48*s(50.1,51.7,t));
  const X=look*(66+((i===1||i===2)?20:30)*lift),Y=85-lift*61+sin(t*3+i)*2;
  line(-look*29,61,-look*48,99,z,25);line(-look*48,99,-look*2,108,z,19);
  disc(-look*4,108,10,skin,0,8);
  line(look*32,58,look*51,97,z,24);line(look*51,97,X,Y,styles[i],18);
  at(X,Y,()=>{
   rect(-12,-29,24,34,'#ffeabd',4);rect(-9,-21,18,22,'#ffb543',2);disc(0,-27,12,'#fffbdb',0,3);
   line(-9,-24,-9,-4,'#fff7df',2);disc(-look*8,-2,8,skin,0,7)
  },-look*lift*.19);
  if(lift>.88)glow(X,Y-25,38,'#ffde72',.62)
 },r*.36,k)
}
function dinner(t){
 const q=t-46.25;
 stamp(layer('restaurant',W,H,()=>{
  rect(0,0,W,H,lg(0,0,0,720,'#28162c','#85372d','#521e26'));
  rect(111,107,1058,465,lg(0,107,0,572,'#101229','#254375','#cc7060'));
  const r=rand(912);
  for(let i=0;i<240;i++)disc(117+1046*r(),110+r()*358,r()*1.2,'#fff5bc92');
  glow(854,289,147,'#ffe39c',.88);disc(854,289,44,'#fff2bd');
  stamp(cityplane(0),116,300,1060,220);stamp(cityplane(2),112,245,1056,274);
  for(let j=0;j<105;j++){
   const x=128+r()*1015,y=419+r()*79;glow(x,y,10+r()*21,j%2?gold:blue,.48)
  }
  for(let x of [95,385,635,892,1170]){rect(x-12,85,28,442,'#311e2b');rect(x-9,85,5,442,'#97442b')}
  rect(95,493,1094,108,'#5d2426');rect(95,493,1094,14,'#c76337');rect(95,504,1094,3,'#ed9859');
  for(let d of [1,-1])at(d===1?0:1280,0,()=>{
   rect(0,0,103,616,'#53242b');
   for(let j=0;j<8;j++)rect(j*13,40,7,570,'#963e2960');
   for(let i=0;i<2;i++){
    const x=64+154*i,y=228+76*i;line(x,0,x,y,'#472634',5);
    rect(x-27,y-54,54,110,'#53212a',4);disc(x,y,44,radial(x-4,y,59,'#fff699','#ff982e','#b22622'),0,51);
    for(let j=1;j<5;j++)disc(x,y,j*10,'#b23e264c',1.5,50);
    rect(x-20,y+48,40,10,'#ffb848');for(let j=-3;j<=3;j++)line(x+3*j,y+58,x+3*j,y+98,'#de5430',2);
    glow(x,y,155,'#ffac3a',.78)
   }
  },0,d,1);
  for(let i=0;i<2;i++){
   for(let j=0;j<18;j++){const u=j/17,x=mix(98,1195,u),y=120+i*11+(i?82:124)*sin(u*PI);
    if(j)line(x-1097/17,120+i*11+(i?82:124)*sin((u-1/17)*PI),x,y,'#442436',2);
    if(j%2===i){line(x,y,x,y+13,'#382539',1.3);glow(x,y+16,27,'#ffbd55',.9);disc(x,y+16,4.3,'#fff8a5')}
   }
  }
  glow(203,502,281,'#ff8934',.68);glow(1080,500,285,'#ff8934',.69)
 }));
 const k=1.14-.12*s(46.2,53.4,t);
 at(640,525,()=>{
  tablePerson(1,-119,-162,1.15,t,1);tablePerson(2,112,-165,1.17,t,-1);
  tablePerson(0,-353,-99,1.42,t,1);tablePerson(3,341,-104,1.43,t,-1);
  disc(0,134,547,'#371827',0,141);disc(0,102,551,'#a44229',0,157);
  disc(0,89,550,radial(0,-46,576,'#ffca62','#df7136','#8f3728'),0,146);disc(0,90,528,'#f7ae5e',2.5,137);
  let r=rand(8712);
  for(let i=0;i<6;i++){
   let X=[-275,-197,205,275,4,-6][i],Y=[76,0,3,77,159,153][i];if(i===5)break;
   at(X,Y,()=>{disc(0,6,62,'#8f392c',0,20);disc(0,0,62,'#fff6d6',0,21);disc(0,0,55,'#578c98',2,17);
    for(let j=0;j<37;j++){let a=r()*TAU,l=48*sqrt(r());disc(cos(a)*l,sin(a)*l*.26-6,5+r()*5,['#9dbc47','#c64723','#ed9b3d','#73943a','#fff09e'][(i+j%2)%5],0,4+r()*5)}
   })
  }
  for(let j of [-1,1]){
   for(let i=0;i<2;i++)at(j*(i?357:157),i?62:126,()=>{
    disc(0,13,33,'#8b3629',0,10);pathD('M-35 -8 Q-27 28 0 18 Q29 21 35 -8Z','#ffecc5');
    disc(0,-8,35,'#fff9d9',0,10);disc(0,-7,30,'#f9be63',0,8);arc(0,-18,31,.64,2.49,'#7a9193',2);
    for(let a=0;a<2;a++)line(27,13+a*6,96,1+a*5,'#73332b',3.2)
   },0,j,1)
  }
  glow(0,26,211,'#ffdf70',.69,.7);disc(0,75,102,'#743431',0,22);
  pathD('M-112 5 Q-98 84 0 76 Q93 82 112 5Z',lg(-110,0,111,0,'#942e29','#ffc464','#a84121','#f9a038','#792122'));
  disc(0,5,114,'#fff2c3',0,34);disc(0,4,107,'#b9391e',0,29);
  for(let i=0;i<66;i++){
   let a=r()*TAU,d=94*sqrt(r());disc(d*cos(a),d*.23*sin(a)+sin(i+t*4)*1.6,4+r()*7,['#ffb139','#f88132','#b3ce51','#fff099','#e34313'][i%5],0,4+r()*3)
  }
  line(-114,17,-136,14,'#482432',10);line(114,17,136,14,'#482432',10);
  glow(0,5,149,'#ffcd68',.75,.61);
  for(let j=0;j<5;j++){
    let X=-60+j*30,LX=X+18*sin(j*4+q*2.42),Y=-117-14*sin(q*3+j);
    pathD('M'+X+' -4 Q'+LX+' -28 '+(X+5)+' -54 T'+LX+' '+Y,lg(0,-4,0,Y,'#fff7bd12','#fff9dd85','#fffddc00'),2.1)
  }
  const light=s(49.01,49.41,t)*(1-s(49.42,50.15,t));
  alpha(light,()=>{star(-3,-165,7*light,gold,1.74);for(let j=-2;j<=2;j++){
    const a=j*.55,r=31+11*light;line(-3+r*sin(a),-170-r*cos(a),-3+(r+15)*sin(a),-170-(r+15)*cos(a),'#ffdf6f',3)
  }});

  for(let i=0;i<20;i++){
   const u=mod(.39*t+i*.134,1),X=57*sin(i*17)+sin(t*2+i+u*10)*19*u,Y=5-157*u;
   glow(X,Y,21+u*27,'#fff2d5',.28*sin(PI*u),1.1)
  }
 },0,k);
 dust(q,'#ffe491',58);glow(23,724,246,'#ef7322',.38);glow(1255,735,250,'#ff9f29',.41)
}
return {avatar,city,plane,school,timetable,dinner}
}
