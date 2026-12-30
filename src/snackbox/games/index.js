// The games on the Snackbox menu. How to add one: src/snackbox/README.md
//
// host and phone are only downloaded when the game is picked, so a new game
// does not slow the others down.
export const GAMES = [
  {
    id: 'fighter',
    name: 'Smashbox',
    blurb: 'Knock everyone off the stage. Last one standing wins.',
    cover: '/snackbox/fighter.png',
    min: 2, // players needed
    bots: true, // computer players can fill in
    host: () => import('./fighter/host.js'),
    phone: () => import('./fighter/phone.js'),
  },
];
export const gameById = (id) => GAMES.find((g) => g.id === id);
