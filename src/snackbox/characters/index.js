// Order here is the order on the character select screen. Import yours and add it to the list.
import bones from './bones.js';
import nix from './nix.js';
import boulder from './boulder.js';
import hexley from './hexley.js';
import gloop from './gloop.js';
import knight from './knight.js';
import boo from './boo.js';
import pinch from './pinch.js';

export const CHARACTERS = [bones, nix, boulder, hexley, gloop, knight, boo, pinch];
export const charById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
