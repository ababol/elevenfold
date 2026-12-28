import * as AREAS from '../areas.js';
export const light = '#fff2be';
export const clips = {off:{time:4,loop:true},wake:{time:1.2},idle:{time:5,loop:true},
  open:{time:.8},hold:{time:4,loop:true},travel:{time:.6}};
const ease = (a,b,t) => {
  const x = Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
};
const awake = (c,t,i=0) => c==='off'?0:c==='wake'?ease(.08+i*.115,.79+i*.115,t):1;
const lift = (c,t,i=0) => c==='open'?ease(.04+i*.062,.57+i*.062,t):
  c==='hold'?1:c==='travel'?1-ease(.22-i*.03,.6-i*.025,t):0;
const breath = (c,t) => c==='idle'?Math.sin((t%5)*Math.PI/5)**2:0;
const flash = (c,t) => c==='travel'?ease(0,.108,t)*(1-ease(.108,.34,t)):0;
function swing(c,t,i){
  if(c==='open'){
    const stop=.585+i*.076;
    return t<stop ? 1.055*ease(.08+i*.076,stop,t) : 1+.055*(1-ease(stop,.8,t));
  }
  if(c==='travel') return 1-ease(.157-i*.052,.6-i*.045,t);
  return c==='hold'?1:0;
}
const rays=Array.from({length:7},(_,i)=>'ray'+i), lamps=rays.map((_,i)=>'lit'+i);
export function pose(J,c,t,o){
  for(const name in o.rest){
    if(name==='base') continue;
    const j=J[name];
    j.position.set(...o.rest[name].at);
    j.scale.setScalar(1);
    j.rotation.set(0,0,0);
  }
  J.doorL.rotation.y=1.715*swing(c,t,0);
  J.doorR.rotation.y=-1.715*swing(c,t,1);
  J.dawn.scale.setScalar(.001+.999*awake(c,t));
  for(let i=0;i<7;i++){
    const j=J[rays[i]], n=Math.abs(i-3), a=awake(c,t,n), w=lift(c,t,n);
    j.rotation.z=(3-i)*(.435+.013*w)+Math.sign(3-i)*(1-a)*(1.36-n*.426);
    const size=(n ? .92 : .22)*(1-a)+a*(.855+.063*n)+(.196+.005*n)*w+.027*breath(c,t)*(1-n/3);
    j.scale.set(size,size,1);
    const lit=c==='open'?ease(.058+.142*n,.362+.142*n,t):lift(c,t,n);
    J[lamps[i]].scale.setScalar(.001+.999*lit);
  }
}
export function makeLight(T, shared){
  const canal = shared?.uCanal;
  const group=new T.Group();
  const picture={value:null};
  const uniforms={picture,left:{value:0},right:{value:0},ready:{value:0},wide:{value:0},beat:{value:0},drift:{value:0},phase:{value:0}};
  if(canal) Object.assign(uniforms,{uCanal:canal,uFine:shared.uFine,uHush:shared.uHush});
  function surface(geo,fragmentShader,stationary=false){
    const material=new T.ShaderMaterial({
      uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,
      vertexShader:`varying vec2 v;
        ${stationary ? `
        uniform float left,right;
        // Only recess the depth test beneath the moving copper. Project the
        // stile onto the view plane so its mask follows at oblique angles too.
        float underFrame(float side,float angle,vec3 p){
          float s=sin(angle), c=cos(angle);
          vec3 stile=vec3(side*(1.11-1.08*c),p.y,.103-1.08*s);
          vec4 q=projectionMatrix*modelViewMatrix*vec4(stile,1.);
          float dx=abs(q.x/q.w-gl_Position.x/gl_Position.w)
                   *gl_Position.w/projectionMatrix[0][0];
          float pull=1.-smoothstep(.31,.58,abs(p.y+.27));
          float mask=1.-smoothstep(.119+.126*pull,.186+.126*pull,dx);
          float rail=smoothstep(.86,1.15,abs(p.y));
          return max(mask,rail)*min(1.05,1.11*s)*(1.-smoothstep(1.49,1.71,angle));
        }` : ''}
        void main(){
          v=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          ${stationary ? `
            float behind=max(underFrame(-1.,left,position),underFrame(1.,right,position));
            vec4 back=projectionMatrix*modelViewMatrix*vec4(position.xy,-behind,1.);
            gl_Position.z=back.z*gl_Position.w/back.w;
          ` : ''}
        }`,
      fragmentShader:`varying vec2 v;
        uniform float ready,wide,beat,drift,phase;
        uniform sampler2D picture;${stationary && canal ? 'uniform bool uCanal;uniform float uFine,uHush;' : ''}
        // A null sampler is backed by the renderer's single blank texel.
        bool hasView(){return textureSize(picture,0).x>1;}
        void main(){
          ${fragmentShader}
          #include <colorspace_fragment>
        }`
    });
    // Keep normal colour blending. A fully visible vista writes the gate's -1 alpha mark.
    if (stationary && canal) Object.assign(material, {
      blending:T.CustomBlending, blendSrc:T.SrcAlphaFactor, blendDst:T.OneMinusSrcAlphaFactor,
      blendEquationAlpha:T.ReverseSubtractEquation, blendSrcAlpha:T.OneFactor, blendDstAlpha:T.OneMinusSrcAlphaFactor
    });
    material.forceSinglePass=true;
    const mesh=new T.Mesh(geo,material);
    group.add(mesh);
    return mesh;
  }
  const wings=[];
  for(const side of [-1,1]){
    const pane=new T.PlaneGeometry(1.081,2.62,12,1), p=pane.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i);
      p.setXYZ(i,x-side*.55,p.getY(i)+1.534,.106*(1-3.64*x*x));
    }
    const wing=surface(pane,`
      float x=v.x, h=v.y;
      float gleam=x-h*1.35+.48+.054*drift;
      float stripe=1.-smoothstep(.09,.105,abs(gleam));
      stripe+=1.-smoothstep(.016,.022,abs(gleam-.17));
      float rim=sin(x*3.14159)*sin(h*3.14159);
      vec3 glass=mix(vec3(.016,.096,.105),vec3(.18,.56,.45),h);
      glass+=vec3(.44,.43,.115)*ready*rim*(1.-h);
      glass+=.17*stripe+vec3(.11,.11,.056)*smoothstep(.76,.985,h)*ready;
      glass+=vec3(.13,.135,.04)*drift*rim;
      if(hasView()){
        float line=1.-smoothstep(.013,.029,abs(gleam+.344));
        vec4 cold=vec4(.008,.04,.05,.79);
        vec4 clear=vec4(mix(vec3(.009,.049,.072),vec3(1.),line),.009+.067*line);
        gl_FragColor=mix(cold,clear,ready);
      }else{
        gl_FragColor=vec4(glass*(.44+.56*ready),.78-.14*rim*ready);
      }
    `);
    wing.position.set(side*1.11,0,.04);
    wing.renderOrder=2;
    wings.push(wing);
  }
  // The door leaves pass in front of one continuous, stationary view.
  const view=surface(new T.PlaneGeometry(2.28,2.81,72,14),`
    if(!hasView() || ready<=0.) discard;
    vec2 p=(v-.5)*vec2(2.28,2.81);
    vec2 sz=vec2(textureSize(picture,0));
    // Keep the fire left of the handles, the dome and Eye to their right,
    // and the paving level with the sill. Crop without stretching.
    vec2 uv=vec2(.456,.507)+p/vec2(3.33*sz.x/sz.y,3.33);
    // Both the live half-float target and decoded sRGB stills sample as linear light.
    ${canal ? 'vec4 pane=texture2D(picture,uv,-.55);vec3 colour=pane.rgb;' : 'vec3 colour=texture2D(picture,uv,-.55).rgb;'}
    float luma=dot(colour,vec3(.2126,.7152,.0722));
    // Lift shadows slightly to balance the level's contrast pass.
    vec3 clear=mix(vec3(luma),colour,1.22)*vec3(1.16,1.25,1.34);
    // Keep fine architectural edges legible through the glass at road scale.
    if(wide<1.){
      vec2 d=1.25*fwidth(uv);
      vec3 neighbours=texture2D(picture,uv+vec2(d.x,0.)).rgb
                     +texture2D(picture,uv-vec2(d.x,0.)).rgb
                     +texture2D(picture,uv+vec2(0.,d.y)).rgb
                     +texture2D(picture,uv-vec2(0.,d.y)).rgb;
      vec3 detail=colour-.25*neighbours;
      clear+=.55*clamp(detail,-.32*colour,vec3(.125));
    }
    vec3 openColour=mix(vec3(luma),colour,.90)*1.15;
    colour=max(vec3(0.),mix(clear,openColour,wide))+.012;
    ${AREAS.GATE_LEAVES ? `// Sunlit leaves through the glass: a deeper, quieter green than the lawn outside.
    float leaf=smoothstep(.03,.30,colour.g-max(colour.b*1.25,colour.r*.82));
    float green=dot(colour,vec3(.2126,.7152,.0722));
    colour=mix(colour,mix(vec3(green),colour,.62)*vec3(.70,.74,.92),leaf);` : ''}
    ${canal && AREAS.GATE_VIEW ? `{float lum=dot(colour,vec3(.2126,.7152,.0722)),day=1.-uHush;${AREAS.GATE_VIEW}}` : ''}
    ${canal ? `// The portal was drawn before the mirror. Give its lit panes the same
    // shoulder as lamps drawn directly into the canal, before the glass tint.
    if(uCanal && pane.a>1.){
      float peak=max(pane.r,max(pane.g,pane.b));
      vec3 lamp=1.24*pane.rgb/(1.+.42*(peak-pane.rgb));
      colour=mix(colour,lamp,uFine*min(1.,pane.a-1.)*smoothstep(.5,2.,peak));
    }` : ''}colour=mix(colour,vec3(1.,.98,.86),beat);
    gl_FragColor=vec4(colour,ready);
  `,true);
  view.position.set(0,1.535,-.063);
  // A bowed view into a much brighter garden, behind a nearer veil of pollen.
  const vista=surface(new T.PlaneGeometry(2.28,2.81,24,1),`
    if(hasView()) discard;
    float x=2.*v.x-1., h=v.y;
    float r=length(vec2(x-.095,2.51*(h-.437)));
    float haze=1.-smoothstep(.12,1.38,r);
    vec3 col=mix(vec3(.045,.38,.35),vec3(1.,.79,.32),haze);
    col=mix(col,vec3(1.,.995,.87),1.-smoothstep(.24,.26,r));
    float low=1.-smoothstep(.0,.295,h);
    float path=.06-.23*sin(21.*h)*sin(11.*h);
    float hill=.32+.048*cos(4.5*x+1.)+.07*x*x;
    col=mix(col,vec3(.52,.72,.28),.72*(1.-smoothstep(hill-.008,hill+.008,h)));
    hill=.22+.12*x*x+.052*sin(4.3*x+.12);
    col=mix(col,mix(vec3(.085,.47,.29),vec3(.94,.88,.38),.74*haze),1.-smoothstep(hill-.006,hill+.006,h));
    float road=1.-smoothstep(.034+.71*low,.071+.78*low,abs(x-path));
    col=mix(col,vec3(1.,.98,.73),road*(1.-smoothstep(.20,.32,h)));
    col+=.13*(1.-smoothstep(.13,.41,abs(h-.355)*3.));
    col=mix(col,vec3(1.,1.,.97),beat);
    gl_FragColor=vec4(col,wide*(.91+.085*haze));
  `);
  vista.position.set(0,1.535,-1.099);
  const pos=vista.geometry.attributes.position;
  for(let i=0;i<pos.count;i++) pos.setZ(i,.105*pos.getX(i)**2);
  const floor=surface(new T.PlaneGeometry(2.9,1.56),`
    float d=abs(2.*v.x-1.);
    gl_FragColor=vec4(1.,.91,.54,wide*(1.-smoothstep(.34,1.,d))*(hasView() ? .46 : .91));
  `);
  floor.rotation.x=-Math.PI*.5;
  floor.position.set(0,.149,-.283);
  const spill=surface(new T.PlaneGeometry(3.84,3.8),`
    if(hasView()){
      vec2 p=v*vec2(3.84,3.8)-vec2(1.92,.145);
      float edge=min(1.017-abs(p.x),min(p.y-.063,2.74-p.y));
      float rim=1.-smoothstep(.009,.037,abs(edge));
      float gleam=1.-smoothstep(.0,.112,abs(edge));
      float dust=0.;
      for(int i=0;i<7;i++){
        float k=float(i);
        float u=fract(.618*k+phase);
        vec2 pt=vec2(.88*sin(8.7*k+.32*u),.07+.42*u);
        dust+=sin(3.14159*u)*(1.-smoothstep(.009,.033,length(p-pt)));
      }
      float flare=1.-smoothstep(.35,1.67,length(p-vec2(0.,1.24)));
      float alpha=wide*(.83*rim+.29*gleam+.92*dust)+beat*flare;
      gl_FragColor=vec4(mix(vec3(1.,.79,.36),vec3(1.,.99,.92),beat),min(1.,alpha));
    }else{
      float x=v.x*2.-1., y=v.y;
      float halo=1.-smoothstep(.06,.68,length(vec2(x,(y-.38)*1.2)));
      x+=.065*sin(6.283185*phase);
      float ray=1.-smoothstep(.0,.27,abs(x+.38-.61*y));
      float rays=ray+.68*(1.-smoothstep(.0,.073,abs(x+.14-.61*y)));
      float strength=.14*halo+.23*rays*smoothstep(.12,.45,y)*(1.-smoothstep(.76,.91,y));
      float apron=(1.-smoothstep(.074,.21,y))*smoothstep(.0,.041,y);
      apron*=1.-smoothstep(.29,.50,abs(v.x*2.-1.));
      float pollen=0.;
      for(int i=0;i<9;i++){
        float k=float(i);
        float u=fract(.618*k+phase);
        vec2 pt=vec2(.445*sin(8.7*k+u)+.013*sin(9.*u),.088+.626*u);
        pollen+=sin(3.14159*u)*(1.-smoothstep(.004,.016,length(vec2(x,y)-pt)));
      }
      vec3 tint=mix(vec3(1.,.938,.64),vec3(1.,1.,.96),beat);
      gl_FragColor=vec4(tint,min(1.,wide*(strength+wide*.86*apron+pollen)+beat*.99*halo));
    }
  `);
  spill.position.set(0,1.9,.441);
  spill.renderOrder=3;
  return {group,look(texture){ picture.value=texture; },update(c,t){
    wings[0].rotation.y=1.715*swing(c,t,0);
    wings[1].rotation.y=-1.715*swing(c,t,1);
    // The light follows the tips of the moving doors out to the sill.
    const arrival=c==='open'?ease(.365,.748,t):c==='hold'?1:
      c==='travel'?1-ease(.136,.365,t):0;
    vista.position.z=-1.099+1.168*arrival;
    uniforms.left.value=wings[0].rotation.y;
    uniforms.right.value=-wings[1].rotation.y;
    uniforms.ready.value=awake(c,t);
    uniforms.wide.value=lift(c,t);
    uniforms.beat.value=flash(c,t);
    uniforms.drift.value=breath(c,t);
    uniforms.phase.value=c==='hold'?(t%4)/4:0;
  }};
}
