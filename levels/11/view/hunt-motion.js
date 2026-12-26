// Movement of everybody in The Last Hunt. createMotion(THREE, J, kind) for 'page', 'setter', 'kite', 'boar', 'archer' -> {update(dt, s), reset(s)}
import {createMotion as monsters} from './hunt-monsters.js';
import {createMotion as archer} from './hunt-archer.js';
export const createMotion = (THREE, J, kind) => (kind === 'archer' ? archer : monsters)(THREE, J, kind);
