// The sea in the Kraken's hands, by Astra 6.3 high: wall (it stands behind the road), curl (it rolls over), ceiling (it hangs overhead and mirrors) and cascades. Moved with `mid`, the x of the picture in metres.
import * as T from 'three';
import {FINE, shared} from './mat.js';
const wallCommon=`
uniform float clock, rise, wallZ, mid;
uniform vec4 lens, jets[4], pulls[4];
float bell(float x){return exp(-x*x);}
float crest(float x){
 float y=0.;
 for(int i=0;i<4;i++){vec4 p=pulls[i];y+=p.z*bell((x-p.x)/p.w);}
 return -2.57+rise+y+.43*sin(x*1.1-clock)+.18*sin(2.4*x+clock)+.1*sin(x*6.-clock)+.095*sin(12.*x+clock)+.09*sin(8.7*x-.51*clock);
}
float swell(vec2 p){return .16*sin(p.y*1.8-clock+.64*sin(p.x*1.1))+.085*sin(p.x*1.45+p.y*2.7+clock);}
float cap(vec2 p){
 vec2 a=(p-lens.xy)/lens.z;
 float b=max(0.,1.-dot(a,a));
 return pow(b,1.35);
}
float lip(vec2 p,vec4 a){
 vec2 d=(p-a.xy)/max(.01,a.z);
 return a.w*step(.01,a.z)*bell((d.x+.28)*1.32)*bell((d.y-.34*d.x)*1.37);
}
`;
// Camera-facing continuous front of the lifted tide. Units are metres in world XY.
export function wall({rise=30,z=-4,lens=[0,0,1,0],rings=[],pulls=[]}={}){
 const four=a=>({value:Array.from({length:4},(_,i)=>new T.Vector4(...(a[i]||[0,0,0,1])))});
 const uniforms={mid:{value:0},thin:{value:1},clock:{value:0},rise:{value:rise},wallZ:{value:z},lens:{value:new T.Vector4(...lens)},jets:four(rings),pulls:four(pulls)};
 if(FINE) uniforms.uFine=shared.uFine;
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:wallCommon+`
 varying vec3 v;varying float top;
 void main(){
 float x=position.x+mid;top=crest(x);float y=mix(-2.57,top,uv.y);
 vec2 p=vec2(x,y);
 float lean=0.;
 for(int i=0;i<4;i++){vec4 a=pulls[i];lean+=sign(a.x-mid)*a.z*.50*bell((x-a.x)/5.)*(1.-uv.y);}
 p.x-=lean;
 float z=wallZ+smoothstep(0.,.09,uv.y)*(swell(p)+lens.w*cap(p));
 for(int i=0;i<4;i++){vec4 a=jets[i];float d=length(p-a.xy)-a.z;float h=lip(p,a);
 z+=h*3.47;p.x-=.43*h;
 z+=.19*a.w*step(.01,a.z)*bell(d*2.);}
 v=vec3(p,z);gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
 fragmentShader:wallCommon+`
 ${FINE ? 'uniform float uFine;' : ''}
uniform float thin;
 varying vec3 v;varying float top;
 float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=v.xy;
 float y=p.y+2.57,h=top-p.y;
 float q=n(p*vec2(.51,1.3)+clock*.22),b=n(p*vec2(2.4,6.)+q-clock*.29);
 float x=p.x+.39*p.y-6.;
 float beam=n(vec2(.44*x,.28+clock*.05))*.73+n(vec2(1.7*x,clock*.08))*.27;
 float shaft=pow(beam,3.)*smoothstep(1.,20.,y)*1.19;
 float edge=h+.18*(q-.5)+.113*(b-.5);
 float l=length(p-lens.xy)/lens.z+.024*(b+q-1.);
 float bulge=smoothstep(.01,.3,lens.w);
 vec2 radial=(p-lens.xy)/lens.z;
 vec2 N=radial/max(.001,l);
 float side=dot(N,vec2(-.61,.79));
 float spec=pow(max(0.,side),8.)*bell((l-.78)*7.);
 float shadow=bulge*bell((l-.86)*7.)*max(.0,-side);
 float light=bulge*(.47*spec+.14*bell((l-.87)*9.)*max(.0,side)
 +.68*bell((l-.906)*127.)*smoothstep(.72,.96,side)*smoothstep(.3,.72,q));
 float foam=1.-smoothstep(.03,.18,edge);
 float drift=0.;
 for(int i=0;i<4;i++){
 vec4 a=jets[i];
 if(a.z>.01){
 vec2 r=p-a.xy;
 vec2 e=vec2(r.x*.71,(r.y-.14*r.x)*1.26)/max(.01,a.z);
 float d=length(e);
 float fade=smoothstep(.22,.91,abs(e.y)/max(.01,d));
 float rim=bell(5.*(d-1.16))+.54*bell(4.4*(d-1.63));
 light+=a.w*fade*rim*.081;
 // The lip centres on the displaced contact patch. Fade into the wake on the right.
 vec2 uLip=vec2(e.x+.34,e.y-.31*e.x+.08)*vec2(2.22,1.28);
 float hLip=a.w;
 float dist=length(uLip);
 float up=dot(uLip,vec2(-.46,.89))/max(.001,dist);
 float arc=bell((dist-.93)*4.35);
 light+=hLip*arc*(.52*pow(max(0.,up),3.)+.085*smoothstep(-.05,.72,uLip.y));
 shadow+=hLip*bell((dist-.58)*5.)*1.52*smoothstep(.0,.48,-uLip.y);
 }
 vec4 pull=pulls[i];
 float u=(p.x-pull.x+sign(pull.x-mid)*.29*(pull.y-p.y))/(1.+y*.02+abs(pull.y-p.y)*.17);
 drift+=step(.01,pull.z)*bell(u*.66)*smoothstep(.4,6.,y)*pow(.5+.5*cos(u*9.+1.2*q+.86*b),12.);
 }
 float rain=n(p*vec2(3.2,.19)-vec2(.1,clock*.91)+q*.32);
 float film=pow(rain,7.)*(.23+q);
 light+=film*.064+drift*.27+exp(-max(edge,0.)*.83)*(.14+rain*.24)+foam*1.35;
 light+=.095*bell((y-.13-.13*q)*7.);
 float alpha=.082+.61*(1.-.8*bulge*(1.-smoothstep(.55,1.12,l)))+.075*q+.028*b-.107*bulge*(1.-smoothstep(.44,1.,l));
 float wake=smoothstep(.28,2.92,v.z-wallZ-lens.w*cap(p));

 float hollow=bulge*bell((l-.99)*12.)*(.44+.56*q);

 light+=.39*bulge*bell((l-.86)*28.)*pow(max(side,0.),4.);
 light+=wake*.067;
 shaft*=1.-bulge*(1.-smoothstep(.5,1.2,l));
 vec3 base=mix(vec3(.0006,.010,.048),vec3(.0005,.108,.216),smoothstep(.0,21.,y));
 // Deep blue between the shafts. The lens and the foam keep their own light.
 ${FINE ? 'base*=mix(vec3(1.),vec3(.48,.82,.88),uFine); shaft*=1.+.30*uFine;' : ''}
 vec3 col=vec3(.002,.047,.061)*(shadow+.45*hollow)+base*alpha+shaft*vec3(.005,.45,.43)+light*vec3(.29,1.03,1.);
 float op=clamp(alpha*(1.-.33*bell((l-.95)*1.5))+light*.69+shaft+shadow*.56+hollow*.23+wake*.29,.02,1.);
 gl_FragColor=vec4(col/op,op*thin);
 }`});
 const mesh=new T.Mesh(new T.PlaneGeometry(90,1,176,46),mat);
 mesh.frustumCulled=false;mesh.renderOrder=-6;
 return {mesh,uniforms};
}
// The breaker runs diagonally down the length of the wall.
// Rows follow the undertow, from the sand up to the curling edge.
export function curl(){
 const g=new T.PlaneGeometry(1,1,110,48),p=g.attributes.position
 const path=pts=>new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const edge=path([[31,-5,-6],[22,-2,-5],[15,-.6,-5],[9,3.4,-5],[3,7.9,-4],[-5,10.6,-3],[-12,10.2,-3],[-16.7,8.4,-3],[-16.7,5.9,-4],[-14,5,-4],[-12.2,6.1,-4],[-12.6,7.5,-4],[-13.7,7.3,-4]])
 const back=path([[51,-5,-30],[38,5,-25],[28,14,-20],[21,22,-18],[8,27,-16],[-6,28,-14],[-18,25,-12],[-24,19,-14],[-25,12,-16],[-22,6,-16],[-17,5.8,-15],[-17.6,8.8,-15],[-17.8,8.9,-15]])
 for(let i=0;i<p.count;i++){
  const u=p.getX(i)+.5,v=p.getY(i)+.5
  const w=edge.getPoint(u).lerp(back.getPoint(u),v)
  w.z+=Math.sin(v*Math.PI)*2.1
  p.setXYZ(i,...w.toArray())
 }
 g.computeBoundingSphere()
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
 uniforms:{t:{value:0},roll:{value:0},mid:{value:0},thin:{value:1}},
 vertexShader:`varying vec2 v;uniform float t,roll,mid;
 void main(){v=uv;vec3 w=position;
 w.y+=.16*sin(v.x*33.+t*2.+3.*v.y)+.07*sin(v.x*97.+t)+.07*sin(v.y*65.+3.*t);
 w=mix(vec3(34.-68.*v.y,v.x*30.-2.4,-5.),w,roll);
 gl_Position=projectionMatrix*viewMatrix*vec4(w+vec3(mid,0.,0.),1.);}`,
 fragmentShader:`varying vec2 v;uniform float t,thin;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){
 vec2 q=vec2(21.*v.x-t,19.*v.y); q.y+=.43*n(q*.59)+.14*n(q*1.9);
 float a=n(q*vec2(.52,1.7));float b=n(q*vec2(.91,6.2));
 float f=n(q*6.8)+.4*n(q*18.);
 float lip=v.y+.03*(f-.7);
 float wave=a*.55+b*.31+f*.14;
 vec3 c=mix(vec3(.002,.026,.084),vec3(.003,.58,.64),smoothstep(.2,.94,wave)*(.23+.65*exp(-v.y*6.)+.4*smoothstep(.55,.95,v.x)));
 c+=vec3(.08,.81,.82)*(.15+.65*b)*exp(-v.y*17.);
 float foam=1.-smoothstep(.003,.012,lip);
 c+=vec3(.49,1.,1.)*(foam+smoothstep(.81,.95,wave)*.75);
 gl_FragColor=vec4(c,min(.98,.44+.43*foam+.32*exp(-v.y*13.))*(1.-smoothstep(.969,1.,v.x))*thin);}`})
 const mesh=new T.Mesh(g,mat);mesh.renderOrder=-5;mesh.frustumCulled=false;return {mesh,uniforms:mat.uniforms}
}
const val=value=>({value})
const noise=`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`
// Use the same instantaneous surface in both cameras and on the water mesh.
const profile=count=>`
uniform float mid,t,level,swell,weight;
uniform vec2 heart;
uniform vec4 mouths[${count}];
float seaHeight(vec2 q){
 float d=distance(q,heart);
 float y=level-weight*(.88+.12*sin(t*.73))*exp(-d*d*.042);
 y+=swell*(sin((q.x-mid)*.62+t)*cos(q.y*.86+t*.62)+1.4*sin(d*2.-t*3.)*exp(-d*.13));
 for(int i=0;i<${count};i++){
  vec4 a=mouths[i];
  y-=a.w*(1.-smoothstep(-.13,.53,distance(q,a.xy)-a.z));
 }
 return y;
}`
// The sea overhead. neck, two shafts and three falls press into it (mouths). breaking: 0 whole, 1 fallen down.
export function ceiling({falls=[],swell=.052,rough=.005}={}){
 const rt=Object.assign(new T.WebGLRenderTarget(960,540,{type:T.HalfFloatType}),{again:true}),cam=new T.PerspectiveCamera(),M=new T.Matrix4()
 const mouths=[new T.Vector4(0,0,1.8,.26),...Array.from({length:5},()=>new T.Vector4(0,0,1.39,0))]
 const water={t:val(0),mid:val(0),level:val(14.94),heart:val(new T.Vector2()),weight:val(2.28),swell:val(swell),mouths:val(mouths)}
 const glsl=profile(mouths.length)
 const u={...water,breaking:val(0),moon:val(new T.Vector3(23.49,6.17,-36)),rough:val(rough),M:val(M),img:val(rt.texture)}
 // Keep quarter-metre samples around the contacts and stretch the distant rows.
 const g=new T.PlaneGeometry(56,36,150,90)
 const p=g.attributes.position
 const spread=(x,edge,k)=>x+Math.sign(x)*k*Math.max(0,Math.abs(x)-edge)**2
 for(let i=0;i<p.count;i++){
  const z=-9-p.getY(i)
  p.setXYZ(i,spread(p.getX(i),24,4.2),0,spread(z,z<0?23:5,z<0?8.75:.875))
 }
 const sea=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:glsl+`varying vec3 w;
 void main(){vec2 q=position.xz+vec2(mid,0.);
 w=vec3(q.x,seaHeight(q),q.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:noise+glsl+`uniform float rough,breaking;uniform vec3 moon;uniform mat4 M;uniform sampler2D img;varying vec3 w;
 void main(){
 vec2 a=w.xz-heart;float d=length(a);float ds=distance(w,cameraPosition);
 vec2 q=w.xz*vec2(.73,1.82)+vec2(.58*t,0.);
 float h=n(q)+.45*n(q*2.7-t)+.21*n(q*6.+t);
 if(breaking>0.&&n(w.xz*.42+3.)*.8+.2*n(w.xz*2.1)<breaking*1.15-.1)discard;
 float b=n(q*.68+21.)+.46*n(q*2.1+t);
 float wave=d*3.9-4.*t+1.6*h+2.*atan(a.x,a.y);
 float ring=exp(-.19*d)*sin(wave);
 float nearSea=smoothstep(-17.,10.,w.z);
 float rim=10.,drop=0.;
 for(int i=0;i<${mouths.length};i++){
  vec4 m=mouths[i];
  float gap=distance(w.xz,m.xy)-m.z;
  rim=min(rim,gap);
  // A depressed waterline sees deeper into the same mirror. Spread the
  // correction along the grazing view so the reflected stream stays joined.
  vec2 rel=w.xz-m.xy;
  vec2 along=normalize(cameraPosition.xz-m.xy);
  float span=length(rel-.8*along*dot(along,rel));
  if(i>0)drop=max(drop,m.w*(1.-smoothstep(m.z,m.z+1.55,span)));
 }
 float lane=cameraPosition.x+(w.x-cameraPosition.x)*cameraPosition.z/(cameraPosition.z-w.z);
 float crest=smoothstep(-19.,-2.,w.z)*smoothstep(-11.45,-10.65,lane)*(1.-smoothstep(-5.4,-2.,lane));
 crest=0.;
 vec3 sampleAt=w;
 sampleAt.y-=1.62*drop*(1.-crest)+crest*.277*(cameraPosition.z-w.z);
 vec4 proj=M*vec4(sampleAt,1.);vec2 uv=proj.xy/proj.w*.5+.5;
 uv+=rough*smoothstep(.04,.55,rim)*(1.-.65*crest)*(vec2(b-.7,h-.8)+ring*2.)*vec2(.55,1.5);
 vec3 im=texture2D(img,clamp(uv,.001,.999)).rgb;
 vec3 c=vec3(.001,.036,.095)*(.55+h*h)+im*vec3(.54,.65,.76);
 c+=vec3(.02,.53,.58)*(smoothstep(1.15,1.52,h)*.43+max(0.,ring)*.6);
 c+=vec3(.34,1.,1.)*smoothstep(.85,1.,sin(wave))*(1.-smoothstep(.2,1.,abs(d-3.)*.28))*smoothstep(.5,1.1,h);
 float spiral=abs(d-3.1+.25*sin(wave)+.25*h);
 c+=vec3(.31,.88,.92)*(1.-smoothstep(.015,.17,spiral))*smoothstep(.28,.92,h);
 c*=mix(.82,.19,nearSea)+.58*crest;
 float edge=rim+.11*(b-.7)+.035*sin(t*3.+q.x*5.);
 float lace=1.-smoothstep(.005,.103,abs(edge-.068));
 float ripple=(1.-smoothstep(.0,.11,abs(edge-.51-.12*sin(t*2.+q.x))))*smoothstep(.5,1.35,h);
 c+=vec3(.14,.79,.92)*((.16+.48*h*h)*lace+.58*ripple+.093*(1.-smoothstep(.1,.51,abs(edge))));
 vec3 v=normalize(w-cameraPosition);
 vec3 m=normalize(moon-cameraPosition);
 float lunar=exp(-pow(abs((v.x/v.z-m.x/m.z)+.025*(b-.7))*30.,2.));
 c+=vec3(.22,.48,.56)*lunar*smoothstep(.68,1.21,h)*(1.-smoothstep(24.,96.,ds));
 gl_FragColor=vec4(mix(c,vec3(.003,.101,.21),smoothstep(66.,200.,ds)),1.);}`
 }))
 sea.frustumCulled=false
 const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),dir=new T.Vector3()
 // The scene as the water sees it from above. Everything over the surface is cut away by the near plane.
 function mirror(renderer,scene,view,hide){
  cam.copy(view,false);cam.position.setFromMatrixPosition(view.matrixWorld);cam.position.y=2*u.level.value-cam.position.y
  view.getWorldDirection(dir);dir.y=-.19;cam.up.set(0,1,0);cam.lookAt(dir.add(cam.position));cam.fov=43;cam.layers.set(0);cam.layers.enable(1);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  plane.set(dir.set(0,-1,0),u.level.value-.1).applyMatrix4(cam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  const e=cam.projectionMatrix.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
  const was=hide.map(o=>o.visible);for(const o of hide)o.visible=false
  const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false
  try{renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam)}finally{renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=auto;hide.forEach((o,i)=>{o.visible=was[i]})}
 }
 return {mesh:sea,u,mirror}
}
// A column tapers under gravity. The centre runs clear with bright threads at the edges.
export function cascades(falls,water){
 const geo=new T.CylinderGeometry(1,1,1,12,25,true)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:water,
 vertexShader:`uniform float level,t,mid,drop;varying vec3 p;varying vec2 v;
 void main(){v=uv;float h=1.-uv.y;vec3 a=position;
 a.xz*=.63+.9*exp(-h*23.)+.12*sin(15.*h-3.*t+instanceMatrix[3].x)+.27*pow(h,13.);
 ${true?"a.xz*=1.+.11*sin(v.x*18.85+1.6*t+instanceMatrix[3].z)*exp(-h*9.);":""}
 p=(instanceMatrix*vec4(a,1.)).xyz;p.y+=level-drop*(16.+6.*fract(instanceMatrix[3].x*3.7));p.x+=mid;
 ${false?"p.y+=.8*exp(-h*50.);":""}
 p.x+=.12*h*sin(6.*h-t+p.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:"uniform float t,thin;"+noise+`varying vec2 v;varying vec3 p;
 void main(){
 if(p.y< -2.57)discard;
 float a=n(vec2(v.x*25.+p.z,p.y*.31+t*3.));float b=n(vec2(v.x*74.,p.y*.4+t*4.));
 float light=pow(a*.68+b*.32,4.);
 vec3 col=mix(vec3(.002,.053,.12),vec3(.015,.42,.49),a*.42+light);
 gl_FragColor=vec4(col+vec3(.52,1.,1.)*light*.84,(.19+.31*a+light)*thin);}`})
 const m=new T.InstancedMesh(geo,mat,falls.length)
 falls.forEach(([x,z,r,len=16.5],i)=>m.setMatrixAt(i,new T.Matrix4().makeScale(r,len,r).setPosition(x,-len/2+.24,z)))
 m.renderOrder=-4
 m.frustumCulled=false
 return m
}
