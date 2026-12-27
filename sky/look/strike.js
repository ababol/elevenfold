// Fixed-camera regression shot. One return stroke. Use the same cloud
// and bolt shaders as the pitch artists, including the mirror pass.
const item=(id,x,y,z,s=1,ry=0)=>({m:'own/'+id,at:[x,y,z],s,ry})
export const strike={
  still:.9, shadow:17,night:.48,
  camera:{pos:[0,3.55,17.4],look:[0,2.38,0],fov:34.5},
  look:{
    sky:['#153542','#315969','#a1b5b4'],clouds:0,envPower:.39,
    sun:{dir:[-.46,.69,.32],color:'#ffdfb6',power:1.75},
    fill:{sky:'#abc5e8',ground:'#846671',power:.93},
    fog:{near:21,far:74,color:'#72958e'},bloom:{strength:.25,threshold:1}
  },
  items:[
    {...item('orbit-road',0,0,0),s:[1.35,1,1]},item('orbit-gate',-6.57,.46,-2.14,1.04,.21),
    item('threshing-tower',-9.17,0,-.32,.93,.12),
    item('orbit-lamp',-4.45,.06,1.71,1.24),item('orbit-lamp',4.04,.06,1.71,1.2),
    item('orbit-midge',5.49,3.04,-.35,1.08,-.52),
    item('orbit-midge',7.85,4.23,-.27,.85,-.35)
  ],
  canals:[{kind:'still',y:-.23,area:[-32,2.05,32,8.85],deep:'#164456',rough:.11,mirror:.55}],
  people:[{name:'sella',at:[-1.82,.01,.3],do:{wind:.72,yaw:1.31,aim:[1,-.28],drawn:.6}},
    {name:'archer-mei',at:[-6.6,.46,-1.35],do:{face:1}}],
  async extra(ctx){
    const [{storm},{bolt,impact,strikeLight,ease}]=await Promise.all([
      import('../eye/cloud.js'),import('../olympus/bolt.js')
    ])
    const {T,stage,add}=ctx
    const {pulse}=await storm(ctx)
    const foot=[1.36,.06,.47], start=[3.04,7.44,-.64]
    const stroke=bolt(ctx,start,foot,.061,224,4)
    const hit=impact(ctx,foot,.72)
    const key=strikeLight(ctx,1.34,2.21,.83)
    key.color.set('#66caff')
    key.angle=1.38
    const plasma=add(new T.PointLight('#55dfff',0,7,1.6))
    plasma.position.set(1.37,.82,.39)
    // Ease the sky and water back to the same phase at the loop seam.
    for(const {a} of stage.actors)a.blinks=false
    stage.tick=t=>{
      stage.uT.value=2+.37*(1-Math.cos(Math.PI*t))
      const charge=ease(t,.20,.89)*(1-ease(t,.91,1.55))
      // Charge the cloud first. The stroke leads its reflected light by a frame.
      const flash=ease(t,.6667,.9)*(1-ease(t,.92,1.22))
      const tail=ease(t,.65,.9)*(1-ease(t,.94,1.43))
      pulse.set(.33-.19*ease(t,.18,.88)*(1-ease(t,1.54,2)),.17,.08+.67*charge+.81*flash)
      stroke.set(flash*.91+.16*tail,ease(t,1.09,1.43))
      hit.set(flash*.66,ease(t,.97,1.21))
      const bounce=ease(t,.70,.91)*(1-ease(t,.92,1.22))
      key.intensity=29*bounce+2*tail
      plasma.intensity=4*flash+.54*tail
    }
  }
}
