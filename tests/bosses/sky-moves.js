// Isolated gestures for the workshop, including both outcomes of the slap.
function onCrown(escape, hits=0) {
  devBoss(3);
  boss.hits=hits;
  p.x=boss.x-40;
  p.y=GROUND_Y-HAIR.high;
  p.vy=0;
  p.on=boss.ledges[0];
  p.ground=true;
  feelAround();
  if(escape)p.x=boss.x+46;
}
MOVES = {
  idle: () => kingMode('idle',9),
  fist: windFist,
  stuck: () => { windFist(); kingBlow(); },
  tug: () => {
    windFist();
    kingBlow();
    boss.t=TUNE.boss.tug;
    boss.slammed=0;
    p.x=boss.x+boss.face*158;
    p.y=GROUND_Y-armAt(p.x);
    p.vy=0;
    p.ground=true;
  },
  curl: chargeCurl,
  slap: () => onCrown(false),
  miss: () => onCrown(true),
  crooked: () => onCrown(true,1),
  final: () => onCrown(true,2),
  change: () => { boss.hits=LEVEL.hits[boss.phase-1]-1; hitCore(); },
  wake: () => { calmBoss(); boss.lit=1; wakeBoss(); }
};
