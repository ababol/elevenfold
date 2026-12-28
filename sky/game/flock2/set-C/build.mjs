// Three guardians of the sleeping sky, modelled in metres facing +Z.
import {egg,tube,joint,use,write,skin} from './mesh.mjs';
const {sin,cos,PI}=Math, sides=[-1,1];
const ink='241933', gold='edac51/3', lip='ffdb83/3', rust='553133/3', bronze='93573c/3', wine='932641', sea='365650', eye='ffc658/13', hot='efac4b/14';
let L,n,h;
function quality(lod) { L=lod; n=[10,7,5][L]; h=[5,4,3][L]; }
function band(y,z,r,w,parent='body'){
  joint('collar',parent,[0,y,z]);
  tube(ink,[[0,y-w,z,r],[0,y,z,r+w*.5],[0,y+w,z,r]],n);
  for(let i=0;i<8;i++){
    const a=PI*i/4, x=sin(a), b=cos(a);
    tube(gold,[[r*x,y,r*b+z,w],[(r+2*w)*x,y+w,(r+2*w)*b+z,0]],5);
  }
}
function legs(height,width,r,centre,metal=false){
  const k=.58*height, a=1.08*r, m=metal?n:5;
  for(let i=0;i<2;i++){
    const x=(i?1:-1)*width, z=centre+(i?-.21:.21)*height;
    const b=z+(metal?.36:.514)*height;
    joint('hip'+i,'body',[x,height,z]);
    tube(metal?'50312b':ink,[[x,height+.03,z,1.3*r],[x,k,b,r]],m);
    joint('knee'+i,'hip'+i,[x,k,b]);
    tube(metal?bronze:wine,[[x,k+.4*r,b,1.1*r],[x,k,b,1.28*r],[x,a,z,.87*r,metal?rust:gold]],m);
    joint('toe'+i,'knee'+i,[x,a,z]);
    tube(metal?bronze:ink,[[x,2*r,z,0],[x,r,z+.4*r,1.55*r],[x,.012,z+.52*r,1.63*r],[x,0,z,0]],m,.69);
  }
}
function dancer(lod){
  quality(lod);
  joint('body','base',[0,.51,0]);
  egg('512446',[0,.43,0],[.21,.19,.19],7,4);
  legs(.36,.1,.064,0);
  joint('head','body',[0,.56,0]);
  tube(wine,[[0,.44,0,0],[0,.49,0,.29],[0,.63,0,.35],[0,.83,-.02,.315],[0,.98,-.055,.205],[0,1.04,-.09,0]],n);
  tube('6d213a',[[0,.451,0,.24],[0,.49,0,.321,gold],[0,.53,0,.313]],n);
  tube(gold,[[0,.966,-.08,.149],[0,1.052,-.08,.106],[0,1.073,-.08,0]],8);
  egg(ink,[0,.672,.156],[.293,.219,.233],n,4);
  if(L<2){
    const hem=[];
    for(let i=0;i<=14;i++){
      const a=i*PI/7;
      hem.push([.299*sin(a),.681+.204*cos(a),.207+.027*cos(a),.028]);
    }
    tube('e28c56',hem,4);
  }
  for(const s of sides){
    joint('eye'+s,'head',[.153*s,.67,.347]);
    egg(eye,[.153*s,.67,.347],[.058,.09,.04],6,3,-.25);
  }
  joint('plume','head',[0,.97,-.07]);
  tube('e55356',[[0,.94,-.08,.044,gold],[0,1.22,-.125,.074],[0,1.323,-.31,.11],[0,1.302,-.49,.082],[0,1.148,-.71,0]],6,.62);
  tube('ab2346',[[0,1.107,-.1,.051],[0,1.186,-.233,.072],[0,1.176,-.382,.061],[0,1.065,-.547,0]],6,.75);
  for(const s of sides){
    use('plume');
    if(!L)tube('ffb365',[[s*.064,1.168,-.112,.016],[s*.07,1.319,-.31,.016],[s*.049,1.307,-.516,0]],4);
    joint('arm'+s,'body',[s*.165,.467,0]);
    tube(ink,[[s*.165,.467,0,.075],[s*.38,.41,0,.053],[s*.48,.41,0,.073]],5);
    joint('disc'+s,'body',[s*.48,.41,0]);
    egg(rust,[s*.435,.41,0],[.053,.066,.066],6,3);
    const q=[14,10,7][L];
    if(!L){
      const rim=[];
      for(let i=0;i<=14;i++)rim.push([s*.491,.41+.261*sin(i*PI/7),.261*cos(i*PI/7),.012]);
      tube('bc6735',rim,4);
    }
    tube(gold,[[s*.45,.41,0,0],[s*.455,.41,0,.281,bronze],[s*.47,.41,0,.324,lip],[s*.48,.41,0,.305,gold],[s*.492,.41,0,.108,gold],[s*.537,.41,0,.077,hot],[s*.553,.41,0,0]],q,1,[0,1,0]);
  }
  joint('clash','body',[0,.48,.64]);
  for(let i=0;i<8;i++){
    const a=PI*i/4;
    tube('ffda6d/13',[[0,.48+.275*sin(a),.64+.275*cos(a),.047],[0,.48+.51*sin(a),.64+.51*cos(a),0]],4);
  }
  band(.895,-.034,.292,.05,'head');
}
function keeper(lod){
  quality(lod);
  joint('body','base',[0,.66,.16]);
  egg('416e83',[0,.575,.18],[.32,.34,.31],n,h);
  legs(.42,.155,.095,.15);
  joint('head','body',[0,.824,.33]);
  egg('c47552',[0,.878,.415],[.31,.308,.32],n,h);
  egg('723753',[0,1.102,.37],[.339,.218,.36],n,h,.23);
  tube('87405a',[[0,1.079,.35,.29],[0,1.112,.367,.343],[0,1.154,.331,.321,'dd9861']],n+3);
  tube('723753',[[0,1.167,.37,.229],[0,1.32,.236,.135],[0,1.304,.027,0]],n);
  for(const s of sides){
    egg('e18c64',[s*.292,.869,.409],[.067,.099,.088],n,h);
    tube('d9c8d1',[[s*.061,.961,.727,.032],[s*.177,1.014,.684,.058],[s*.3,1.04,.535,0]],6);
    tube('9484a8',[[s*.276,.992,.514,.064],[s*.289,.78,.511,.085],[s*.231,.677,.702,0]],7);
  }
  for(const s of sides){
    joint('eye'+s,'head',[s*.174,.939,.677]);
    egg(ink,[s*.174,.933,.677],[.054,.068,.054],7,4);
    egg('ffe7b0/13',[s*.196,.948,.721],[.017,.018,.014],5,2);
  }
  use('head');
  egg('ec8e66',[0,.864,.738],[.127,.106,.144],n,h);
  joint('beard','head',[0,.8,.565]);
  tube('bcb5df',[[0,.779,.49,.263],[0,.675,.613,.229],[0,.567,.787,.124],[0,.659,1,0]],n,1.3);
  for(const s of sides){
    tube('ded0dd',[[s*.025,.786,.756,.063],[s*.139,.737,.791,.076],[s*.26,.724,.729,.064],[s*.351,.779,.65,0]],7);
    tube('a193b9',[[s*.13,.695,.596,.116],[s*.184,.561,.683,.084],[s*.155,.5,.861,.064],[s*.12,.555,.94,0]],7);
  }
  tube('d0bfdb',[[0,.69,.693,.123],[0,.584,.846,.097],[0,.602,.988,.061],[0,.719,1.067,0]],8);
  joint('bag','base',[0,1.055,-.312]);
  sack();
  for(const side of sides){
    joint(side>0?'puff1':'puff0','bag',[side*.27,1.073,-.664]);
    egg('504160',[side*.27,1.073,-.664],[.303,.415,.337],n,h,-.38);
  }
  joint('neck','bag',[0,1.46,-.23]);
  tube('634450',[[0,1.46,-.23,.25],[0,1.68,.085,.19],[0,1.71,.321,.093],[0,1.84,.5,.198,rust],[0,1.86,.52,.159],[0,1.8,.46,0,ink]],n);
  tube('d3a26b',[[0,1.664,.179,.17],[0,1.712,.27,.15],[0,1.738,.31,.145,'8a513b']],n);
  for(const s of sides) tube('d7a364',[[0,1.7,.24,.048],[s*.23,1.7,.24,.04],[s*.32,1.535,.15,.035],[s*.38,1.41,.2,0]],5);
  joint('ball','base',[0,1.9,.55]);
  egg('767da5',[0,1.9,.55],[.29,.306,.292],n,h);
  for(let i=0;i<5;i++){
    const a=i*PI*.4,r=.126+.026*cos(3*a);
    egg(i%2?'91a2ca':'b8c5e1',[.21*sin(a),1.9+.105*sin(a*2),.55+.21*cos(a)],[r,r*1.1,r],n-1,h);
  }
  for(const s of sides) tube('ffda69/13',[[s*.06,2.29,.55,0],[s*.294,2,.55,.051],[s*.312,1.9,.62,.034],[s*.392,1.91,.56,.052],[s*.18,1.52,.55,0]],5);
  for(const s of sides){
    const spiral=[];
    for(let i=0;i<=16;i++){
      const a=i*PI/8;
      spiral.push([.342*cos(a),1.9+s*.196*sin(a),.55+.269*sin(a),.028]);
    }
    tube(s>0?'9bd4ef/13':'ffeac5/13',spiral,4);
  }
  joint('gust','base',[0,0,0]);
  for(const s of sides){
    const gust=[];
    for(let i=0;i<=15;i++){
      const u=i/15,a=u*PI*3;
      gust.push([s*.156*sin(a),u,s*.137*cos(a)+.21*sin(u*PI),.029*sin(PI*u)]);
    }
    tube(s>0?'a1d3eb/13':'ecaa67/13',gust,4);
  }
  for(const s of sides) {
    joint('arm'+s,'body',[s*.25,.727,.198]);
    tube('905233',[[s*.33,.79,.023,.062],[s*.364,.753,.261,.046],[s*.354,.692,.409,.039],[s*.26,.445,.311,.036]],6);
    tube('355073',[[s*.25,.727,.198,.113],[s*.386,.56,.165,.096],[s*.375,.687,.39,.083,gold]],n);
    if(!L)for(let i=-1;i<=1;i++)egg('ffc08b',[s*.429,.709+i*.046,.42],[.045,.032,.063],6,3);
    egg('db7950',[s*.375,.687,.39],[.098,.089,.092],n,h);
  }
  band(1.05,-.312,.636,.089,'bag');
}
function talos(lod){
  quality(lod);
  joint('body','base',[0,1.268,0]);
  const m=[24,16,10][L];
  vessel(m);
  legs(.72,.341,.174,0,true);
  use('toe0');
  const heel=.21*.72+.09;
  tube(rust,[[-.341,.14,heel,.19],[-.341,.01,heel,.213],[-.341,-.008,heel,.175,'ba814a/3'],[-.341,-.009,heel,0,sea]],n);
  joint('plug','toe0',[-.341,.01,heel]);
  egg('ff792c/13',[-.341,-.012,heel],[.224,.117,.225],n,h);
  egg('ffed8c/13',[-.341,-.079,heel],[.151,.087,.151],n,h);
  use('body');
  for(const side of sides){
    tube('a26746/3',[[side*.49,1.85,0,.078],[side*.64,2.053,0,.084],[side*.93,2.045,0,.096],[side*1.023,1.886,0,.113],[side*.78,1.611,0,.118,sea]],n);
  }
  joint('head','body',[0,1.891,.237]);
  egg(ink,[0,2.073,.28],[.271,.279,.263],n,h);
  tube(bronze,[[0,2.109,.28,.317,rust],[0,2.247,.28,.285],[0,2.385,.27,.15],[0,2.403,.27,0]],n+2);
  tube('b37b4c/3',[[0,2.109,.28,.325],[0,2.147,.28,.326],[0,2.168,.28,.309,sea]],n+2);
  tube(rust,[[0,2.335,.28,.187],[0,2.422,.28,.09],[0,2.451,.28,0]],n);
  for(const s of sides){
    use('head');
    tube(bronze,[[s*.24,2.215,.31,.112],[s*.245,2.057,.325,.098],[s*.194,1.975,.39,.069,sea]],n,.6);
    joint('eye'+s,'head',[s*.152,2.062,.512]);
    egg(eye,[s*.152,2.062,.512],[.084,.056,.055],7,4);
    joint('arm'+s,'body',[s*.811,1.67,0]);
    const x=s*.975;
    egg(bronze,[s*.853,1.61,0],[.302,.302,.3],n,h);
    tube('704635/3',[[s*.853,1.58,0,.212],[x,1.08,0,.19]],n);
    tube('a36342/3',[[s*.867,1.518,0,.206],[s*.88,1.426,0,.242,rust],[s*.926,1.32,0,.212,'ba814a/3'],[s*.94,1.277,0,.201,sea]],n);
    joint('fist'+s,'arm'+s,[x,1.098,0]);
    tube(bronze,[[x,1.248,0,.169,rust],[x,1.11,0,.322,bronze],[x,.75,0,.276,sea]],n);
    tube('684132',[[x,1.115,0,.328],[x,1.055,0,.343,sea],[x,.98,0,.344],[x,.942,0,.341,'bf8959/3']],n+2);
    joint('hand'+s,'fist'+s,[x,.583,.04]);
    egg(bronze,[x+s*.229,.763,.191],[.166,.216,.139],n,h,.68);
    egg(bronze,[x,.583,.04],[.369,.399,.412],n+2,h+1);
    for(let i=-1;i<=1;i++) egg('ab704e/3',[x,.62+.171*i,.324],[.298,.122,.153],n,h-1);
  }
  band(1.53,0,.886,.103);
}

// Worn indigo hide. The gores narrow into gathers under the knotted cord.
function sack(){
  function hide(u,v,offset=0){
    const a=2*PI*u,b=PI*(v-.5),y=sin(b);
    const r=cos(b)*(.626-.11*y+.047*cos(3*a+5*v)+.029*cos(6*a-2*v)+.078*v*v*sin(10*a))+offset;
    return [sin(a)*r,1.137+.746*y-.08*cos(a)*r,-.368+.19*y+.136*y*y+cos(a)*r];
  }
  skin([22,15,10][L],[11,8,6][L],hide,(u,v)=>v<.23?'513044':v>.77?'765350':cos(u*PI*6+v*5)>.15?'726786':'594f75');
  for(const s of sides) {
    const patch=(u,v)=>hide(s*.25+(u-.5)*.136+.024*v,.285+.292*v+.058*u,.038);
    skin(4,4,patch,()=> 'b87159');
    const rope=[];
    for(let j=0;j<=9;j++) rope.push([...hide(s*(.19+.106*j/9),.115+.81*j/9,.014),.018]);
    tube('311d2b',rope,4);
    if(L<2)for(let i=0;i<4;i++){
      const u=(i+.5)/4;
      for(const v of [0,1])tube('e3ae74',[[...patch(u,v-.14),.014],[...patch(u+.07,v+.12),.016]],4);
    }
    if(L<2)for(let i=0;i<3;i++){
      const fold=[];
      for(let j=0;j<=5;j++)fold.push([...hide(s*(.139+.043*i-.025*j),.88-.048*j,.003),.033*sin(j*PI/5)]);
      tube('443146',fold,5);
    }
    const tie=[];
    for(let i=0;i<12;i++) tie.push([...hide(s*(.49-.42*i/11),.57+.18*cos(i*.54),.028),.036]);
    tube('bd8453',tie,6);
  }
}

// Two kiln-black friezes around a cast hydria.
function vessel(m){
  const black='2b1924',clay='cc8752',rim='bb8053/3';
  const levels=[[.46,.21,sea],[.57,.54,rust],[.68,.716,bronze],[.8,.826,rim],[.93,.896,black],[1,.923,rim],[1.24,.961,bronze],[1.49,.936,rim],[1.555,.92,black],[1.758,.831,black],[1.82,.786,rim],[1.927,.54,bronze],[1.946,.43,sea],[1.99,.366,bronze],[2.05,.34,rust]];
  function at(a,y,out=0){
    let i=1;
    while(i<levels.length-1 && y>levels[i][0])i++;
    const [y0,r0]=levels[i-1],[y1,r1]=levels[i];
    const r=r0+(y-y0)*(r1-r0)/(y1-y0)+out;
    return [.98*r*sin(a),y,r*cos(a)];
  }
  skin(m,levels.length-1,(u,v)=>{
    const j=v*(levels.length-1), i=Math.max(0,Math.min(levels.length-2,Math.floor(j)));
    return at(2*PI*u,levels[i][0]+(levels[i+1][0]-levels[i][0])*(j-i));
  },(u,v)=>levels[Math.round(v*(levels.length-1))][2]);

  function paint(y,h,c){
    skin(m,1,(u,v)=>at(2*PI*u,y+v*h,.012),()=>c);
  }
  paint(.807,.099,black);
  paint(1.54,.212,black);
  if(L<2) for(let j=0;j<16;j++){
    const a=PI*j/8;
    const motif=[[0,1.579],[0,1.706],[.256,1.706],[.256,1.643],[.121,1.643]];
    tube(clay,motif.map(([b,y])=>[...at(a+b,y,.025),.023]),4);
  }
  for(const side of sides){
    // Black ship, high prow and square sail.
    const mark=(x,y)=>at(side*PI/2+x,y,.029);
    const line=(points,r)=>tube(black,points.map(([x,y])=>[...mark(x,y),r]),4);
    line([[-.62,1.27],[-.44,1.147],[-.2,1.101],[.2,1.101],[.42,1.14],[.58,1.245]],.047);
    line([[0,1.134],[0,1.476]],.02);
    skin(6,2,(u,v)=>mark((u-.5)*(.6-.118*v)+.044*sin(PI*v),1.205+.22*v+.032*cos(PI*u)),()=>black);
    if(!L)for(let j=-2;j<=2;j++)line([[j*.119,1.162],[j*.119+.099,1.021]],.014);
  }
}

write('lamb',1,dancer);
write('kid',1,keeper);
write('brass',1,talos);
