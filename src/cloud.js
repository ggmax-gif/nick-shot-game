// When the game runs as a Claude artifact, two things can be saved with the page, where only its owner and editors can read them:
// the owner's own match reports, which are saved by themselves, and a player's answers, only when that player presses Send.
// Anywhere else this does nothing. The owner's reports wait on the device until they are saved.
const KEY = 'nickshot-unsent';
let spare = null;                                    // the same list, while the device refuses to store it
const read = () => { if (spare) return spare; try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; } catch { return []; } };
const write = a => { a = a.slice(-60); try { localStorage.setItem(KEY, JSON.stringify(a)); spare = null; } catch { spare = a; } };
const name = at => at.replace(/[^\w-]/g, '-');

let matches = null, answers = null, busy = false;
export async function connect() {
  const use = globalThis.claude?.use; if (!use) return false;
  const [db, user] = await Promise.all([use('db'), use('user')]), id = db && user && await user.id(); if (!id) return false;
  answers = db.collection(`reports/${id}/answers`);
  if (await user.isOwner()) { matches = db.collection(`reports/${id}/matches`); flush(); }
  return true;
}
export const canSend = () => !!answers;              // signed in to Claude; people outside the owner's organization are still refused when they send
export async function sendAnswers(text) { const at = new Date().toISOString(); try { return await Promise.race([answers.doc(name(at)).set({ text, at }).then(() => true), new Promise(r => setTimeout(r, 12000, false))]); } catch { return false; } }      // a database that does not answer counts as a no
export function save(line) { write([...read(), { line, at: new Date().toISOString() }]); flush(); }
async function flush() {                             // one at a time, oldest first; what fails is tried again after the next match
  if (!matches || busy) return; busy = true;
  try { for (let a = read(); a.length; a = read()) { await matches.doc(name(a[0].at)).set(a[0]); write(read().slice(1)); } } catch { /* kept for later */ }
  busy = false;
}
