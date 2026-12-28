// The Eye follows the chin for two knocks, then climbs to the bridge of the nose.
{
  const ease=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
  const rest={}, spot={};
  const pulse=(t,a,b,c)=>ease(a,b,t)*ease(c,b,t);
  LEVEL.sleeper=function(t,lit,fade=0){
    const first=(lit-EYE.knocks[0])*EYE.wake, second=(lit-EYE.knocks[1])*EYE.wake;
    const third=(lit-EYE.knocks[2])*EYE.wake, strength=ease(.85,0,fade);
    const twitch=strength*(pulse(first,0,.095,.46)-.42*pulse(first,.24,.46,.88));
    const swat=strength*pulse(second,0,.38,1.12);
    const check=strength*pulse(third,0,.12,.49), hush=strength*ease(0,.17,third);
    const breath=(2*ease(-.94,.83,Math.sin(t*1.52))-1)*(1-hush);
    rest.breath=breath;
    rest.twitch=twitch;
    rest.swat=swat;
    rest.hush=hush;
    rest.x=-.5+.13*breath+.66*twitch+.69*swat+.91*check;
    rest.y=5.1+.55*breath+.59*twitch+.93*swat+1.12*check+.55*hush;
    rest.roll=-.43+.041*breath-.19*twitch+.25*swat-.17*check+.14*hush;
    rest.yaw=-.32+.12*twitch-.15*swat+.13*hush;
    rest.pitch=.045-.15*twitch+.08*swat-.18*check+.07*hush;
    rest.size=1.48;
    return rest;
  };
  LEVEL.wakeAt=function(){
    const lit=orb.mode==='fire'?Math.min(1,orb.t/EYE.wake):boss.lit||0;
    const h=LEVEL.sleeper(now,lit), k=ease(.56,.73,lit);
    // Rotate the two contact points in the neck's YXZ order.
    const x=-.3*(1-k), y=-1.65+2.04*k, z=2.74-.46*k;
    const a=x*Math.cos(h.roll)-y*Math.sin(h.roll), b=x*Math.sin(h.roll)+y*Math.cos(h.roll);
    const c=b*Math.sin(h.pitch)+z*Math.cos(h.pitch);
    spot.x=boss.x+20*(h.x+h.size*(a*Math.cos(h.yaw)+c*Math.sin(h.yaw)));
    spot.y=GROUND_Y-20*(h.y+h.size*(b*Math.cos(h.pitch)-z*Math.sin(h.pitch)));
    spot.z=-5.51+h.size*(c*Math.cos(h.yaw)-a*Math.sin(h.yaw))+.48;
    return spot;
  };
}
