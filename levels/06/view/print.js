// The third part of the boss fight: the world as an old woodblock print. Flat tones, thick ink lines, paper with fibres, a red moon. It is added to the last pass of the picture (screen.js).
//   const print = woodblock(screen);  print.spread: x = how far it has spread, 0 to 1; y, z = from where on the screen; w = height / width.  print.moon: where the red moon stands, and its size
import * as T from 'three';
const HELPERS = `uniform vec4 print_;uniform vec3 disc;
      float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      float tone(vec2 q){vec3 c=min(texture2D(t,q).rgb,vec3(2.));return sqrt(dot(c,vec3(.3,.55,.15))*exposure);}
      vec3 print(vec3 c,vec2 q){float d=lin(texture2D(depth,q).r);float fine=smoothstep(40.,18.,d);vec2 o=(finer>0.?vec2(dFdx(v.x),dFdy(v.y))*.75:px)*mix(1.35,1.,fine);/* phones: the scene has fewer points than the screen, the lines stay as thin */float e=0.,g=0.;for(int i=0;i<4;i++){vec2 k=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(1,1):vec2(1,-1);float a=lin(texture2D(depth,q+k*o).r),b=lin(texture2D(depth,q-k*o).r);e=max(e,abs(a+b-2.*d)/d);g=max(g,abs(tone(q+k*o)-tone(q-k*o)));}
        float line=max(smoothstep(.012,.04,e)*smoothstep(260.,60.,d),smoothstep(mix(.16,.34,fine),mix(.42,.7,fine),g)*.8),fib=nn(q*vec2(900.,60.)*vec2(1.,print_.w))*.5+nn(q*vec2(70.,1100.)*vec2(1.,print_.w))*.5;
        vec3 cream=vec3(.90,.82,.66),ink=vec3(.075,.07,.11),r;
        if(d>250.){float y=q.y;r=mix(vec3(.86,.55,.38),cream,smoothstep(.34,.56,y));r=mix(r,vec3(.47,.58,.62),smoothstep(.62,.80,y+.03*nn(q*vec2(5.,2.))));r=mix(r,vec3(.13,.19,.36),smoothstep(.80,.97,y+.05*nn(q*vec2(4.,1.)+3.)));float m=length((q-disc.xy)*vec2(1.,print_.w))-disc.z;r=mix(r,vec3(.74,.17,.12)*(1.-.12*fib),smoothstep(.0015,-.0015,m));line=0.;}
        else{float l=dot(c,vec3(.3,.55,.15)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),s=(mx-mn)/(mx+.02),b=floor(clamp(l*1.45+.04*(fib-.5),0.,.999)*5.)/4.;vec3 cold=b<.2?mix(vec3(.05,.05,.085),vec3(.13,.17,.30),smoothstep(.028,.06,l)):b<.45?vec3(.23,.34,.50):b<.7?vec3(.45,.58,.62):b<.9?vec3(.72,.74,.64):cream,hue=c/(mx+.001);
          vec3 warm=mix(vec3(.62,.16,.11),vec3(.93,.66,.30),smoothstep(.35,.8,hue.g))*(.55+.5*min(1.,b+.25));float w=smoothstep(.02,.22,c.r-c.b)*smoothstep(.25,.5,s);r=mix(cold,warm,w);r=mix(r,r*.6+cream*.32,smoothstep(30.,120.,d)*.75);}
        r*=.93+.1*fib;return mix(r,ink,clamp(line,0.,1.));}
`, SPREAD = `if(print_.x>0.){vec2 g=(v-print_.yz)*vec2(1.,print_.w);float n=nn(v*vec2(9.,9.*print_.w))*.5+nn(v*vec2(31.,31.*print_.w))*.2,f=print_.x*1.17-length(g)-n*.32*min(1.,print_.x*4.);if(print_.x>1.)f=length(g)+.15*(n-.35)*min(1.,(print_.x-1.)*9.)-1.25*(print_.x-1.);else if(print_.x==1.)f=1.;vec3 k=f>0.?print(c,v):c;float wet=smoothstep(-.007,.002,f)*smoothstep(.027+.018*n,.007,f)*smoothstep(0.,.07,print_.x)*.72;c=mix(k,vec3(.06,.055,.09),wet);}
`, LAST = 'c+=(fract(sin(dot(gl_FragCoord.xy';
export function woodblock(screen) {
  const m = screen.last, spread = new T.Vector4(0, 0.5, 0.4, 0.6), moon = new T.Vector3(0.74, 0.74, 0.055); m.uniforms.print_ = {value: spread}; m.uniforms.disc = {value: moon};
  m.fragmentShader = m.fragmentShader.replace('void main(){', HELPERS + 'void main(){').replace(LAST, SPREAD + LAST); m.needsUpdate = true; return {spread, moon};
}
