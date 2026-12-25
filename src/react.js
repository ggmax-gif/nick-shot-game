// How a player takes the end of a rally, when the match goes on. Only the drawing uses it.
// Nothing here is random: the choice follows from the score and the length of the rally, so it cannot change a match, and both devices of an online match show the same.
// For each ending: what fits, and after the bar what comes instead when the same thing has been shown twice running. The poses are in character.js.
const TAKES = {
  won: [['win']],                          // with a good shot: the player's own win pose
  gift: [['fist', 'nod']],                 // the other one missed, or hit the tin or out
  fault: [['head', 'strings']],            // and the one who did
  beaten: [['clap', 'salute']],            // the shot was too good
  struck: [['hand', 'head']],              // the ball hit you
  let: [['shrug', 'hand']],
  given: [['nod'], ['fist']],              // a stroke for you
  against: [['ask'], ['shrug']],
  spent: [['knees']],
};
export const SPENT = { rally: 10, energy: 0.2 };      // hands on the knees: hits in the rally, and what is left of the stamina bar
const GOOD = ['winner', 'nick', 'super'];

// won: did this player win the rally; reason: that of the 'point' event, or 'let'
export function ending(won, reason, rally, energy) {
  if (reason === 'let') return 'let';
  if (reason === 'stroke') return won ? 'given' : 'against';
  if (rally >= SPENT.rally && energy < SPENT.energy) return 'spent';
  return GOOD.includes(reason) ? won ? 'won' : 'beaten' : won ? 'gift' : reason === 'body' ? 'struck' : 'fault';
}
// was: the last two reactions of this player, the newest first. own, other: points. Never the same three times running if something else fits.
export function choose(end, was, own, other, rally, instead = end) {
  let n = Math.imul(own * 53 + other * 1009 + rally * 7919 + 1, 0x9e3779b1); n = Math.imul(n ^ n >>> 15, 0x85ebca6b); n = (n ^ n >>> 13) >>> 0;      // stirred well, or neighbouring scores would give the same
  for (const list of [...TAKES[end], ...TAKES[instead]]) { const fit = list.filter(r => r !== was[0] || r !== was[1]); if (fit.length) return fit[n % fit.length]; }
  return TAKES[end][0][0];
}
