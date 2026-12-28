// Each blushing curl carries one white core and three finer blue forks.
import * as T from 'three';
import {smooth} from './kit.js';

export function storm(root){
  const step={value:CURLS.map(()=>new T.Vector4())}, pulse={value:CURLS.map(()=>new T.Vector3())};
  const arc=new T.InstancedMesh(new T.PlaneGeometry(1,2,32,1),new T.ShaderMaterial({
    uniforms:{ledge:step,timing:pulse},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec4 ledge[${CURLS.length}];
      uniform vec3 timing[${CURLS.length}];
      varying vec2 stroke;
      float seed,phase;
      float jitter(float k){
        return fract(sin(k*127.1+seed*311.7)*43758.5453)-.5;
      }
      // Shared attachment points keep the forks rooted when the path changes.
      float path(float x){
        float i=x*32.;
        return .24*sin(11.*x+.45+phase)+.128*sin(26.*x-phase)+.194*jitter(i)
          +.22*jitter(floor(i*.25)+91.)-.31*x;
      }
      void main(){
        vec4 curl=ledge[gl_InstanceID/4];
        vec3 pulse=timing[gl_InstanceID/4];
        float id=float(gl_InstanceID%4);
        seed=pulse.x+curl.y*17.;
        phase=float(gl_InstanceID/4)*2.1;
        float t=uv.x;
        float start=id<1.5?.21875:id<2.5?.53125:.8125;
        if(phase>.5)start=id<1.5?.125:id<2.5?.40625:.71875;
        float u=min(t,pulse.y);
        vec2 p=vec2(u*curl.z,path(u));
        float w=1.+.53*jitter(32.*u+52.);
        vec2 across=vec2(0.,1.);
        if(id>.5){
          float side=id>1.5&&id<2.5?-1.:1.;
          float end=clamp(7.*(pulse.y-start),0.,1.);
          float f=t*end;
          across=normalize(vec2(-side,.78));
          float d=.18*sin(8.*f+id)+.103*jitter(32.*t+id*57.);
          p=vec2(start*curl.z,path(start))+vec2(.83,side*1.14)*f
            +across*d*smoothstep(0.,.18,f);
          w=(.58-.4*t)*end;
        }
        float head=1.-smoothstep(.0,.13,abs(u-pulse.y));
        if(id<.5)w*=(1.+.42*head)*smoothstep(0.,.128,u)*(1.-smoothstep(.93,1.,u));
        w*=pulse.z;
        across*=.67*position.y*w;
        p+=across;
        stroke=vec2(position.y,w);
        p.x*=curl.w;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(curl.xy+p,-.055,1.);
      }`,
    fragmentShader:`
      varying vec2 stroke;
      void main(){
        float d=abs(stroke.x);
        float white=1.-smoothstep(.065,.142,d);
        float rim=1.-smoothstep(.205,.395,d);
        float halo=(1.-smoothstep(.16,1.,d))*.42;
        vec3 blue=mix(vec3(.27,.44,1.77),vec3(.008,.025,.355),rim);
        vec3 c=mix(blue,vec3(3.2,3.8,4.),white);
        gl_FragColor=vec4(c,max(halo,rim)*smoothstep(.01,.17,stroke.y));
      }`
  }),4*CURLS.length);
  arc.frustumCulled=false;
  arc.visible=false;
  root.add(arc);
  return (b,s,t,cloud,lod,quiet)=>{
    const duration=TUNE.boss.bolt;
    let count=0;
    for(let i=0;i<CURLS.length;i++){
      const age=kingShock(b,i);
      if(age<0||age>=duration)continue;
      const curl=s.curlSteps[i], sign=Math.sign(CURLS[i][0]), tight=s.curlState[i].y;
      step.value[count].set(curl.x-curl.z*sign*.46,curl.y-.48-.62*tight,curl.z*.91,sign);
      const seed=quiet?7:Math.floor(age/.076);
      const size=(quiet?.86:1)*smooth(duration,duration-.07,age);
      pulse.value[count++].set(seed,quiet?1:.08+.92*smooth(0,.1,age),size);
    }
    arc.count=count*4;
    arc.visible=count>0;
  };
}
