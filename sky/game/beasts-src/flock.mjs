// The sleeping flock. Work in metres, nose along +Z, then fit each breed to its rule.
import {egg,tube,joint,use,write} from './mesh.mjs';
const {sin,cos,PI}=Math, sides=[-1,1];
const ink='241932',hide='553241',wool='ffeedb',shade='e2c2bf',gold='f5b96e/3',copper='ae5d40/3',edge='ffe1a3/3',bronze='803e37/3',lamp='ffca63/13',spark='b9f4ff/13',hot='f6aa45/14';
let L,n,h;
function quality(lod) { L=lod; n=[8,6,5][L]; h=[5,4,3][L]; }
function bell(x,y,z,r) {
  tube(gold,[[x,y+r,z,0],[x,y+r*.65,z,r*.62],[x,y-r*.4,z,r*.82],[x,y-r*.65,z,r*1.1,edge],[x,y-r*.67,z,0,ink]],n);
  egg(ink,[x,y-r*.68,z],[.36*r,.45*r,.36*r],5,2);
}
function spikes(y,z,r,small=false,back=z) {
  joint('collar','body',[0,y,z]);
  tube(ink,[[0,y+.05,z-r*.34,r],[0,y,z+.08,r*1.05],[0,y-.06,z+r*.35,r]],small?6:n+2);
  // A high studded edge stays visible behind even the biggest bell horn.
  const top=back===z?y+r:y+.71, width=back===z?.29*r:.132;
  for(const s of sides) {
    const x=(back===z?.79:.88)*s*r;
    tube('32253c',[[0,top,z,width],[x,top-.24*r,back,width],[x*1.38,y+.26*r,back,width],[x*1.21,y-.53*r,back+.12*r,width],[0,y-r,z,width]],6,small?.54:.83,[0,0,1]);
    tube(edge,[[x*.92,top-.26*r,back,.29*r],[x*1.36,top+.51*r,back-.28*r,0]],5);
    tube(gold,[[x*1.33,y+.58*r,back,.27*r],[x*2.05,y+.84*r,back-.24*r,0]],5);
  }
  for(let i=0;i<8;i++){
    const a=PI*i/4,x=sin(a)*r,b=cos(a)*r;
    tube(gold,[[x,y+b,z,r*.25],[x*1.58,y+b*1.58,z+.15*r,0]],4);
  }
}
function legs(width,hip,length,r,small=false) {
  for(let i=0;i<4;i++){
    const s=i%2?1:-1,k=i<2?1:-1,x=s*width,z=k*length-.08,a=z+.22*k*hip,b=z+.07*k*hip;
    const foot=.145*hip, knee=.51*hip, m=small?4:n-1;
    joint('hip'+i,'body',[x,hip,z]);
    tube(hide,[[x,hip+.13*r,z,.16*r],[x,hip*.8,z,.205*r],[x,knee,a,.106*r]],m);
    joint('knee'+i,'hip'+i,[x,knee,a]);
    tube(small?ink:bronze,[[x,knee+.07*r,a,.1*r],[x,knee-.06*r,a,.117*r],[x,foot,b,.07*r],[x,foot*.73,b,.08*r,gold]],m);
    if(!small) egg(copper,[x+.06*r*s,knee,a],[.087*r,.132*r,.127*r],m,h-1);
    if(!small && !L) egg(edge,[x+.14*r*s,knee,a],[.021*r,.065*r,.065*r],6,3);
    joint('toe'+i,'knee'+i,[x,foot,b]);
    tube(ink,[[x,foot*1.2,b,0],[x,foot,b,.092*r],[x,.01,b+.048*r,.148*r],[x,0,b+.05*r,0]],m,.77);
  }
}
// The bell of the pitch ram turns up and out at the end of one full curl.
function horn(s,big,royal) {
  const count=[24,18,12][L], R=big?.65:.565;
  const rows=[[s*.18,1.411,.87,.105],[s*.30,1.511,.83,big?.205:.161]];
  for(let i=0;i<=count;i++){
    const t=i/count, rib=i%3===1 && i<count-2;
    const ring=(u,thickness,colour)=>{
      const a=.66+5.42*u,r=R*(1-.7*u);
      rows.push([s*(.36+.28*u),1.198+r*sin(a),.345+r*cos(a),(.17-.106*u)*(big?1.26:1)*thickness,colour]);
    };
    const metal=royal?gold:big?'a95035/3':copper;
    if(rib && L<2){
      ring(t-.009,.94,bronze);
      ring(t,1.07,royal?edge:gold);
      ring(t+.018,1.055,gold);
      ring(t+.027,.94,bronze);
    } else ring(t,rib?1.06:1,rib?gold:metal);
  }
  tube(copper,rows,n+1);
  const [x,y,z]=rows.at(-1),end=[x+s*.131,y+.194,z+.044];
  const mouth=(d,r,c)=>[x+s*d*.56,y+d*.83,z+d*.19,r,c];
  tube(copper,[mouth(-.04,.074),mouth(.11,.087),mouth(.206,.178,gold),mouth(.235,.18,edge),mouth(.237,.137,bronze),mouth(.15,0,ink)],n+2);
  egg(hot,[x+.106*s,y+.159,z+.035],[.065,.066,.066],6,3);
  if(!big && !royal) {
    joint('air'+s,'head',end);
    for(let i=0;i<2;i++) {
      const row=[];
      for(let j=0;j<=9;j++){
        const a=j*.55+i*PI,r=.105+.016*j;
        row.push([end[0]+s*(.033*j+r*cos(a)),end[1]+.067*j,end[2]+r*sin(a)-.005*j*j,j===0||j===9?0:.021]);
      }
      tube(i?spark:lamp,row,3);
    }
    use('head');
  }
}
function curls(s,y,z,r) {
  const rows=[],steps=L===0?13:9;
  for(let j=0;j<=steps;j++) {
    const t=j/steps,a=t*6.4+.98,d=r*(1-.86*t);
    rows.push([s*(.43+.06*sin(a)+t*.1),y+d*sin(a),z+d*cos(a),r*(.45-.34*t),j<steps/2?gold:edge]);
  }
  tube(gold,rows,n-2,.94);
}
function storm(y,z,r) {
  joint('storm','body',[0,y,z]);
  for(const s of sides) for(let j=0;j<3;j++){
    const row=[];
    for(let i=0;i<=8;i++){
      const a=i/8;
      row.push([s*r*(.98+.09*sin(i*8+j)),y+r*(.26+.26*sin(a*5+j*3)+.145*cos(i*3)),z+r*(1.9*a-1),i===0||i===8?0:r*.035]);
    }
    tube(j===1?lamp:spark,row,3);
  }
}
// A few short threads of charge stretch back to the cloud on takeoff.
function threads() {
  joint('threads','base',[0,0,0]);
  for(let i=0;i<3;i++){
    const path=[];
    for(let j=0;j<=10;j++){
      const t=j/10;
      path.push([.073*sin(11*j+i),-t,(i-1)*(.185+.27*sin(PI*t))+.088*sin(j*4+i),j===10?0:i===1?.022:.014]);
    }
    tube(i===1?'fff8dc/13':spark,path,3);
  }
}
function ram(type) {
 const big=type==='brass', royal=type==='elite', kid=type==='kid',fur=kid?'9a89ba':royal?gold:big?bronze:wool;
 const y=1.08;
 joint('body','base',[0,y,0]);
 egg(big?ink:kid?'57446b':royal?bronze:'b77e82',[0,y-.05,-.13],[.493,.55,.88],n+2,h);
 if(big) {
   joint('belly','body',[0,.645,-.19]);
   egg('ffa4ae',[0,.621,-.19],[.48,.317,.656],n+2,h);
   for(const s of sides) egg('ffacb4',[s*.29,.484,-.175],[.128,.128,.291],n,h-1);
 }
 joint('fleece','body',[0,y,-.13]);
 const cols=L===2?4:6;
 if(!big && !royal && L<2){
   for(const s of sides) for(let j=0;j<7;j++){
     const z=.42-j*.2;
     egg(kid?'8779ab':j%3?wool:shade,[s*(.475-.013*(j-3)**2),1.196+.157*sin(j*2.7),z],[.158,.183,.16],6,3);
   }
 }
 for(let j=0;j<cols;j++){
   const u=j/(cols-1),z=.48-1.36*u,d=1-.28*(2*u-1)**2;
   for(let i=-2;i<=2;i++){
     const a=i*.89+.09*sin(7*j+4*i),r=(L===2?.315:.246)+.038*sin(j*4+i),x=.37*d*sin(a),b=y+.444*d*cos(a)+.045*sin(j*2);
     if(big) {
       tube(i===0?gold:copper,[[x*.85,b+.19,z+.01,0],[x,b+.1,z,.257],[x*1.08,b-.11,z-.04,.24,bronze],[x*1.1,b-.135,z-.04,.23,gold],[x*1.13,b-.287,z-.095,0,bronze]],n);
     } else egg(i===0||royal?fur:kid?(i%2?'bfa9cd':'736696'):i%2?'fff2d6':shade,[x,b,z],[r,r,r*1.14],n-1,h-1);
   }
 }
 if(royal) for(const s of sides) for(let i=0;i<4;i++){
   curls(s,1.21+.075*cos(i*3),.2-.34*i,.25);
   if(!L) curls(s,.87,.12-.315*i,.193);
 }
 joint('tail','body',[0,1.26,-.84]);
 tube(fur,[[0,1.26,-.84,.134],[0,1.21,-1.085,.152],[0,.91,-1.2,0]],n);
 joint('head','body',[0,1.18,.52]);
 egg(kid?'8075a3':big?hide:royal?gold:wool,[0,1.17,.77],[.393,.402,.431],n+1,h);
 tube(ink,[[0,1.41,.844,.276],[0,1.245,1.051,.309,hide],[0,1.015,1.28,.215,ink],[0,.918,1.389,.154]],n+3);
 egg('1e1728',[0,.912,1.401],[.206,.125,.158],n,h);
 if(L<2) for(const s of sides) {
   egg('0d1222',[s*.123,.956,1.508],[.057,.042,.034],6,3);
   tube(copper,[[s*.064,.96,1.543,0],[s*.124,1.006,1.508,.019],[s*.178,.948,1.484,0]],5);
 }
 tube(big?gold:bronze,[[0,1.52,.86,.13],[0,1.44,1.199,.126],[0,1.06,1.439,.042]],n);
 for(const s of sides){
    egg(kid?'bdb0d8':big?hide:royal?gold:shade,[s*.207,1.052,.989],[.16,.228,.255],n,h);
    tube(hide,[[s*.21,1.34,.83,.048],[s*.426,1.29,.681,.124],[s*.61,kid?1.44:1.12,kid?.362:.525,0]],n,.46,[0,1,0]);
    if(kid){
      tube('403358',[[s*.2,1.38,.86,.122],[s*.23,1.52,.8,.137,gold],[s*.27,1.69,.67,.092,'524074'],[s*.37,1.84,.532,.084,edge],[s*.46,2.14,.626,0]],n);
      tube(wool,[[s*.1,.846,1.255,.093],[s*.08,.64,1.19,.078],[s*.05,.48,1.11,0]],5);
    } else horn(s,big,royal);
    tube(copper,[[s*.24,1.435,.955,.01],[s*.324,1.326,1.121,.088],[s*.21,1.235,1.348,.015]],n);
    joint('eye'+s,'head',[s*.303,1.221,1.16]);
    egg(ink,[s*.303,1.221,1.16],[.056,.107,.177],n,h,.272);
    egg(kid?spark:lamp,[s*.342,1.221,1.167],[.036,.058,.129],n,h-1,.272);
    if(L<2) egg(ink,[s*.375,1.217,1.202],[.014,.042,.026],5,3);
    use('head');
    if(royal) for(let i=0;i<3;i++){
      const z=1.08-.26*i;
      tube(gold,[[s*.16,1.48,z,.084],[s*.26,1.76,z-.111,.13],[s*.33,1.93,z-.23,.083,edge],[s*(.45+.12*i),2.48-.132*i,z-.38-i*.174,0]],n);
      egg(lamp,[s*.378,1.81,z-.145],[.059,.079,.062],6,3);
    }
 }
 joint('jaw','head',[0,.902,1.15]);
 egg(ink,[0,.842,1.252],[.155,.109,.232],n,h-1);
 egg(hide,[0,.782,1.293],[.157,.092,.218],n,h-1);
 egg('d26265',[0,.869,1.381],[.096,.037,.113],n,h-1);
 joint('bell','head',[0,.912,.721]);
 bell(0,.71,.721,.133);
 if(!royal) spikes(1.086,.538,.474,false,kid?.292:-.184);
 legs(.273,.952,.47,big?1.23:1);
 if(kid || royal) storm(1.31,-.15,.62);
 if(kid) {
   joint('ball','base',[0,1.975,.7]);
   egg('ad5d4e',[0,1.975,.7],[.314,.314,.314],n+1,h);
   for(const s of sides) egg(lamp,[s*.25,1.975,.7],[.105,.195,.19],n,h);
   for(let i=0;i<2;i++){
     const path=[];
     for(let j=0;j<=16;j++) {
       const a=PI*j/8;
       path.push([.33*cos(a),1.975+.22*sin(a)*(i?1:-1),.7+.26*sin(a),.029]);
     }
     tube(i?lamp:spark,path,4);
   }
 }
}
function lamb(){
 joint('body','base',[0,.58,0]);
 joint('fleece','body',[0,.62,-.09]);
 egg(shade,[0,.615,-.09],[.417,.431,.474],n,h);
 for(let i=0;i<9;i++){
   const a=2*PI*i/9;
   egg(i%3?wool:'ffe7d4',[.27*sin(a),.713+.047*cos(a*3),-.1+.296*cos(a)],[.19,.255,.211],n-1,h-1);
 }
 egg(wool,[0,.868,-.108],[.327,.219,.31],n,h-1);
 if(L<2) for(const s of sides) for(let i=0;i<4;i++){
   egg(i%2?wool:'fff1d2',[s*(.374-.056*(i-1.5)**2),.587+.06*sin(i*2),.208-i*.191],[.142,.177,.149],n,h-1);
 }
 joint('tail','body',[0,.64,-.49]);
 egg(wool,[0,.64,-.546],[.134,.14,.121],5,3);
 joint('head','body',[0,.67,.23]);
 egg(ink,[0,.644,.393],[.263,.252,.263],n,h);
 egg(wool,[0,.85,.39],[.24,.123,.193],n,h-1);
 egg(hide,[0,.558,.588],[.142,.1,.111],6,3);
 for(const s of sides){
   tube(ink,[[.15*s,.736,.32,.052],[s*.36,.722,.273,.099],[s*.506,.612,.244,0]],5,.56,[0,1,0]);
   tube(gold,[[.18*s,.819,.31,.069],[s*.238,.941,.26,.071],[s*.242,1.01,.161,0]],5);
   joint('eye'+s,'head',[.184*s,.69,.555]);
   egg(lamp,[.184*s,.69,.555],[.061,.071,.06],5,3);
   egg(ink,[.212*s,.689,.586],[.029,.045,.03],4,2);
   use('head');
 }
 joint('jaw','head',[0,.517,.505]);
 egg(hide,[0,.467,.54],[.1,.052,.109],5,3);
 joint('bell','head',[0,.45,.36]); bell(0,.348,.417,.093);
 spikes(.623,.144,.382,true);
 legs(.175,.433,.237,.485,true);
}
function finch(){
 const blue='80d3e2', deep='255076',cream='ffedce';
 joint('body','base',[0,.516,0]);
 egg(blue,[0,.53,.02],[.272,.28,.521],n+1,h,-.26);
 egg(cream,[0,.412,.101],[.236,.195,.412],n,h,-.26);
 joint('head','body',[0,.67,.29]);
 egg(blue,[0,.697,.33],[.273,.274,.281],n+2,h);
 tube(copper,[[0,.654,.51,.127],[0,.66,.647,.096,hot],[0,.586,.828,0]],n);
 for(const s of sides){
   egg(deep,[s*.165,.708,.422],[.134,.144,.171],n,h,-.18);
   egg(lamp,[s*.264,.719,.458],[.064,.081,.072],n,h);
   egg(ink,[s*.311,.723,.476],[.027,.058,.041],n-1,h-1);
   tube(copper,[[.09*s,.871,.341,.053],[.131*s,.923,.162,.085,gold],[.17*s,1.06,-.082,0]],n);
   joint('wing'+s,'body',[s*.19,.588,.043]);
   tube(deep,[[s*.127,.598,.075,.113],[s*.513,.662,.025,.253],[s*.856,.717,-.123,.203],[s*1.168,.807,-.464,0]],n,.32,[0,1,0]);
   for(let j=0;j<5;j++){
     const x=.36+.134*j;
     tube(j===4?copper:j%2?blue:'4594b4',[[s*x,.66,.123-.06*j,.078],[s*(x+.138),.691,-.184-.044*j,.143],[s*(x+.27+.048*j),.714+.015*j,-.741+.049*j,0,edge]],n,.37,[0,1,0]);
   }
   tube(copper,[[s*.19,.65,.133,.067],[s*.476,.735,.19,.075,gold],[s*.86,.777,.076,0]],n);
   use('head');
 }
 joint('tail','body',[0,.46,-.283]);
 tube(deep,[[0,.46,-.263,.158],[0,.404,-.61,.083],[0,.316,-.949,.167,gold],[0,.31,-1.17,0]],n);
 for(const s of sides) egg(spark,[s*.121,.36,-.914],[.057,.083,.148],n,h);
 joint('bell','body',[0,.345,.216]); bell(0,.246,.243,.101);
 spikes(.556,.205,.28);
}
const sizes={ram:.844,kid:.8,brass:1.155,elite:1.32,lamb:1,finch:1};
for(const [kind,size] of Object.entries(sizes)) write(kind==='elite'?'models/elite':'flock/'+kind,size,lod=>{
 quality(lod);
 if(kind==='lamb'){n=[6,5,4][L]; h=[4,4,3][L]; lamb();}
 else if(kind==='finch') finch();
 else ram(kind);
 if(kind==='ram'||kind==='lamb'||kind==='kid') threads();
},kind==='kid'?.79:kind==='elite'?.936:1);
