// Level order. Lay out the gaps at Sella's depth, then move each player
// back along the sightline. The rise is the height of the grassy bank.
// Row zero sits on the level lawn. Turn is yaw in radians, positive to our right.
function bank(tall,rows){
  const lens=tall?12:8.95, centre=tall?2.66:0;
  return rows.map(([u,z,y,turn,row,ratio,lamp])=>{
    const distance=(lens-z)/(lens-2.225);
    return {x:centre+u*distance,z,y,turn,row,scale:ratio*distance,lamp};
  });
}
export const wide=bank(false,[
  [-3.78,1.94,0,.62,0,.89,-1],
  [.08,1.12,0,-.32,0,.865,1],
  [1.4,1.28,0,-.43,0,.87,1],
  [2.78,1.63,0,-.57,0,.875,-1],
  [4.1,2.1,0,-.74,0,.9,-1],
  [-4.56,.31,.52,.62,1,.71,1],
  [-3.06,-.57,.58,.34,1,.68,-1],
  [-.52,-1.23,.62,-.13,1,.67,1],
  [.73,-1.44,.67,-.24,1,.66,1],
  [2.1,-1.09,.61,-.3,1,.68,-1],
  [3.4,-.54,.59,-.41,1,.695,-1],
  [4.69,.36,.52,-.72,1,.7,-1]
]);
export const tall=bank(true,[
  [-.98,1.11,0,.39,0,.61,.68],
  [1.875,1.94,0,-.78,0,.62,.68],
  [-1.89,2.03,0,.79,0,.62,1],
  [-1.42,-.38,.52,.56,1,.52,-1],
  [-.69,-1.19,.6,.18,1,.5,-1],
  [1.65,-.34,.58,-.73,1,.51,1],
  [.79,-1.06,.68,-.27,1,.5,.5],
  [-1.95,-1.72,.87,.72,2,.48,1],
  [-1.11,-2.62,1.04,.36,2,.47,-1],
  [-.52,-3.04,1.21,.09,2,.46,-1],
  [1.21,-2.63,1.15,-.43,2,.47,1],
  [1.97,-1.69,.89,-.71,2,.48,-1]
]);
