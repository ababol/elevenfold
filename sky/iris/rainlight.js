import * as T from 'three'

// Light travels down pleated curtains, narrowing into drops as the
// shoulders give way to rain. Keep the opaque portrait above the folds.
export function rainMaterial(o,m){
 const under=n=>{for(let a=o;a;a=a.parent)if(a.name.startsWith(n))return true;return false}
 o.castShadow=false
 const face=under('headTurn'),cloak=under('cloak'),cloth=under('linen')||under('step')
 const kind=face?0:cloak?1:cloth?2:3
 m.roughness=Math.max(m.roughness,.67);m.metalness*=.22
 if(face)return kind
 m.transparent=true;m.opacity=1
 if(cloth||cloak){m.side=T.FrontSide;m.depthWrite=false;o.renderOrder=cloak?955:960}
 else o.renderOrder=965
 return kind
}
export function rainLight(kind){
 if(!kind)return 'outgoingLight+=vec3(.39,.18,.07)*edge;'
 return `
    vec2 g=drift.xy;
    float taper=smoothstep(.04,4.7,g.y);
    float lane=g.x+.17*sin(1.3*g.x+.9*g.y)-.061*(5.-g.y)*(5.-g.y)+.018*sin(g.x*2.+time);
    float fold=.5+.5*sin(lane*6.6+sin(lane*4.1));
    float path=lane*16.;
    float seed=fract(sin(floor(path)*15.52)*4386.);
    float streak=abs(fract(path)-.5);
    float down=fract(g.y*.41+time*(.54+.43*seed)+seed*13.);
    float line=exp(-streak*14.)*smoothstep(.0,.13,down)*(1.-smoothstep(.15,.83,down));
    float bead=exp(-length(vec2(streak*6.,(down-.13)*104.)));
    float core=exp(-.173*pow(abs(g.x-5.3),2.));
    float mantle=smoothstep(1.38,4.52,g.y);
    float breast=exp(-.073*pow(abs(g.x-5.56),2.))*mantle;
    float light=dot(outgoingLight,vec3(.29,.57,.14));
    vec3 pearl=mix(vec3(.075,.56,.766),vec3(.96,.313,.248),smoothstep(.22,.96,fold*.68+.51*core));
    vec3 rain=mix(pearl,vec3(1.64,.96,.44),.04+.68*core);
    rain*=.27+.54*light+.39*fold;
    rain+=mix(vec3(.33,1.,1.42),vec3(1.6,.91,.29),core)*edge;
    rain+=vec3(1.21,.93,.49)*(line+4.*bead);
    ${kind===3?`
    outgoingLight=mix(outgoingLight,rain,.28+.26*edge)+vec3(.164,.066,.023)+vec3(.22,.123,.047)*breast;
    diffuseColor.a=.91+.07*edge;`:kind===1?`
    outgoingLight=rain*.81+vec3(.12,.06,.05)+vec3(.54,.32,.14)*breast;
    diffuseColor.a=(.14+.26*fold+.39*edge+.41*line)*smoothstep(.76,5.4,g.y)+.41*breast;`:`
    rain=mix(rain,vec3(1.25,.78,.42)*(.39+.46*light+.28*fold),.55*mantle);
    outgoingLight=rain+vec3(.39,.21,.076)*breast;
    diffuseColor.a=taper*(.27+.49*fold+.26*edge)+(.84*line+bead)*smoothstep(.1,1.3,g.y);
    diffuseColor.a=mix(diffuseColor.a,.99,.97*mantle);
    if(diffuseColor.a<.025)discard;`}
 `
}

// One draw for the individual filaments that escape the chest and shoulders.
export function shower({add,stage,rnd}){
 const R=rnd(315),g=new T.InstancedBufferGeometry()
 g.setIndex([0,1,2,2,1,3])
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3))
 const data=[]
 for(let i=0;i<740;i++)data.push(R(),R(),R(),R())
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(data),4))
 const density={value:0}
 const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,uniforms:{time:stage.uT,density},
  vertexShader:`
   attribute vec4 seed;uniform float time;
   varying vec2 q;varying float hot,alpha;
   void main(){
    float u=fract(seed.y+time*(.25+.41*seed.z));
    float x=(seed.x-.5)*8.7;
    vec3 p=vec3(5.41+x*(1.-.26*sin(u*3.14))+.42*u*u,5.5-5.55*u,-1.06+seed.w*2.18);
    p.x+=.081*sin(6.*u+x*3.)+position.x*(.017+.054*pow(seed.w,4.));
    p.y+=position.y*(.32+.89*seed.z);
    q=position.xy;hot=1.-abs(x*.209);
    alpha=smoothstep(.0,.23,u)*(1.-smoothstep(.77,1.,u))*(.27+.62*seed.w);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec2 q;varying float hot,alpha;uniform float density;
   void main(){
    float bead=1.-smoothstep(.16,.71,length(vec2(q.x,(q.y-.08)*16.)));
    float ray=exp(-6.*abs(q.x))*(1.-smoothstep(.05,.97,q.y))*smoothstep(.0,.07,q.y);
    vec3 c=mix(vec3(.29,1.03,1.52),vec3(1.58,.81,.28),hot)+vec3(2.,1.6,.88)*bead;
    gl_FragColor=vec4(c,alpha*density*(bead+.66*ray));
   }`})
 const obj=add(new T.Mesh(g,m));obj.frustumCulled=false;obj.renderOrder=970
 return v=>{density.value=v;obj.visible=v>.001}
}
