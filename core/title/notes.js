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
const phrases={
  1:[[0,.75],[2,.85],[4,.2],[6,.75],[8,.85],[10,.75],[12,.6],[14,.6]]
};
for(let n=2;n<=12;n++){
  const beat=(n%4)*.5;
  phrases[n]=[[beat,.4],[4+beat,.65],[8+beat,.5],[12+beat,.8]];
}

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
  let now=0, last=0, delta=0, active=false, aspect=0;
  const smooth=T.MathUtils.smoothstep;
  function launch(who,beat,high,age,point){
    const first=who>0 && who<=12?7+(who-1)*3:0, limit=first?3:7;
    let f=flights[first];
    for(let i=first;i<first+limit;i++){
      const a=flights[i];
      if(a.age<4 && a.who===who && a.beat===beat)return;
      if(a.age>f.age)f=a;
    }
    f.who=who;f.beat=beat;f.high=high;f.age=age;
    f.start.copy(point);
    const seed=beat*7.31+who*4.4;
    f.phase=seed;
    f.word=!who && lips(beat,mouth)[0]>.05;
    f.life=who===14?1.38:who===13?1.7:first?2.75:3.58;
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
    players.fill(null);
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
    players[n]=a;
    if(!active || c.still)return;
    const J=a.J, b=now*1.5;
    const phrase=c.mates[n].notes || phrases[n];
    for(let i=0;i<phrase.length;i++){
      const row=phrase[i], age=(b%16-row[0])/1.5;
      if(age< -1e-6 || age>delta+.000001)continue;
      const source=J.note || (n===1?J.pick4:J.tool) || J.handR;
      if(!source)continue;
      source.getWorldPosition(origin);
      launch(n,Math.floor(b/16)*16+row[0],row[1],age,origin);
    }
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
      a.J.head.localToWorld(p.set(0,.15,.035));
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
      const height=castle?(tall?.014:.023):(drum?.032:guest?.034:.040)*scale;
      let size=height*(f.word?1.06:1)*(.34+.66*smooth(age,0,.106)+.23*pop)*(1-.18*u*u);
      const rise=u*(1.46-.46*u);
      if(castle){
        // Clear the rim of the moon before climbing past the roof.
        x+=Math.min(.137,aspect*.485-x)*(1-(1-u)*(1-u))+.006*swing*u;
        y-=(.033+.042*high)*u*u;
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
      if(!castle && age<.56){
        const d=owner.z+size*.66, dx=x-owner.x;
        y=Math.max(y,owner.y+d-dx*dx/(2*d));
      }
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
      const alpha=(guest?.75:castle?.86:.98)*(1-smooth(u,.57,1))*smooth(gap,.0001,.008);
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
