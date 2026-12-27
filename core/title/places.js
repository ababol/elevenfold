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
// Who sits low is in front; who stands (Anselm, Lorn, Nerys) is behind, without a stump.
export const wide=bank(false,[
  [-3.78,1.94,0,.62,0,.89,-3.77], // 1 Linnea, guitar
  [3.52,-.9,0,-.4,1,.70,3.3], // 2 Anselm, accordion
  [.36,1.12,0,-.32,0,.865,.5], // 3 Oona, flute
  [1.4,1.28,0,-.43,0,.86,1.42], // 4 Old Ivo, hand drums
  [4.28,1.9,0,-.74,0,.88,4.0], // 5 Nuri, handpan
  [2.78,1.5,0,-.45,0,.84,2.7], // 6 Hanae, koto
  [-3.06,-.57,.5,.34,1,.68,-3.39], // 7 Ezra, trumpet
  [-.6,-1.23,0,-.05,1,.70,-.2], // 8 Lorn, double bass
  [.84,-1.44,.64,-.24,1,.66,.86], // 9 Clavis, celesta
  [-4.62,.31,.45,.62,1,.70,-4.1], // 10 Madame Soie, cello
  [2.0,-1.09,.55,-.3,1,.68,2.0], // 11 Rowan, French horn
  [4.78,-.2,0,-.72,1,.72,4.55] // 12 Nerys, voice
]);
export const tall=bank(true,[
  [-.98,1.11,0,.39,0,.61,-.79],
  [.42,-3.0,1.0,-.1,2,.47,.55],
  [-1.89,2.03,0,.79,0,.62,-1.82],
  [-1.42,-.38,.52,.56,1,.52,-1.58],
  [-.69,-1.19,.6,.18,1,.5,-.97],
  [1.72,.2,.34,-.5,1,.54,1.93],
  [.79,-1.06,.62,-.27,1,.5,.855],
  [-1.95,-1.72,.80,.72,2,.48,-2.05],
  [-1.2,-2.62,1.04,.36,2,.47,-1.365],
  [-.45,-3.04,1.16,.09,2,.46,-.57],
  [1.2,-2.63,1.1,-.43,2,.47,1.12],
  [1.95,-1.9,.85,-.71,2,.48,2.085]
]);
