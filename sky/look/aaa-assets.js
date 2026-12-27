// The same stacked normal/pigment tiles and RGBE photographs as game-look/mat.js.
import * as T from 'three';
let loading;
const decode=(bytes,premultiplyAlpha='none')=>createImageBitmap(new Blob([bytes],{type:'image/png'}),
  {premultiplyAlpha,colorSpaceConversion:'none'});
async function tiles(data,mode){
  const bitmap=await decode(data,mode), {width:w,height:h}=bitmap;
  const g=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
  g.drawImage(bitmap,0,0);
  bitmap.close();
  const t=new T.DataArrayTexture(new Uint8Array(g.getImageData(0,0,w,h).data.buffer),w,w,h/w);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.anisotropy=4;
  t.needsUpdate=true;
  return t;
}
async function unpack(stage){
  const data=await stage.bytes('game-look/night.png'), bytes=new DataView(data);
  let p=8;
  while(bytes.getUint32(p+4)!==0x66694e65)p+=12+bytes.getUint32(p);
  const start=p;
  p+=8;
  const parts={};
  for(const key of ['finish','park','sky','sunset']){
    const n=bytes.getUint32(p);
    parts[key]=data.slice(p+4,p+4+n);
    p+=4+n;
  }
  parts.night=new Blob([data.slice(0,start),data.slice(p+4)]);
  const images={};
  return {finish:await tiles(parts.finish,'premultiply'), detail:await tiles(await stage.bytes('game-look/detail.png')),
    image(key){
      return images[key] ||= decode(parts[key]).then(bitmap=>{
        const t=new T.Texture(bitmap);
        t.flipY=t.generateMipmaps=false;
        t.minFilter=t.magFilter=T.NearestFilter;
        t.wrapS=T.RepeatWrapping;
        t.needsUpdate=true;
        return t;
      });
    }};
}
export const load=stage=>loading ||= unpack(stage);

// The photograph supplies indirect light only. The visible sky and mirror
// are still the designer's own. Align the bright patch with the key light.
const angles={sky:.846,park:.184,night:.1,sunset:.061};
const u=value=>({value});
export async function probe(stage,opt,assets){
  const {L,scene,r}=stage, key=opt.image===undefined?'sky':opt.image;
  scene.environmentIntensity=opt.environment??L.envPower??.75;
  if(!Object.hasOwn(angles,key))return;
  const uniforms={
    photo:u(await assets.image(key)), elevation:u(angles[key]),
    direction:u(new T.Vector3(...L.sun.dir).normalize()), power:u(opt.imagePower??.78),
    tint:u(new T.Vector3(...(opt.imageTint??[1,1,1]))),
    ground:u(new T.Color(L.fill.ground)), low:u(new T.Color(L.sky[2])), mid:u(new T.Color(L.sky[1]))
  };
  const m=new T.ShaderMaterial({uniforms,side:T.BackSide,
    vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D photo;
      uniform vec3 direction,tint,ground,low,mid;
      uniform float elevation,power;
      void main(){
        vec3 q=normalize(ray);
        vec3 right=abs(direction.y)>.9999?vec3(1.,0.,0.):normalize(cross(direction,vec3(0,1,0)));
        float x=dot(q,direction),y=dot(q,cross(right,direction)),z=dot(q,right);
        vec2 st=vec2(.6+atan(z,x*cos(elevation)-y*sin(elevation))*.159155,
          .5-asin(clamp(x*sin(elevation)+y*cos(elevation),-1.,1.))*.31831);
        vec4 e=texture2D(photo,st);
        vec3 radiance=e.rgb*(255./256.)*exp2(e.a*255.-128.);
        vec3 light=mix(ground,mix(low,mid,smoothstep(.0,.45,q.y)),smoothstep(-.25,.04,q.y));
        gl_FragColor=vec4(radiance*power*tint*(.65+.55*sqrt(light))+light*.15,1.);
      }`});
  const sky=new T.Scene(),box=new T.BoxGeometry(4,4,4);
  sky.add(new T.Mesh(box,m));
  const pm=new T.PMREMGenerator(r);
  stage.env?.dispose();
  stage.env=pm.fromScene(sky,.015,.1,10,{size:256});
  scene.environment=stage.env.texture;
  pm.dispose(); box.dispose(); m.dispose();
}
