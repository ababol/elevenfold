// Phase 3, the great silk: shadow, tears and hanging strips. By Astra 6.3 high (batch G1); draw() was changed for the game: the griffin can stand anywhere and look both ways, and the light can go out (U.lit).
/*
  Phase 3. Use a dedicated metre-scale clone of the griffin root.
    const pose = shadowPose(THREE,joints)
    const play = silk(THREE,griffinRoot)
  Apply play.material to both primitives on every bay, with casting off.
  Set a bright surface behind the cloth. The openings really discard pixels.
  After each motion.update, call pose({through, bite}) then
    const beakTip = play.draw(renderer,{lamp:[0,5],distance:2,holes})
  Distance runs from 0 to 5 m towards the lamp. The projection covers
  24 × 14 m around the lamp and scales about the road and lamp X.

  Use up to 12 cuts in world XY metres. An arrow takes {x,y,radius:.36}
  for a metre of split. Optional kind 0 and 1 choose the side of the
  small cross tear (alternating by default), angle tilts the split in
  radians counterclockwise. For the claw use kind 2 and half the desired
  opening width as radius, e.g. {x:-4.76,y:8.16,radius:2.26,kind:2}.
  For small arrow flaps set depth to the impact Z on the folded mesh
  or use holes = anchorCuts(THREE,bayRoots,cuts,-3) on cut changes.
  The large strips stand clear of the folds and use the nominal bay Z.
  On a cut change add tornSilk(THREE,holes,-3) to the scene for the thin
  flaps, hanging strips and loose fibres. Dispose the old mesh geometry
  on replacement, never its material: all of them share one. Call play.dispose() and pose.dispose()
  when leaving this phase. rentGLSL exposes the cuts for unlit tests.
*/
// Resolve the silk at each hit once, outside the render loop. The
// optional world Z also lets the caller start a shaft on the picked fold.
export function anchorCuts(T,bays,cuts,z){
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1),0,2)
  bays.forEach(g=>g.updateWorldMatrix(true,true))
  return cuts.slice(0,12).map(h=>{
    if(h.depth!=null||h.kind===2)return h
    ray.ray.origin.set(h.x,h.y,z+1)
    return {...h,depth:ray.intersectObjects(bays,true)[0]?.point.z??z}
  })
}
function tilt(h,i){
  return h.angle??((h.kind??i%2)===2?0:(i%2?.232:-.158)+.055*Math.sin(i*3.8))
}
export const rentGLSL=`
  // Sample the broken yarn ends along rows of weave. Two different
  // pitches keep the opposite sides of a tear from matching.
  float yarn(float a){
    float u=floor(a);
    float v=fract(u*.1031);
    v*=v+33.33;
    return fract(v*(v+v))-.5;
  }
  float rentDistance(vec2 v,float r,float k){
    vec2 p=v/r;
    float x=p.x,y=p.y;
    if(k<1.5){
      if(k>.5)x=-x;
      float f=yarn(y*12.+k*3.)*.118+yarn(y*28.5)*.078;
      float g=yarn(y*9.-17.)*.12+yarn(y*24.)*.079;
      float t=(y+1.36)/2.79;
      float a=.05-.08*t+.079*sin(7.*t+2.*k)+.043*sin(15.*t-k);
      float b=.039+.152*max(0.,1.-abs(y-.16)*.852);
      float vertical=max(max(-x+a-b+f,x-a-b*.65+g),abs(y-.035)-1.395);
      // The short cut crosses the warp once and peels one corner down.
      float j=.33-.416*k;
      float top=j+(-.081-.399*k)*x+.133*yarn(x*9.+4.)+.047*yarn(33.*x);
      float bottom=j-.879+(.821-.386*k)*x+.112*yarn(x*12.);
      float side=max(max(-x-.075,x-.78-.11*k),max(y-top,bottom-y));
      return r*min(vertical,side);
    }
    // Broad broken opening, stretched along the arm. Irregular runs in
    // both grain directions, with a longer split off the upper left.
    float a=x+.17*y;
    float b=y-.29*x;
    float looseX=.034*yarn(b*31.)+.017*yarn(b*87.)+.021*sin(27.*b)+.049*sin(9.*b);
    float looseY=.042*yarn(a*27.)+.017*yarn(a*77.)+.021*sin(19.*a)+.056*sin(9.*a+1.);
    float left=max(-a-.955,-a+.49*b-.946);
    float right=max(a-.982,a-.37*b-.962);
    float top=max(b-.795+.06*a,b+.73*a-.982);
    float base=max(-b-.863+.275*a,-b-.58*a-1.14);
    float d=max(max(left,right)+looseX,max(top,base)+looseY);
    d=max(d,max(a+b*.89-1.152,-a-b*.77-1.242));
    float fork=max(abs(a+.416-.057*b)-.357+.305*b+looseX,b-1.035);
    // Long broken ends in a vertical bundle of warp threads.
    float split=max(abs(x-.21+.12*y)+looseX*.244-.27+.243*y,y-1.117+.027*yarn(x*58.));
    d=min(d,max(.66-y,split));
    float tail=max(abs(x+.082-.16*y)+looseX*.5-.201-.181*y,-1.055-y);
    d=min(d,max(.65+y,tail));
    d=min(d,max(.5-b,fork));
    return r*d;
  }
  float crease(vec2 p,vec2 start,vec2 axis,float width){
    vec2 u=p-start;
    float t=dot(axis,u)/dot(axis,axis);
    float across=(u.x*axis.y-u.y*axis.x)*inversesqrt(dot(axis,axis));
    float q=(across+.04*t*t)/(width*(.23+max(t,0.)));
    return exp(-q*q)*q*2.15*smoothstep(-.06,.08,t)*(1.-smoothstep(.06,1.,t));
  }
`
export function silk(T,root,mark){
  const scene=new T.Scene(),rig=new T.Group()
  scene.add(rig);rig.add(root)
  const tip=mark||root.getObjectByName('beakTip')
  const mask=color=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide})
  const body=mask(0),bill=mask(0) // the beak is as dark as the rest (Arnaud, 2026-12-24), until it can be hurt: then draw({glow}) makes it red here, and it shines through the silk (Arnaud, 2026-12-28)
  scene.background=new T.Color(0xffffff)
  const eye=mask(0x0000ff)
  root.traverse(o=>{
    if(!o.isMesh)return
    const isBill=o.userData.mask==='bill'||o.material.name==='glow | beak'
    o.material=o.userData.mask==='eye'?eye:isBill?bill:body
  })
  const cam=new T.OrthographicCamera(-12,12,7,-7,.1,80)
  const rt=new T.WebGLRenderTarget(1536,896,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}); rt.again=true /* drawn anew in every picture: GPU.road in core/view/view.js */
  const U={img:{value:rt.texture},lamp:{value:new T.Vector2()},soft:{value:0},
    axes:{value:Array.from({length:12},()=>new T.Vector2())},
    cuts:{value:Array.from({length:12},()=>new T.Vector4())},count:{value:0},lit:{value:1}}
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:U,
    vertexShader:`
    varying vec3 dye,p;
    void main(){
      dye=color.rgb;
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader:`
    varying vec3 dye,p;
    uniform sampler2D img;
    uniform vec2 lamp;
    uniform float soft;
    uniform vec4 cuts[12];
    uniform vec2 axes[12];
    uniform int count;
    uniform float lit;
    ${rentGLSL}
    void main(){
      vec2 q=p.xy-lamp;
      float fray=0.,pull=0.,spill=0.;
      for(int i=0;i<12;i++){
        if(i>=count)break;
        vec2 v=p.xy-cuts[i].xy;
        float r=cuts[i].z;
        float k=cuts[i].w;
        if(r<=0.||max(abs(v.x),abs(v.y))>r*(k>1.5?2.8:2.2))continue;
        vec2 dir=axes[i];
        v=mat2(dir.x,-dir.y,dir.y,dir.x)*v;
        float d=rentDistance(v,r,k);
        if(d<0.)discard;
        fray=max(fray,(1.-smoothstep(0.,.019,d))*(.36+.65*yarn(p.y*123.)));
        if(k>1.5){
          vec2 uv=v/r;
          float w=crease(uv,vec2(-.555,.88),vec2(-.36,1.42),.19)
                 -crease(uv,vec2(-.85,.49),vec2(-1.32,.81),.17)
                 +crease(uv,vec2(.078,1.11),vec2(.43,1.49),.17)
                 -crease(uv,vec2(.854,.412),vec2(1.09,.86),.128)
                 +crease(uv,vec2(-.76,-.8),vec2(-1.,-.92),.204)
                 -crease(uv,vec2(-.263,-1.048),vec2(-.29,-1.23),.14);
          pull+=w*(1.-smoothstep(2.42,2.77,length(uv)));
          spill=max(spill,exp(-d*3.)*(1.-smoothstep(1.3,1.7,length(uv))));
        }else{
          vec2 uv=vec2(k>.5?-v.x:v.x,v.y)/r;
          float w=crease(uv,vec2(.65,.23-.54*k),vec2(1.13,.77-k),.36)
                 -crease(uv,vec2(.08,1.06),vec2(-.37,.97),.27)
                 +crease(uv,vec2(.11,-1.03),vec2(-.57,-1.),.29);
          pull+=.69*w*(1.-smoothstep(1.55,2.12,length(uv)));
          spill=max(spill,.26*exp(-d*8.)*(1.-smoothstep(1.46,2.09,length(uv))));
        }
      }
      vec2 st=(q-vec2(0.,.66))/vec2(24.,14.)+.5;
      vec3 sampleMask=textureLod(img,st,soft).rgb;
      vec2 m=sampleMask.rg;
      vec2 b=textureLod(img,st,soft+2.).rg;
      vec2 h=textureLod(img,st,5.9).rg;
      // Clamp-to-edge sampling must not drag a departing feather
      // all the way across the next bay.
      float outside=step(.5,max(abs(st.x-.5),abs(st.y-.5)));
      m=mix(m,vec2(1.),outside);
      b=mix(b,vec2(1.),outside);
      h=mix(h,vec2(1.),outside);
      float hook=max(0.,m.x-m.y);
      float halo=max(0.,h.x-h.y);
      float edge=.94*m.y+.06*b.y;
      float r=length(q);
      float bright=exp(-.033*r*r);
      vec3 flame=vec3(1.38,.35,.045)*bright*bright;
      flame+=vec3(.94,.081,.017)*bright+vec3(.21,.006,.02)*exp(-.015*r*r);
      float thread=sin(p.x*126.)*.014+sin(103.*p.y+sin(p.x*7.)+3.*p.z)*.018;
      float folds=.31+.99*dye.r+thread;
      vec3 col=vec3(.012,.004,.023)+flame*folds*edge;
      col+=vec3((.026+.024*dye.r),.004,.012)*bright+vec3(.058,.008,.002)*abs(m.y-b.y);
      col+=vec3(3.7,.98,.014)*hook+vec3(.49,.088,.02)*halo;
      col+=vec3(.87,.41,.13)*max(0.,sampleMask.b-sampleMask.g);
      col*=max(.15,1.+.596*pull);
      col+=vec3(.39,.052,.006)*spill;
      col+=vec3(1.8,.59,.09)*fray;
      gl_FragColor=vec4(col*lit+vec3(.03,.008,.02)*dye.r*(1.-lit),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  const hit=new T.Vector3()
  // at: where the middle of the griffin stands (world x), flip: -1 when it looks to the right, soft: how blurred, lamp: the middle of the light
  function draw(renderer,{lamp=[0,5],scale=1.7,at=0,flip=1,soft=.5,holes=[],glow=0}={}){
    bill.color.setRGB(glow,0,0)
    rig.scale.set(flip*scale,scale,scale)
    rig.position.set(at,0,0)
    cam.position.set(lamp[0],lamp[1]+.66,35)
    U.lamp.value.fromArray(lamp)
    U.soft.value=soft
    U.count.value=Math.min(12,holes.length)
    for(let i=0;i<U.count.value;i++){
      const {x,y,radius}=holes[i]
      const a=tilt(holes[i],i)
      U.axes.value[i].set(Math.cos(a),Math.sin(a))
      U.cuts.value[i].set(x,y,radius,holes[i].kind??(i%2))
    }
    const before=renderer.getRenderTarget(),clear=renderer.autoClear
    try{renderer.autoClear=true;renderer.setRenderTarget(rt);renderer.render(scene,cam)}
    finally{renderer.setRenderTarget(before);renderer.autoClear=clear}
    return tip.getWorldPosition(hit)
  }
  return {material,U,draw,dispose(){rt.dispose();body.dispose();bill.dispose();eye.dispose();material.dispose()}}
}

// A single double-sided sheet per loose corner. No bevel, reverse shell
// or extruded border. Positions are in units of the cut radius.
// One material for all of them: a tear opens in ten steps, and with a new
// material at each the phone made the same drawing program ten times.
let thread
export function tornSilk(T,holes,z){
  const pos=[],rgba=[],idx=[]
  for(let i=0;i<Math.min(12,holes.length);i++){
    const {x,y,radius:r,kind=i%2}=holes[i]
    if(r<=0)continue
    const a=tilt(holes[i],i),C=Math.cos(a),S=Math.sin(a)
    const depth=kind===2?z+.206:(holes[i].depth??(z+.206))
    const point=(u,v,d)=>[x+r*(C*u-S*v),y+r*(S*u+C*v),depth+.03+r*d]
    function strip(n,w,sample){
      const base=pos.length/3
      for(let j=0;j<=n;j++)for(let k=0;k<=w;k++){
        const [p,c]=sample(j/n,k/w)
        pos.push(...p);rgba.push(c[0],c[1],c[2],c[3]??1)
        if(k*j){
          const a=base+j*(w+1)+k
          idx.push(a-w-2,a-w-1,a,a,a-1,a-w-2)
        }
      }
    }
    function fibre(p,length,bias,wave){
      strip(9,1,(t,u)=>[[p[0]+r*(bias*t+.013*Math.sin(t*5+wave)*t)+u*.012,
          p[1]-r*t*length,p[2]+.025+.026*Math.sin(3*t)],[1.84,.49,.114]])
    }
    if(kind!==2){
      const side=kind?-1:1
      function flap(t,u){
        const edge=.114+(.683+.167*kind)*u
        const base=.33-.416*kind-.893+(.821-.386*kind)*edge
        const flex=Math.sin(Math.PI*t)
        const left=.041*Math.sin(28*t+.51)*t
        const U=edge*(1-t)+(.51-.265*kind)*t+.098*flex+left*(1-u)
        const V=base*(1-t)-t*(1.715+.284*kind)+.079*Math.sin(19*u)*(1-t)
        const D=.056+t*.603+.15*flex+.076*Math.sin(u*5+t)*flex
        const light=.038+.316*Math.pow(.5+.5*Math.sin(5.3*u-1.6*t),2)
        const rim=(u===0?.96:u===1?.36:0)*(.72+.28*Math.sin(t*49))
        return [point(side*U,V,D),[light+rim,.018*light+.38*rim,.024+.06*light+.083*rim]]
      }
      strip(18,9,flap)
      fibre(flap(.63,0)[0],.478,-side*.165,0)
      fibre(flap(.86,1)[0],.31,side*.088,1)
      fibre(point(-side*.141,.56,.032),.36,-side*.046,4)
      continue
    }
    // Each run starts on surviving cloth. The weft unravels faster
    // than the warp, leaving a broken hem and a few trailing fibres.
    function streamer(ax,ay,bx,by,length,lean,wind,shear,phase,exposed){
      function ribbon(t,u){
        const billow=Math.sin(2.31*t)
        const drift=lean*t+wind*billow+.042*Math.sin(5.3*t)*t
        const tear=Math.floor(u*17)
        const rag=(.029*Math.sin(tear*1.737)+.012*Math.sin(u*115)+.042*Math.sin(u*8.44+phase)-.12*Math.pow(Math.sin(u*3.47+phase),6))*
                  Math.pow(t,6)+.012*Math.sin(42*u+phase)*(1-t)
        const pleat=6.75*u+phase-.65*t+.63*Math.sin(7.39*t+phase)
        const crease=Math.sin(pleat)
        const selvage=Math.sin(39*t+phase+8*u)*.002+.003*Math.sin(117*t+7*u)
        const narrowing=1-t*(.051+.226*t*t)+.18*Math.sin(t*7.9+phase)
        const X=ax+(bx-ax)*(.5+(u-.5)*narrowing)+drift+selvage
        const Y=ay+(by-ay)*u-t*(length+shear*(u-.5))+rag+.019*crease
        const D=.36*t+.196*billow+(.026+.038*t)*crease
        const flicker=.62+.38*Math.cos(42*t+u*3)
        const edge=(u===0||u===1?1:t===1?.37:0)*flicker*(1-.51*t)
        const through=exposed*(1-.71*t)
        const fold=Math.pow(.5+.5*Math.sin(pleat+.83),1.72)
        const L=(.047+.096*fold+.038*u)*(.65+through)
        const glow=through*(.29+fold*fold)*.73
        const alpha=ay<0?1:Math.min(1,t*6.4)
        return [point(X,Y,D),[L+.51*edge+.13*glow,
           .001+L*.041+.144*edge+.044*glow,.011+.076*L+.034*edge+.014*glow,alpha]]
      }
      strip(28,18,ribbon)
      fibre(ribbon(1,.17)[0],.081,-.026,phase)
      fibre(ribbon(1,.24)[0],.136,-.04,phase)
      fibre(ribbon(.92,1)[0],.118,.007,phase)
    }
    streamer(-.568,.903,-.314,.924,.758,.067,-.061,.144,5.24,2.09)
    streamer(.637,.698,.884,.69,1.041,.033,.162,-.094,4.19,.89)
    streamer(-.472,-.84,-.082,-.967,.668,-.046,-.024,-.353,3.98,.92)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  geo.setIndex(idx)
  const cloth=new T.Mesh(geo,thread||=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,alphaTest:.02,forceSinglePass:true}))
  cloth.renderOrder=-1
  return cloth
}
