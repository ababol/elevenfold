// Level order. Lay out the gaps at Sella's depth, then move each player
// back along the sightline. The rise is the height of the mossy seat.
// Row zero sits on the level lawn. Turn is yaw in radians, positive to our right.
// The last column locates the lamp at the same reference depth as u.
function bank(tall,rows){
  const lens=tall?12:8.95, centre=tall?2.66:0;
  return rows.map(([u,z,y,turn,row,ratio,lamp])=>{
    const distance=(lens-z)/(lens-2.225);
    return {u,ratio,x:centre+u*distance,z,y,turn,row,scale:ratio*distance,lamp};
  });
}
export const wide=bank(false,[
  [-3.78,1.94,0,.62,0,.89,-3.77],
  [.08,1.12,0,-.32,0,.865,0.33],
  [1.16,1.28,0,-.43,0,.87,1.26],
  [2.26,1.63,0,-.57,0,.875,2.52],
  [4.1,2.1,0,-.74,0,.9,3.8],
  [-4.56,.31,.52,.62,1,.71,-4.1],
  [-3.06,-.57,.58,.34,1,.68,-3.39],
  [-.52,-1.23,.62,-.13,1,.67,-0.23],
  [.73,-1.44,.67,-.24,1,.66,0.77],
  [2.1,-1.09,.61,-.3,1,.68,2.0],
  [3.4,-.54,.59,-.41,1,.695,3.31],
  [4.69,.36,.52,-.72,1,.7,4.52]
]);
export const tall=bank(true,[
  [-.98,1.11,0,.39,0,.61,-0.79],
  [1.875,1.94,0,-.78,0,.62,1.93],
  [-1.89,2.03,0,.79,0,.62,-1.82],
  [-1.42,-.38,.52,.56,1,.52,-1.58],
  [-.69,-1.19,.6,.18,1,.5,-0.97],
  [1.65,-.34,.58,-.73,1,.51,1.12],
  [.79,-1.06,.68,-.27,1,.5,0.855],
  [-1.95,-1.72,.87,.72,2,.48,-2.05],
  [-1.11,-2.62,1.04,.36,2,.47,-1.365],
  [-.52,-3.04,1.21,.09,2,.46,-0.57],
  [1.21,-2.63,1.15,-.43,2,.47,0.985],
  [1.97,-1.69,.89,-.71,2,.48,2.085]
]);
