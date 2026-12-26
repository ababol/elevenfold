// The Great Threshing: where Old Barley's fight takes place once the stone floor has torn itself loose (parts 2 and 3).
// stage: x (the middle of the walking line), lift 0 to 1 (how far the plain has sunk), turn (how far the plain has turned round it, radians), spin (radians a second), storm 0 to 1.
let stage = {on: false, x: 0, lift: 0, turn: 0, spin: 0, storm: 0};
const RIM = 292; // half the walking line, in px
