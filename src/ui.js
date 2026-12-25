// All HTML over the canvas: menus, match HUD, call-outs, cut-in and coach. Styles are in ui.css.
import { arrow } from './aims.js';
import { ADVICE, CAST, HEROES, BOSS, ROSTER, CUPS, ROUNDS, PRACTICE, INK, DARES, STARS, dressed, ladderFor, TUNES } from './const.js';
import { ASK } from './report.js';
import { usual } from './coach.js';
import { wantsHome } from './install.js';
import { t, lang, setLang, LANGS, dayName, span } from './lang.js';
import { load, won, cupOpen, kitOpen, kitOf, rungOpen, players, placeIn, dayKey, dailyBout, evenBout, shown, lastWeek, streak, starsOf } from './progress.js';
import { progress } from './dares.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const setText = (el, s) => { if (el.textContent !== s) el.textContent = s; };

/* ---------- drawn art ---------- */

const GLYPH = { // logo letters on a 100-high grid: [advance, path]
  N: [70, 'M0 0H25L43 50V0H70V100H46L27 48V100H0Z'], I: [28, 'M0 0H28V100H0Z'],
  C: [68, 'M13 0H55L68 14V38H41V25H28V75H41V62H68V86L55 100H13L0 86V14Z'], K: [84, 'M0 0H28V35L43 0H75L52 47L92 122H60L28 64V100H0Z'],
  S: [68, 'M13 0H55L68 14V34H41V24H28V37L56 44L68 56V86L55 100H13L0 86V66H28V76H41V62L12 55L0 43V14Z'],
  H: [70, 'M0 0H28V36H42V0H70V100H42V62H28V100H0Z'], T: [96, 'M-4 0H118L106 27H56V100H28V27H-4Z'],
};
const word = s => { let x = 0; return [...s].map(c => { const [w, d] = GLYPH[c] || [100]; x += w + 7; return d ? `<path transform="translate(${x - w - 7})" d="${d}"/>` : ''; }).join(''); };
// Two flat tones with a hard edge, the lettering version of cel shading
const cel = (id, a, b, h, at) => `<linearGradient id="${id}" x2="0" y1="${h[0]}" y2="${h[1]}" gradientUnits="userSpaceOnUse"><stop offset="${at}" stop-color="${a}"/><stop offset="${at}" stop-color="${b}"/></linearGradient>`;

function logo() {
  const A = 'transform="translate(10 6) scale(1.04)"', B = 'transform="translate(30 122) scale(1.1)"', ball = 'transform="translate(256 177) skewX(11)"';
  const layer = (c, w) => `<g stroke="${c}" stroke-width="${w}" fill="${c}"><use href="#lgA" ${A}/><use href="#lgB" ${B}/><circle r="55" ${ball}/></g>`;
  return `<svg class="logo" viewBox="0 0 500 336" role="img" aria-label="Nick Shot"><defs><g id="lgA">${word('NICK')}</g><g id="lgB">${word('SHOT')}</g>
  ${cel('lg1', '#fff', '#bfeaff', [0, 100], .57)}${cel('lg2', '#ffd23f', '#ff8a3c', [0, 100], .57)}<clipPath id="lgC"><circle r="51"/></clipPath></defs><g stroke-linejoin="round">
  <path d="M330 62L366 8L376 60L436 22L420 78L482 62L440 130L420 172L492 196L424 214L466 270L396 254L384 326L344 272L312 330L290 262L230 280L240 100Z" fill="#e8412c" stroke="${INK}" stroke-width="7"/>
  <g transform="translate(48 50) rotate(-6) skewX(-11)">
    <path d="M40 148L-24 160L40 170ZM40 184L-52 197L40 207ZM40 219L-10 227L40 236Z" fill="#fff" stroke="${INK}" stroke-width="5"/>
    ${layer(INK, 30)}${layer('#fff', 18)}<path d="M20 20H200L262 108L210 122H30ZM44 116H190V216H44ZM186 90H270L250 140H186ZM300 124H390V150H350V220H326Z" fill="${INK}"/>${layer(INK, 11)}
    <use href="#lgB" ${B} fill="url(#lg2)"/>
    <g ${ball}><circle r="51" fill="#23264a"/><g clip-path="url(#lgC)"><circle cx="-14" cy="-14" r="53" fill="#4a5296"/><path d="M-38 -14A40 40 0 0 1 -8 -40" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g><circle cx="4" cy="14" r="9.5" fill="#ffd23f"/><circle cx="28" cy="5" r="9.5" fill="#ffd23f"/></g>
    <use href="#lgA" ${A} fill="url(#lg1)"/>
    <path d="M58 250H296L286 281H50Z" fill="${INK}"/><text x="173" y="273.5" font-size="22" textLength="202" text-anchor="middle" fill="#fff" class="disp">ROOFTOP SQUASH</text>
  </g></g></svg>`;
}

// One inked head per hair style on a 100 x 100 tile. 'lines' replaces the full front outline so front and back hair read as one mass.
const HAIR = {
  spiky: { back: 'M20 66L4 62L14 50L0 36L18 34L10 14L30 20L34 2L50 13L68 0L70 18L92 10L84 32L100 38L86 50L96 64L80 66Z', front: 'M22 58L24 30L50 14L76 30L78 58L69 42L63 54L56 38L45 57L41 40L31 52L30 44Z', lines: 'M22 62L30 44L31 52L41 40L45 57L56 38L63 54L69 42L78 62M30 20L38 30M70 18L62 29', shine: 'M34 30L54 20L47 33ZM14 38L24 38L18 46ZM80 36L90 40L82 46Z', ears: 1 },
  twintails: { back: 'M24 34C6 14 -8 40 2 62C6 74 2 84 -4 92C14 90 24 70 22 50ZM76 34C94 14 108 40 98 62C94 74 98 84 104 92C86 90 76 70 78 50Z', front: 'M22 58C16 8 84 8 78 58L72 42L66 52L60 38L50 52L41 38L34 52L28 42Z', shine: 'M33 27C40 19 56 18 64 24L60 29C52 24 42 25 36 32ZM4 44C5 38 8 34 12 32L11 50ZM96 44C95 38 92 34 88 32L89 50Z' },
  pompadour: { back: 'M22 62V32H78V62Z', front: 'M22 60C22 48 20 40 17 32C10 14 22 2 42 1C62 -5 96 -2 97 14C98 26 84 30 80 38C78 46 78 52 78 60L72 41C60 35 42 35 28 41Z', lines: 'M34 38C27 26 30 14 42 9M47 36C42 26 46 16 58 12M61 36C59 28 64 20 78 17', shine: 'M24 20C26 12 32 8 38 7C32 13 28 20 28 28ZM54 6C66 3 80 4 87 10C76 9 64 9 56 11Z', ears: 1 },
  bob: { back: 'M18 76C10 40 16 10 50 10C84 10 90 40 82 76L66 82H34Z', front: 'M21 72C14 18 36 13 52 13C72 13 86 22 79 72L73 60C74 46 68 34 56 26C54 42 40 52 28 53L27 66Z', shine: 'M34 30C38 22 46 19 54 19L48 28C42 30 38 34 34 38ZM20 60L25 58V70L22 72Z' },
  long: { back: 'M10 104C16 70 10 8 50 8C90 8 84 70 90 104Z', front: 'M20 78C16 18 32 10 50 10C68 10 84 18 80 78L71 74L72 45H54L50 38L46 45H28L29 74Z', shine: 'M34 26C40 19 58 18 66 24L63 31C54 26 44 27 37 33ZM15 70L21 82L18 100H13ZM85 70L79 82L82 100H87Z' },
  topknot: { back: 'M58 6L76 -5L70 10ZM38 18C30 6 40 -5 52 -5C65 -5 71 8 62 18ZM25 58V32H75V58ZM44 0C52 3 58 9 59 16', front: 'M25 50C17 30 28 13 50 13C72 13 83 30 75 50L70 38C66 32 60 30 53 30C58 38 54 46 47 50C50 43 48 36 44 30C38 31 33 34 30 38Z', shine: 'M29 30C32 23 38 19 44 18L40 26ZM56 18C64 20 70 25 72 32L64 26Z', ears: 1 },
  braid: { back: 'M22 60C16 26 28 10 50 10C72 10 84 26 78 60ZM73 60C84 60 90 70 82 76C91 79 90 88 82 91C88 95 86 104 78 106L70 104C65 98 67 93 72 91C65 87 65 79 72 76C67 72 67 64 73 60ZM72 76L82 76M72 91L82 91', front: 'M23 60C16 27 29 11 50 11C71 11 84 27 77 60L74 46C70 42 66 37 63 31C60 40 54 46 47 48L48 40C43 45 37 48 31 48L27 62Z', shine: 'M33 28C39 20 56 17 65 24L62 30C53 25 43 26 36 33Z', ears: 1 },
};
const LOOK = { // brow heights [inner, outer], how far the lids drop, mouth
  kai: { brow: [50, 44], lid: 0, mouth: '<path d="M41 73C47 75 55 74 60 71C59 80 54 83 50 83C46 83 42 80 41 73Z" fill="#7a1420"/><path d="M42 74C48 76 54 75 59 72L58 76C53 78 47 78 43 77Z" fill="#fff" stroke="none"/>' },
  mei: { brow: [47, 46], lid: 0, mouth: '<path d="M43 75C47 79 53 79 57 75"/>' },
  bruno: { brow: [51, 45], lid: 3, mouth: '<path d="M41 78H55L61 74"/>', jaw: '28 78 40 87H60C72 78', heavy: 1 },
  sora: { brow: [47, 48], lid: 4, mouth: '<path d="M46 77H55"/>' },
  tariq: { brow: [49, 43], lid: 2, mouth: '<path d="M41 73C47 76 55 75 61 70C60 78 55 81 50 81C46 81 42 79 41 73Z" fill="#7a1420"/><path d="M42 74C48 77 55 76 60 71L59 75C54 78 47 78 43 77Z" fill="#fff" stroke="none"/><path d="M47 84.5H54L50.5 89Z" fill="#1a1530"/>' },
  mira: { brow: [47, 47], lid: 1, mouth: '<path d="M44 76C48 79 53 79 57 76"/>' },
  reina: { brow: [50, 44], lid: 3, mouth: '<path d="M43 77C48 78 53 77 58 73" stroke="#8a1238"/>' },
};
function face(id, kit = 0) {
  const c = dressed(id, kit), h = HAIR[c.style], { brow, lid, mouth, jaw = '31 76 50 89C69 76', heavy } = LOOK[id], y = 55 + lid;
  const eye = s => `<g transform="translate(50 0) scale(${s} 1)" stroke="none"><path d="M5 ${y}C9 ${y - 3} 17 ${y - 3} 20 ${y + 1}C20 66 16 69 12 69C8 69 5 65 5 ${y}Z" fill="#fff"/><path d="M7 ${y}H17V62C17 71 7 71 7 62Z" fill="${c.eye}"/><ellipse cx="12" cy="63" rx="2.2" ry="3.2" fill="${INK}"/><path d="M3 ${y + 1}C8 ${y - 4} 17 ${y - 4} 22 ${y + 2}L20 ${y + 4}C16 ${y} 9 ${y} 5 ${y + 2}Z" fill="${INK}"/><path d="M6 ${brow[0]}L20 ${brow[1]}" stroke="${INK}" stroke-width="${heavy ? 5 : 3}"/></g>`;
  const pair = (x, y, r, f) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 1}" fill="${f}"/><ellipse cx="${100 - x}" cy="${y}" rx="${r}" ry="${r + 1}" fill="${f}"/>`;
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">
  <path d="${h.back}" fill="${c.hair}"/>${c.style === 'twintails' ? pair(21, 34, 5, c.racket) : ''}
  <path d="M16 104C18 92 34 90 40 88H60C66 90 82 92 84 104Z" fill="${c.shirt}"/><path d="M40 80V90L50 97L60 90V80Z" fill="${c.skin}"/><path d="M38 88L50 100L62 88" stroke="${c.trim}" stroke-width="4"/>
  ${h.ears ? pair(25, 60, 5, c.skin) : ''}<path d="M26 44C25 62 ${jaw} 75 62 74 44C74 24 26 24 26 44Z" fill="${c.skin}"/>${eye(1)}${eye(-1)}<path d="M50 69L52 71" stroke-width="2"/><g stroke-width="2.4">${mouth}</g>
  <path d="${h.front}" fill="${c.hair}"${h.lines && !heavy ? ' stroke="none"' : ''}/><path d="${h.shine}" fill="${c.hair2}" stroke="none"/><path d="${h.lines || ''}"/>
  <g fill="#fff" stroke="none"><circle cx="40.5" cy="${y + 4.5}" r="2"/><circle cx="64.5" cy="${y + 4.5}" r="2"/></g></g></svg>`;
}

// Manga lettering: every letter gets its own size and tilt, then ink, rim and two-tone fill are stacked. '\n' starts a new line.
// Chinese and Japanese characters are taller, reach below the line and stand closer together.
const pen = document.createElement('canvas').getContext('2d');
const SIZE = [1.2, .98, 1.08, .96, 1.1, .97, 1.05], TILT = [-5, 3, -2, 4, -3, 2, -4];
let serial = 0;
function lettering(text, { top = '#ffd23f', low = '#ff8a3c', rim = '#fff', ink = INK, rise = 5 } = {}) {
  const { disp, tall, bold = 0 } = lang(), high = tall && span(text) > text.length, line = high ? 112 : 88, foot = high ? 14 : 0, thin = high ? .75 : 1; pen.font = `italic 900 100px ${disp}`;
  const id = 'L' + ++serial; let wide = 0, letters = '';
  text.split('\n').forEach((row, r) => {
    let x = r * 34;
    [...row].forEach((ch, i) => { const s = (i === row.length - 1 ? 1.14 : SIZE[i % 7]) ** thin; letters += ch === ' ' ? '' : `<text transform="translate(${x.toFixed(1)} ${(r * line - i * rise).toFixed(1)}) rotate(${TILT[(i + r) % 7]}) scale(${s})">${ch}</text>`; x += pen.measureText(ch).width * s * (ch === ' ' ? .8 : high ? 1.03 : .96) + (high && row[i + 1] === '!' ? 9 : 0); });
    wide = Math.max(wide, x);
  });
  const rows = text.split('\n').length, climb = Math.max(...text.split('\n').map(r => r.length)) * rise, up = Math.max(climb, 0);
  // The font is set inline because style rules do not reach through <use>
  return `<svg class="letters" viewBox="-24 ${-108 - up - foot} ${Math.ceil(wide + 60)} ${rows * line + Math.abs(climb) + 52 + foot * 2}" aria-hidden="true"><defs><g id="${id}" style="font:italic 900 100px ${disp}" stroke-linejoin="round">${letters}</g>${cel(id + 'f', top, low, high ? [-90, 12] : [-74, 0], .56)}</defs>
  <use href="#${id}" fill="${ink}" stroke="${ink}" stroke-width="34"/><use href="#${id}" fill="${rim}" stroke="${rim}" stroke-width="22"/><use href="#${id}" fill="${ink}" stroke="${ink}" stroke-width="${high ? 9 + bold : 13}"/><use href="#${id}" fill="url(#${id}f)"${high && bold ? ` stroke="url(#${id}f)" stroke-width="${bold}"` : ''}/></svg>`;
}

// Halftone: rows of dots that shrink downwards, used as a CSS mask so any colour can show through
function halftone(rows = 12, gap = 11) {
  let c = `<path d="M0 0H${gap}V5.5H0Z"/>`; // solid lip so the first row does not show gaps
  for (let r = 0; r < rows; r++) for (const x of r % 2 ? [gap / 2] : [0, gap]) c += `<circle cx="${x}" cy="${(r + .5) * gap / 2}" r="${(gap * .4 * (1 - r / rows)).toFixed(2)}"/>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${gap}" height="${rows * gap / 2 + 6}">${c}</svg>`)}")`;
}
const burst = (n, inner) => `<svg class="burst" viewBox="-100 -100 200 200" aria-hidden="true"><polygon points="${Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, r = i % 2 ? inner : 82 + 14 * Math.sin(i * 2.7); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ')}"/></svg>`;
// Wedge-shaped speed lines; the pattern repeats every 400 units so it can scroll without a seam
const speedLines = () => { let d = ''; for (let i = 0; i < 26; i++) { const y = (i * 61) % 300, x = (i * 149) % 400, w = 160 + (i * 83) % 220, h = 1.5 + (i * 7) % 6; for (const o of [0, 400, 800]) d += `M${x + o} ${y}L${x + o + w * .8} ${y - h}L${x + o + w} ${y}L${x + o + w * .8} ${y + h}Z`; } return `<svg class="lines" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`; };

// A shirt and shorts in an outfit's colours, and a trophy in a cup's
const shirt = c => `<svg viewBox="0 0 48 54" aria-hidden="true" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M14 38H34L37 51H26L24 45L22 51H11Z" fill="${c.shorts}"/><path d="M15 4L3 11L8 22L13 19V38H35V19L40 22L45 11L33 4C30 9 18 9 15 4Z" fill="${c.shirt}"/><path d="M13 32H35V38H13Z" fill="${c.trim}" stroke-width="2"/></svg>`;
const trophy = c => `<svg class="cup" viewBox="0 0 48 48" aria-hidden="true" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M12 9H4C4 19 9 23 15 23M36 9H44C44 19 39 23 33 23" fill="none" stroke-width="8"/><path d="M12 9H4C4 19 9 23 15 23M36 9H44C44 19 39 23 33 23" fill="none" stroke="${c.low}" stroke-width="3"/><path d="M20 30H28V37H34V44H14V37H20Z" fill="${c.low}"/><path d="M11 4H37V16C37 27 32 32 24 32C16 32 11 27 11 16Z" fill="${c.color}"/><path d="M17 9V16C17 21 18 24 20 26" fill="none" stroke="#fff"/></svg>`;

// A racket in its colours: frame, tip of the frame, grip
const racket = r => `<svg class="racket" viewBox="0 0 48 48" aria-hidden="true" stroke-linecap="round"><g transform="rotate(38 24 24)" fill="none"><path d="M24 27V45M17 24L24 32L31 24" stroke="${INK}" stroke-width="8"/><ellipse cx="24" cy="13" rx="10.5" ry="13" stroke="${INK}" stroke-width="8.5"/><ellipse cx="24" cy="13" rx="10.5" ry="13" fill="#fff" fill-opacity=".35" stroke="${r.frame}" stroke-width="4"/><path d="M19 3V23M24 1V25M29 3V23M14 8H34M14 13H34M14 18H34" stroke="#fff" stroke-width="1"/><path d="M15 6.2A10.5 13 0 0 1 33 6.2" stroke="${r.tip}" stroke-width="4" stroke-linecap="butt"/><path d="M17.5 24.5L24 32L30.5 24.5M24 31V36" stroke="${r.frame}" stroke-width="3.6"/><path d="M24 36V45" stroke="${r.grip}" stroke-width="4.6"/></g></svg>`;
const STAR = `<svg viewBox="-26 -26 52 52" aria-hidden="true"><path d="M0 -24L7 -9L23 -7L11 4L14 20L0 12L-14 20L-11 4L-23 -7L-7 -9Z"/></svg>`;
const stars = bits => `<span class="stars">${[1, 2, 4].map(b => `<i class="${bits & b ? 'on' : ''}">${STAR}</i>`).join('')}</span>`, count = bits => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);

const ICON = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h4L9 20H5zM15 4h4l-2 16h-4z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L3 12L13 21L14 15H21L22 9H14Z"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3L21 1V16A4 3.4 0 1 1 17.6 12.7V6.2L11.4 7.2V19A4 3.4 0 1 1 8 15.7Z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9H7L13 3V21L7 15H2Z"/><path class="w" d="M16 8Q19 12 16 16M18.5 5Q24 12 18.5 19"/><path class="x" d="M16 9L22 15M22 9L16 15"/></svg>',
  talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3H22L20 17H12L6 22L7 17H2Z"/><path class="d" d="M8 10H8.1M12.2 10H12.3M16.4 10H16.5"/></svg>',
  bars: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3H21V7H3ZM3 10H14V14H3ZM3 17H9V21H3Z"/></svg>',
  tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12L9 19L21 5"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L22 13H16L15 22H8L9 13H3Z"/></svg>',
  finger: '<svg viewBox="0 0 80 100" aria-hidden="true"><path d="M27 8C27 0 41 0 41 8V42L62 47C70 49 73 54 72 62L68 84C66 94 60 98 52 98H38C31 98 27 95 23 89L7 65C3 58 11 51 17 56L27 65Z"/><path d="M41 42V54M52 45V56M62 48V58"/></svg>',
};

/* ---------- markup ---------- */

const button = (act, label, cls = '', attrs = '') => `<button type="button" class="slab btn ${cls}" data-do="${act}" ${attrs}><span>${label}</span></button>`;
const pick2 = (act, label, options, lead = '') => `<div class="slab seg" role="group" aria-label="${label}">${lead}${options.map(([v, t]) => `<button type="button" data-do="${act}" data-v="${v}"><span>${t}</span></button>`).join('')}</div>`;
const soundBtn = () => `<button type="button" class="slab btn icon sound" data-do="mute" aria-label="Sound"><span>${ICON.sound}</span></button>`;
const LANG = `<div class="slab seg langs" role="group" aria-label="Language">${LANGS.map(l => `<button type="button" data-do="lang" data-v="${l.id}" lang="${l.id}" style="--disp:${l.disp}"><span>${l.name}</span></button>`).join('')}</div>`;      // each in its own words, so you find yours whatever is set
const OPTS = `<div class="opts">${LANG}<button type="button" class="slab btn tune" data-do="tune"><span>${ICON.note}<b></b><i>${'<i></i>'.repeat(TUNES.length)}</i></span></button></div>`;      // one tap: the next soundtrack
const pauseWord = live => lettering(t(live ? 'MENU' : 'PAUSE'), { top: '#fff', low: '#bfeaff', rim: '#e8412c' });
const HOW = { // one line on how to play, by control and by device
  touch: { swipe: 'Swipe up for deep, down for short, sideways for a boast. Tap for high. Hit as the ring closes on the ball.', stick: 'Left thumb runs. Right thumb hits as the ring closes: Deep, Short or Boast. Hold to aim, let go to hit. Stick up and Deep: high.' },
  keys: { swipe: 'Press ↑ for deep, ↓ for short, ← or → for a boast, Space for high. Or drag and click the mouse. Hit as the ring closes.', stick: 'Arrows run. J hits deep, K short, L a boast, ↑ and J high. Hold to aim, let go to hit. Hit as the ring closes on the ball.' },
};

const TITLE = `<section class="scr title" data-scr="title" aria-label="Title">
  <div class="sheet"><i class="dots"></i></div><b class="kana" lang="ja" aria-hidden="true">ニックショット</b>
  <h1>${logo()}</h1>
  <div class="menu">${button('start', 'Play', 'play main')}${button('friend', 'Play a friend', 'friend')}
    <div class="row">${pick2('control', 'Controls', [['swipe', 'Swipe'], ['stick', 'Stick']])}${soundBtn()}${button('feedback', ICON.talk, 'icon talk', 'aria-label="Feedback"')}</div>
    <p class="how"></p>${wantsHome() ? `<p class="whole"><span>Full screen:</span> <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12V2M6.5 5 10 1.8 13.5 5M5 8.5H3.5V18h13V8.5H15"/></svg> <span>Share, then Add to Home Screen</span></p>` : ''}</div>${OPTS}</section>`;
const SELECT = `<section class="scr select" data-scr="select" aria-label="Choose your player">
  <div class="sheet"><i class="dots"></i></div>
  <header>${button('title', ICON.back, 'icon', 'aria-label="Back to title"')}<h2 class="sr">Choose your player</h2>${pick2('event', 'Event', [['ladder', 'Ladder'], ['cup', 'Cup'], ['daily', 'Daily'], ['practice', 'Practice']])}</header>
  <div class="kits" role="group" aria-label="Outfits">${[0, 1, 2, 3].map(k => `<button type="button" class="slab" data-do="kit" data-v="${k}"></button>`).join('')}</div>
  <button type="button" class="slab dares-open" data-do="dares" aria-label="Dares"><span><i></i><b></b></span></button>
  <button type="button" class="slab btn yours-open" data-do="yours" hidden><span>${ICON.bars}<b>Your game</b></span></button>
  <div class="panel">
    <div class="who"><strong class="disp name"></strong><q class="slab line"><span></span></q></div>
    <div class="tiles" role="group" aria-label="Players">${ROSTER.map(id => `<button type="button" class="slab tile" data-do="hero" data-v="${id}" aria-label="${CAST[id].name}" style="--bg:${CAST[id].aura}"><span class="crop">${face(id)}<em>${CAST[id].name}</em></span></button>`).join('')}</div>
    <div class="facts"><dl>${['speed', 'power', 'touch', 'stamina'].map(k => `<div data-stat="${k}"><dt>${k}</dt><dd>${'<i></i>'.repeat(5)}</dd></div>`).join('')}</dl><div class="slab move"><small>Special</small><strong class="disp"></strong></div></div>
    <div class="ladder" role="group" aria-label="Who to play"></div>
    <div class="row go">${pick2('target', 'Match length', [[5, '5'], [11, '11']], '<small>First to</small>')}<p class="note"><span></span></p>${button('play', 'Play', 'play main')}</div>
  </div></section>`;
const side = i => `<div class="side s${i}"><i class="ball"></i><b></b><i class="gas"><i></i></i></div>`;
const MATCH = `<section class="scr match" data-scr="match" aria-label="Match">
  <div class="score slab" aria-hidden="true">${side(0)}<strong class="disp n0">0</strong><strong class="disp n1">0</strong>${side(1)}</div>
  <div class="meter m0"><div class="slab bar"><i></i></div><b class="disp"></b>${burst(9, 48)}</div><div class="meter m1"><div class="slab bar"><i></i></div></div>
  <div class="slab flag"><span></span></div><div class="slab lag" role="status"><span></span></div>${button('pause', ICON.pause, 'icon', 'aria-label="Pause"')}
  <div class="slab scout"><span class="mug"></span><p><b class="disp"></b><span></span></p><p><small>Weak spot</small><strong></strong></p></div>
  <div class="slab serve"><span></span></div>
  <div class="stick"><div class="base"><i></i></div></div>
  <div class="slab task" aria-hidden="true"><span><i class="tap"></i>${ICON.up}<b></b></span></div>
  <div class="slab wallside" aria-hidden="true"><span><b>Boast</b>${ICON.up}</span></div><div class="slab wallback" aria-hidden="true"><span>${ICON.up}<b>Back wall</b></span></div>
  <div class="keys"><div class="slab holdtip" aria-hidden="true"><span>Hold to aim, let go to hit</span></div><button type="button" class="slab btn boast" data-press="boast" aria-label="Boast: off a side wall"><span>${ICON.up}Boast</span></button><button type="button" class="slab btn deep" data-press="deep" aria-label="Deep shot"><span>${ICON.up}Deep</span></button><button type="button" class="slab btn short" data-press="short" aria-label="Short shot"><span>${ICON.up}Short</span></button></div>
  </section>`;
const REPLAY = `<section class="scr replay" data-scr="replay" aria-label="Replay"><button type="button" data-do="skip" aria-label="Skip the replay"></button><b class="slab"><span>Replay</span></b><small>Tap to skip</small></section>`;
const PAUSE = `<section class="scr pause" data-scr="pause" role="dialog" aria-label="Paused"><div class="card"><h2></h2><p class="goes" hidden>The match goes on.</p>
  ${button('resume', 'Resume', 'play main')}${button('again', 'Restart')}<div class="row">${button('quit', 'Quit')}${soundBtn()}</div>${OPTS}</div></section>`;
const RESULT = `<section class="scr result" data-scr="result" aria-label="Result"><div class="sheet"><i class="dots"></i></div><h2 class="verdict"></h2>
  <button type="button" class="slab peek" data-do="report" aria-label="Match report"><span><svg viewBox="-14 -14 668 1003" aria-hidden="true"></svg><em>Report</em></span></button>
  <div class="panel"><div class="final">${[0, 1].map(i => `<div class="end e${i}"><span class="mug"></span><b></b><strong class="disp"></strong></div>`).join('<i class="dash"></i>')}</div>
    <div class="facts"><div class="slab fact"><strong class="disp"></strong><small>Best rally</small></div><div class="slab fact"><strong class="disp"></strong><small>Perfect hits</small></div></div>
    <div class="goals" role="group" hidden>${STARS.map(g => `<div class="slab goal"><span>${STAR}<small>${g.name}</small></span></div>`).join('')}</div>
    <div class="road ladder three" hidden></div><div class="slab prize" hidden><span></span><button type="button" class="use" data-do="use" hidden><i></i><b></b></button></div>
    <button type="button" class="slab timing" data-do="feedback" hidden><span><b></b><em>Feedback</em><svg viewBox="0 0 300 30" aria-hidden="true"></svg><i>Early</i><i>Late</i></span></button>
    <div class="acts">${button('wear', 'Wear it', 'play wear')}${button('next', 'Next rival', 'play next')}${button('again', 'Rematch', 'again')}${button('quit', 'Change player', 'swap')}</div></div></section>`;

const REPORT = `<section class="scr report" data-scr="report" role="dialog" aria-label="Match report"><div class="page">
  <header>${button('close', ICON.back, 'icon', 'aria-label="Back"')}<h2 class="disp">Match report</h2>${button('yours', 'Your game', 'yours-open')}</header><p class="since" hidden></p>
  <div class="cols"><table class="duel"><thead><tr><td></td><td></td><td></td></tr></thead><tbody></tbody></table>
  <div class="weakbox"><span class="mug"></span><p><small>Weak spot</small><b class="disp"></b><span></span><em></em></p></div>
  <div class="land"><svg viewBox="-14 -14 668 1003" role="img"></svg><div><h3 class="disp">Where your shots landed</h3><p class="key"></p><dl></dl></div></div></div></div></section>`;
const DARE = `<section class="scr report dares" data-scr="dares" role="dialog" aria-label="Dares"><div class="page">
  <header>${button('close', ICON.back, 'icon', 'aria-label="Back"')}<h2 class="disp">Dares</h2><b class="disp tally"></b></header>
  <p class="since">Each dare wins a racket. They count in every match except practice.</p><div class="dlist"></div></div></section>`;
// Your last matches with one way of playing: what to practise first, what cost you points, and your timing. src/coach.js works it out
const YOURS = `<section class="scr report yours" data-scr="yours" role="dialog" aria-label="Your game"><div class="page">
  <header>${button('close', ICON.back, 'icon', 'aria-label="Back"')}<h2 class="disp">Your game</h2>${pick2('way', 'Controls', [['swipe', 'Swipe'], ['stick', 'Stick']])}<p class="since"></p></header>
  <div class="cols"><div class="tip"><p class="says"><small>Advice</small><span></span></p><div class="row"><p class="does"></p>${button('practise', 'Practise this', 'play main')}</div></div>
  <div class="cost"><h3 class="disp">What cost you points</h3><dl></dl></div>
  <div class="when"><h3 class="disp">Your timing</h3><dl></dl></div></div></div></section>`;
// A match against a friend: make one and pass on its code, or type in theirs; then who plays whom
const FRIEND = `<section class="scr report friend" data-scr="friend" aria-label="Play a friend"><div class="page">
  <header>${button('leave', ICON.back, 'icon', 'aria-label="Back"')}<h2 class="disp">Play a friend</h2></header>
  <p class="since new">New here? Play one match on your own first: it teaches you the controls.</p>
  <div class="view" data-view="lobby"><div class="tiles" role="group" aria-label="Players">${ROSTER.map(id => `<button type="button" class="slab tile" data-do="hero" data-v="${id}" aria-label="${CAST[id].name}" style="--bg:${CAST[id].aura}"><span class="crop">${face(id)}<em>${CAST[id].name}</em></span></button>`).join('')}</div>
    <div class="row">${pick2('control', 'Controls', [['swipe', 'Swipe'], ['stick', 'Stick']])}</div>
    <div class="row length">${pick2('target', 'Match length', [[5, '5'], [11, '11']], '<small>First to</small>')}</div>${button('host', 'Make a match', 'play main host')}
    <div class="got"><label for="code">Got a code?</label><input id="code" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" enterkeyhint="go">${button('join', 'Join', 'join')}</div></div>
  <div class="view" data-view="wait" hidden><p>Send your friend this code</p><strong class="disp code"></strong>${button('copyLink', 'Copy link', 'play')}<p class="url"></p><p class="dots3">Waiting for your friend</p></div>
  <div class="view" data-view="versus" hidden><div class="final">${[0, 1].map(i => `<div class="end top e${i}"><span class="mug"></span><b></b><small></small></div>`).join('<i class="dash"></i>')}</div><p class="who1"></p><strong class="disp count" role="timer"></strong><p class="lagging"></p></div>
  <p class="said" role="status"></p></div></section>`;
const FORM = `<section class="scr form" data-scr="form" role="dialog" aria-label="Feedback"><div class="page">
  <header>${button('close', ICON.back, 'icon', 'aria-label="Back"')}<h2 class="disp">Feedback</h2></header>
  ${ASK.map(q => `<div class="q"><p>${q.ask}</p>${pick2('answer', q.ask, q.options.map(([v, t]) => [`${q.id}:${v}`, t]))}</div>`).join('')}
  <label class="q"><p>Anything odd or annoying?</p><textarea id="words" rows="3" maxlength="600" autocomplete="off"></textarea></label>
  <p class="shares"></p><div class="acts">${button('sendAnswers', 'Send', 'play send')}${button('copyAnswers', 'Copy', 'copy')}</div><p class="said" role="status"></p><textarea class="plain" rows="4" readonly hidden aria-label="Your feedback as text"></textarea></div></section>`;

const COACH = { // [heading, detail] for touch, keyboard, on-screen stick, and stick mode played on keys
  serve: { touch: ['Swipe to serve', 'Any swipe or tap starts the rally'], keys: ['Press ↑ to serve', 'Any arrow starts the rally'], stick: ['Press Deep to serve', 'Short works too'], stickKeys: ['Press J to serve', 'Space works too'] },
  wait: { touch: ['Wait for the ring', 'It closes as the ball arrives'], keys: ['Wait for the ring', 'It closes as the ball arrives'], stick: ['Run to the ring', 'Your left thumb moves you'], stickKeys: ['Run to the ring', 'Arrows or WASD move you'] },
  up: { touch: ['Swipe up', 'Deep: sends the ball to the back'], keys: ['Press ↑ or W', 'Deep: sends the ball to the back'], stick: ['Press Deep', 'Sends the ball to the back'], stickKeys: ['Press J or Space', 'Deep: sends the ball to the back'] },
  down: { touch: ['Swipe down', 'Short: drops it at the front wall'], keys: ['Press ↓ or S', 'Short: drops it at the front wall'], stick: ['Press Short', 'Drops it at the front wall'], stickKeys: ['Press K', 'Short: drops it at the front wall'] },
  high: { touch: ['Tap for a high ball', 'Slow and deep: time to rest'], keys: ['Space for a high ball', 'Or click. Slow and deep: time to rest'], stick: ['Stick up, then Deep', 'A high ball: time to rest'], stickKeys: ['Hold ↑ and press J', 'A high ball: time to rest'] },
  boast: { touch: ['Swipe sideways', 'Boast: off the side wall, short at the front'], keys: ['Press ← or →', 'Boast: off the side wall, short at the front'], stick: ['Press Boast', 'Off the side wall, short at the front'], stickKeys: ['Press L', 'Boast: off the side wall, short at the front'] },
  back: { touch: ['Swipe down', 'So close to the back wall, it goes off that wall'], keys: ['Press ↓ or S', 'So close to the back wall, it goes off that wall'], stick: ['Stick back, then Boast', 'Off the back wall: saves a ball behind you'], stickKeys: ['Hold ↓ and press L', 'Off the back wall: saves a ball behind you'] },
  tilt: { touch: ['Tilt your swipe', 'Left or right picks the side'], keys: ['Press ↑ and ← together', '← or → picks the side'], stick: ['Lean the stick, then hit', 'Left or right picks the side'], stickKeys: ['Hold ← or → as you hit', 'It picks the side'] },
};
const COACH_BOX = `<div class="coach" role="status"><div class="demo"><i class="ring"></i><i class="dot"></i><i class="path"><svg viewBox="0 0 60 150" aria-hidden="true"><path d="M30 3L57 44H41V147H19V44H3Z"/></svg></i><i class="hand">${ICON.finger}</i>
  <span class="caps">${['u', 'l', 'd', 'r'].map(k => `<kbd class="${k}">${ICON.up}</kbd>`).join('')}</span><span class="caps jk"><kbd class="u">J</kbd><kbd class="d">K</kbd><kbd class="w">L</kbd></span><span class="caps sp"><kbd>Space</kbd></span></div><p class="slab"><strong></strong><span></span></p></div>`;

const CALL = { // call-outs by their English text: which lane, colours, how long they stay (ms)
  PERFECT: { lane: 'small', ms: 620, burst: 1 }, 'VOLLEY!': { lane: 'small', ms: 560, top: '#fff', low: '#ffa62b' }, 'PERFECT VOLLEY!': { lane: 'small', ms: 700, burst: 1 }, GOOD: { lane: 'small', ms: 480, top: '#fff', low: '#bfeaff' },
  'BOAST!': { lane: 'small', ms: 700, burst: 1, top: '#fff', low: '#c9a2ff' }, 'BACK WALL!': { lane: 'small', ms: 700, burst: 1, top: '#fff', low: '#c9a2ff' },
  'ON TARGET!': { lane: 'small', ms: 700, burst: 1, top: '#fff', low: '#c8ff2e' },
  'On time': { lane: 'small', ms: 900, burst: 1 }, LATE: { lane: 'small', ms: 480, top: '#d5dcf0', low: '#9aa6cc' }, EARLY: { lane: 'small', ms: 480, top: '#d5dcf0', low: '#9aa6cc' },
  'NICK!': { lane: 'big', ms: 950, burst: 1, top: '#fff', low: '#5ff2ff', rim: '#ff2e88' }, 'SMASH!': { lane: 'big', ms: 560, top: '#ff8a3c', low: '#e8412c' },
  TIN: { lane: 'big', ms: 850, top: '#d5dcf0', low: '#9aa6cc', rim: '#ff5a3c', shake: 1 }, OUT: { lane: 'big', ms: 850, top: '#fff', low: '#d5dcf0', rim: '#e8412c' },
  'VOLLEY IT!': { lane: 'small', ms: 800, top: '#fff', low: '#ffb02e' }, 'PERFECT ONLY!': { lane: 'small', ms: 700, top: '#fff', low: '#ff4fa0' }, 'WHAT A GET!': { lane: 'small', ms: 900, burst: 1, top: '#fff', low: '#c8ff2e', rim: '#1fb7b0' }, 'NO WAY!': { lane: 'small', ms: 700, top: '#d5dcf0', low: '#9aa6cc' },
  LET: { lane: 'big', ms: 1850, top: '#fff', low: '#ffd23f' }, STROKE: { lane: 'big', ms: 1850, top: '#fff', low: '#ff8a3c', rim: '#e8412c' }, 'NO LET': { lane: 'big', ms: 1000, top: '#d5dcf0', low: '#9aa6cc' },
};

const TONE = { target: CALL['ON TARGET!'], near: { ...CALL.GOOD, ms: 900 }, off: { ...CALL.EARLY, ms: 900 } };      // texts with a number in them: on target in a row, how early or late

/* ---------- the interface ---------- */

export function createUI(root, on) {
  const ui = node(`<div class="ui">${TITLE}${SELECT}${MATCH}${REPLAY}${RESULT}${PAUSE}${REPORT}${DARE}${YOURS}${FORM}${FRIEND}<div class="calls"><div class="call small"></div><div class="call big"></div><div class="band"></div><b class="slab named" aria-hidden="true"></b></div>${COACH_BOX}<div class="wipe" aria-hidden="true"><i></i><i></i><i></i></div><div class="cut" aria-hidden="true"></div><p class="sr" aria-live="polite"></p></div>`);
  ui.style.setProperty('--halftone', halftone());
  root.append(ui);
  const $ = (s, el = ui) => el.querySelector(s), $$ = (s, el = ui) => [...el.querySelectorAll(s)];
  const screens = Object.fromEntries($$('.scr').map(el => [el.dataset.scr, el]));
  const live = $('p.sr'), coachEl = $('.coach'), cut = $('.cut');
  const S = { hero: HEROES[0], rival: null, control: 'swipe', target: 5, muted: false, tune: TUNES[0].id, event: 'ladder', tier: -1, save: load({}) };      // save: main.js owns it, only read here
  let tapped = {}, cur = null, step = null, stop = new AbortController();
  const listen = (el, type, fn, opt) => el.addEventListener(type, fn, { signal: stop.signal, ...opt });
  const tick = name => on.sound?.(name);

  /* language: the texts that stand still in the markup are kept in English here and written again when it changes; everything else asks t() as it is painted */
  const fixed = $$('[aria-label]').map(el => [el.getAttribute('aria-label'), s => el.setAttribute('aria-label', s)]);
  for (const walk = document.createTreeWalker(ui, NodeFilter.SHOW_TEXT); walk.nextNode();) { const n = walk.currentNode; if (/[a-z]{2}/i.test(n.data) && !n.parentElement.closest('.ui [lang]')) fixed.push([n.data, s => { n.data = s; }]); }
  function relabel() {
    ui.style.setProperty('--disp', lang().disp); ui.style.setProperty('--text', lang().text); for (const [text, put] of fixed) put(t(text));
    $('.logo text').setAttribute('textLength', Math.min(202, span(t('ROOFTOP SQUASH')) * 16)); $('.pause h2').innerHTML = pauseWord(S.live); setText($('[data-do=quit] span', screens.pause), t(S.live ? 'Leave' : 'Quit')); if (cur === 'friend') paintFriend(); document.getElementById('game')?.setAttribute('aria-label', t('Squash court'));
    paintSwitches(); if (cur === 'select') paintHero(); if (cur === 'dares') paintDares(); if (cur === 'yours') { paintYours(); if (behind.yours === 'select') paintHero(); } if (step) paintCoach(); if (H.scout && CAST[S.rival]) paintScout();
    H.id0 = H.serve = H.s0 = -1; H.ask = ''; if (H.point >= 0) H.point = -2;      // the match HUD writes its words again with the next frame
  }

  /* menus */
  const ladder = () => ladderFor(S.hero), beaten = () => S.save.beaten[S.hero] || [], myFace = id => face(id, kitOf(S.save, id));

  function paintSwitches() {
    ui.dataset.control = S.control;
    for (const b of $$('[data-do=control],[data-do=target],[data-do=event]')) b.setAttribute('aria-pressed', String(S[b.dataset.do]) === b.dataset.v);
    for (const b of $$('[data-do=lang]')) b.setAttribute('aria-pressed', b.dataset.v === lang().id);
    const at = Math.max(0, TUNES.findIndex(x => x.id === S.tune));
    for (const b of $$('.tune')) { setText(b.querySelector('b'), TUNES[at].name); b.setAttribute('aria-label', t('Music: {name}', { name: TUNES[at].name })); b.querySelectorAll('i > i').forEach((d, i) => d.classList.toggle('on', i === at)); }
    for (const b of $$('.sound')) { b.classList.toggle('off', S.muted); b.setAttribute('aria-pressed', !S.muted); }
    setText($('.how'), t(HOW[ui.dataset.in === 'touch' ? 'touch' : 'keys'][S.control]));
  }
  function paintHero() {
    const el = screens.select, c = CAST[S.hero];
    ui.style.setProperty('--hero', c.aura);
    setText($('.name', el), c.name); setText($('.line span', el), t(c.line)); setText($('.move strong', el), t(c.move));
    for (const b of $$('.tile', el)) { const id = b.dataset.v, ok = players(S.save).includes(id); b.setAttribute('aria-pressed', id === S.hero); b.setAttribute('aria-disabled', !ok); b.classList.toggle('shut', !ok); b.setAttribute('aria-label', ok ? CAST[id].name : t('{name}, locked: beat her on the ladder or in a cup final', { name: CAST[id].name })); }
    for (const d of $$('[data-stat]', el)) { const v = c[d.dataset.stat]; $('dd', d).setAttribute('aria-label', t('{n} of 5', { n: v })); $$('i', d).forEach((i, n) => i.classList.toggle('on', n < v)); }
    for (const [k, b] of $$('.kits button', el).entries()) {
      const ok = kitOpen(S.save, S.hero, k), cup = k ? t(CUPS[k - 1].name) : '', name = k ? t('{cup} outfit', { cup }) : t('First outfit');
      b.innerHTML = `<span>${shirt(dressed(S.hero, k))}</span>${ok ? '' : `<i>${trophy(CUPS[k - 1])}</i>`}`; b.setAttribute('aria-disabled', !ok);
      b.setAttribute('aria-pressed', k === kitOf(S.save, S.hero)); b.setAttribute('aria-label', ok ? name : t('{outfit}, locked: win the {cup} Cup with {name}', { outfit: name, cup, name: c.name }));
    }
    const open = $('.dares-open', el), n = S.save.dares.length; $('i', open).innerHTML = racket(racketNow()); setText($('b', open), `${n}/${DARES.length}`); open.setAttribute('aria-label', t('Dares: {n} of {of}', { n, of: DARES.length })); open.classList.toggle('fresh', n > S.save.seen);
    $('.yours-open', el).hidden = S.event !== 'practice';
    el.classList.toggle('cupping', S.event !== 'ladder'); $('.ladder', el).className = 'ladder'; $('.main', el).disabled = false;
    ({ cup: paintCups, daily: paintDaily, practice: paintDrill }[S.event] || paintLadder)(el);
  }
  const ownRacket = () => { const c = dressed(S.hero, kitOf(S.save, S.hero)); return { frame: c.racket, tip: c.trim === c.racket ? '#ffffff' : c.trim, grip: c.shorts }; }, racketNow = () => DARES.find(d => d.id === S.save.racket)?.racket || ownRacket();
  const rungBtn = (act, v, state, on, label, art, name, stamp, bg = '', row = '') => `<button type="button" class="rung ${state}" data-do="${act}" data-v="${v}" aria-pressed="${on}" ${/locked/.test(state) ? 'disabled' : ''} aria-label="${label}" style="${bg}"><span class="chip">${art}</span><b>${name}</b>${stamp ? `<em>${stamp}</em>` : ''}${row}</button>`;
  function paintLadder(el) {
    const open = rungOpen(S.save, S.hero), list = ladder();
    if (S.rival !== 'even' && (!list.includes(S.rival) || list.indexOf(S.rival) > open)) S.rival = list[open];
    const box = $('.ladder', el);
    box.innerHTML = list.map((id, i) => {
      const won = beaten().includes(id), state = won ? 'done' : i > open ? 'locked' : 'open', boss = id === BOSS, bits = starsOf(S.save, S.hero, id);
      return rungBtn('rival', id, state + (boss ? ' boss' : ''), id === S.rival, t(boss ? 'Boss {n}: {name}' : 'Rival {n}: {name}', { n: i + 1, name: CAST[id].name }) + (won ? t(', beaten, {n} of 3 stars', { n: count(bits) }) : i > open ? t(', locked') : ''), face(id), CAST[id].name, '', `--bg:${CAST[id].aura}`, i > open ? '' : stars(bits));
    }).join('') + evenBtn();
  }
  // After the four rivals: one at your own level, whoever is next in line, with your level where the others have stars
  function evenBtn() {
    const b = evenBout(S.save, S.control), n = shown(b.level);
    return rungBtn('rival', 'even', 'even', S.rival === 'even', t('Even match: {name}, at your level, {n}', { name: CAST[b.foe].name, n }), face(b.foe, b.kit), t('Even'), '', `--bg:${CAST[b.foe].aura}`, `<span class="lv">Lv ${n}</span>`);
  }
  // The last seven days, today at the right with the face of today's rival
  function paintDaily(el) {
    const today = dayKey(), b = dailyBout(S.hero, today), week = lastWeek(S.save, today), n = streak(S.save, today), done = week[6].won, box = $('.ladder', el), days = n === 1 ? t('1 day') : t('{n} days', { n });
    box.classList.add('week'); box.innerHTML = week.map((d, i) => `<span class="slab day${d.won ? ' won' : ''}${i === 6 ? ' now' : ''}" aria-label="${dayName(d.day)}${lang().gap ? ': ' : '：'}${t(d.won ? 'won' : i === 6 ? 'to play' : 'not won')}"><i>${i === 6 && !d.won ? face(b.foe, b.kit) : d.won ? ICON.tick : ''}</i><b>${i === 6 ? t('Today') : dayName(d.day, true)}</b></span>`).join('');
    setText($('.note span', el), done ? t('Won today. Streak: {days}', { days }) : t(n ? '{name} today. Win to make it {n} days' : '{name} today. Win to start a streak', { name: CAST[b.foe].name, n: n + 1 }));
  }
  function paintDrill(el) {
    const box = $('.ladder', el); box.classList.add('two');
    box.innerHTML = [['swipe', t('Swipe')], ['stick', t('Stick')]].map(([c, name]) => { const n = S.save.aimed[c], of = PRACTICE.balls; return `<button type="button" class="slab best" data-do="control" data-v="${c}" aria-pressed="${S.control === c}" aria-label="${t(n ? '{mode}: best {n} of {of} on target' : '{mode}: not played yet', { mode: name, n, of })}"><span><b>${name}</b><strong class="disp">${n || '–'}</strong><small>${n ? t('on target of {n}', { n: of }) : t('no best yet')}</small></span></button>`; }).join('');
    setText($('.note span', el), t('{n} balls, no score. Play the shot shown into the green.', { n: PRACTICE.balls }));
  }
  function paintCups(el) {
    const open = CUPS.map((_, i) => cupOpen(S.save, i)), place = CUPS.map((_, i) => placeIn(S.save, S.hero, i)), under = S.save.cup?.hero === S.hero ? S.save.cup : place.findLast(Boolean), box = $('.ladder', el);
    if (!(S.tier >= 0 && open[S.tier])) S.tier = under ? under.tier : Math.max(0, open.lastIndexOf(true));
    box.classList.add('three'); $('.main', el).disabled = !open[0];
    box.innerHTML = CUPS.map((c, i) => { const has = won(S.save, S.hero, i), going = place[i]; return rungBtn('cup', i, open[i] ? 'open' : 'locked', open[i] && i === S.tier, t('{cup} Cup', { cup: t(c.name) }) + (!open[i] ? t(', locked') : going ? t(', you are in round {n}', { n: going.round + 1 }) : has ? t(', won') : ''), trophy(c), t(c.name), going?.round ? t(['', 'Semi', 'Final'][going.round]) : has && t('Won')); }).join('');
    const on = place[S.tier];
    setText($('.note span', el), !open[0] ? t('Beat one rival on the ladder to enter') : on ? t(on.score ? '{round}: {name}, {score}' : '{round}: {name}', { round: t(ROUNDS[on.round].name), name: CAST[on.draw[on.round]].name, score: on.score?.join('–') }) : t('Win 3 in a row. One loss and you are out.'));
  }
  // The dares, and the rackets they win. Your own racket comes first
  function paintDares() {
    const el = screens.dares, done = S.save.dares; setText($('.tally', el), `${done.length}/${DARES.length}`);
    $('.dlist', el).innerHTML = [{ id: '', racket: ownRacket() }, ...DARES].map(d => {
      const has = !d.id || done.includes(d.id), on = d.id === S.save.racket, name = d.id ? t(d.name) : t('{name}’s own racket', { name: CAST[S.hero].name }), n = d.need && !has && progress(S.save, d.id);
      return `<button type="button" class="dare${has ? '' : ' shut'}" data-do="racket" data-v="${d.id}" aria-pressed="${on}" aria-disabled="${!has}">${racket(d.racket)}<span><b>${name}</b><em>${d.id ? t(d.text) : t('The one you start with.')}</em></span><i>${on ? t('In use') : has ? t('Use') : n ? `${n}/${d.need}` : ''}</i></button>`;
    }).join('');
  }
  // The court from above, front wall at the top, with a mark where each of your shots bounced: a star if it won the point
  const star = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * .45 : r; return `${(x + Math.cos(a) * k).toFixed(0)} ${(y + Math.sin(a) * k).toFixed(0)}`; }).join('L')}Z`;
  const court = (shots, r) => `<path class="floor" d="M0 0H640V975H0Z"/><path class="lines" d="M0 544H640M320 544V975M160 544V704H0M480 544V704H640"/><path class="front" d="M-14 0H654"/>${[...shots].sort((a, b) => a.won - b.won).map(s => { const x = (s.x + 3.2) * 100, y = s.z * 100; return s.won ? `<path class="star" d="${star(x, y, r * 1.75)}"/>` : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}"/>`; }).join('')}`;
  function paintReport(d, kit) {
    const el = screens.report, s = d.stats, foe = him(), won = s.shots.filter(x => x.won).length, cell = (v, unit, top) => `<td class="${top ? 'top' : ''}">${v === null ? '–' : `${v}<i>${unit}</i>`}</td>`, row = (label, [a, b], unit = '', best = Math.max(a, b)) => `<tr>${cell(a, unit, a !== b && a === best)}<th scope="row">${t(label)}</th>${cell(b, unit, a !== b && b === best)}</tr>`;
    [S.hero, S.rival].forEach((id, i) => { const td = $$('thead td', el)[i * 2]; td.innerHTML = `<span class="mug" style="--bg:${CAST[id].aura}">${i ? face(id, kit) : myFace(id)}</span>${i ? him() : CAST[id].name}`; });
    $('tbody', el).innerHTML = row('Winners', s.winners) + row('Hit too low or high', s.faults, '', Math.min(...s.faults)) + row('Distance run', s.run, 'm', NaN) + row('Hardest shot', s.top.map(v => v || null), 'km/h') + row('Time in the middle', s.middle, '%');
    $('.since', el).hidden = !s.since; if (s.since) setText($('.since', el), t('Counted from {score}, when you came back.', { score: s.since }));
    const box = $('.weakbox', el); box.hidden = d.bout?.event === 'online'; $('.mug', box).style.setProperty('--bg', CAST[S.rival].aura); $('.mug', box).innerHTML = face(S.rival, kit); setText($('b', box), foe); setText($('p > span', box), t(ADVICE[S.rival][1]));
    setText($('em', box), s.weak[0] ? t(s.weak[0] === 1 ? 'You hit it once.' : 'You hit it {n} times.', { n: s.weak[0] }) + lang().gap + t(s.weak[1] === 0 ? 'No point straight from it yet.' : s.weak[1] === 1 ? '1 point straight from it.' : '{k} points straight from it.', { k: s.weak[1] }) : t('You did not hit it this time.'));
    const map = $('.land svg', el); map.innerHTML = court(s.shots, 17); map.setAttribute('aria-label', t('{n} shots on the floor of the court, {k} won the point', { n: s.shots.length, k: won }));
    $('.key', el).innerHTML = `<span><svg viewBox="-26 -26 52 52" aria-hidden="true"><path class="star" d="${star(0, 0, 24)}"/></svg>${t('Won the point')}</span><span><svg viewBox="-26 -26 52 52" aria-hidden="true"><circle r="15"/></svg>${t('Rally went on')}</span>`;
    $('dl', el).innerHTML = [['Deep', s.kinds.deep], ['Short', s.kinds.short], ['High', s.kinds.high], ['Perfect hits', d.perfect ?? 0], ['Average rally', s.mean.toFixed(1)], ['Best rally', s.longest]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('');
  }
  const him = () => CAST[S.rival].name + (S.live && S.rival === S.hero ? ' 2' : '');      // two people may have picked the same player
  function paintResult(d) {
    const el = screens.result, [a, b] = d.score, cup = d.bout?.event === 'cup', w = d.drill, word = w ? w.best ? 'NEW\nBEST!' : 'DONE!' : d.champion ? 'CHAMPION' : d.won ? 'WIN!' : cup ? 'KNOCKED\nOUT' : 'LOSE', dared = d.dares || [], news = [...(d.news || []), ...(dared.length ? [{ kind: 'dare', text: t('Dare done: {name}', { name: dared.slice(-2).reverse().map(id => t(DARES.find(x => x.id === id).name)).join(lang().gap ? ', ' : '、') + (dared.length > 2 ? ` +${dared.length - 2}` : '') }) }] : [])], kit = news.find(n => n.kind === 'kit');
    ui.style.setProperty('--hero', CAST[S.hero].aura);
    el.classList.remove('tried'); el.classList.toggle('lost', !d.won); el.classList.toggle('drilled', !!w); $('.final', el).hidden = !!w;
    $('.verdict', el).innerHTML = (d.won ? burst(14, 58) : '') + lettering(t(word), d.won ? {} : { top: '#d5dcf0', low: '#9aa6cc', rise: -5 });
    [S.hero, S.rival].forEach((id, i) => { const e = $('.e' + i, el); e.style.setProperty('--bg', CAST[id].aura); $('.mug', e).innerHTML = i ? face(id, d.bout?.kit || 0) : myFace(id); setText($('b', e), i ? him() : CAST[id].name); setText($('strong', e), String(d.score[i])); e.classList.toggle('top', (d.bout?.walk ? d.won : a > b) === !i); });
    $('.final', el).classList.toggle('wide', Math.max(a, b) > 9); // two digits need smaller figures
    const [rally, perfect] = $$('.fact strong', el), [first, second] = $$('.fact small', el); setText(rally, w ? `${w.hit}/${w.of}` : String(d.best ?? 0)); setText(perfect, w ? `${w.perfect}/${w.of}` : String(d.perfect ?? 0)); setText(first, t(w ? 'On target' : 'Best rally')); setText(second, t(w ? 'Perfect' : 'Perfect hits'));
    const timed = w?.focus === 'timing', nick = w?.focus === 'nick', off = x => x ? usual(x) : '–'; el.classList.toggle('focused', !!w?.focus);
    if (nick) { setText(rally, `${w.saved}/${w.nicks}`); setText(first, t('Nick shots saved')); }
    if (timed) { setText(rally, off(w.now)); setText(first, t('This practice')); setText(perfect, off(w.last.timing.all)); setText(second, lately(w.last.matches)); }      // your usual error now and in your matches
    // One row for what matters most: something new, else the way through the cup, else figures
    const prize = $('.prize', el), path = $('.road', el); prize.hidden = !news.length; path.hidden = !cup || !!news.length; $('.facts', el).hidden = cup || !!news.length || !!d.stars;
    const goals = $('.goals', el); goals.hidden = !d.stars; if (d.stars) [1, 2, 4].forEach((b, i) => { const g = $$('.goal', goals)[i], has = d.stars.has & b; g.classList.toggle('on', !!has); g.classList.toggle('new', !!(has & ~d.stars.had)); g.setAttribute('aria-label', t(has ? '{goal}: you have the star' : '{goal}: no star yet', { goal: t(STARS[i].name) })); });
    const use = $('.use', prize); use.hidden = !dared.length; if (dared.length) { use.dataset.v = dared.at(-1); paintUse(); }
    $(':scope > span', prize).replaceChildren(...news.map(n => { const p = document.createElement('b'); p.textContent = n.text; return p; }));
    if (cup) path.innerHTML = d.bout.draw.map((id, i) => { const past = i < d.bout.round || (i === d.bout.round && d.won), now = i === d.bout.round; return `<span class="rung ${past ? 'beaten' : now ? 'open' : d.won && i === d.bout.round + 1 ? 'open soon' : 'locked'}" ><span class="chip">${face(id)}</span><b>${t(['Quarter', 'Semi', 'Final'][i])}</b>${past || now ? `<em>${t(past ? 'Won' : 'Out')}</em>` : ''}</span>`; }).join('');
    paintTiming(d.timing); const peek = $('.peek', el); peek.hidden = !d.stats; if (d.stats) { $('svg', peek).innerHTML = court(d.stats.shots, 30); paintReport(d, d.bout?.kit || 0); }
    const next = $('.next', el), again = $('.again', el), wear = $('.wear', el); next.hidden = !d.next; wear.hidden = !kit; again.hidden = (cup && d.won) || d.bout?.event === 'even';      // after an even match comes another rival, not a rematch
    if (d.next) setText($('span', next), t('Next: {x}', { x: cup ? t(ROUNDS[d.bout.round + 1].name) : CAST[d.next].name }));
    setText($('.swap span', el), t(d.bout?.event === 'online' ? 'Leave' : 'Change player')); again.disabled = false; again.classList.remove('long'); setText($('span', again), t(w ? 'Again' : cup ? 'Try again' : 'Rematch')); if (kit) wear.dataset.v = kit.kit;
    again.classList.toggle('play', !d.next); $('.swap', el).classList.toggle('play', again.hidden && !d.next && !kit);
    live.textContent = [w ? timed ? t('Practice over: {p} of {of} perfect. Usual error: {text}.', { p: w.perfect, of: w.of, text: off(w.now) }) : nick ? t('Practice over: {n} of {of} nick shots saved, {p} perfect.', { n: w.saved, of: w.nicks, p: w.perfect }) : t('Practice over: {n} of {of} on target, {p} perfect.', { n: w.hit, of: w.of, p: w.perfect }) : t(d.champion ? 'Champion, {a} to {b}.' : d.won ? 'You won, {a} to {b}.' : 'You lost, {a} to {b}.', { a, b }), w?.best && t('A new best.'), ...news.map(n => /[!！.。]$/.test(n.text) ? n.text : n.text + (lang().gap ? '.' : '。'))].filter(Boolean).join(lang().gap);
  }
  // Your game. Y: the way of playing it shows, and what coach.js says about it
  const Y = { control: 'swipe', advice: null }, lately = n => t(n === 1 ? 'Last match' : n ? 'Last {n} matches' : 'No matches yet', { n });
  const DOES = { timing: '{n} balls. Each swing shows how early or late it was.', nick: '{n} balls. About every second one is a nick shot.', any: '{n} balls. Each one shows where to aim.' };
  function paintYours() {
    const el = screens.yours, d = on.yours(Y.control), a = Y.advice = d.advice, most = Math.max(1, ...d.groups.map(g => g.n));
    for (const b of $$('[data-do=way]', el)) b.setAttribute('aria-pressed', b.dataset.v === Y.control);
    setText($('.since', el), lately(d.matches) + (d.matches ? ' · ' + t('Points won: {a}, lost: {b}', { a: d.won, b: d.lost }) : ''));
    setText($('.says span', el), a ? t(a.text, a.values) : d.more ? t(d.more === 1 ? 'Play about 1 more match in this mode, and this page will say what to practise.' : 'Play about {n} more matches in this mode, and this page will say what to practise.', { n: d.more }) : t('Points lost in your last {m} matches: {n}. That is too few to say what to practise.', { m: d.matches, n: d.lost }));
    $('.tip .row', el).hidden = $('.tip small', el).hidden = !a; if (a) setText($('.does', el), t(DOES[a.focus], { n: PRACTICE.balls }));
    $('.cost', el).hidden = !d.groups.length; $('.cost dl', el).innerHTML = d.groups.map(g => `<div class="${g.id === a?.id ? 'on' : ''}"><dt>${t(g.name)}</dt><dd><i style="width:${(100 * g.n / most).toFixed(1)}%"></i><b>${g.n}</b></dd></div>`).join('');
    $('.when', el).hidden = !d.timing.all; $('.when dl', el).innerHTML = [['After the bounce', d.timing.bounce], ['Volleys', d.timing.volley]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd><b class="disp">${v ? usual(v) : '–'}</b><span>${v ? t('{p}% perfect', { p: Math.round(100 * v.perfect) }) : ''}</span></dd></div>`).join('');
  }
  function paintUse() { const b = $('.use', screens.result), d = DARES.find(x => x.id === b.dataset.v), on = S.save.racket === d.id; $('i', b).innerHTML = racket(d.racket); setText($('b', b), t(on ? 'In use' : 'Use it')); b.setAttribute('aria-pressed', on); }
  // Every swing of the match on a line from early to late. The middle band is a perfect hit, the wider one a good hit.
  function paintTiming(d) {
    const el = $('.timing', screens.result); el.hidden = !d; if (!d) return;
    const X = ms => 150 + Math.max(-1, Math.min(1, ms / 1000 / 0.4)) * 143, band = (w, c) => `<path class="${c}" d="M${X(-w * 1000)} 0H${X(w * 1000)}V30H${X(-w * 1000)}Z"/>`;
    setText($('b', el), d.text);
    $('svg', el).innerHTML = band(d.good, 'wide') + band(d.perfect, 'mid') + d.hits.map((h, i) => `<circle class="${h.x ? 'x' : h.q}" cx="${X(h.ms).toFixed(1)}" cy="${7 + i * 7 % 17}" r="4.4"/>`).join('');
    el.setAttribute('aria-label', t('Your timing: {text}. {n} swings. Give feedback.', { text: d.text, n: d.hits.length }));
  }
  const told = {}, words = $('#words', screens.form); let sent = null;      // answers given so far
  const answersText = () => on.answers({ ...told, words: words.value });
  // An unsent form survives a reload: a new version of the game reloads the page under whoever has it open
  const draft = () => { try { localStorage.setItem('nickshot-draft', JSON.stringify({ told, words: words.value })); } catch { /* not kept */ } };
  const paintAnswers = () => { for (const b of $$('[data-do=answer]', screens.form)) { const [i, x] = b.dataset.v.split(':'); b.setAttribute('aria-pressed', told[i] === x); } };
  try { const d = JSON.parse(localStorage.getItem('nickshot-draft')); if (d) { for (const q of ASK) told[q.id] = String(d.told?.[q.id] || ''); words.value = String(d.words || ''); } } catch { /* start empty */ }
  paintAnswers(); listen(words, 'input', draft);
  for (const t of $$('textarea', screens.form)) listen(t, 'keydown', e => { if (e.key !== 'Escape' || e.isComposing) e.stopPropagation(); });      // typing must not move the menu, and Escape may only drop a half-written character
  const behind = {};                                  // the screen each page lies over: they can lie three deep
  const over = name => { behind[name] = cur; screens[cur].inert = true; cur = name; const el = screens[name]; el.classList.add('on'); el.inert = false; $('.page', el).scrollTop = 0; $('.btn', el).focus({ preventScroll: true }); };      // a page that lies over the screen it was opened from
  const hint = text => { setText($('.line span', screens.select), text); live.textContent = text; };      // the player says why something is locked
  const actions = {
    feedback() {
      const { matches, canSend } = on.feedback(), el = screens.form; behind.form = cur; screens[cur].inert = true; cur = 'form'; el.classList.add('on'); el.inert = false;
      $('.send', el).hidden = !canSend; $('.copy', el).classList.toggle('play', !canSend); $('.plain', el).hidden = true; setText($('.said', el), '');
      setText($('.shares', el), [t(!matches ? 'Shares your answers. No matches yet.' : matches === 1 ? 'Shares your answers, your screen size, how fast the game runs, and your last match: players, controls, points, calls and timing.'
        : 'Shares your answers, your screen size, how fast the game runs, and your last {n} matches: players, controls, points, calls and timing.', { n: matches }), canSend && t('Send also shows the maker your Claude account.')].filter(Boolean).join(lang().gap));
      $('.page', el).scrollTop = 0; $('.btn', el).focus({ preventScroll: true });
    },
    report() { over('report'); }, yours() { Y.control = S.control; paintYours(); over('yours'); },
    way(v) { Y.control = v; if (behind.yours === 'select') actions.control(v); paintYours(); },      // on the Practice tab it is the choice made there; after a match it only turns the page, so that a rematch stays as it was
    practise: () => on.play({ hero: S.hero, control: Y.control, target: S.target, event: 'practice', focus: Y.advice.focus }), dares() { paintDares(); over('dares'); on.seen?.(); paintHero(); },
    racket(id) { if (id && !S.save.dares.includes(id)) return; on.racket?.(id); paintDares(); paintHero(); $(`.dare[data-v="${id}"]`)?.focus({ preventScroll: true }); }, use(id) { on.racket?.(id); paintUse(); screens.result.classList.add('tried'); },
    close() {
      if (cur !== 'form') { const el = screens[cur], from = cur; el.classList.remove('on'); el.inert = true; cur = behind[from]; screens[cur].inert = false; $(`[data-do=${from}]`, screens[cur]).focus({ preventScroll: true }); return; }
      if (sent !== null && words.value === sent) { words.value = ''; draft(); } sent = null;      // what was sent stays until you leave, so Copy still has it
      screens.form.classList.remove('on'); screens.form.inert = true; cur = behind.form; screens[cur].inert = false; $('[data-do=feedback]', screens[cur])?.focus({ preventScroll: true });
    },
    answer(v) { const [id, a] = v.split(':'); told[id] = told[id] === a ? '' : a; paintAnswers(); draft(); },
    async sendAnswers() {
      const el = screens.form, b = $('.send', el), said = $('.said', el), text = words.value; b.disabled = true; setText(said, t('Sending'));
      const ok = await on.send(answersText()); b.disabled = false; if (ok) sent = text; setText(said, t(ok ? 'Sent. Thank you!' : 'This link cannot save it. Press Copy and paste it to the person who sent you the game.'));
    },
    async copyAnswers() {
      const el = screens.form, text = answersText(), plain = $('.plain', el), said = $('.said', el);
      try { await navigator.clipboard.writeText(text); setText(said, t('Copied. Now paste it to the person who sent you the game.')); }
      catch { plain.value = text; plain.hidden = false; plain.focus(); plain.select(); setText(said, t('Copy the text below and paste it to the person who sent you the game.')); plain.scrollIntoView({ block: 'end' }); }
    },
    friend: () => on.friend(), leave: () => on.leave(), host: () => on.host(), join: () => join(),
    async copyLink() { try { await navigator.clipboard.writeText(F.url); friend({ said: 'Link copied.' }); } catch { getSelection().selectAllChildren($('.url', screens.friend)); friend({ said: document.execCommand('copy') ? 'Link copied.' : 'Copy the link below.' }); } },      // a plain http address, as on a phone at home, has no clipboard: the old way still copies
    skip: () => on.skip(), start: () => on.start(), title: () => on.title ? on.title() : show('title'), pause: () => on.pause(), resume: () => on.resume(), quit: () => on.quit(), again: () => on.again(), next: () => on.next(),
    hero(id) { if (id === S.hero) return; if (!players(S.save).includes(id)) return cur === 'friend' ? friend({ said: t('Beat {name} on the ladder or in a cup final to play as her', { name: CAST[id].name }) }) : hint(t('Beat {name} on the ladder or in a cup final to play as her', { name: CAST[id].name })); S.hero = id; if (S.rival !== 'even') S.rival = null; S.tier = -1; on.pick(id); cur === 'friend' ? paintFriend() : paintHero(); },
    event(v) { S.event = v; paintSwitches(); paintHero(); on.event?.(v); }, cup(v) { S.tier = +v; paintHero(); $(`[data-do=cup][data-v="${v}"]`)?.focus({ preventScroll: true }); },
    kit(k) { if (!kitOpen(S.save, S.hero, +k)) return hint(t('Win the {cup} Cup with {name}', { cup: t(CUPS[k - 1].name), name: CAST[S.hero].name })); on.kit?.(+k); paintHero(); }, wear(k) { on.kit?.(+k); on.quit(); },
    rival(id) { S.rival = id; $$('.rung').forEach(r => r.setAttribute('aria-pressed', r.dataset.v === id)); if (id === 'even') return hint(t("I'm at level {n}. So is this rival.", { n: shown(evenBout(S.save, S.control).level) })); const bits = starsOf(S.save, S.hero, id), next = [1, 2, 4].findIndex(b => !(bits & b)); hint(t(next < 0 ? 'Three stars. Again?' : STARS[next].next)); },
    play: () => (S.last = S.rival, on.play({ hero: S.hero, rival: S.rival, control: S.control, target: S.target, event: S.event, tier: S.tier })),
    control(v) { S.control = v; paintSwitches(); on.control(v); if (cur === 'friend') paintFriend(); },
    target(v) { S.target = +v; paintSwitches(); on.target?.(+v); },
    lang(v) { setLang(v); relabel(); on.lang?.(v); },
    tune() { S.tune = TUNES[(TUNES.findIndex(x => x.id === S.tune) + 1) % TUNES.length].id; paintSwitches(); on.tune?.(S.tune); },
    mute() { S.muted = !S.muted; paintSwitches(); on.mute(S.muted); },
  };
  listen(ui, 'click', e => {
    const b = e.target.closest('[data-do]'), late = e.detail && tapped.on !== cur && e.timeStamp - tapped.t < 350 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 40; if (!b || late) return;      // the second half of a double tap belongs to the screen before
    tapped = { on: cur, t: e.timeStamp, x: e.clientX, y: e.clientY };
    tick(['hero', 'rival', 'target', 'control', 'event', 'cup', 'kit', 'answer', 'lang', 'racket', 'use', 'way'].includes(b.dataset.do) ? 'move' : 'confirm');
    actions[b.dataset.do](b.dataset.v);
  });

  const first = () => ['.main', '.wear', '.next', '.again', '.swap', '[aria-pressed=true]', 'button'].map(s => $$(s, screens[cur]).find(b => !b.disabled && !b.hidden && b.offsetParent && !(cur === 'friend' && b.dataset.do === 'leave'))).find(Boolean);      // the button Enter presses when none has the focus
  /* keyboard in menus: arrows move to the nearest button that way, Enter presses it, Esc goes back */
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function moveFocus([dx, dy]) {
    const all = $$('button:not(:disabled):not([hidden])', screens[cur]), from = document.activeElement;
    if (!all.includes(from)) return first()?.focus({ preventScroll: true });
    const mid = el => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = mid(from);
    let best = null, score = Infinity;
    for (const el of all) {
      const [ex, ey] = mid(el), along = (ex - x) * dx + (ey - y) * dy, across = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
      const far = along * 2 + across * (dx ? 8 : 1); if (along > 6 && far < score) { score = far; best = el; }      // left and right stay in the row // nearest row first, then nearest in it
    }
    if (best) { best.focus({ preventScroll: !['form', 'dares', 'friend'].includes(cur) }); tick('move'); }
  }
  listen(window, 'keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (ui.dataset.in !== 'keys') { ui.dataset.in = 'keys'; paintCoach(); }
    if (!cur || cur === 'match') return;
    if (e.repeat && e.key === 'Enter' && cur !== 'form') { e.preventDefault(); return; }      // one press, one button: holding it must not run on into the next screen
    if (/Up|Down/.test(e.key) && DIR[e.key] && cur === 'report') return;      // the page scrolls
    if (DIR[e.key]) { moveFocus(DIR[e.key]); e.preventDefault(); }
    else if (cur === 'pause' && (e.key === 'Escape' || e.key.toLowerCase() === 'p') && !e.repeat) { on.resume(); e.preventDefault(); }
    else if (['form', 'report', 'dares', 'yours'].includes(cur) && e.key === 'Escape') { actions.close(); e.preventDefault(); }
    else if (cur === 'replay' && e.key === 'Escape') { on.skip(); e.preventDefault(); }
    else if (cur === 'select' && e.key === 'Escape') { actions.title(); e.preventDefault(); }
    else if (cur === 'friend' && e.key === 'Escape') { actions.leave(); e.preventDefault(); }
    else if (e.key === 'Enter' && !screens[cur].contains(document.activeElement)) { first()?.click(); e.preventDefault(); }
  });
  listen(window, 'pointerdown', e => { const how = e.pointerType === 'mouse' ? 'mouse' : 'touch'; if (how === 'touch') ui.dataset.touch = ''; if (ui.dataset.in !== how) { ui.dataset.in = how; paintCoach(); } }, { capture: true });
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
  ui.dataset.in = touch ? 'touch' : 'mouse'; if (touch) ui.dataset.touch = ''; // data-touch shows the on-screen stick

  /* on-screen stick and buttons (stick mode). The base jumps to the thumb, so nobody has to look for it. */
  const zone = $('.stick'), base = $('.base'), knob = $('.base i');
  let thumb = null, ox = 0, oy = 0;
  const lean = (x, y) => { knob.style.transform = `translate(${x * 34}px, ${-y * 34}px)`; on.stick(x, y); };
  function letGo() { if (thumb === null) return; thumb = null; base.style.transform = ''; lean(0, 0); }
  listen(zone, 'pointerdown', e => {
    if (thumb !== null) return;
    const r = zone.getBoundingClientRect(), half = base.offsetWidth / 2;
    thumb = e.pointerId; zone.setPointerCapture(thumb);
    ox = Math.max(r.left + half, Math.min(r.right - half, e.clientX)); oy = Math.max(r.top + half, Math.min(r.bottom - half, e.clientY));
    base.style.transform = `translate(${ox - r.left - base.offsetLeft - half}px, ${oy - r.top - base.offsetTop - half}px)`;
    drag(e);
  });
  function drag(e) {
    if (e.pointerId !== thumb) return;
    let x = (e.clientX - ox) / 46, y = (oy - e.clientY) / 46; const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    lean(l < .14 ? 0 : x, l < .14 ? 0 : y);
  }
  listen(zone, 'pointermove', drag);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(zone, t, e => { if (e.pointerId === thumb) letGo(); });
  listen(window, 'blur', letGo);
  for (const b of $$('[data-press]')) {
    listen(b, 'contextmenu', e => e.preventDefault());      // a long press is a hold, not a menu
    listen(b, 'pointerdown', e => { e.preventDefault(); b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capture */ } on.hold(b.dataset.press, e.timeStamp); });      // captured: a thumb that slides off while it aims still has to let go
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(b, t, () => { if (!b.classList.contains('down')) return; b.classList.remove('down'); on.release(t === 'pointerup' ? b.dataset.press : null); });
    listen(b, 'click', e => { if (e.detail === 0) on.press(b.dataset.press); }); // keyboard or screen reader activation
  }

  /* screens */
  function show(name, data = {}) {
    for (const k of ['hero', 'control', 'target', 'muted', 'tune', 'rival', 'event', 'save']) if (data[k] !== undefined) S[k] = data[k];
    if (data.scout !== undefined) { H.scout = data.scout; if (H.scout) paintScout(data.kit); scout.classList.toggle('on', H.scout); }
    if (data.practice !== undefined) screens.match.classList.toggle('training', data.practice);
    if (data.cup !== undefined) $('[data-do=again]', screens.pause).hidden = data.cup || !!data.live;      // a cup match cannot be played again, nor one against a friend
    if (data.live !== undefined && data.live !== S.live) { S.live = data.live; $('.pause h2').innerHTML = pauseWord(S.live); $('.goes', screens.pause).hidden = !S.live; setText($('[data-do=quit] span', screens.pause), t(S.live ? 'Leave' : 'Quit')); }
    const from = cur; cur = name;
    if (from === 'match') letGo();
    paintSwitches();
    if (name === 'select') { S.rival = S.last === 'even' ? 'even' : null; S.tier = -1; paintHero(); }
    if (name === 'match') { if (from !== 'pause') resetHud(); document.activeElement?.blur?.(); }
    if (name === 'result') paintResult(data);
    if (name === 'friend') { F = { view: 'lobby', ...data.friend }; if (data.code !== undefined) codeEl.value = data.code; paintFriend(); }
    for (const k in screens) { const el = screens[k], vis = k === name || (k === 'match' && name === 'pause'); el.classList.toggle('on', vis); el.inert = k !== name; }
    if (from && from !== name && from !== 'pause' && name !== 'pause') wipe();
    if (name !== 'match') {
      clearTimeout(cutTimer); cut.classList.remove('on'); hush(); // nothing from play stays over a menu
      setServe(''); first()?.focus({ preventScroll: true });
      if (name === 'friend') { screens.friend.classList.toggle('invited', !!data.code); if (data.code) $('.join', screens.friend).focus({ preventScroll: true }); }
    }
    coachEl.classList.toggle('on', !!step && name === 'match');
  }
  // The new screen starts covered by three slanted bands that slide away, which hides the scene change behind it
  function wipe() {
    if (calm.matches) return;
    $$('.wipe i').forEach((b, i) => b.animate([{ transform: 'translateX(0) skewX(-14deg)' }, { transform: `translateX(${i % 2 ? -102 : 102}%) skewX(-14deg)` }], { duration: 300, delay: 30 + (2 - i) * 70, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'backwards' }));
  }

  /* a match against a friend. F: what main.js last said about it */
  let F = { view: 'lobby' }; const codeEl = $('#code', screens.friend);
  function paintFriend() {
    const el = screens.friend, { view, code, url, foe, first, secs, delay, said } = F; for (const v of $$('.view', el)) v.hidden = v.dataset.view !== view;
    $('.new', el).hidden = view !== 'lobby' || S.save[S.control === 'stick' ? 'coachedStick' : 'coached'];
    for (const b of $$('.tile', el)) { const ok = players(S.save).includes(b.dataset.v); b.setAttribute('aria-pressed', b.dataset.v === S.hero); b.setAttribute('aria-disabled', !ok); b.classList.toggle('shut', !ok); }
    for (const b of $$('.host, .join', el)) b.disabled = !!F.busy; setText($('.said', el), said ? t(said) : F.busy ? t('Connecting') : '');
    if (view === 'wait') { for (const e of $$('[data-view=wait] > :not(.dots3)', el)) e.hidden = !code;      /* who has joined has no code to send */ setText($('.code', el), code); $('.code', el).setAttribute('aria-label', [...code].join(' ')); setText($('.url', el), url); }
    if (view === 'versus') {
      [[S.hero, S.control], [foe.hero, foe.control]].forEach(([id, how], i) => { const e = $('.e' + i, el); e.style.setProperty('--bg', CAST[id].aura); if (e.dataset.id !== id + foe.kit) { e.dataset.id = id + foe.kit; $('.mug', e).innerHTML = i ? face(id, foe.kit) : myFace(id); } setText($('b', e), CAST[id].name + (i && id === S.hero ? ' 2' : '')); setText($('small', e), t(how === 'stick' ? 'Stick' : 'Swipe')); });
      setText($('.who1', el), first ? t('You serve first') : t('{foe} serves first', { foe: CAST[foe.hero].name + (foe.hero === S.hero ? ' 2' : '') })); setText($('.count', el), String(secs)); setText($('.lagging', el), delay === undefined ? '' : t('Delay: {n} s', { n: delay.toFixed(2) }));
    }
  }
  function friend(data) { const was = F.view; F = { ...F, said: '', busy: false, ...data }; if (data.open) screens.friend.classList.remove('invited'); if (cur !== 'friend') return; paintFriend(); if (was !== F.view) { $('.page', screens.friend).scrollTop = 0; first()?.focus({ preventScroll: true }); } }
  const join = () => { const c = codeEl.value.normalize('NFKC').replace(/^.*join=/i, '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (c.length === 4) on.join(c); else { friend({ said: 'No match with that code. Check the letters.', open: true }); codeEl.focus(); } };
  listen(codeEl, 'keydown', e => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && !e.repeat) join(); }); listen(codeEl, 'focus', () => codeEl.select());
  // A line under the score that stays until it is taken away: the other player is gone, or the connection is
  const lagEl = $('.lag'); function lag(text) { if (H.lag === text) return; H.lag = text; if (text) setText($('span', lagEl), text); lagEl.classList.toggle('on', !!text); }
  // The rematch button of a match against a friend: '' to press, or why it cannot be pressed
  function rematch(text, open) { const b = $('.again', screens.result); setText($('span', b), text); b.classList.toggle('long', text.length > 9); b.disabled = !open; b.classList.toggle('play', open); $('.swap', screens.result).classList.toggle('play', !open); }

  /* match HUD: called every frame, so compare numbers first and touch the DOM only on change */
  const H = {}, scoreEl = $('.score'), digits = [$('.n0'), $('.n1')], sides = [$('.s0'), $('.s1')], meters = [$('.m0'), $('.m1')], bars = $$('.bar i'), gas = $$('.gas'), flag = $('.flag'), serveEl = $('.serve'), scout = $('.scout');
  function resetHud() { H.a = H.b = H.serve = H.g0 = H.g1 = H.s0 = H.s1 = H.id0 = H.id1 = -1; H.point = -1; H.phase = H.ask = ''; flag.classList.remove('on'); }
  resetHud();
  const pop = el => { if (!calm.matches) el.animate([{ transform: 'scale(1.9) rotate(-8deg)' }, { transform: 'scale(.92)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); };
  function setServe(text) { if (text) setText($('span', serveEl), text); serveEl.classList.toggle('on', !!text); }

  // Before the first serve: who is over there and what troubles them
  function paintScout(kit = H.kit) {
    H.kit = kit; const c = CAST[S.rival], [how, tip] = ADVICE[S.rival]; $('.mug', scout).style.setProperty('--bg', c.aura); $('.mug', scout).innerHTML = face(S.rival, kit); setText($('b', scout), c.name); setText($('p span', scout), t(how)); setText($('strong', scout), t(tip));
  }
  function hud(m) {
    if (H.scout && m.phase !== 'intro' && !(m.phase === 'serve' && !m.serving)) { H.scout = false; scout.classList.remove('on'); }
    const a = m.score[0], b = m.score[1], p0 = m.players[0], p1 = m.players[1];
    if (p0.id !== H.id0 || p1.id !== H.id1) {
      H.id0 = p0.id; H.id1 = p1.id; S.hero = p0.id; S.rival = p1.id;
      [p0, p1].forEach((p, i) => { const c = CAST[p.id]; setText($('b', sides[i]), i ? him() : c.name); sides[i].style.setProperty('--bg', c.aura); meters[i].style.setProperty('--tint', c.aura); });
      setText($('b', meters[0]), t(CAST[p0.id].move));
    }
    if (a !== H.a || b !== H.b || m.server !== H.serve) {
      if (a !== H.a) { setText(digits[0], String(a)); if (a) pop(digits[0]); }
      if (b !== H.b) { setText(digits[1], String(b)); if (b) pop(digits[1]); }
      H.a = a; H.b = b; H.serve = m.server;
      scoreEl.classList.toggle('wide', Math.max(a, b) > 9);
      sides[0].classList.toggle('serving', m.server === 0); sides[1].classList.toggle('serving', m.server === 1);
      const who = m.matchPoint ?? -1;
      if (who !== H.point) { H.point = who; flag.classList.toggle('on', who >= 0); if (who >= 0) { setText($('span', flag), who === 2 ? t('Next point wins') : t('{name}: match point', { name: who ? him() : CAST[p0.id].name })); flag.style.setProperty('--bg', who === 1 ? '#fff' : '#ffd23f'); } }
      live.textContent = [t('{name} {a}, {rival} {b}.', { name: CAST[p0.id].name, a, rival: him(), b }), who >= 0 && t('Match point.'), t('{name} to serve.', { name: m.server ? him() : CAST[p0.id].name })].filter(Boolean).join(lang().gap);
    }
    for (let i = 0; i < 2; i++) { // 40 steps are finer than the eye can follow on a bar this small
      const v = Math.min(40, Math.floor(m.players[i].super * 40 + 1e-6)), key = i ? 's1' : 's0';
      if (v === H[key]) continue;
      H[key] = v; bars[i].style.transform = `scaleX(${v / 40})`; meters[i].classList.toggle('full', v === 40);
      if (!i) setText($('b', meters[0]), t(v === 40 ? 'Ready!' : CAST[p0.id].move));
    }
    for (let i = 0; i < 2; i++) {
      const v = Math.ceil(m.players[i].energy * 30), key = i ? 'g1' : 'g0'; if (v === H[key]) continue;
      H[key] = v; gas[i].firstChild.style.transform = `scaleX(${v / 30})`; gas[i].dataset.at = v > 15 ? 'full' : v > 8 ? 'half' : 'low';
    }
    const ask = m.phase === 'serve' && m.server === 0 && cur === 'match';
    if (ask !== H.ask) { H.ask = ask; if (step) paintCoach(); else setServe(ask ? t(COACH.serve[style()][0]) : ''); }
  }

  /* call-outs */
  const lanes = { small: $('.call.small'), big: $('.call.big') }, band = $('.band'), cache = new Map();
  function letters(text, look) { const key = text + (look.top || ''); if (!cache.has(key)) cache.set(key, (look.burst ? burst(13, 60) : '') + lettering(text, look)); return cache.get(key); }
  function play(el, frames, ms) { for (const a of el.getAnimations()) a.cancel(); el.animate(calm.matches ? [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .8 }, { opacity: 0 }].map(f => ({ transform: 'none', ...f })) : frames, { duration: ms + 220, fill: 'backwards' }); }
  function say(text, tone, more = '') {               // more: a smaller line under a ruling
    const look = CALL[text] || CALL[text + '!'] || TONE[tone] || (tone === 'bad' ? { lane: 'big', ms: 800, top: '#d5dcf0', low: '#9aa6cc' } : null);
    const ruling = tone === 'call';
    if (!look) { // anything longer runs across the screen as a band
      band.classList.toggle('low', ruling);
      band.innerHTML = `<div class="strip" style="--n:${span(text)}"><b class="disp">${text}</b>${more && `<small>${more}</small>`}</div>`;
      return play(band, [{ transform: 'translateX(-104%)' }, { transform: 'translateX(0)', offset: ruling ? .09 : .14, easing: 'linear' }, { transform: 'translateX(1.5%)', offset: ruling ? .9 : .82, easing: 'ease-in' }, { transform: 'translateX(104%)' }], ruling ? 1700 : 1000);
    }
    const el = lanes[look.lane], off = tone === 'near' || tone === 'off' || text === 'On time'; el.innerHTML = letters(off ? t(text).replace(/ /g, '\u2002') : t(text), look); el.classList.toggle('secs', off); if (look.lane === 'big') el.classList.toggle('up', ruling); if (ruling) lanes.small.replaceChildren();      // how early or late you were needs more room between the words, and a larger size
    const wobble = look.shake ? [{ transform: 'rotate(4deg)', offset: .22 }, { transform: 'rotate(-3deg)', offset: .3 }, { transform: 'rotate(2deg)', offset: .38 }] : [];
    play(el, [{ transform: 'scale(2.3) rotate(7deg)', opacity: 0, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'scale(.9)', opacity: 1, offset: .13 }, { transform: 'scale(1.04)', offset: .19 }, ...wobble, { transform: 'none', opacity: 1, offset: .8, easing: 'ease-in' }, { transform: 'translate(26%, -14%) skewX(-24deg)', opacity: 0 }], look.ms);
  }

  // The name of the rival's shot: written and measured first, on screen once main.js has found it a place. shut(): what it must not cover, or the whole screen while a big line runs
  const shotEl = $('.named'), solid = $$('.match :is(.score, .meter, .icon, .flag, .lag, .task, .holdtip, .wallside, .wallback, .base, .keys .btn)'), busy = el => el.getAnimations().some(a => a.playState === 'running');
  function shot(text) { if (!text) return void shotEl.classList.remove('on'); setText(shotEl, text); shotEl.style.setProperty('--bg', CAST[S.rival].aura); return { w: shotEl.offsetWidth, h: shotEl.offsetHeight }; }
  function shotAt(x, y) { shotEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; shotEl.classList.add('on'); }
  function shut() {
    if (busy(lanes.big) || busy(band) || cut.classList.contains('on') || coachEl.classList.contains('on')) return [[0, 0, innerWidth, innerHeight]];
    const word = busy(lanes.small) && $('.letters', lanes.small); return [...solid.filter(el => !el.matches('.flag, .lag, .task, .holdtip, .wallside, .wallback') || el.classList.contains('on')), ...(word ? [word] : [])].map(el => el.getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom]);
  }

  /* special move panel */
  let cutTimer = 0;
  function cutIn({ name, move, color, image }) {
    clearTimeout(cutTimer);
    cut.style.setProperty('--bg', color);
    cut.innerHTML = `<div class="blade edge"></div><div class="blade fill">${speedLines()}<i class="dots"></i></div><div class="blade art"></div><b class="slab who"><span>${name}</span></b><div class="title">${lettering(t(move).replace(/[ \u200b]/, '\n'), { top: '#fff', low: '#fff2a8', rim: color })}</div>`;
    if (image) { const pic = typeof image === 'string' ? Object.assign(new Image(), { src: image, alt: '' }) : image; $('.art', cut).append(pic); }
    cut.classList.remove('on'); void cut.offsetWidth; cut.classList.add('on'); // restarts the CSS animation if two come close together
    cutTimer = setTimeout(() => { cut.classList.remove('on'); cut.replaceChildren(); }, 900);
  }

  /* first-match hints */
  const style = () => S.control === 'stick' ? (ui.dataset.in === 'touch' ? 'stick' : 'stickKeys') : ui.dataset.in === 'touch' ? 'touch' : 'keys';
  function paintCoach() {
    if (!step) return;
    const s = H.ask === true ? 'serve' : step, how = style(), [head, more] = COACH[s][how];
    ui.dataset.hint = s; coachEl.dataset.how = how;
    setText($('strong', coachEl), t(head)); setText($('p span', coachEl), t(more));
  }
  function coach(next) {
    step = next || null;
    if (!step) delete ui.dataset.hint;
    if (step) { setServe(''); paintCoach(); }
    coachEl.classList.toggle('on', !!step && cur === 'match');
  }

  // Swipe mode, until you have played each a few times: at which edge of the screen a swipe would go off a wall
  const wallSide = $('.wallside'), wallBack = $('.wallback');
  function walls(cue) {
    const on = cue && !cue.queued && !cue.dig, side = on && S.save?.boasts < 5 ? cue.side : 0, back = !!on && cue.back && S.save?.backs < 5;
    if (H.wall !== side) { H.wall = side; wallSide.classList.toggle('on', side !== 0); if (side) wallSide.dataset.at = side < 0 ? 'left' : 'right'; } if (H.back !== back) { H.back = back; wallBack.classList.toggle('on', back); }
  }
  const holdTip = $('.holdtip'); function tip(on) { if (H.tip !== on) { H.tip = on; holdTip.classList.toggle('on', on); } }      // stick mode, until you have held a few shots; never with a ring on screen, which it could cover
  // Practice: the name of the shot to play, and which way to swipe or lean for it. The target itself is on the floor.
  const task = $('.task');
  function aim(a) {
    const key = a ? a.id + a.side + S.control + lang().id : ''; if (key === H.task) return; H.task = key; task.classList.toggle('on', !!a); if (a) ui.dataset.aim = a.id; else delete ui.dataset.aim; if (!a) return; task.dataset.id = a.id;
    const way = arrow(a, S.control); setText($('b', task), t(a.name)); task.classList.toggle('taps', way === null); $('svg', task).style.transform = `rotate(${way || 0}deg)`;
  }
  function hush() { for (const el of [lanes.small, lanes.big, band]) for (const x of el.getAnimations()) x.cancel(); }
  // Practice shows where you are in place of the score
  function train(text) { setText($('span', flag), text); flag.style.setProperty('--bg', '#fff'); flag.classList.add('on'); }
  relabel();
  return { show, shot, shotAt, shut, walls, tip, aim, friend, lag, rematch, online(yes) { ui.classList.toggle('online', yes); }, hud, train, hush, say, cutIn, coach, destroy() { stop.abort(); clearTimeout(cutTimer); ui.remove(); } };
}
