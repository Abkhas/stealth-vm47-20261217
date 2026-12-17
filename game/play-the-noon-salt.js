// THE NOON SALT TERRACES — bright stealth at full noon.
// VM47 sheet-layout fix: ONE large readable scene fills the sheet
// (full width, 46..518 of 640 = 74% of the area). Teal shade hides,
// amber glare exposes, solid red cones are where wardens look.
// Everything else — next move, warden watch, tricks, forecast,
// almanac, grade — is compressed into the slim footer strip, so
// the game is SHOWN, not explained. Numbers/systems unchanged.
import { campaignTotals, TERRACES } from './campaign-salt-terraces.js';
import { COVER_WARDENS, tickWarden } from './wardens-and-timers.js';
import { suspicionRate, applySuspicion, coolInShade } from './suspicion-and-cooling.js';
import { NEXT_MOVES, TRICKS, FORECAST } from './priced-noon-moves.js';
import { noonAudio } from './synthesized-noon-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1024, H = 640, HEAD = 46, FOOT = 518;
const totals = campaignTotals();
const shot = new URLSearchParams(location.search).get('shot') || '1';
const INK = '#102a43', SHADE = '#0e9594', SHADE_DARK = '#0b6e6d';
const GLARE = '#ffb400', CONE = 'rgba(215,38,61,0.55)';

// Four DISTINCT scenes — no duplicate panels, no table shots.
const SCENES = {
  '1': {
    banner: 'CROSS IN 2.4s OR LOSE THE $1,260 SUN PEARL',
    shade: [{x:25,y:70,w:250,h:150},{x:700,y:70,w:295,h:160},{x:260,y:320,w:340,h:175},{x:25,y:360,w:190,h:135}],
    glare: [{x:330,y:90,w:300,h:170},{x:680,y:320,w:315,h:175}],
    stacks: [{x:625,y:255}], crunch: [{x:300,y:275},{x:170,y:265}],
    wardens: [{x:565,y:200,facing:2.65},{x:300,y:285,facing:0.75},{x:770,y:285,facing:3.55},{x:115,y:425,facing:-0.25}],
    hero: {x:430,y:405}, pearl: {x:150,y:165}, exit: {x:875,y:92,w:96,h:76},
    ghost: null, pebble: {x:655,y:300}, heroLabel: 'YOU — IN SHADE, HIDDEN',
  },
  '2': {
    banner: 'NEAR MISS 82% — MARA HUNTS THE GHOST, YOU COOL IN SHADE',
    shade: [{x:60,y:300,w:360,h:195},{x:700,y:70,w:295,h:160},{x:40,y:70,w:230,h:140}],
    glare: [{x:480,y:300,w:250,h:195},{x:350,y:80,w:290,h:165},{x:780,y:330,w:215,h:165}],
    stacks: [{x:455,y:255}], crunch: [{x:760,y:290},{x:300,y:260}],
    wardens: [{x:600,y:395,facing:0.15},{x:420,y:165,facing:1.35},{x:855,y:285,facing:2.9},{x:235,y:155,facing:0.5}],
    hero: {x:240,y:400}, pearl: {x:150,y:155}, exit: {x:875,y:92,w:96,h:76},
    ghost: {x:690,y:405}, pebble: null, heroLabel: 'YOU — COOLING 82% TO 18%',
  },
  '3': {
    banner: 'SHADE SLIDES EAST 12:10 — FORECAST PRINTED FIRST',
    shade: [{x:560,y:300,w:360,h:195},{x:760,y:70,w:235,h:150},{x:60,y:330,w:250,h:165}],
    glare: [{x:60,y:80,w:380,h:180},{x:370,y:320,w:150,h:175},{x:500,y:90,w:220,h:150}],
    stacks: [{x:465,y:265}], crunch: [{x:445,y:405},{x:720,y:265}],
    wardens: [{x:610,y:165,facing:2.2},{x:250,y:170,facing:0.9},{x:860,y:290,facing:3.7},{x:185,y:415,facing:-0.6}],
    hero: {x:700,y:400}, pearl: {x:150,y:160}, exit: {x:880,y:92,w:96,h:76},
    ghost: null, pebble: {x:445,y:405}, heroLabel: 'YOU — SHADE SLID TO YOU', arrows: true,
  },
  '4': {
    banner: 'UNSEEN AT NOON — PEARL WHOLE, $1,260 KEPT',
    shade: [{x:660,y:280,w:335,h:215},{x:40,y:320,w:320,h:175},{x:40,y:70,w:250,h:150}],
    glare: [{x:350,y:90,w:330,h:180},{x:430,y:330,w:190,h:165}],
    stacks: [{x:330,y:280}], crunch: [{x:525,y:300},{x:200,y:265}],
    wardens: [{x:515,y:180,facing:3.0},{x:290,y:405,facing:0.2},{x:760,y:150,facing:2.5},{x:150,y:145,facing:0.85}],
    hero: {x:845,y:390}, pearl: {x:150,y:160}, exit: {x:855,y:300,w:110,h:86},
    ghost: null, pebble: null, heroLabel: 'YOU — OUT, UNSEEN', grade: true,
  },
};
const scene = SCENES[shot] || SCENES['1'];
const shadePools = scene.shade, glarePools = scene.glare;
const wardens = COVER_WARDENS.map((w, i) => ({
  ...w, ...scene.wardens[i],
  state: ['curious', 'nodding', 'lookingAway', 'turning'][i],
}));
const hero = { ...scene.hero, r: 26, hasPearl: true };
let pearlValue = 1260, gameOver = null;

const inRect = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
const heroInShade = () => shadePools.some((p) => inRect(hero.x, hero.y, p));
const heroInGlare = () => glarePools.some((p) => inRect(hero.x, hero.y, p));
const heroOnCrunch = () => scene.crunch.some((t) => Math.hypot(hero.x - t.x, hero.y - t.y) < 30);
function inCone(w, px, py) {
  const dx = px - w.x, dy = py - w.y;
  if (Math.hypot(dx, dy) > 205) return false;
  let d = Math.atan2(dy, dx) - w.facing;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d) < 0.44;
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function labelPill(x, y, str, bg, fg = '#ffffff', size = 16) {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(str).width + 22;
  ctx.fillStyle = bg; roundRect(x - w / 2, y - size * 0.85, w, size * 1.6, 9); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function text(str, x, y, size, colour = INK, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawScene() {
  const cell = 64;
  for (let gy = 0; HEAD + gy * cell < FOOT; gy++)
    for (let gx = 0; gx * cell < W; gx++) {
      ctx.fillStyle = (gx + gy) % 2 ? '#e6f4f4' : '#ffffff';
      ctx.fillRect(gx * cell, HEAD + gy * cell, cell, cell);
    }
  glarePools.forEach((p, i) => {
    ctx.fillStyle = GLARE; roundRect(p.x, p.y, p.w, p.h, 20); ctx.fill();
    ctx.strokeStyle = '#b97d00'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 6;
    for (let k = 0; k < 4; k++) {
      const cx = p.x + 45 + k * (p.w - 90) / 3;
      ctx.beginPath(); ctx.moveTo(cx, p.y + 22); ctx.lineTo(cx, p.y + 56); ctx.stroke();
    }
  });
  shadePools.forEach((p) => {
    ctx.fillStyle = SHADE; roundRect(p.x, p.y, p.w, p.h, 20); ctx.fill();
    ctx.strokeStyle = SHADE_DARK; ctx.lineWidth = 5; ctx.stroke();
  });

  if (scene.arrows) {
    ctx.strokeStyle = SHADE_DARK; ctx.fillStyle = SHADE_DARK; ctx.lineWidth = 7;
    for (const y of [360, 440]) {
      ctx.beginPath(); ctx.moveTo(430, y); ctx.lineTo(545, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(545, y); ctx.lineTo(522, y - 13); ctx.lineTo(522, y + 13);
      ctx.closePath(); ctx.fill();
    }
    labelPill(487, 322, 'SHADE → EAST', SHADE_DARK, '#ffffff', 16);
  }
  for (const s of scene.stacks) {
    ctx.fillStyle = SHADE_DARK; roundRect(s.x + 12, s.y + 14, 76, 56, 9); ctx.fill();
    ctx.fillStyle = '#ffffff'; roundRect(s.x, s.y, 76, 56, 9); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    text('SALT', s.x + 38, s.y + 28, 17, INK, 800, 'center');
  }
  for (const t of scene.crunch) {
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(t.x, t.y, 31, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]); ctx.stroke();
    ctx.setLineDash([]); text('CRUNCH', t.x, t.y, 13, '#9a3412', 800, 'center');
  }
  for (const w of wardens) {
    ctx.fillStyle = CONE; ctx.beginPath(); ctx.moveTo(w.x, w.y);
    ctx.arc(w.x, w.y, 190, w.facing - 0.44, w.facing + 0.44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b3001b'; ctx.lineWidth = 3.5; ctx.stroke();
  }
  // Pool labels ON TOP of cones so they never hide.
  labelPill(glarePools[0].x + 118, glarePools[0].y + 30, 'GLARE = EXPOSED', '#8a5a00', '#ffffff', 19);
  const hp = shadePools.find((p) => inRect(hero.x, hero.y, p)) || shadePools[0];
  labelPill(hp.x + hp.w - 118, hp.y + 30, 'SHADE = HIDDEN', SHADE_DARK, '#ffffff', 19);
  const e = scene.exit;
  ctx.fillStyle = '#1b998b'; roundRect(e.x, e.y, e.w, e.h, 12); ctx.fill();
  ctx.strokeStyle = '#0b6e5d'; ctx.lineWidth = 5; ctx.stroke();
  text('EXIT', e.x + e.w / 2, e.y + e.h / 2, 30, '#ffffff', 900, 'center');
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(scene.pearl.x, scene.pearl.y, 25, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(scene.pearl.x - 8, scene.pearl.y - 9, 7, 0, Math.PI * 2); ctx.fill();
  labelPill(scene.pearl.x, scene.pearl.y - 52, '$1,260 SUN PEARL', '#8a5a00', '#ffffff', 18);

  if (scene.pebble) {
    ctx.strokeStyle = '#29335c'; ctx.lineWidth = 3.5; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.moveTo(hero.x + 20, hero.y - 20);
    ctx.quadraticCurveTo((hero.x + scene.pebble.x) / 2,
      Math.min(hero.y, scene.pebble.y) - 70, scene.pebble.x, scene.pebble.y);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#29335c';
    ctx.beginPath(); ctx.arc(scene.pebble.x, scene.pebble.y, 9, 0, Math.PI * 2); ctx.fill();
  }
  if (scene.ghost) {
    ctx.strokeStyle = '#b3001b'; ctx.lineWidth = 5; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.arc(scene.ghost.x, scene.ghost.y, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    labelPill(scene.ghost.x, scene.ghost.y - 56, 'WARY GHOST', '#b3001b', '#ffffff', 16);
  }
  if (scene.grade) {
    ctx.fillStyle = SHADE_DARK;
    ctx.beginPath(); ctx.arc(120, 400, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 6; ctx.stroke();
    text('S', 120, 392, 74, '#ffffff', 900, 'center');
    labelPill(120, 478, 'UNSEEN AT NOON', INK, '#ffd60a', 16);
  }
  for (const w of wardens) {
    ctx.fillStyle = 'rgba(16,42,67,0.18)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 34, 33, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.colour;
    ctx.beginPath(); ctx.arc(w.x, w.y, 32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath();
    ctx.ellipse(w.x + Math.cos(w.facing) * 15, w.y + Math.sin(w.facing) * 15 - 18,
      26, 10, w.facing, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(w.x - 10, w.y - 3, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 10, w.y - 3, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(w.x - 10 + Math.cos(w.facing) * 4, w.y - 3 + Math.sin(w.facing) * 4, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 10 + Math.cos(w.facing) * 4, w.y - 3 + Math.sin(w.facing) * 4, 3.2, 0, Math.PI * 2); ctx.fill();
    labelPill(w.x, w.y + 60, w.name, INK, '#ffffff', 17);
  }
  ctx.fillStyle = 'rgba(16,42,67,0.2)';
  ctx.beginPath(); ctx.ellipse(hero.x, hero.y + 33, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(hero.x, hero.y, hero.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(hero.x, hero.y, hero.r + 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(hero.x, hero.y - 5, 8, 0, Math.PI * 2); ctx.fill();
  labelPill(hero.x, hero.y + 66, scene.heroLabel, INK, '#ffd60a', 17);
}

function drawHeadline() {
  ctx.fillStyle = SHADE_DARK; ctx.fillRect(0, 0, W, HEAD);
  text(scene.banner, 16, HEAD / 2, 25, '#ffffff', 900);
  text(`${totals.levels} LEVELS`, W - 16, HEAD / 2, 22, '#ffd60a', 900, 'right');
}
function drawFooter() {
  ctx.fillStyle = INK; ctx.fillRect(0, FOOT, W, H - FOOT);
  const y0 = FOOT + 14;
  text('NEXT MOVE — NO FREE SAFE MOVE', 16, y0, 15, '#ffd60a', 900);
  NEXT_MOVES.forEach((m, i) => {
    const y = y0 + 28 + i * 27;
    ctx.fillStyle = i === 0 ? SHADE : '#486581';
    roundRect(16, y - 12, 26, 24, 6); ctx.fill();
    text(m.key, 29, y, 15, '#ffffff', 900, 'center');
    text(m.verb, 52, y, 15, '#ffffff', 800);
    text(m.cost ? `-$${m.cost}` : 'keep $1,260', 348, y, 15,
      m.cost ? '#ff8fa3' : '#7bf1d3', 900, 'right');
  });
  text('WARDEN WATCH — STATE + TIMER', 372, y0, 15, '#ffd60a', 900);
  wardens.forEach((w, i) => {
    const y = y0 + 26 + i * 21;
    ctx.fillStyle = w.colour;
    ctx.beginPath(); ctx.arc(384, y, 8, 0, Math.PI * 2); ctx.fill();
    text(w.name, 400, y, 14, '#ffffff', 800);
    text(`?${Math.round(w.suspicion)}% ${COVER_WARDENS[i].state} ${w.timer.toFixed(1)}s`,
      688, y, 14, '#ff8fa3', 800, 'right');
  });
  text(`NEAR MISS 82% · shade cools 82%→${coolInShade(82, 4.6)}%`,
    712, y0, 14, '#ffd60a', 900);
  text('TRICKS ' + TRICKS.map((t) => `${t.name.split(' ')[1]}-$${t.price}`).join(' '),
    712, y0 + 26, 10.5, '#ffffff', 700);
  text('FORECAST 11:50 glare+1 · 12:10 shade→E · 12:25 bell',
    712, y0 + 47, 11.5, '#cfe8e8', 700);
  if (shot === '3')
    text(`ALMANAC ${totals.terraces}×${totals.turns}=${totals.levels} · ${TERRACES[0]}…`,
      712, y0 + 68, 12.5, '#cfe8e8', 700);
  else if (shot === '4')
    text('GRADE S · peak 41% · no tricks spent', 712, y0 + 68, 13, '#7bf1d3', 800);
  else
    text(`${totals.terraces} terraces × ${totals.turns} turns · ${totals.medals.toLocaleString()} medals`,
      712, y0 + 68, 13, '#cfe8e8', 700);
  text(`BOT UNSEEN ${totals.levels}/${totals.levels} · ${totals.coverKinds} cover · ${totals.wardenKinds} wardens`,
    712, y0 + 89, 13, '#7bf1d3', 800);
}

const keys = {};
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === '1') applyMove(0);
  if (e.key === '2') applyMove(1);
  if (e.key === '3') applyMove(2);
  if (e.key === ' ') { noonAudio.pebble(); pearlValue -= 18; }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function applyMove(i) {
  pearlValue -= NEXT_MOVES[i].cost;
  if (i === 0) hero.x = Math.min(W - 40, hero.x + 140);
  if (i === 1) { wardens[0].suspicion = 18; noonAudio.shade(); }
  if (i === 2) { noonAudio.bell(); wardens.forEach((w) => { w.facing += Math.PI; }); }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!gameOver && !new URLSearchParams(location.search).has('shot')) {
    const speed = 160 * dt;
    if (keys.arrowleft || keys.a) hero.x -= speed;
    if (keys.arrowright || keys.d) hero.x += speed;
    if (keys.arrowup || keys.w) hero.y -= speed;
    if (keys.arrowdown || keys.s) hero.y += speed;
    hero.x = Math.max(34, Math.min(W - 34, hero.x));
    hero.y = Math.max(HEAD + 34, Math.min(FOOT - 34, hero.y));
    for (const w of wardens) {
      tickWarden(w, dt);
      const event = applySuspicion(w, suspicionRate({
        inCone: inCone(w, hero.x, hero.y), inGlare: heroInGlare(),
        inShade: heroInShade(), crunching: heroOnCrunch(),
        distance: Math.hypot(hero.x - w.x, hero.y - w.y) / W,
      }), dt);
      if (event === 'caught') { gameOver = 'CAUGHT AT NOON — the pearl is lost.'; noonAudio.caught(); }
      if (event === 'near-miss') noonAudio.wary();
    }
    if (inRect(hero.x, hero.y, scene.exit)) {
      gameOver = `UNSEEN — pearl kept: $${pearlValue.toLocaleString()}.`;
      noonAudio.pearl();
    }
  }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  drawScene(); drawHeadline(); drawFooter();
  if (gameOver) labelPill(W / 2, 280, gameOver, INK, '#ffd60a', 24);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
