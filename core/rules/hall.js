// The music hall (Arnaud, 2026-12-27: "they should play at the beginning of each level", "when we close to it we hear them play"). At the very start of the road, left of the town, stands a hall where everybody who is free already plays: on every floor the musicians of the floors below. On the ground floor it stands empty and silent, with only the microphone on its stage: that is where the band was taken from (Arnaud, 2026-12-30: "should we not display the empty philarmony on ground floor too?").
// LEVEL.hall: true where it stands. The road then begins 465 pixels further left, and nothing else of the level moves. Only the view (view/hall.js) and the music ask for it: it changes no rule.
// START: where the road begins without it. What is counted from there, like the trees that saved games know by their place, stays where it is.
const START = WORLD.min, HALL = LEVEL.hall ? {at: -735, half: 165, room: 465, full: 200, hears: 430} : null; // at: its middle. half: how far to each side nothing else may stand. full, hears: within so many pixels of the middle it is heard as loud as it gets, and heard at all
const YARD = 700 + (HALL?.room || 0), LEFT = -545 - (HALL?.room || 0); // YARD: how far the town reaches to the left. LEFT: an invisible wall. The view keeps it at the left edge of the screen, so no one can walk out of sight
if (HALL) WORLD.min -= HALL.room;
/** the musicians who stand in the hall */
const hallPlayers = () => HALL ? TWELVE_UP.slice(0, placeOf() - 1) : [];
/** at night, under a red moon and while the boss is awake they rest */
const hallPlays = () => hallPlayers().length > 0 && !awake() && clock.part !== 'night';
/** how close you are to a hall that plays, 0 to 1 */
const hallNear = () => !hallPlays() ? 0 : clamp((HALL.hears - Math.abs(p.x - HALL.at)) / (HALL.hears - HALL.full), 0, 1);
