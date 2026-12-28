// Worn plaster, wood grain, woven cloth, stone, tiles and brass for the solid material, before light and shadow.
// A level uses it as SURFACES.still.colour in its areas.js. It reads tex/detail.png, which every level already loads: one more
// texture read, no file, no memory. Shared house models label their timber, stone, tile and brass (KINDS in view/mat.js);
// a level whose houses are all enamel says the finish in the spare fraction of the kind (level 2's glb.js).
export const GRAIN = `{
      int surface = ki==0 ? int(vK*32.) :
        ki==4 ? 1 : ki==5 ? 2 : ki==9 ? 5 : ki==3||ki==6||ki==20 ? 6 :
        ki==1||ki==2||ki==17 ? 7 : 0;
      // Differentiate the continuous model coordinates before choosing a face.
      vec3 dx=dFdx(vP), dy=dFdy(vP);
      float planeOffset=dot(vP,vN0);
      float bend=fwidth(planeOffset);
      float footprint=max(length(dx),length(dy));
      float relief=(1.-smoothstep(10.4,11.1,-vWP.z))*(1.-smoothstep(.045,GRAIN_END,footprint)); // metres in one point of the picture
      if(surface>0 && relief>0.){
        vec3 n=abs(vN0);
        vec3 U=n.x>max(n.y,n.z)?vec3(0,0,1):vec3(1,0,0);
        vec3 V=n.y>max(n.x,n.z)?vec3(0,0,-1):vec3(0,-1,0);
        bool wall=surface==8;
        if(wall) surface=1;
        if(surface==9 || surface==10){
          float tilt=surface==9 ? .447 : -.447;
          U=vec3(.894,-tilt,0.);
          V=vec3(-tilt,-.894,0.);
          surface=2;
        }else if(surface==3 || (surface==2 && n.y>max(n.x,n.z))){
          vec3 swapAxis=U; U=V; V=swapAxis;
        }
        bool wood=surface>=2 && surface<=4;
        vec2 uv=vec2(dot(vP,U),dot(vP,V));
        if(wall) uv.x=vWP.x;
        vec2 du=vec2(dot(dx,U),dot(dx,V)), dvp=vec2(dot(dy,U),dot(dy,V));
        vec2 pixel=abs(du)+abs(dvp);
        float fine=1.-smoothstep(.011,.041,max(pixel.x,pixel.y));
        float patchiness=0., wear=0.;
        float layer=surface==1 ? 3. : wood ? 4. : surface==5 ? 8. : surface==7 ? 1. : ki==6 ? 5. : 2.;
        vec2 scale=surface==1 ? vec2(.22,.13) : wood ? vec2(.19,.055) :
                   surface==5 ? vec2(.145) : vec2(.235);
        if(wood){
          // Bend the fibres around isolated oval knots. The 8 m walk uses
          // sixteen boards with their ends back from the kerb.
          float board=floor(uv.x*2.);
          float seed=fract(board*.618+.31);
          vec2 knot=vec2(fract(uv.x*2.)-.5,fract(uv.y*.42+seed)-.5);
          knot.x+=(seed-.5)*.49;
          float curl=max(0.,1.-dot(knot*vec2(4.,6.),knot*vec2(4.,6.)));
          uv.x+=.63*knot.x*curl*curl;
          wear-=.34*smoothstep(.64,.99,curl)*(1.-smoothstep(.034,.12,pixel.y));
          if(surface==4){
            float edge=abs(fract(uv.x*2.)-.5);
            wear+=.18*(seed-.5)+.24*smoothstep(.37,.48,edge)
                  -.32*smoothstep(1.63,1.96,abs(vP.z));
          }else{
            // End grain takes more stain. Worn bevels catch a lighter line.
            float along=abs(dot(vN0,V));
            wear+=.17*(1.-smoothstep(.73,.98,max(n.x,max(n.y,n.z))))-.2*along;
            if(ki==0 && fract(vK*32.)>0.){
              float bounds=fract(vK*32.)*64.;
              float centre=fract(bounds)*8.;
              float across=(surface==3?vP.y:vP.x)-centre;
              float toEdge=floor(bounds)/256.-abs(mod(across+4.,8.)-4.);
              wear+=.37*(1.-smoothstep(.004,.033,toEdge))*(1.-smoothstep(.015,.048,pixel.x));
            }
          }
        }
        // One mip-filtered sample, including on phones. Its two slope
        // channels drive the normal and the third holds the painted grain.
        vec3 texel=textureGrad(uDetail,vec3(uv*scale,layer),du*scale,dvp*scale).rgb;
        float grain=texel.b-.496;
        vec2 slope=texel.rg*2.-1.;
        float rub=0.;
        if(surface==1){
          // Pale trowel marks over narrow vertical water stains.
          float run=sin(uv.x*14.+sin(uv.x*6.)+.25*sin(uv.y*3.));
          // Timber header and the two sills of a four-metre wall bay.
          float fall=(wall ? 3.8 : 2.58)-vP.y;
          if(wall && vP.y<2.27 && abs(abs(vP.x)-1.13)<.28) fall=2.27-vP.y;
          float under=(1.-smoothstep(.0,.69,fall))*step(0.,fall);
          float crack=abs(sin(uv.x*3.+.16*sin(uv.y*9.)+.36*sin(uv.y*4.))+grain*1.6);
          patchiness=grain*6.3+.11*smoothstep(.01,.055,grain)
                    -.23*max(0.,run)*under
                    -.29*fine*(1.-smoothstep(.0,.068,crack))*smoothstep(.35,.85,run);
          rub=.74;
        }else if(wood){
          patchiness=grain*(surface==4 ? 1.94 : ki==5 ? 3.65 : 4.9)+wear;
          rub=surface==4 ? .12 : .32;
        }else if(surface==5){
          vec2 thread=1.-smoothstep(vec2(.011),vec2(.022),pixel);
          vec2 weave=sin(uv*vec2(129.,119.)+slope*.85);
          float fold=sin(uv.x*10.+.47*sin(uv.y*5.));
          patchiness=grain*3.6+.088*dot(thread,weave)+.075*fold;
          slope+=.16*thread*weave+vec2(.20*fold,0.);
          rub=.36;
        }else{
          // A flat brick or slate has a constant plane offset. On rounded
          // columns the interpolated normals would turn this into stripes.
          float piece=surface==7 ? 0. : sin(planeOffset*23.)*(1.-smoothstep(.0001,.001,bend));
          patchiness=grain*(surface==7?3.5:ki==6?3.75:3.95)+.13*piece;
          rub=surface==7?.36:ki==6?.6:.26;
        }
        float weight=relief*(.65+.35*fine);
        // Keep the bevels and narrow grooves of the original finish visible.
        float fleck=clamp(patchiness+fine*(gLight-1.)*.95,-.47,.54);
        diffuseColor.rgb*=1.+weight*fleck;
        // Limit the gloss of raised fibres so tiny slopes cannot flash white.
        float polish=surface==7 ? .29 : .44;
        gA.w=mix(gA.w,clamp(gA.w-fleck*.38-grain*.65,polish,.97),weight);
        gBump+=weight*rub*(U*slope.x+V*slope.y);
      }
    }`;
