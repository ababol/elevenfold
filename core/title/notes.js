import {lips} from './song.js';
// A small sheet of ink masks. The grey rim and the white centres take
// different colours in the shader. Leave a gutter for the halo on each tile.
function ink(T){
  const sheet=document.createElement('canvas');
  sheet.width=640;sheet.height=128;
  const g=sheet.getContext('2d');
  for(let i=0;i<5;i++){
    const p=new Path2D(), dots=new Path2D();
    function head(x,y,w=16,h=11){
      dots.moveTo(x+w*.92,y-w*.39);
      dots.ellipse(x,y,w,h,-.4,0,Math.PI*2);
    }
    if(i===3){
      // A single curling line around the G, with a tapered return.
      p.moveTo(53,78);
      p.bezierCurveTo(36,59,80,48,81,73);
      p.bezierCurveTo(82,96,39,100,39,72);
      p.bezierCurveTo(39,53,78,43,66,21);
      p.bezierCurveTo(42,36,81,99,63,106);
      p.bezierCurveTo(56,110,49,105,51,101);
      head(52,101,4,4);
    }else if(i===2){
      head(36,98,14,10);head(80,87,14,10);
      p.moveTo(46,97);p.lineTo(48,36);p.lineTo(92,23);p.lineTo(90,86);
      p.moveTo(48,43);p.lineTo(92,30);
    }else{
      const x=i===0?48:57;
      head(x,94,i===4?21:17,i===4?15:12);
      p.moveTo(x+14,93);p.lineTo(x+16,23);
      if(!i){
        p.bezierCurveTo(69,40,103,44,84,71);
        p.bezierCurveTo(89,52,71,51,64,43);
      }
    }
    g.save();g.translate(128*i,0);
    g.lineJoin=g.lineCap='round';
    g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=13;
    for(const [w,col] of [[15,'#0d0d0d'],[13,'#505050'],[7,'white']]){
      g.lineWidth=i===3?w*.68:w;
      g.strokeStyle=g.fillStyle=col;
      g.stroke(p);
      g.stroke(dots);g.fill(dots);
      g.shadowBlur=0;
    }
    g.restore();
  }
  return new T.CanvasTexture(sheet);
}

// Level order. Phrases repeat every four bars, in beats from the downbeat.
const colours=[0xffbb39,0xff931c,0x68daca,0xb7e489,0xfc7974,0x77c5f6,0xf298ba,
  0xffcd52,0xc794ef,0x91e3ff,0xe68c69,0xe6b966,0xffb5e5,0xff5842,0x84cdff];
// Selected attacks in play(J,b,H). Heights follow finger positions,
// valve combinations and drum size where the motion has no named pitch.
export const phrases=[null,
  [[0,.75],[2,.85],[4,.2],[6,.75],[8,.85],[10,.75],[12,.6],[14,.6]],
  [[4,.68],[12,.68]],                        // opening the bellows
  [[2,.96],[10,.96],[14,.63]],               // open flute pads
  [[5,.42],[13,.42]],                        // middle shell
  [[1,.61],[9,.61]],                         // right tone field
  [[3,.78],[6,.52],[11,.78]],                // thumb and index
  [[0,.72],[4,.36],[10,.89]],               // three trumpet calls
  [[7,.32],[15,.21]],                        // second bass string
  [[6,.87],[12,.97]],                        // both hands on keys
  [[0,.38],[8,.38]],                         // outward bow
  [[0,.32],[8,.68]],                         // horn after the breath
  [[2.5,.87],[10.5,.58]]                     // ah and oo
];
const lengths=[0,3.8,4,3.5,3.35,3.35,3,4,3,3,4,4,4]; // beats
// Metres from each joint to the sounding surface in the bound mesh.
// The skin moves with the joint, including the two bells and the bow contact.
const sources=[null,
  ['pick4',.129,-.053,-.025],['fold6',0,.12,.08],['flute',-.603,-.109,.027],
  ['tapR1',.055,-.034,.071],['handR',.065,-.079,.117],['pick4',0,0,0],
  ['horn',.54,.022,.53],['stepCourse',0,0,0],['base',.28,1.02,.11],
  ['cello',.201,.765,-.022],['horn',-.407,-.304,.185],['jaw',-.013,.102,.164]
];
// Face centres relative to the neck. The bassist leans out past the scroll.
const face=[[0,.15,.035],[.038,.201,.074],[-.036,.237,.011],[-.032,.209,.053],
  [.014,.215,.067],[-.016,.227,.023],[.004,.2,.085],[.026,.213,.035],
  [.125,.128,.028],[.008,.206,.069],[-.027,.272,-.014],[-.001,.218,.014],[-.021,.196,.048]];

export function notation(c,banjo){
  const {T,group,camera}=c, atlas=ink(T);
  const geometry=new T.PlaneGeometry(), capacity=7+12*3;
  const tone=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
  geometry.setAttribute('tone',tone);
  const material=new T.ShaderMaterial({
    uniforms:{sheet:{value:atlas}},transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`attribute vec4 tone;
      varying vec2 v; varying vec4 colour;
      void main(){
        v=vec2((uv.x+floor(tone.w))/5.,uv.y);
        colour=vec4(tone.rgb,fract(tone.w));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform sampler2D sheet;
      varying vec2 v; varying vec4 colour;
      void main(){
        vec4 mask=texture2D(sheet,v);
        vec3 edge=colour.rgb*(.46+1.6*mask.r);
        vec3 centre=mix(colour.rgb,vec3(1.),.17+.59*smoothstep(.31,.47,colour.g));
        gl_FragColor=vec4(mix(edge,centre,smoothstep(.33,1.,mask.r)),mask.a*colour.a);
      }`
  });
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=5;
  group.add(mesh);
  const V=()=>new T.Vector3(), origin=V(), at=new T.Object3D();
  const mouth=[0,0], palette=colours.map(v=>new T.Color(v));
  const flights=Array.from({length:capacity},()=>({start:V(),age:9}));
  const players=Array(13).fill(null), heads=Array.from({length:13},V);
  const left=group.getObjectByName('left'), right=group.getObjectByName('right');
  let band=0, now=0, last=0, delta=0, active=false, aspect=0;
  const smooth=T.MathUtils.smoothstep;
  function launch(who,beat,high,age,point){
    const first=who>0 && who<=12?7+(who-1)*3:0, limit=first?3:7;
    let f=flights[first];
    for(let i=first;i<first+limit;i++){
      const a=flights[i];
      if(a.age<4 && a.who===who && a.beat===beat)return;
      if(a.age>f.age)f=a;
    }
    f.route=false;f.who=who;f.beat=beat;f.high=high;f.age=age;
    f.start.copy(point);
    const seed=beat*7.31+who*4.4;
    f.phase=seed;
    f.word=!who && lips(beat,mouth)[0]>.05;
    f.life=who===14?1.38:who===13?1.7:first?lengths[who]/1.5:3.58;
    f.glyph=who===13?4:who===14?0:!who && beat%16===7?3:
      beat%4===0?2:Math.sin(seed)<-.23?1:0;
  }
  function begin(t){
    delta=t-last;
    if(delta< -64)delta+=128;
    if(delta<0 || delta>.32 || aspect!==camera.aspect){
      for(const f of flights)f.age=9;
      delta=0;aspect=camera.aspect;
    }
    now=t;last=t;
    if(delta>0 || (!active && window.menuBeat?.()===0))active=true;
    for(const f of flights)if(f.age<4)f.age+=delta;
    players.fill(null);band=0;
  }
  function stroke(beat,high,age,pane,hand){
    if(c.still || age< -1e-6 || age>delta+.000001)return;
    if(pane)launch(14,beat,high,age,pane);
    else if(hand){
      (hand===1?left:right).localToWorld(origin.set(0,.233,0));
      launch(13,beat,high,age,origin);
    }else{
      banjo.joints.strum.localToWorld(origin.set(0,0,.016));
      launch(0,beat,high,age,origin);
    }
  }
  function player(n,a){
    players[n]=a;band++;
    if(!active || c.still)return;
    const J=a.J, b=now*1.5+1e-8;
    const phrase=c.mates[n].notes || phrases[n];
    for(let i=0;i<phrase.length;i++){
      const row=phrase[i], age=(b%16-row[0])/1.5;
      if(age< -1e-6 || age>delta+.000001)continue;
      const src=sources[n];
      if(n===6 && row[0]===6)J.pick0.getWorldPosition(origin);
      else J[src[0]].localToWorld(origin.set(src[1],src[2],src[3]));
      launch(n,Math.floor(b/16)*16+row[0],row[1],age,origin);
    }
  }
  // Choose a passage just once, while the stroke is still on the string.
  // Search both ways. Prefer a short bend over a long horizontal journey.
  function passage(f,x,y,margin){
    let best=-Infinity;
    for(let i=0;i<35;i++){
      const bend=(i%2?-1:1)*((i+1)>>1)*margin*.42;
      const lane=x+bend;
      let gap=Math.min(margin,aspect*.5-Math.abs(lane));
      for(let j=0;j<=12;j++){
        if(j && !players[j])continue;
        const h=heads[j];
        if(h.y-h.z>y)continue;
        const t=Math.min(1,Math.max(0,(y-h.y+.55*h.z)/(margin*1.9)));
        gap=Math.min(gap,Math.abs(x+t*bend-h.x)-h.z);
      }
      const score=gap-.09*Math.abs(bend);
      if(score>best){best=score;f.bend=bend;}
      if(gap===margin)break;
    }
    f.route=true;
  }
  // Distances on the picture are fractions of its height. Keep the actual
  // planes at the depth of the instruments so the river can mirror them.
  function draw(){
    const tall=aspect<=1.2, lens=2*Math.tan(camera.fov*Math.PI/360);
    const scale=tall?Math.min(.86,.49+.38*(aspect-.46)):1;
    const eye=camera.position, horizon=tall?.705:.628;
    mesh.count=0;
    if(Math.abs(camera.rotation.y)>.001)return;
    for(let i=0;i<13;i++){
      const a=i?players[i]:c.sella;
      if(!a)continue;
      const p=heads[i], k=a.root.scale.x;
      a.J.head.localToWorld(p.fromArray(face[i]));
      const d=(eye.z-p.z)*lens;
      p.set((p.x-eye.x)/d,horizon-(p.y-eye.y)/d,.218*k/d);
    }
    if(c.still){
      banjo.joints.strum.getWorldPosition(origin);
      launch(0,32,.6,1.08,origin);
      launch(0,33,.88,2.1,origin);
    }
    const moonX=aspect*(tall?.222:.247)-(tall?.041:.103), moonY=tall?.317:.138;
    for(const f of flights){
      f.slot=-1;
      if(f.age>=f.life || f.age>=4)continue;
      const {who,age,start,high,phase}=f, u=age/f.life;
      const guest=who>0 && who<=12, castle=who===14, drum=who===13;
      const depth=lens*(eye.z-start.z);
      let x=(start.x-eye.x)/depth, y=horizon-(start.y-eye.y)/depth;
      const side=castle?1:drum?(tall?1:-1):guest?(x<0?-1:1):1;
      const swing=Math.sin(phase+u*5.7), spread=Math.sin(phase*1.63);
      const pop=smooth(age,0,.105)*(1-smooth(age,.105,.36));
      const crowd=(band>2 || guest && who!==1) && !castle && !c.still;
      const height=castle?(tall?.014:.023):(drum?.032:guest?(crowd?.027:.034):.040)*scale;
      let size=height*(f.word?1.06:1)*(.34+.66*smooth(age,0,.106)+.23*pop)*(1-.18*u*u);
      const rise=u*(1.46-.46*u);
      if(castle){
        // Clear the rim of the moon before climbing past the roof.
        x+=Math.min(.137,aspect*.485-x)*(1-(1-u)*(1-u))+.006*swing*u;
        y-=(.033+.042*high)*u*u;
      }else if(crowd){
        // Start the voice at the lips, letting the ink emerge at the
        // silhouette instead of drawing the first flag over her mouth.
        if(who===12){
          if(!f.route)f.lip=Math.min(0,heads[12].x-heads[12].z-.006*scale-x);
          x+=f.lip;
        }
        if(!f.route)passage(f,x,y,.018*scale);
        const lift=smooth(age,0,.65), bloom=smooth(age,.31,.76);
        const lane=x+f.bend;
        const left=!tall && (who===1 || who===7 || who===10);
        const mid=tall && aspect>.8;
        const top=mid?.439-.068*high:tall?.548-.081*high:left?.488-.019*high:.424-.15*high;
        const roof=mid?.47:tall?.56:left?.489:.445;
        const float=u*(1.7-.7*u);
        const drift=(guest?.067+.03*spread:.204)*scale;
        const edge=aspect*.5-height*(.21+.79*smooth(age,0,.33));
        const dir=guest?(lane+drift>edge?-1:lane-drift< -edge?1:side):1;
        x+=f.bend*smooth(age,0,.19);
        if(left)x+=bloom*.014*swing;
        else{
          x+=bloom*(dir*drift*float+.033*scale*swing);
          // Cross the menu corner on an arc, then drift into clear sky.
          if(!tall && (!guest || who===8)){
            const corner=-.1*aspect+.032;
            x+=bloom*(corner+(guest?.112:.242)*u+.028*swing-x);
          }
        }
        x=Math.min(edge,Math.max(-edge,x));
        y+=(Math.min(y,roof)-y)*lift+(top-roof)*float;
        size*=.54+.46*bloom;
        // A turned head can close a gap while the note is passing.
        // Steer around its outline, retaining the original launch point.
        if(age>.001){
          for(let j=0;j<=12;j++){
            if(j && !players[j])continue;
            const h=heads[j], r=h.z+size*.66, dx=x-h.x, dy=y-h.y;
            if(dx*dx+dy*dy>=r*r)continue;
            const sign=lane<h.x?-1:1;
            if(dy<-.55*r)y=h.y-Math.sqrt(Math.max(0,r*r-dx*dx));
            else x=h.x+sign*Math.sqrt(Math.max(0,r*r-dy*dy));
          }
          x=Math.min(edge,Math.max(-edge,x));
        }
      }else{
        // Neighbours share a breeze so a high note can pass a low
        // one without both drifting into the same patch of sky.
        const breeze=Math.sin(now*1.67+2.6*u);
        const drift=who?(.073+.044*spread)*u+.021*swing:
          tall?.214*u+.027*breeze:.306*u+.036*breeze;
        x+=scale*(side*.092*(1-Math.exp(-age*9))+
          (who?side:1)*drift*smooth(age,.02,.69));
        y-=scale*((drum?.137:guest?.126+.12*high:(tall?.207:.176)+.158*high)*rise+.016*smooth(age,.09,.43));
      }
      // The note opens out under the chin before it turns upwards.
      // Make room for a nod without clipping the stem or hiding the attack.
      const owner=heads[guest?who:0];
      if(!crowd && !castle && age<.56){
        const d=owner.z+size*.66, dx=x-owner.x;
        y=Math.max(y,owner.y+d-dx*dx/(2*d));
      }
      if(crowd && !tall)y=Math.max(y,.45+size*.66-1.6*Math.max(0,x+.1*aspect-size*.66));
      let gap=Math.min(aspect*.5-Math.abs(x),Math.hypot(x-moonX,y-moonY)-.086);
      for(let j=0;j<13;j++){
        if(j && !players[j])continue;
        const p=heads[j];
        gap=Math.min(gap,Math.hypot(x-p.x,y-p.y)-p.z);
      }
      if(tall){
        gap=Math.min(gap,Math.max(x+.07*aspect,y-.35),Math.max(x-.23*aspect,y-.22));
      }else gap=Math.min(gap,Math.max(x+.1*aspect,y-.45));
      size=Math.min(size,Math.max(0,gap)*1.59);
      const alpha=(guest?.79:castle?.86:.98)*(1-smooth(u,.57,1))*smooth(gap,.0001,.008);
      if(alpha<.005)continue;
      const k=mesh.count++, tint=palette[who];
      at.position.set(eye.x+x*depth,eye.y+(horizon-y)*depth,start.z);
      at.rotation.set(0,0,.25*Math.sin(phase+u*6.6)-.09*side);
      at.scale.setScalar(size*depth*1.34);
      at.updateMatrix();mesh.setMatrixAt(k,at.matrix);
      tone.setXYZW(k,tint.r,tint.g,tint.b,f.glyph+alpha);
      f.slot=k;
    }
    if(mesh.count)mesh.instanceMatrix.needsUpdate=tone.needsUpdate=true;
  }
  return {begin,player,stroke,draw,flights,players,mesh,end(){
    mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();atlas.dispose();
    players.fill(null);
  }};
}
