/* =====================================================================
   SERIAL POOPER
   A single-screen arcade stealth platformer set in an office tower.
   Sneak, climb, jump, eat, and defile the office. Don't get seen.
   ===================================================================== */
'use strict';
(() => {

// ---------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------
const W = 416, H = 400, S = 2;              // logical size, render scale
const FLOORS = 6, GAP = 56, SLAB = 6, BASE = 388;
const LEFT = 8, RIGHT = 408;
const fy = f => BASE - f * GAP;              // surface (feet) y of floor f
const GRAV = 640, JUMP_V = 196, P_SPEED = 80, CLIMB_SPEED = 52;
const COMBO_WINDOW = 8, GUT_MAX = 5, MAX_FLOOR_POOPS = 16;
const FONT = '"Press Start 2P", "Courier New", monospace';
const HI_KEY = 'serialPooperHi';
const TOUCH = window.matchMedia && matchMedia('(pointer: coarse)').matches;
const LADDER_GRAB = 10;                     // how far from a ladder's center you can grab it

const canvas = document.getElementById('game');
canvas.width = W * S;
canvas.height = H * S;
const ctx = canvas.getContext('2d');

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sign = v => (v < 0 ? -1 : 1);

if (document.fonts && document.fonts.load) {
  document.fonts.load('8px "Press Start 2P"').catch(() => {});
}

// ---------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------
function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function txt(s, x, y, c = '#fff', size = 8, align = 'left') {
  ctx.font = size + 'px ' + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = c;
  ctx.fillText(s, x, y);
}
function txtS(s, x, y, c = '#fff', size = 8, align = 'left') {
  const o = size >= 16 ? 2 : 1;
  txt(s, x + o, y + o, '#000', size, align);
  txt(s, x, y, c, size, align);
}
function panel(x, y, w, h, border = '#3bb4ff') {
  R(x, y, w, h, 'rgba(0,0,0,0.88)');
  ctx.strokeStyle = border; ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function makeSprite(rows, pal) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const col = pal[r[x]];
      if (!col) continue;
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}
function drawSprite(img, x, y, flip = false) {
  x = Math.round(x); y = Math.round(y);
  if (flip) {
    ctx.save(); ctx.translate(x + img.width, y); ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0); ctx.restore();
  } else ctx.drawImage(img, x, y);
}

// ---------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------
const P_PAL = { k: '#111', h: '#4a2e14', c: '#c89a58', C: '#8a6430', s: '#f2c49a', g: '#050505', p: '#2d3550', b: '#1a1a1a' };
const P_HEAD = [
  '...kkkkkk...',
  '..khhhhhhk..',
  '..khhhhhhk..',
  'kkkkkkkkkkkk',
  '...ssssss...',
  '...ssgggg...',
  '...ssssss...',
  '....ssss....',
];
const P_HEAD_BACK = [
  '...kkkkkk...',
  '..khhhhhhk..',
  '..khhhhhhk..',
  'kkkkkkkkkkkk',
  '...hhhhhh...',
  '...hhhhhh...',
  '...ssssss...',
  '....ssss....',
];
const P_BODY = [
  '..cCccccCc..',
  '.cccCccCccc.',
  '.sccCccCccs.',
  '..ccCccCcc..',
  '..cccccccc..',
  '..cccccccc..',
];
const P_BODY_JUMP = [
  's.cCccccCc.s',
  'scccCccCcccs',
  '.ccccCcCccc.',
  '..ccCccCcc..',
  '..cccccccc..',
  '..cccccccc..',
];
const LEG_STAND = ['...pp..pp...', '...pp..pp...', '...pp..pp...', '..bbb..bbb..'];
const LEG_W1 = ['..pp....pp..', '.pp......pp.', '.pp......pp.', 'bbb......bbb'];
const LEG_W2 = ['....pppp....', '....pppp....', '....pppp....', '....bbbbb...'];
const LEG_JUMP = ['..pppppppp..', '..pp....pp..', '.bbb....bbb.', '............'];
const C_BODY1 = ['.scccccccc..', '..cccccccc..', '..ccccccccs.', '..cccccccc..', '..cccccccc..', '..cccccccc..'];
const C_BODY2 = ['..ccccccccs.', '..cccccccc..', '.scccccccc..', '..cccccccc..', '..cccccccc..', '..cccccccc..'];
const C_L1 = ['...pp..pp...', '...pp...pp..', '...pp...pp..', '..bbb....bb.'];
const C_L2 = ['...pp..pp...', '..pp...pp...', '..pp...pp...', '.bb....bbb..'];
const EMPTY4 = ['............', '............', '............', '............'];

const PF = {
  stand: makeSprite([...P_HEAD, ...P_BODY, ...LEG_STAND], P_PAL),
  w1: makeSprite([...P_HEAD, ...P_BODY, ...LEG_W1], P_PAL),
  w2: makeSprite([...P_HEAD, ...P_BODY, ...LEG_W2], P_PAL),
  jump: makeSprite([...P_HEAD, ...P_BODY_JUMP, ...LEG_JUMP], P_PAL),
  c1: makeSprite([...P_HEAD_BACK, ...C_BODY1, ...C_L1], P_PAL),
  c2: makeSprite([...P_HEAD_BACK, ...C_BODY2, ...C_L2], P_PAL),
  squat: makeSprite([...EMPTY4, ...P_HEAD, '..cCccccCc..', '.sccCccCccs.', '..cccccccc..', '.pppppppppp.', '.pp......pp.', 'bbb......bbb'], P_PAL),
};
const LIFE_ICON = makeSprite(P_HEAD, P_PAL);

const W_HEAD = [
  '....hhhh....',
  '...hhhhhh...',
  '...hhsssss..',
  '...hsssks...',
  '...ssssss...',
  '....ssss....',
  '.....ss.....',
];
const G_HEAD = ['...hhhhhh...', '..hhhhhhhhh.', ...W_HEAD.slice(2)];
const W_BODY = [
  '..wwwwrwww..',
  '.wwwwwrwwww.',
  '.wwwwwrwwww.',
  '.swwwwrwwws.',
  '.swwwwwwwws.',
  '..wwwwwwww..',
  '..pppppppp..',
];
const WL_STAND = ['..ppp..ppp..', '..ppp..ppp..', '..ppp..ppp..', '..ppp..ppp..', '..ppp..ppp..', '.kkkk..kkkk.'];
const WL_1 = ['..ppp..ppp..', '.ppp....ppp.', '.ppp....ppp.', 'ppp......ppp', 'ppp......ppp', 'kkk......kkk'];
const WL_2 = ['...pppppp...', '....pppp....', '....pppp....', '....pppp....', '....pppp....', '...kkkkkk...'];

const POOP_IMG = makeSprite(['....b...', '...bb...', '..bBbb..', '.bbbbBb.', 'bBbbbbbb'], { b: '#6b3e12', B: '#a0642a' });
const POOP_DIM = makeSprite(['....b...', '...bb...', '..bbbb..', '.bbbbbb.', 'bbbbbbbb'], { b: '#3a3028' });
const POOP_HUD = makeSprite(['....b...', '...bb...', '..bBbb..', '.bbbbBb.', 'bBbbbbbb'], { b: '#c07a38', B: '#f0b070' });
const BIG_POOP = makeSprite([
  '......bb......',
  '.....bBb......',
  '....bbbbb.....',
  '...bBbbbbbbb..',
  '..bbbbbbbbbb..',
  '..bwkbbbbwkb..',
  '.bbwkbbbbwkbb.',
  '.bbbbbbbbbbbb.',
  'bBbbbkkkkbbbbb',
  'bbbbbbkkbbbbBb',
  '.bbbbbbbbbbbb.',
], { b: '#6b3e12', B: '#a0642a', w: '#fff', k: '#111' });

// Gold Poop (in-app purchase in the iOS app): every poop is drawn with these instead.
const GOLD_POOP_IMG = makeSprite(['....b...', '...bb...', '..bBbb..', '.bbbbBb.', 'bBbbbbbb'], { b: '#c99a1e', B: '#fff1a0' });
const GOLD_POOP_HUD = makeSprite(['....b...', '...bb...', '..bBbb..', '.bbbbBb.', 'bBbbbbbb'], { b: '#e8b820', B: '#fff6c0' });
const GOLD_BIG_POOP = makeSprite([
  '......bb......',
  '.....bBb......',
  '....bbbbb.....',
  '...bBbbbbbbb..',
  '..bbbbbbbbbb..',
  '..bwkbbbbwkb..',
  '.bbwkbbbbwkbb.',
  '.bbbbbbbbbbbb.',
  'bBbbbkkkkbbbbb',
  'bbbbbbkkbbbbBb',
  '.bbbbbbbbbbbb.',
], { b: '#d4a422', B: '#fff1a0', w: '#fff', k: '#3a2800' });

const SKINS = ['#f2c49a', '#d9a066', '#a86a3c', '#7a4a2a', '#ffd9b8'];
const HAIRS = ['#2a1a0a', '#5a3214', '#d8b050', '#111111', '#a8401c', '#9a9a9a'];
const SHIRTS = ['#eeeeee', '#8ab8e8', '#e8a8c8', '#a8d898', '#f0d878', '#d8c8f0'];
const TIES = ['#c02020', '#2040c0', '#208040', '#802080', '#e08020'];
const PANTS = ['#2a3040', '#3a3a48', '#4a3a2a', '#202028'];

function workerFrames(type) {
  let pal, head = W_HEAD;
  if (type === 'guard') { pal = { k: '#111', h: '#1a2a5a', s: pick(SKINS), w: '#34508a', r: '#e8c030', p: '#1a2030' }; head = G_HEAD; }
  else if (type === 'ceo') pal = { k: '#111', h: '#d0d0d0', s: '#f2c49a', w: '#26262c', r: '#e8c030', p: '#16161a' };
  else pal = { k: '#111', h: pick(HAIRS), s: pick(SKINS), w: pick(SHIRTS), r: pick(TIES), p: pick(PANTS) };
  return [WL_STAND, WL_1, WL_2].map(l => makeSprite([...head, ...W_BODY, ...l], pal));
}

// ---------------------------------------------------------------------
// World data
// ---------------------------------------------------------------------
const FLOOR_INFO = [
  { label: '1F LOBBY', wall: '#3b4660', line: '#34405a', trim: '#262c3a', carpet: '#c9c2b0' },
  { label: '2F MAIL',  wall: '#4a4058', line: '#433a50', trim: '#2e2638', carpet: '#8a7a9a' },
  { label: '3F SALES', wall: '#3c5450', line: '#354b47', trim: '#243634', carpet: '#5a8a6a' },
  { label: '4F IT',    wall: '#2e3a4e', line: '#293446', trim: '#1a2232', carpet: '#4a6a9a' },
  { label: '5F HR',    wall: '#5a4a48', line: '#524341', trim: '#382c2a', carpet: '#a8806a' },
  { label: '6F EXEC',  wall: '#4a3420', line: '#422e1c', trim: '#2c1c0e', carpet: '#9a2a2a' },
];

const COMPANIES = ['SYNERGEX INC.', 'QUARTERLY HOLDINGS', 'BEIGE & BLAND LLP', 'PAPERCLIP GLOBAL', 'TPS SOLUTIONS', 'LEVERAGE PARTNERS', 'SYNERGY SQUARED', 'MEGALITH TOWER', 'APEX MONOLITH BANK', 'MEGACORP WORLD HQ'];
const TIPS = [
  'TIP: WORKERS SLIP ON FLOOR POOPS!',
  'TIP: STAND STILL IN A PLANT TO HIDE',
  'TIP: CHAIN POOPS FAST FOR COMBOS',
  'TIP: JUMP OVER WORKERS FOR 100 PTS',
  'TIP: GOLDEN CHILI = TURBO GUT',
  'TIP: FARTS ARE LOUD. WORKERS TURN!',
  'TIP: NEVER SEEN = 3000 STEALTH BONUS',
  "TIP: THE CEO'S THRONE IS WORTH 1000",
];

const WOOD = '#4a2e14';
const OBJ = {
  desk: { w: 26, h: 19, pts: 200, name: 'DESK', draw(x, b) {
    R(x + 1, b - 9, 2, 9, WOOD); R(x + 23, b - 9, 2, 9, WOOD);
    R(x + 14, b - 9, 9, 8, '#6a4220'); R(x + 15, b - 7, 7, 1, '#8a5a30'); R(x + 15, b - 4, 7, 1, '#8a5a30');
    R(x, b - 11, 26, 3, '#9a6a3a'); R(x, b - 11, 26, 1, '#c08a50');
    R(x + 3, b - 19, 11, 7, '#1a1a1a');
    R(x + 4, b - 18, 9, 5, (Math.floor(time * 3 + x) % 9 === 0) ? '#8ad8ff' : '#3a7ac0');
    R(x + 8, b - 12, 2, 1, '#333'); R(x + 16, b - 12, 7, 1, '#ddd');
  } },
  printer: { w: 18, h: 16, pts: 250, name: 'PRINTER', draw(x, b) {
    R(x, b - 12, 18, 12, '#d8d8d0'); R(x, b - 12, 18, 1, '#f0f0e8');
    R(x + 2, b - 14, 14, 2, '#999');
    R(x + 5, b - 16, 8, 2, '#fff');
    R(x + 3, b - 8, 12, 2, '#333'); R(x + 14, b - 11, 2, 1, Math.floor(time * 2) % 2 ? '#4f4' : '#141');
    R(x + 1, b - 1, 16, 1, '#888');
  } },
  cooler: { w: 12, h: 24, pts: 300, name: 'WATER COOLER', draw(x, b) {
    R(x, b - 14, 12, 14, '#e0e0e8'); R(x, b - 14, 1, 14, '#fff');
    R(x + 3, b - 11, 2, 2, '#d33'); R(x + 7, b - 11, 2, 2, '#33d');
    R(x + 2, b - 4, 8, 2, '#aaa');
    R(x + 2, b - 24, 8, 10, 'rgba(110,180,255,0.85)'); R(x + 3, b - 23, 2, 7, 'rgba(220,240,255,0.8)');
    R(x + 4, b - 25, 4, 1, '#3a6ab0');
  } },
  copier: { w: 22, h: 18, pts: 250, name: 'COPIER', draw(x, b) {
    R(x, b - 16, 22, 16, '#c8c8c0'); R(x, b - 18, 22, 3, '#7a7a7a');
    R(x + 15, b - 15, 5, 3, '#2a4a2a'); R(x + 16, b - 14, 1, 1, '#6f6');
    R(x + 2, b - 10, 18, 2, '#999'); R(x + 2, b - 5, 18, 2, '#999');
    R(x - 3, b - 12, 3, 1, '#fff');
  } },
  coffee: { w: 14, h: 18, pts: 300, name: 'COFFEE MAKER', draw(x, b) {
    R(x, b - 8, 14, 2, '#7a5030'); R(x + 1, b - 6, 2, 6, WOOD); R(x + 11, b - 6, 2, 6, WOOD);
    R(x + 2, b - 18, 10, 10, '#2a2a2a'); R(x + 2, b - 18, 10, 2, '#444');
    R(x + 4, b - 13, 6, 5, 'rgba(160,200,220,0.5)'); R(x + 4, b - 11, 6, 3, '#4a200a');
    R(x + 10, b - 16, 1, 1, '#f33');
  } },
  fridge: { w: 16, h: 26, pts: 300, name: 'FRIDGE', draw(x, b) {
    R(x, b - 26, 16, 26, '#e8e8f0'); R(x, b - 26, 1, 26, '#fff'); R(x + 15, b - 26, 1, 26, '#b8b8c0');
    R(x, b - 17, 16, 1, '#999');
    R(x + 12, b - 24, 1, 5, '#888'); R(x + 12, b - 15, 1, 8, '#888');
    R(x + 3, b - 23, 2, 2, '#e33'); R(x + 6, b - 21, 2, 2, '#3a3'); R(x + 3, b - 13, 4, 3, '#ff8');
  } },
  vending: { w: 18, h: 28, pts: 300, name: 'VENDING MACHINE', draw(x, b) {
    R(x, b - 28, 18, 28, '#b02030'); R(x, b - 28, 18, 2, '#d03040');
    R(x + 2, b - 25, 10, 17, '#1a1a2a');
    const sn = ['#ff0', '#f80', '#0cf', '#f4a', '#6f6'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) R(x + 3 + c * 3, b - 24 + r * 4, 2, 2, sn[(r + c) % 5]);
    R(x + 13, b - 24, 3, 7, '#ccc'); R(x + 13, b - 15, 3, 2, '#222');
    R(x + 2, b - 6, 10, 3, '#111');
  } },
  server: { w: 16, h: 30, pts: 400, name: 'SERVER', draw(x, b) {
    R(x, b - 30, 16, 30, '#16161e'); R(x, b - 30, 16, 1, '#3a3a4a');
    for (let i = 0; i < 6; i++) {
      R(x + 2, b - 28 + i * 5, 12, 3, '#2a2a36');
      const on = (Math.floor(time * 6 + i * 7 + x) % 5) !== 0;
      R(x + 3, b - 27 + i * 5, 1, 1, on ? '#4f4' : '#141');
      R(x + 5, b - 27 + i * 5, 1, 1, (Math.floor(time * 4 + i * 3) % 3) ? '#fa0' : '#420');
    }
  } },
  trophy: { w: 14, h: 18, pts: 500, name: 'TROPHY', draw(x, b) {
    R(x + 2, b - 8, 10, 8, '#5a3a1a'); R(x + 3, b - 5, 8, 2, '#c8a030');
    R(x + 6, b - 11, 2, 3, '#e8c030');
    R(x + 3, b - 18, 8, 7, '#e8c030'); R(x + 4, b - 17, 2, 4, '#fff6a0');
    R(x + 1, b - 17, 2, 3, '#e8c030'); R(x + 11, b - 17, 2, 3, '#e8c030');
  } },
  chair: { w: 16, h: 22, pts: 1000, name: "CEO'S THRONE", draw(x, b) {
    R(x + 2, b - 22, 12, 13, '#6a1010'); R(x + 2, b - 22, 12, 1, '#e8c030');
    R(x + 4, b - 20, 8, 9, '#8a1c1c');
    R(x, b - 10, 16, 3, '#7a1818'); R(x, b - 10, 16, 1, '#e8c030');
    R(x + 7, b - 7, 2, 5, '#333'); R(x + 2, b - 2, 12, 2, '#333');
  } },
  plant: { w: 12, h: 20, hide: true, draw(x, b) {
    R(x + 2, b - 7, 8, 7, '#b0602a'); R(x + 2, b - 7, 8, 1, '#d07a3a');
    R(x + 1, b - 15, 10, 8, '#2a8a3a'); R(x + 3, b - 19, 6, 5, '#3aaa4a');
    R(x, b - 12, 3, 4, '#3aaa4a'); R(x + 9, b - 13, 3, 4, '#2a7a32'); R(x + 5, b - 20, 2, 2, '#4aca5a');
  } },
  cube: { w: 24, h: 20, hide: true, draw(x, b) {
    R(x, b - 20, 24, 20, '#5a6a7a'); R(x + 1, b - 19, 22, 18, '#7a8a9a');
    for (let i = 0; i < 5; i++) R(x + 3 + i * 4, b - 18, 1, 16, '#71818f');
    R(x + 15, b - 16, 4, 4, '#ff6');
  } },
};

// Three building layouts. ladders: [floor, x] (connects floor -> floor+1)
const LAYOUTS = [
  { start: 200, exit: 382,
    ladders: [[0, 40], [0, 300], [1, 180], [1, 370], [2, 60], [2, 250], [3, 150], [3, 350], [4, 40], [4, 260]],
    objs: [
      [0, 'plant', 90], [0, 'cooler', 140], [0, 'desk', 196], [0, 'plant', 262], [0, 'vending', 350],
      [1, 'copier', 80], [1, 'plant', 124], [1, 'printer', 250], [1, 'fridge', 322],
      [2, 'coffee', 20], [2, 'cube', 100], [2, 'cube', 136], [2, 'desk', 292],
      [3, 'server', 96], [3, 'server', 114], [3, 'printer', 200], [3, 'cube', 280], [3, 'desk', 378],
      [4, 'desk', 96], [4, 'plant', 190], [4, 'cooler', 222], [4, 'fridge', 300],
      [5, 'trophy', 110], [5, 'desk', 156], [5, 'chair', 186], [5, 'plant', 300],
    ] },
  { start: 60, exit: 14,
    ladders: [[0, 200], [0, 380], [1, 30], [1, 290], [2, 150], [2, 380], [3, 30], [3, 220], [4, 120], [4, 340]],
    objs: [
      [0, 'cooler', 110], [0, 'plant', 150], [0, 'desk', 250], [0, 'vending', 320],
      [1, 'printer', 96], [1, 'copier', 170], [1, 'plant', 240], [1, 'fridge', 340],
      [2, 'cube', 60], [2, 'desk', 90], [2, 'coffee', 230], [2, 'cube', 300], [2, 'desk', 328],
      [3, 'server', 76], [3, 'server', 94], [3, 'plant', 184], [3, 'desk', 270], [3, 'printer', 340],
      [4, 'desk', 56], [4, 'cooler', 176], [4, 'fridge', 270], [4, 'plant', 384],
      [5, 'trophy', 64], [5, 'plant', 160], [5, 'desk', 214], [5, 'chair', 244], [5, 'coffee', 384],
    ] },
  { start: 380, exit: 205,
    ladders: [[0, 120], [0, 260], [1, 40], [1, 360], [2, 200], [2, 300], [3, 80], [3, 340], [4, 60], [4, 380]],
    objs: [
      [0, 'plant', 30], [0, 'vending', 60], [0, 'desk', 180], [0, 'cooler', 330],
      [1, 'printer', 80], [1, 'copier', 166], [1, 'fridge', 220], [1, 'plant', 300],
      [2, 'cube', 80], [2, 'desk', 110], [2, 'coffee', 150], [2, 'cube', 236], [2, 'desk', 328],
      [3, 'server', 20], [3, 'server', 38], [3, 'desk', 120], [3, 'printer', 250], [3, 'plant', 384],
      [4, 'desk', 120], [4, 'cooler', 200], [4, 'plant', 260], [4, 'fridge', 300],
      [5, 'trophy', 120], [5, 'plant', 160], [5, 'desk', 260], [5, 'chair', 290], [5, 'coffee', 340],
    ] },
];

// ---------------------------------------------------------------------
// 10 levels: 3 hand-built towers + 7 generated (deterministic) towers
// ---------------------------------------------------------------------
const TOTAL_LEVELS = 10;
const QUOTAS = [8, 9, 10, 11, 12, 12, 13, 13, 14, 15];
const FLOOR_SETS = [
  ['plant', 'cooler', 'desk', 'vending', 'plant'],
  ['copier', 'printer', 'plant', 'fridge', 'coffee'],
  ['cube', 'desk', 'coffee', 'cube', 'desk'],
  ['server', 'server', 'printer', 'desk', 'plant'],
  ['desk', 'cooler', 'plant', 'fridge', 'cube'],
  ['trophy', 'plant', 'desk', 'chair', 'coffee'],
];
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function genLayout(seed, minTargets) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const r = seeded(seed + attempt * 7919);
    const ri = (a, b) => Math.floor(a + r() * (b - a + 1));
    const ladders = [];
    let ok = true;
    for (let f = 0; f < 5 && ok; f++) {
      const arrivals = ladders.filter(l => l[0] === f - 1).map(l => l[1]);
      const xs = [];
      for (let k = 0; k < 2 && ok; k++) {
        let placed = false;
        for (let t = 0; t < 80; t++) {
          const x = ri(20, 376);
          if (xs.some(o => Math.abs(o - x) < 120) || arrivals.some(o => Math.abs(o - x) < 30)) continue;
          xs.push(x); placed = true; break;
        }
        if (!placed) ok = false;
      }
      xs.forEach(x => ladders.push([f, x]));
    }
    if (!ok) continue;
    const tops = ladders.filter(l => l[0] === 4).map(l => l[1] + 7);
    const exitOpts = [14, 110, 205, 300, 382].filter(x => tops.every(t => Math.abs(t - (x + 10)) > 50));
    if (!exitOpts.length) continue;
    const exit = exitOpts[ri(0, exitOpts.length - 1)];
    const bottoms = ladders.filter(l => l[0] === 0).map(l => l[1] + 7);
    let start = null;
    for (let t = 0; t < 50; t++) { const x = ri(30, 380); if (bottoms.every(b => Math.abs(b - x) > 50)) { start = x; break; } }
    if (start === null) continue;
    const objs = [];
    for (let f = 0; f < FLOORS; f++) {
      const blocked = ladders.filter(l => l[0] === f || l[0] + 1 === f).map(l => [l[1] - 4, l[1] + 18]);
      if (f === 5) blocked.push([exit - 8, exit + 28]);
      if (f === 0) blocked.push([start - 12, start + 12]);
      for (const type of FLOOR_SETS[f]) {
        const w = OBJ[type].w;
        for (let t = 0; t < 80; t++) {
          const x = ri(12, 396 - w), a = x - 5, b = x + w + 5;
          if (blocked.some(([c, d]) => b > c && a < d)) continue;
          blocked.push([x, x + w]); objs.push([f, type, x]); break;
        }
      }
    }
    if (objs.filter(o => !OBJ[o[1]].hide).length < minTargets) continue;
    return { start, exit, ladders, objs };
  }
  return null;
}
const LEVELS = [...LAYOUTS];
for (let L = LAYOUTS.length + 1; L <= TOTAL_LEVELS; L++) {
  LEVELS.push(genLayout(L * 1013, QUOTAS[L - 1] + 3) || LAYOUTS[(L - 1) % LAYOUTS.length]);
}
const TOWER_COLORS = ['#2b3a55', '#4a4058', '#3c5450', '#2e3a4e', '#5a4a48', '#3a3a5a', '#4a3a2a', '#2a4a5a', '#5a2e38', '#1e1e2a'];

const FOODS = {
  burrito: { gut: 2, pts: 50, name: 'BURRITO' },
  donut: { gut: 1, pts: 30, name: 'DONUT' },
  chili: { gut: 5, pts: 200, name: 'GOLDEN CHILI!' },
};

// ---------------------------------------------------------------------
// Audio (WebAudio synth - no assets)
// ---------------------------------------------------------------------
// Sound settings (saved). Volumes are 0-10.
const SETTINGS_KEY = 'serialPooperSettings';
const settings = { sound: true, master: 9, music: 8, sfx: 10, ignoreSilent: false, haptics: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) {}
// On iPhone/iPad (Safari or the app), WebKit's Audio Session API decides whether the
// silent switch mutes the game: 'ambient' follows the switch, 'playback' plays through it.
const SILENT_SWITCH = TOUCH && 'audioSession' in navigator;
let sessionType = null;
// In the iOS app, a native bridge plays haptic feedback ('light', 'medium', 'heavy', 'success', 'warning', 'error').
const HAPTICS = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.haptic;
function buzz(kind) {
  if (HAPTICS && settings.haptics) try { HAPTICS.postMessage(kind); } catch (e) {}
}

// In the iOS app, a native StoreKit bridge sells the Gold Poop upgrade. The app calls
// window.__spStore({ owned, price, state, message }) whenever anything changes.
// (On the web there is no store: no shop, and poop is always brown.)
const STORE = (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.store) || window.__spStoreMock || null;
const GOLD_KEY = 'serialPooperGold';
const store = { owned: false, price: null, state: 'loading', message: '' };
if (STORE) try { store.owned = localStorage.getItem(GOLD_KEY) === '1'; } catch (e) {} // cached until StoreKit answers
function storeSend(action) { if (STORE) try { STORE.postMessage({ action }); } catch (e) {} }
window.__spStore = msg => {
  const wasOwned = store.owned;
  Object.assign(store, msg);
  try { localStorage.setItem(GOLD_KEY, store.owned ? '1' : '0'); } catch (e) {}
  if (store.owned && !wasOwned) { sfx.oneup(); buzz('success'); }
};
storeSend('load');
const gold = () => !!STORE && store.owned;
const poopImg = () => (gold() ? GOLD_POOP_IMG : POOP_IMG);
const poopColor = () => (gold() ? '#d4a422' : '#6b3e12');
// a little twinkle on gold poops
function sparkle(x, y) {
  if (!gold()) return;
  const ph = (time * 1.6 + x * 0.37) % 3;
  if (ph < 0.35) { const sx = Math.round(x + ((x * 7) % 6)), sy = Math.round(y + 1); R(sx, sy - 1, 1, 3, '#fff'); R(sx - 1, sy, 3, 1, '#fff'); }
}
function nativeAudio() {
  if (!SILENT_SWITCH) return;
  const type = settings.ignoreSilent ? 'playback' : 'ambient';
  if (type === sessionType) return;
  sessionType = type;
  try { navigator.audioSession.type = type; } catch (e) {}
  // WebKit applies the new type when audio restarts, so bounce a running context.
  if (AC && AC.state === 'running') AC.suspend().then(() => AC.resume()).catch(() => {});
}
function applyAudioSettings() {
  if (master) {
    master.gain.value = settings.sound ? 0.5 * settings.master / 10 : 0;
    musicBus.gain.value = settings.music / 10;
    sfxBus.gain.value = settings.sfx / 10;
  }
  nativeAudio();
}
function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  applyAudioSettings();
}
let AC = null, master = null, musicBus = null, sfxBus = null, bus = null, noiseBuf = null;
nativeAudio();
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain();
  master.connect(AC.destination);
  musicBus = AC.createGain(); musicBus.connect(master);
  sfxBus = AC.createGain(); sfxBus.connect(master);
  bus = sfxBus;
  applyAudioSettings();
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(type, f0, f1, dur, vol = 0.15, delay = 0) {
  if (!AC) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, freq = 1000, delay = 0, type = 'lowpass') {
  if (!AC) return;
  const t = AC.currentTime + delay;
  const s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = AC.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(t); s.stop(t + dur + 0.05);
}
function seq(notes, step, type = 'square', vol = 0.1) {
  notes.forEach((n, i) => { if (n) tone(type, n, n, step * 0.95, vol, i * step); });
}
const sfx = {
  jump() { tone('square', 260, 620, 0.12, 0.07); },
  strain() { tone('triangle', 180, 120, 0.3, 0.06); },
  fart(big) {
    if (!AC) return;
    const t = AC.currentTime, dur = big ? 0.9 : rnd(0.35, 0.65), base = rnd(70, 110);
    const o = AC.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * 1.3, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.6, t + dur);
    const lfo = AC.createOscillator(); lfo.type = 'square';
    lfo.frequency.setValueAtTime(rnd(18, 30), t);
    const lg = AC.createGain(); lg.gain.value = base * 0.5;
    lfo.connect(lg).connect(o.frequency);
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = big ? 900 : 600; f.Q.value = 4;
    const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.03);
    g.gain.setValueAtTime(0.3, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(bus);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    noise(dur * 0.8, 0.08, 400);
  },
  plop() { tone('sine', 520, 90, 0.16, 0.25, 0.05); },
  alert() { tone('square', 988, 988, 0.08, 0.1); tone('square', 1318, 1318, 0.2, 0.1, 0.08); },
  alarm() { for (let i = 0; i < 4; i++) tone('sawtooth', i % 2 ? 660 : 880, 0, 0.12, 0.06, i * 0.12); },
  slip() { tone('sine', 1400, 200, 0.45, 0.14); noise(0.12, 0.12, 3000, 0.42); },
  eat() { seq([523, 659, 784], 0.06, 'square', 0.07); },
  chili() { seq([523, 659, 784, 1046, 1318], 0.05, 'square', 0.08); },
  empty() { tone('square', 200, 110, 0.22, 0.07); },
  hop() { tone('square', 880, 1760, 0.08, 0.06); },
  death() { seq([784, 698, 622, 523, 466, 392, 330], 0.11, 'square', 0.1); noise(0.4, 0.15, 800, 0.8); },
  clear() { seq([523, 659, 784, 1046, 0, 784, 1046, 1318], 0.1, 'square', 0.09); },
  exitOpen() { seq([392, 523, 659, 784, 1046], 0.07, 'triangle', 0.15); },
  oneup() { seq([659, 784, 1318, 1046, 1175, 1568], 0.07, 'square', 0.08); },
  tick() { tone('square', 1200, 1200, 0.03, 0.03); },
  start() { seq([392, 0, 392, 523, 0, 659, 784], 0.08, 'square', 0.08); },
  land() { tone('triangle', 150, 60, 0.07, 0.09); noise(0.05, 0.05, 900); },
  step(a) { noise(0.03, 0.035, a ? 1400 : 1100, 0, 'bandpass'); },
  climb(a) { tone('square', a ? 330 : 392, 0, 0.035, 0.03); },
  hide() { noise(0.18, 0.06, 2600, 0, 'bandpass'); },
  combo(n) { tone('square', 520 + n * 130, 0, 0.09, 0.06, 0.12); },
  door() { tone('sawtooth', 200, 110, 0.35, 0.04); noise(0.1, 0.05, 700, 0.3); },
  gameOver() { seq([392, 370, 349, 330, 0, 262], 0.22, 'triangle', 0.13); },
  pause() { seq([784, 523], 0.07, 'square', 0.06); },
  unpause() { seq([523, 784], 0.07, 'square', 0.06); },
  menuMove() { tone('square', 660, 0, 0.04, 0.05); },
  menuSelect() { seq([660, 990], 0.05, 'square', 0.06); },
  menuBack() { tone('square', 520, 300, 0.09, 0.05); },
};

// Sneaky walking-bass loop; speeds up with hi-hats when someone is chasing you.
const BASS = [45, 0, 48, 0, 50, 0, 51, 52, 0, 55, 0, 52, 50, 0, 48, 43];
const music = { next: 0, step: 0 };
function musicTick() {
  if (!AC || !settings.sound || paused || menu) return;
  if (state !== 'play' && state !== 'ready') return;
  const prevBus = bus; bus = musicBus;
  musicSchedule();
  bus = prevBus;
}
function musicSchedule() {
  const chasing = workers.some(w => w.state === 'chase' || w.state === 'alert');
  const stepDur = chasing ? 0.11 : 0.18;
  if (music.next < AC.currentTime - 0.3) music.next = AC.currentTime + 0.05;
  while (music.next < AC.currentTime + 0.15) {
    const n = BASS[music.step % 16];
    const t = music.next - AC.currentTime;
    if (n) tone('triangle', 440 * Math.pow(2, (n - 69) / 12), 0, stepDur * 0.9, 0.13, t);
    if (chasing) {
      if (music.step % 2 === 0) noise(0.04, 0.05, 7000, t, 'highpass');
      if (music.step % 4 === 2 && n) tone('square', 440 * Math.pow(2, (n + 12 - 69) / 12), 0, 0.06, 0.03, t);
    } else if (music.step % 4 === 0) noise(0.03, 0.025, 5000, t, 'highpass');
    music.next += stepDur;
    music.step++;
  }
}
function toggleMute() {
  settings.sound = !settings.sound;
  saveSettings();
  banner = { text: settings.sound ? 'SOUND ON' : 'SOUND OFF', t: 1 };
}

// ---------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------
let state = 'title', stateT = 0, paused = false, time = 0;
let hi = 0;
try { hi = +(localStorage.getItem(HI_KEY) || 0) || 0; } catch (e) {}
let level = 1, score = 0, lives = 3, gut = 3, turbo = 0, hiAtStart = 0;
let layout = LAYOUTS[0], bg = null, company = '', tip = '';
let objects = [], ladders = [], workers = [], cameras = [], foods = [], floorPoops = [], parts = [], popups = [];
let player = null, quota = 8, defiled = 0, exitOpen = false, bonus = 5000, bonusTick = 0;
let combo = 1, comboClean = true, lastPoopT = -99, lastEmptyMsg = -99, foodT = 0;
let stats = { spotted: 0, slips: 0 }, clearInfo = null, spotFlash = 0, banner = null, shake = 0, deathReason = '';
let extraLifeAwarded = 0, newHi = false, cut = { jumped: false }, fireworks = [], fwT = 0, victoryInfo = null;
let menu = null, shop = null, titleSel = 0, pauseSel = 0, tapQ = null; // menu: open settings screen { from, sel }

function newGame() {
  score = 0; lives = 3; level = 1; gut = 3; extraLifeAwarded = 0; newHi = false; hiAtStart = hi;
  startLevel();
}

function startLevel() {
  layout = LEVELS[level - 1];
  objects = layout.objs.map(([f, type, x]) => ({ floor: f, type, x, def: OBJ[type], defiled: false }));
  ladders = layout.ladders.map(([f, x]) => ({ f, x }));
  bg = buildBackground();
  floorPoops = []; foods = []; parts = []; popups = [];
  foodT = 2;
  quota = QUOTAS[level - 1];
  defiled = 0; exitOpen = false;
  stats = { spotted: 0, slips: 0 };
  gut = Math.max(gut, 3); turbo = 0;
  company = COMPANIES[(level - 1) % COMPANIES.length];
  tip = TIPS[(level - 1) % TIPS.length];
  spawnWorkers();
  spawnCameras();
  spawnFood(); spawnFood();
  resetRound();
  state = 'intro'; stateT = 3;
  sfx.start();
}

function resetRound() {
  player = {
    x: layout.start, y: fy(0), floor: 0, vx: 0, vy: 0, onGround: true, climbing: false, ladder: null,
    facing: layout.start < W / 2 ? 1 : -1, squat: 0, hidden: false, walkA: 0, climbA: 0,
    jumped: new Set(), invuln: 1.2, deathSpin: 0,
  };
  for (const w of workers) {
    Object.assign(w, { x: w.startX, dir: w.startDir, state: 'patrol', pause: rnd(0.5, 1.5), walkT: rnd(1, 4), v: 0, lostT: 0, stun: 0, bubbleT: 0 });
  }
  for (const c of cameras) { c.cool = 0; c.alarm = 0; }
  bonus = 5000; bonusTick = 0;
  combo = 1; comboClean = true; lastPoopT = -99;
}

function spawnWorkers() {
  workers = [];
  const L = level;
  const counts = [1, 1, 1, 1, 1, 0];
  if (L >= 2) counts[2]++;
  if (L >= 3) { counts[3]++; counts[5]++; }
  if (L >= 4) { counts[1]++; counts[4]++; }
  if (L >= 6) { counts[0]++; counts[2]++; }
  const add = (type, f, x, dir) => {
    workers.push({
      type, floor: f, x, dir, startX: x, startDir: dir,
      state: 'patrol', pause: 0, walkT: 2, v: 0, lastX: x, lostT: 0, searchT: 0, lookT: 0, stun: 0,
      anim: rnd(0, 1), bubbleT: 0,
      pSpeed: (type === 'ceo' ? 26 : 20) + L * 2.2 + rnd(-3, 3),
      cMax: Math.min(84 + L * 3, 112) + (type === 'ceo' ? 8 : 0) + (type === 'guard' ? 4 : 0),
      vision: Math.min(95 + L * 6, 150) + (type === 'ceo' ? 35 : 0),
      frames: workerFrames(type),
    });
  };
  for (let f = 0; f < FLOORS; f++) {
    if (f === 5) add('ceo', 5, rnd(150, 260), pick([-1, 1]));
    const n = counts[f];
    for (let i = 0; i < n; i++) {
      const span = (RIGHT - LEFT - 60) / n;
      let x = LEFT + 30 + span * (i + 0.5) + rnd(-20, 20);
      let dir = pick([-1, 1]);
      if (f === 0) {
        if (Math.abs(x - layout.start) < 150) x = layout.start < W / 2 ? rnd(340, 390) : rnd(22, 70);
        dir = sign(x - layout.start); // face away from the player at the start
      }
      if (f === 5 && Math.abs(x - workers[workers.length - 1 - i].x) < 60) x = (x + 180) % 360 + 25;
      add(f === 0 ? 'guard' : 'worker', f, x, dir);
    }
  }
}

function spawnCameras() {
  cameras = [];
  let floors = [];
  if (level >= 2) floors = [2, 4];
  if (level >= 4) floors = [1, 2, 3, 4];
  if (level >= 6) floors = [1, 2, 3, 4, 5];
  for (const f of floors) {
    cameras.push({ floor: f, x: 110 + ((f * 97 + level * 41) % 190), t: rnd(0, 6), speed: 0.7 + level * 0.07, range: 70, spot: 0, cool: 0, alarm: 0 });
  }
}

function spawnFood() {
  for (let tries = 0; tries < 30; tries++) {
    const floor = Math.floor(Math.random() * FLOORS);
    const x = rnd(24, 392);
    if (ladders.some(l => (l.f === floor || l.f + 1 === floor) && Math.abs(l.x + 7 - x) < 14)) continue;
    if (floor === 5 && Math.abs(x - (layout.exit + 10)) < 20) continue;
    if (floor === 0 && Math.abs(x - layout.start) < 20) continue;
    if (foods.some(f => f.floor === floor && Math.abs(f.x - x) < 30)) continue;
    const type = Math.random() < 0.1 ? 'chili' : Math.random() < 0.6 ? 'burrito' : 'donut';
    foods.push({ x, floor, type, bob: Math.random() * 6 });
    return;
  }
}

// ---------------------------------------------------------------------
// Background (pre-rendered once per level)
// ---------------------------------------------------------------------
function buildBackground() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  r(0, 0, W, H, '#000');
  for (let f = 0; f < FLOORS; f++) {
    const info = FLOOR_INFO[f], ceil = fy(f + 1) + SLAB, top = fy(f);
    r(LEFT, ceil, RIGHT - LEFT, top - ceil, info.wall);
    for (let x = LEFT + 8; x < RIGHT; x += 16) r(x, ceil, 1, top - ceil, info.line);
    // windows with a night skyline
    for (let x = LEFT + 62; x < RIGHT - 34; x += 50) {
      const wy = ceil + 6, ww = 32, wh = 20;
      r(x - 1, wy - 1, ww + 2, wh + 2, '#15151c');
      r(x, wy, ww, wh, '#0b1030');
      r(x, wy, ww, 6, '#101640');
      let bx = x;
      while (bx < x + ww) {
        const bw = 3 + Math.floor(Math.random() * 6), bh = 4 + Math.floor(Math.random() * (10 + f * 1.5));
        const by = wy + wh - Math.min(bh, wh - 1);
        r(bx, by, Math.min(bw, x + ww - bx), wy + wh - by, '#1a2048');
        for (let lx = bx + 1; lx < bx + bw - 1 && lx < x + ww; lx += 2)
          for (let ly = by + 1; ly < wy + wh - 1; ly += 2)
            if (Math.random() < 0.3) r(lx, ly, 1, 1, Math.random() < 0.8 ? '#ffd86a' : '#9ad8ff');
        bx += bw + 1;
      }
      if (Math.random() < 0.6) r(x + 4 + Math.floor(Math.random() * 24), wy + 2, 1, 1, '#fff');
      r(x + ww / 2, wy, 1, wh, '#15151c');
    }
    // wainscot
    r(LEFT, top - 10, RIGHT - LEFT, 10, info.trim);
    r(LEFT, top - 10, RIGHT - LEFT, 1, info.line);
    // ceiling fluorescent lights
    for (let x = LEFT + 34; x < RIGHT - 20; x += 72) {
      g.fillStyle = 'rgba(255,250,210,0.05)';
      g.beginPath(); g.moveTo(x, ceil + 2); g.lineTo(x + 18, ceil + 2); g.lineTo(x + 32, top); g.lineTo(x - 14, top); g.fill();
      r(x, ceil, 18, 2, '#fffbe0');
    }
  }
  // floor slabs: carpet on top of exposed red girders
  for (let f = 0; f <= FLOORS; f++) {
    const y = fy(f);
    r(LEFT, y, RIGHT - LEFT, 2, f < FLOORS ? FLOOR_INFO[f].carpet : '#666');
    r(LEFT, y + 2, RIGHT - LEFT, 4, '#b8282e');
    r(LEFT, y + 2, RIGHT - LEFT, 1, '#e04048');
    for (let x = LEFT; x < RIGHT; x += 8) { r(x + 3, y + 3, 2, 2, '#4a080c'); r(x, y + 2, 1, 4, '#8a1820'); }
  }
  r(LEFT, fy(0) + SLAB, RIGHT - LEFT, H - fy(0) - SLAB, '#1a1a1a');
  // side walls
  for (const sx of [0, RIGHT]) {
    r(sx, fy(FLOORS), LEFT, H - fy(FLOORS), '#3a3a44');
    for (let y = fy(FLOORS); y < H; y += 6) r(sx, y, LEFT, 1, '#2a2a32');
  }
  // ladders
  for (const l of ladders) {
    const top = fy(l.f + 1), bot = fy(l.f);
    r(l.x, top, 14, SLAB, '#050505');
    r(l.x, top - 8, 2, bot - top + 8, '#e8b830');
    r(l.x + 12, top - 8, 2, bot - top + 8, '#e8b830');
    r(l.x + 1, top - 8, 1, bot - top + 8, '#fff090');
    for (let y = bot - 4; y > top - 6; y -= 5) r(l.x + 2, y, 10, 2, '#c89820');
  }
  return c;
}

// ---------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------
const keys = { left: false, right: false, up: false, down: false, jump: false, poop: false, start: false };
const pressed = new Set();
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
  KeyX: 'poop', KeyJ: 'poop', ShiftLeft: 'poop', ShiftRight: 'poop',
  Enter: 'start',
};
function press(k) { if (!keys[k]) pressed.add(k); keys[k] = true; }
function release(k) { keys[k] = false; }
function togglePause() {
  if (state !== 'play' && state !== 'ready') return;
  paused = !paused; pauseSel = 0; quitArmed = false;
  if (paused) sfx.pause(); else sfx.unpause();
}

window.addEventListener('keydown', e => {
  initAudio();
  if (e.code === 'KeyP' || e.code === 'Escape') { if (menu) closeSettings(); else if (shop) closeShop(); else togglePause(); e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  const k = KEYMAP[e.code];
  if (k) { e.preventDefault(); press(k); }
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) release(k); });
function releaseAll() {
  for (const k in keys) keys[k] = false;
  held.clear();
  document.querySelectorAll('#touch button.active').forEach(b => b.classList.remove('active'));
  if (state === 'play' || state === 'ready') paused = true;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
window.addEventListener('blur', releaseAll);

// touch controls: each finger holds one button and can slide to a neighbour
// (e.g. rolling a thumb from LEFT to RIGHT) without lifting.
const held = new Map(); // pointerId -> button
function engage(btn) {
  const k = btn.dataset.k;
  btn.classList.add('active'); press(k);
  if (k === 'jump') pressed.add('start');
}
function disengage(btn) {
  if ([...held.values()].includes(btn)) return; // another finger still holds it
  btn.classList.remove('active'); release(btn.dataset.k);
}
const touchEl = document.getElementById('touch');
if (touchEl) {
  touchEl.addEventListener('pointerdown', e => {
    const btn = e.target.closest && e.target.closest('button');
    if (!btn) return;
    e.preventDefault(); initAudio();
    if (btn.dataset.k === 'pause') { if (menu) closeSettings(); else togglePause(); return; }
    if (btn.hasPointerCapture && btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId);
    held.set(e.pointerId, btn); engage(btn);
  });
  window.addEventListener('pointermove', e => {
    const cur = held.get(e.pointerId);
    if (!cur) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const group = cur.parentElement;
    if (!el || !group.contains(el)) { held.delete(e.pointerId); disengage(cur); return; }
    const btn = el.closest('button');
    if (btn && btn !== cur) { held.set(e.pointerId, btn); disengage(cur); engage(btn); }
  });
  const end = e => { const b = held.get(e.pointerId); if (!b) return; held.delete(e.pointerId); disengage(b); };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}
canvas.addEventListener('pointerdown', e => {
  initAudio();
  const r = canvas.getBoundingClientRect();
  tapQ = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
});

// ---------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------
function popup(x, y, text, color = '#fff') { popups.push({ x, y, text, color, t: 1.3 }); }
function saveHi() {
  if (score > hiAtStart) newHi = true;
  if (score > hi) { hi = score; try { localStorage.setItem(HI_KEY, String(hi)); } catch (e) {} }
}
function addScore(n) {
  score += n;
  const thresholds = [20000, 60000, 120000];
  if (extraLifeAwarded < thresholds.length && score >= thresholds[extraLifeAwarded]) {
    extraLifeAwarded++; lives++; sfx.oneup(); buzz('success'); banner = { text: 'EXTRA LIFE!', t: 2 };
  }
}
function findLadder(x, f) {
  let best = null;
  for (const l of ladders) if (l.f === f && Math.abs(x - (l.x + 7)) <= LADDER_GRAB && (!best || Math.abs(x - (l.x + 7)) < Math.abs(x - (best.x + 7)))) best = l;
  return best;
}
function nearLadderDown(x, f) { return f > 0 && !!findLadder(x, f - 1); }
// Is the player at a height where workers on floor f can see them?
function visibleTo(f) { const y = player.y; return y <= fy(f) + 10 && y > fy(f) - 34; }

function spotted(x, y) {
  stats.spotted++;
  comboClean = false;
  spotFlash = 0.8;
  sfx.alert(); buzz('warning');
}

function alertWorker(w, x) {
  w.lastX = x; w.lostT = 0;
  if (w.state !== 'chase' && w.state !== 'alert') {
    w.state = 'alert'; w.alertT = 0.4; w.v = 0; w.dir = sign(x - w.x);
  }
}

// ---------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------
function update(dt) {
  time += dt;
  if (spotFlash > 0) spotFlash -= dt;
  if (shake > 0) shake -= dt;
  if (banner && (banner.t -= dt) <= 0) banner = null;
  updateParticles(dt);
  const go = pressed.has('start') || pressed.has('jump') || !!tapQ;
  switch (state) {
    case 'title': {
      const nItems = STORE ? 3 : 2;
      if (pressed.has('up')) { titleSel = (titleSel + nItems - 1) % nItems; sfx.menuMove(); }
      if (pressed.has('down')) { titleSel = (titleSel + 1) % nItems; sfx.menuMove(); }
      if (tapQ) titleSel = inRow(tapQ.y, TITLE_SET_Y) ? 1 : STORE && inRow(tapQ.y, TITLE_GOLD_Y) ? 2 : 0;
      if (go) { if (titleSel === 1) openSettings('title'); else if (titleSel === 2) openShop(); else newGame(); }
      break;
    }
    case 'intro': stateT -= dt; if (stateT <= 0 || (go && stateT < 2.4)) { state = 'ready'; stateT = 1.4; } break;
    case 'ready': stateT -= dt; if (stateT <= 0) state = 'play'; break;
    case 'play': updatePlay(dt); break;
    case 'dying': stateT -= dt; player.deathSpin += dt * 14; if (stateT <= 0) afterDeath(); break;
    case 'clear':
      stateT += dt;
      if (stateT > 5 || (go && stateT > 2.5)) {
        if (level >= TOTAL_LEVELS) startVictory();
        else { state = 'cutscene'; stateT = 0; cut = { jumped: false, door1: false, door2: false }; }
      }
      break;
    case 'cutscene':
      stateT += dt;
      if (!cut.door1 && stateT >= CUT.exitDoor) { cut.door1 = true; sfx.door(); }
      if (!cut.jumped && stateT >= CUT.jump) { cut.jumped = true; sfx.jump(); }
      if (!cut.door2 && stateT >= CUT.land + 0.3) { cut.door2 = true; sfx.door(); }
      if (stateT > CUT.end || (go && stateT > 0.8)) { level++; startLevel(); }
      break;
    case 'victory': updateVictory(dt); if (go && stateT > 3) state = 'title'; break;
    case 'gameover': stateT -= dt; if (go && stateT <= 0) { state = 'title'; } break;
  }
  pressed.clear();
}

function updatePlay(dt) {
  bonusTick += dt;
  if (bonusTick >= 2) {
    bonusTick -= 2;
    bonus = Math.max(0, bonus - 100);
    if (bonus <= 1000 && bonus > 0) sfx.tick();
    if (bonus === 0) { die("TIME'S UP!"); return; }
  }
  if (turbo > 0) turbo -= dt;
  updatePlayer(dt);
  for (const w of workers) updateWorker(w, dt);
  for (const c of cameras) updateCamera(c, dt);
  updateFood(dt);
  if (state !== 'play') return;
  checkCollisions();
  if (combo > 1 && time - lastPoopT > COMBO_WINDOW) combo = 1;
  const p = player;
  if (exitOpen && state === 'play' && p.onGround && p.floor === 5 && Math.abs(p.x - (layout.exit + 10)) < 9) levelClear();
}

function updatePlayer(dt) {
  const p = player;
  const wasHidden = p.hidden;
  updatePlayerMove(dt);
  if (p.hidden && !wasHidden) sfx.hide();
}

function updatePlayerMove(dt) {
  const p = player;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.squat > 0) {
    p.squat -= dt; p.hidden = false;
    if (p.squat <= 0) finishPoop();
    return;
  }
  const speed = P_SPEED * (turbo > 0 ? 1.35 : 1);
  if (p.climbing) {
    const lad = p.ladder;
    let vy = 0;
    if (keys.up) vy = -CLIMB_SPEED; else if (keys.down) vy = CLIMB_SPEED;
    p.y += vy * dt;
    if (vy) {
      p.climbA += dt; p.stepT = (p.stepT || 0) - dt;
      if (p.stepT <= 0) { p.stepT = 0.2; p.stepAlt = !p.stepAlt; sfx.climb(p.stepAlt); }
    }
    const top = fy(lad.f + 1), bot = fy(lad.f);
    if (p.y <= top) { p.y = top; p.climbing = false; p.onGround = true; p.floor = lad.f + 1; }
    else if (p.y >= bot) { p.y = bot; p.climbing = false; p.onGround = true; p.floor = lad.f; }
    p.hidden = false;
    return;
  }
  if (p.onGround) {
    if (keys.up) { const l = findLadder(p.x, p.floor); if (l) { startClimb(l); return; } }
    const below = p.floor > 0 ? findLadder(p.x, p.floor - 1) : null;
    if (keys.down && below) { startClimb(below); p.y += 2; return; }
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    p.vx = dir * speed;
    if (dir) p.facing = dir;
    if (pressed.has('jump')) {
      p.vy = -JUMP_V; p.onGround = false; p.jumped = new Set(); sfx.jump();
    } else if (pressed.has('poop') || (pressed.has('down') && !nearLadderDown(p.x, p.floor))) {
      tryPoop();
      if (p.squat > 0) { p.vx = 0; return; }
    }
  } else {
    p.vy += GRAV * dt;
  }
  if (p.vx !== 0 && p.onGround) {
    p.walkA += dt; p.stepT = (p.stepT || 0) - dt;
    if (p.stepT <= 0) { p.stepT = turbo > 0 ? 0.16 : 0.22; p.stepAlt = !p.stepAlt; sfx.step(p.stepAlt); }
  }
  p.x = clamp(p.x + p.vx * dt, LEFT + 6, RIGHT - 6);
  if (!p.onGround) {
    p.y += p.vy * dt;
    const ceil = fy(p.floor + 1) + SLAB;
    if (p.y - 18 < ceil) { p.y = ceil + 18; if (p.vy < 0) p.vy = 0; }
    if (p.y >= fy(p.floor)) { p.y = fy(p.floor); p.vy = 0; p.onGround = true; sfx.land(); }
  }
  p.hidden = p.onGround && p.vx === 0 &&
    objects.some(o => o.def.hide && o.floor === p.floor && p.x >= o.x + 2 && p.x <= o.x + o.def.w - 2);
}

function startClimb(l) {
  const p = player;
  p.climbing = true; p.ladder = l; p.x = l.x + 7; p.vx = 0; p.vy = 0; p.onGround = false; p.hidden = false;
}

function tryPoop() {
  const p = player;
  if (gut <= 0) {
    if (time - lastEmptyMsg > 1) { popup(p.x, p.y - 30, 'EMPTY! EAT!', '#f88'); sfx.empty(); lastEmptyMsg = time; }
    return;
  }
  p.squat = turbo > 0 ? 0.28 : 0.5;
  p.vx = 0;
  sfx.strain();
}

function finishPoop() {
  const p = player;
  gut--;
  sfx.fart(turbo > 0);
  if (time - lastPoopT < COMBO_WINDOW && comboClean) combo = Math.min(5, combo + 1); else combo = 1;
  lastPoopT = time; comboClean = true;

  let target = null, best = 1e9;
  for (const o of objects) {
    if (o.def.hide || o.defiled || o.floor !== p.floor) continue;
    if (p.x >= o.x - 3 && p.x <= o.x + o.def.w + 3) {
      const d = Math.abs(p.x - (o.x + o.def.w / 2));
      if (d < best) { best = d; target = o; }
    }
  }
  if (target) {
    target.defiled = true; defiled++;
    const pts = target.def.pts * combo;
    addScore(pts);
    popup(target.x + target.def.w / 2, fy(p.floor) - target.def.h - 12, target.def.name + '! ' + pts, '#ffd23a');
    sfx.plop(); buzz('medium');
    if (defiled === quota) { exitOpen = true; sfx.exitOpen(); banner = { text: 'EXIT OPEN! GET TO 6F!', t: 3 }; }
  } else {
    floorPoops.push({ x: p.x - p.facing * 3, floor: p.floor }); buzz('light');
    if (floorPoops.length > MAX_FLOOR_POOPS) floorPoops.shift();
    const pts = 50 * combo;
    addScore(pts);
    popup(p.x, p.y - 26, '+' + pts, '#d8aa70');
  }
  if (combo > 1) { popup(p.x, p.y - 38, 'COMBO x' + combo, '#7cf'); sfx.combo(combo); }
  for (let i = 0; i < 10; i++) {
    parts.push({ x: p.x - p.facing * 4, y: p.y - 4, vx: rnd(-25, 25), vy: rnd(-40, -5), t: rnd(0.4, 0.9), g: 40, c: pick(['#7a9a30', '#9ab040', '#b8c860']) });
  }
  // Farts are loud: patrolling workers nearby on this floor turn around.
  for (const w of workers) {
    if (w.floor === p.floor && w.state === 'patrol' && Math.abs(w.x - p.x) < 80) {
      w.dir = sign(p.x - w.x); w.pause = 0.7; w.bubbleT = 0.9;
    }
  }
}

function canSee(w) {
  const p = player;
  if (state !== 'play' || !visibleTo(w.floor)) return false;
  const dx = p.x - w.x, adx = Math.abs(dx);
  const hunting = w.state === 'chase' || w.state === 'alert';
  if (p.hidden && !(hunting && adx < 40)) return false;
  if (adx < 10) return true;
  const range = w.vision * (w.state === 'chase' ? 1.3 : 1);
  return dx * w.dir > 0 && adx < range;
}

function updateWorker(w, dt) {
  w.anim += dt;
  if (w.bubbleT > 0) w.bubbleT -= dt;
  if (w.state === 'stunned') {
    w.stun -= dt;
    if (w.stun <= 0) { w.state = 'search'; w.searchT = 1.5; w.lookT = 0.5; w.lastX = w.x; }
    return;
  }
  const sees = canSee(w);
  if (sees) {
    const wasCalm = w.state !== 'chase' && w.state !== 'alert';
    alertWorker(w, player.x);
    if (wasCalm) spotted();
  }
  let moving = false;
  switch (w.state) {
    case 'patrol':
      if (w.pause > 0) {
        w.pause -= dt;
        if (w.pause <= 0 && Math.random() < 0.5) w.dir *= -1;
      } else {
        w.x += w.dir * w.pSpeed * dt; moving = true;
        w.walkT -= dt;
        if (w.walkT <= 0) { w.walkT = rnd(2, 5); w.pause = rnd(0.6, 2); }
      }
      break;
    case 'alert':
      w.alertT -= dt;
      if (w.alertT <= 0) w.state = 'chase';
      break;
    case 'chase': {
      if (!sees) w.lostT += dt;
      const d = w.lastX - w.x;
      if (!sees && (Math.abs(d) < 4 || w.lostT > 1.4)) { w.state = 'search'; w.searchT = 2; w.lookT = 0.5; break; }
      if (Math.abs(d) > 1) w.dir = sign(d);
      w.v = Math.min(w.cMax, w.v + 150 * dt);
      w.x += w.dir * w.v * dt; moving = true;
      break;
    }
    case 'search':
      w.searchT -= dt; w.lookT -= dt;
      if (w.lookT <= 0) { w.lookT = 0.6; w.dir *= -1; }
      if (w.searchT <= 0) { w.state = 'patrol'; w.walkT = rnd(2, 4); w.pause = 0; }
      break;
  }
  if (w.x < LEFT + 8) { w.x = LEFT + 8; if (w.state === 'patrol') w.dir = 1; }
  if (w.x > RIGHT - 8) { w.x = RIGHT - 8; if (w.state === 'patrol') w.dir = -1; }
  if (moving) {
    for (let i = 0; i < floorPoops.length; i++) {
      const fp = floorPoops[i];
      if (fp.floor === w.floor && Math.abs(fp.x - w.x) < 5) { floorPoops.splice(i, 1); slip(w); break; }
    }
  }
}

function slip(w) {
  w.state = 'stunned'; w.stun = 2.6; w.v = 0;
  stats.slips++;
  const pts = 150 * Math.max(1, combo);
  addScore(pts);
  popup(w.x, fy(w.floor) - 30, 'SLIP! ' + pts, '#7f7');
  sfx.slip(); buzz('heavy');
  for (let i = 0; i < 8; i++) parts.push({ x: w.x, y: fy(w.floor) - 2, vx: rnd(-50, 50), vy: rnd(-60, -20), t: rnd(0.3, 0.7), g: 200, c: poopColor() });
}

function updateCamera(c, dt) {
  c.t += dt * c.speed;
  c.spot = c.x + Math.sin(c.t) * c.range;
  if (c.alarm > 0) c.alarm -= dt;
  if (c.cool > 0) { c.cool -= dt; return; }
  const p = player;
  if (visibleTo(c.floor) && !p.hidden && Math.abs(p.x - c.spot) < 14) {
    c.cool = 3; c.alarm = 1.2;
    sfx.alarm(); spotted();
    popup(c.x, fy(c.floor + 1) + SLAB + 12, 'CAMERA!', '#f44');
    for (const w of workers) if (w.floor === c.floor && w.state !== 'stunned') alertWorker(w, p.x);
  }
}

function updateFood(dt) {
  foodT -= dt;
  if (foodT <= 0) { foodT = rnd(5, 8); if (foods.length < 3) spawnFood(); }
  const p = player;
  for (let i = foods.length - 1; i >= 0; i--) {
    const f = foods[i];
    f.bob += dt;
    if (Math.abs(p.x - f.x) < 8 && p.y <= fy(f.floor) + 1 && p.y > fy(f.floor) - 26) {
      const def = FOODS[f.type];
      gut = Math.min(GUT_MAX, gut + def.gut);
      addScore(def.pts);
      if (f.type === 'chili') { turbo = 7; sfx.chili(); buzz('heavy'); banner = { text: 'TURBO GUT!', t: 2 }; }
      else sfx.eat();
      popup(f.x, fy(f.floor) - 22, def.name, '#fc6');
      foods.splice(i, 1);
    }
  }
}

function checkCollisions() {
  const p = player;
  const pb = { x0: p.x - 4, x1: p.x + 4, y0: p.y - 15, y1: p.y };
  for (const w of workers) {
    if (w.state === 'stunned') continue;
    const b = fy(w.floor);
    // jump-over bonus
    if (!p.onGround && !p.climbing && p.floor === w.floor && !p.jumped.has(w) &&
        Math.abs(p.x - w.x) < 6 && p.y < b - 19) {
      p.jumped.add(w);
      addScore(100); popup(w.x, b - 40, 'JUMP! 100', '#fff'); sfx.hop();
    }
    if (p.invuln > 0) continue;
    // hidden players are safe from workers that aren't actively hunting
    if (p.hidden && w.state !== 'chase' && w.state !== 'alert') continue;
    if (pb.x0 < w.x + 5 && pb.x1 > w.x - 5 && pb.y0 < b && pb.y1 > b - 19) {
      die('BUSTED!'); return;
    }
  }
}

function die(reason) {
  state = 'dying'; stateT = 2.4; deathReason = reason;
  player.deathSpin = 0; player.squat = 0; shake = 0.4;
  sfx.death(); buzz('error');
}

function afterDeath() {
  lives--;
  if (lives <= 0) {
    state = 'gameover'; stateT = 1.5;
    saveHi();
    sfx.gameOver();
  } else {
    resetRound();
    state = 'ready'; stateT = 1.4;
  }
}

function levelClear() {
  state = 'clear'; stateT = 0;
  clearInfo = { time: bonus, stealth: stats.spotted === 0 ? 3000 : 0, spotted: stats.spotted, slips: stats.slips, extra: Math.max(0, defiled - quota) * 100 };
  addScore(clearInfo.time + clearInfo.stealth + clearInfo.extra);
  saveHi();
  sfx.clear(); buzz('success');
}

function updateParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    q.t -= dt; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.t <= 0) parts.splice(i, 1);
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    const q = popups[i];
    q.t -= dt; q.y -= 18 * dt;
    if (q.t <= 0) popups.splice(i, 1);
  }
}

// ---------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------
// The on-screen pause button only shows when pausing is possible.
let pauseShown = null;
function render() {
  const canPause = state === 'play' || state === 'ready';
  if (canPause !== pauseShown && touchEl) { pauseShown = canPause; touchEl.classList.toggle('can-pause', canPause); }
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.imageSmoothingEnabled = false;
  R(0, 0, W, H, '#000');
  if (state === 'title') { drawTitle(); if (menu) drawSettings(); if (shop) drawShop(); return; }
  if (state === 'intro') { drawIntro(); return; }
  if (state === 'cutscene') { drawCutscene(); return; }
  if (state === 'victory') { drawVictory(); return; }
  ctx.save();
  if (shake > 0) ctx.translate(Math.round(rnd(-2, 2)), Math.round(rnd(-2, 2)));
  drawScene();
  ctx.restore();
  drawHUD();
  drawOverlays();
  if (menu) drawSettings();
}

function drawScene() {
  ctx.drawImage(bg, 0, 0, W, H);
  for (let f = 0; f < FLOORS; f++) {
    const lx = (f === 5 && layout.exit < 80) ? layout.exit + 30 : LEFT + 4;
    txt(FLOOR_INFO[f].label, lx, fy(f + 1) + SLAB + 6, 'rgba(255,255,255,0.4)', 6);
  }
  for (const c of cameras) drawCameraCone(c);
  for (const w of workers) drawVisionCone(w);
  drawExit();
  for (const o of objects) drawObject(o);
  for (const fp of floorPoops) { drawSprite(poopImg(), fp.x - 4, fy(fp.floor) - 5); sparkle(fp.x - 3, fy(fp.floor) - 5); }
  for (const f of foods) drawFood(f);
  for (const w of workers) drawWorker(w);
  drawPlayer();
  for (const q of parts) R(Math.round(q.x), Math.round(q.y), 2, 2, q.c);
  for (const c of cameras) drawCameraBody(c);
  for (const q of popups) {
    ctx.globalAlpha = Math.min(1, q.t * 2);
    txtS(q.text, Math.round(clamp(q.x, 40, W - 40)), Math.round(q.y), q.color, 6, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawObject(o) {
  const b = fy(o.floor), d = o.def;
  d.draw(o.x, b);
  if (o.defiled) {
    const cx = o.x + d.w / 2, top = b - d.h;
    drawSprite(poopImg(), cx - 4, top - 5);
    sparkle(cx - 3, top - 5);
    drawStink(cx, top - 5);
  }
}

function drawStink(x, y) {
  for (let i = 0; i < 2; i++) {
    const fx = x + Math.cos(time * 6 + i * 3 + x) * 7, fyy = y - 4 + Math.sin(time * 9 + i * 2) * 3;
    R(Math.round(fx), Math.round(fyy), 1, 1, '#111');
    R(Math.round(fx) - 1, Math.round(fyy) - 1, 1, 1, 'rgba(220,220,255,0.8)');
  }
  for (let j = 0; j < 3; j++) {
    const ph = (time * 1.2 + j * 0.33) % 1;
    const sx = x - 4 + j * 4 + Math.sin(time * 5 + j * 2) * 1.5, sy = y - ph * 12;
    ctx.globalAlpha = 1 - ph;
    R(Math.round(sx), Math.round(sy), 1, 2, '#9ad040');
  }
  ctx.globalAlpha = 1;
}

function drawExit() {
  const x = layout.exit, b = fy(5);
  R(x - 1, b - 31, 22, 31, '#222');
  if (exitOpen) {
    ctx.fillStyle = 'rgba(255,240,150,0.15)';
    ctx.fillRect(x - 10, b - 29, 40, 29);
    R(x + 1, b - 29, 18, 29, '#fff6c0');
    R(x + 1, b - 29, 5, 29, '#6a4a2a');
    const ay = b - 52 + Math.sin(time * 8) * 2;
    R(x + 8, ay, 4, 6, '#ffd23a'); R(x + 5, ay + 6, 10, 2, '#ffd23a'); R(x + 7, ay + 8, 6, 2, '#ffd23a'); R(x + 9, ay + 10, 2, 1, '#ffd23a');
  } else {
    R(x + 1, b - 29, 18, 29, '#7a5530');
    R(x + 3, b - 27, 14, 11, '#6a4826'); R(x + 3, b - 14, 14, 11, '#6a4826');
    R(x + 15, b - 16, 2, 2, '#e8c030');
  }
  const lit = !exitOpen || Math.floor(time * 4) % 2 === 0;
  R(x - 3, b - 40, 26, 8, '#111');
  txt('EXIT', x + 10, b - 39, exitOpen ? (lit ? '#5f5' : '#262') : '#c33', 6, 'center');
}

function drawFood(f) {
  const x = Math.round(f.x), b = Math.round(fy(f.floor) - 6 + Math.sin(f.bob * 4) * 1.5);
  if (f.type === 'burrito') {
    R(x - 5, b - 2, 10, 5, '#e8c888'); R(x - 5, b + 2, 10, 1, '#c8a060'); R(x - 4, b - 3, 8, 1, '#f0d8a0');
    R(x + 3, b - 2, 2, 5, '#4a9a3a'); R(x + 4, b - 1, 1, 3, '#c83a2a');
  } else if (f.type === 'donut') {
    R(x - 4, b - 3, 8, 6, '#c8904a'); R(x - 4, b - 3, 8, 4, '#e080b0');
    R(x - 1, b - 1, 2, 2, '#402030');
    R(x - 3, b - 2, 1, 1, '#ff0'); R(x + 2, b - 3, 1, 1, '#0ff'); R(x + 1, b, 1, 1, '#fff');
  } else {
    const r = 6 + Math.sin(time * 8) * 1.5;
    ctx.fillStyle = 'rgba(255,200,40,0.3)';
    ctx.beginPath(); ctx.arc(x, b, r, 0, Math.PI * 2); ctx.fill();
    R(x - 4, b - 1, 7, 3, '#ffb000'); R(x - 5, b, 2, 2, '#ffb000'); R(x - 3, b - 1, 4, 1, '#ffe080');
    R(x + 2, b - 3, 2, 2, '#2a9a2a');
  }
}

function drawVisionCone(w) {
  if (w.state === 'stunned') return;
  const b = fy(w.floor), eye = b - 16;
  const range = w.vision * (w.state === 'chase' ? 1.3 : 1);
  const far = clamp(w.x + w.dir * range, LEFT, RIGHT);
  ctx.fillStyle = (w.state === 'chase' || w.state === 'alert') ? 'rgba(255,40,40,0.16)'
    : w.state === 'search' ? 'rgba(255,170,0,0.12)' : 'rgba(255,255,170,0.08)';
  ctx.beginPath();
  ctx.moveTo(w.x + w.dir * 3, eye);
  ctx.lineTo(far, b - 34);
  ctx.lineTo(far, b);
  ctx.closePath();
  ctx.fill();
}

function drawCameraCone(c) {
  const ceil = fy(c.floor + 1) + SLAB, b = fy(c.floor);
  ctx.fillStyle = c.alarm > 0 ? 'rgba(255,40,40,0.28)' : 'rgba(170,220,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(c.x, ceil + 6);
  ctx.lineTo(c.spot - 14, b);
  ctx.lineTo(c.spot + 14, b);
  ctx.closePath();
  ctx.fill();
}

function drawCameraBody(c) {
  const ceil = fy(c.floor + 1) + SLAB;
  R(c.x - 1, ceil, 2, 3, '#555');
  const dir = Math.cos(c.t) >= 0 ? 1 : -1;
  R(c.x - 4, ceil + 3, 8, 4, '#c8c8c8');
  R(dir > 0 ? c.x + 3 : c.x - 5, ceil + 4, 2, 2, '#222');
  R(c.x - 2, ceil + 4, 1, 1, (c.alarm > 0 || Math.floor(time * 2) % 2) ? '#f22' : '#600');
}

function drawWorker(w) {
  const b = fy(w.floor);
  if (w.state === 'stunned') {
    ctx.save();
    ctx.translate(Math.round(w.x), b - 6);
    ctx.rotate(-Math.PI / 2 * w.dir);
    ctx.drawImage(w.frames[0], -6, -10);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + i * 2.1;
      R(Math.round(w.x + Math.cos(a) * 8), Math.round(b - 16 + Math.sin(a) * 2), 2, 2, '#ffe14a');
    }
    return;
  }
  let fr = 0;
  const moving = (w.state === 'patrol' && w.pause <= 0) || w.state === 'chase';
  if (moving) fr = 1 + (Math.floor(w.anim * (w.state === 'chase' ? 14 : 7)) % 2);
  drawSprite(w.frames[fr], w.x - 6, b - 20, w.dir < 0);
  if (w.type === 'ceo') { R(Math.round(w.x) - 3, b - 23, 6, 2, '#e8c030'); R(Math.round(w.x) - 3, b - 24, 1, 1, '#e8c030'); R(Math.round(w.x), b - 24, 1, 1, '#e8c030'); R(Math.round(w.x) + 2, b - 24, 1, 1, '#e8c030'); }
  let bub = null, col = '#f22';
  if (w.state === 'alert' || w.state === 'chase') bub = '!';
  else if (w.state === 'search' || w.bubbleT > 0) { bub = '?'; col = '#d90'; }
  if (bub) {
    const bx = Math.round(w.x), by = Math.round(b - 36 + (w.state === 'alert' ? Math.sin(time * 40) : 0));
    R(bx - 5, by, 11, 11, '#fff'); R(bx - 1, by + 11, 2, 2, '#fff');
    txt(bub, bx + 1, by + 2, col, 8, 'center');
  }
}

function drawPlayer() {
  const p = player;
  if (state === 'dying') {
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - 9));
    ctx.rotate(p.deathSpin);
    ctx.drawImage(PF.stand, -6, -9);
    ctx.restore();
    return;
  }
  if (p.invuln > 0 && state === 'play' && Math.floor(time * 20) % 2 === 0) return;
  let img = PF.stand;
  if (p.squat > 0) img = PF.squat;
  else if (p.climbing) img = (Math.floor(p.climbA * 8) % 2) ? PF.c1 : PF.c2;
  else if (!p.onGround) img = PF.jump;
  else if (p.vx !== 0) img = (Math.floor(p.walkA * 10) % 2) ? PF.w1 : PF.w2;
  if (p.hidden) ctx.globalAlpha = 0.4;
  const jx = p.squat > 0 ? (Math.floor(time * 30) % 2) : 0;
  drawSprite(img, p.x - 6 + jx, p.y - 18, p.facing < 0 && !p.climbing);
  ctx.globalAlpha = 1;
  if (turbo > 0 && Math.floor(time * 10) % 2) R(Math.round(p.x - p.facing * 7), Math.round(p.y - 6), 2, 2, '#ffb000');
  if (p.hidden) txt('HIDDEN', p.x, p.y - 28, '#7f7', 6, 'center');
  if (p.squat > 0) {
    R(Math.round(p.x) - 9, Math.round(p.y) - 20, 1, 3, '#fff');
    R(Math.round(p.x) + 8, Math.round(p.y) - 20, 1, 3, '#fff');
  }
}

function drawHUD() {
  R(0, 0, W, fy(FLOORS), '#000');
  txt('1UP', 16, 6, '#ff3b3b');
  txt(String(score).padStart(6, '0'), 16, 17);
  txt('HIGH SCORE', W / 2, 6, '#ff3b3b', 8, 'center');
  txt(String(Math.max(hi, score)).padStart(6, '0'), W / 2, 17, '#fff', 8, 'center');
  txt('L=' + level + '/' + TOTAL_LEVELS, 404, 6, '#3bb4ff', 8, 'right');
  for (let i = 0; i < Math.min(lives - 1, 6); i++) drawSprite(LIFE_ICON, 392 - i * 14, 17);

  txt('GUT', 8, 36, '#c8a060');
  for (let i = 0; i < GUT_MAX; i++) drawSprite(i < gut ? (gold() ? GOLD_POOP_HUD : POOP_HUD) : POOP_DIM, 36 + i * 10, 37);
  const met = defiled >= quota;
  txt('DEFILED', 92, 36, met ? '#5f5' : '#ffd23a');
  txt(defiled + '/' + quota, 152, 36, met ? '#5f5' : '#fff');
  if (combo > 1) {
    txt('x' + combo, 204, 32, '#7cf');
    const frac = clamp(1 - (time - lastPoopT) / COMBO_WINDOW, 0, 1);
    R(204, 43, Math.round(24 * frac), 2, '#7cf');
  }
  if (turbo > 0 && Math.floor(time * 6) % 2) txt('TURBO', 238, 36, '#ffb000');
  // DK-style bonus box
  const low = bonus <= 1000;
  ctx.strokeStyle = low ? '#ff3b3b' : '#3bb4ff'; ctx.lineWidth = 2;
  ctx.strokeRect(325, 29, 80, 21);
  txt('BONUS', 365, 31, low ? '#ff3b3b' : '#3bb4ff', 6, 'center');
  txt(String(bonus), 365, 40, low && Math.floor(time * 4) % 2 ? '#ff3b3b' : '#fff', 8, 'center');
}

function drawOverlays() {
  if (spotFlash > 0 && state === 'play') {
    ctx.strokeStyle = 'rgba(255,40,40,' + Math.min(1, spotFlash * 1.5) + ')';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, fy(FLOORS) + 2, W - 4, H - fy(FLOORS) - 4);
    if (Math.floor(time * 10) % 2) txtS('SPOTTED!', W / 2, 64, '#ff3b3b', 16, 'center');
  }
  if (banner) txtS(banner.text, W / 2, 86, '#ffd23a', 8, 'center');
  if (state === 'ready') {
    panel(W / 2 - 80, 180, 160, 40, '#ffd23a');
    txtS('READY!', W / 2, 192, '#ffd23a', 16, 'center');
  }
  if (state === 'dying') {
    txtS(deathReason, W / 2, 190, '#ff3b3b', 16, 'center');
  }
  if (paused && !menu) {
    R(0, 0, W, H, 'rgba(0,0,0,0.6)');
    panel(W / 2 - 110, 136, 220, 128, '#ffd23a');
    txtS('PAUSED', W / 2, 152, '#fff', 16, 'center');
    menuItem('RESUME', PAUSE_RES_Y, pauseSel === 0);
    menuItem('SETTINGS', PAUSE_SET_Y, pauseSel === 1);
    if (quitArmed) txtS(TOUCH ? 'TAP AGAIN TO QUIT' : 'PRESS AGAIN TO QUIT', W / 2, PAUSE_QUIT_Y, '#ff6b6b', 8, 'center');
    else menuItem('QUIT TO TITLE', PAUSE_QUIT_Y, pauseSel === 2);
    txt(TOUCH ? 'TAP AN OPTION' : 'ARROWS + ENTER  /  P: RESUME', W / 2, 248, '#888', 6, 'center');
  }
  if (state === 'clear') drawClear();
  if (state === 'gameover') drawGameOver();
}

function drawClear() {
  const t = stateT;
  panel(68, 118, 280, 170, '#5f5');
  txtS('CLEAN GETAWAY!', W / 2, 132, '#5f5', 16, 'center');
  const rows = [
    ['TIME BONUS', clearInfo.time, '#fff'],
    clearInfo.stealth ? ['STEALTH BONUS', clearInfo.stealth, '#7cf'] : ['SPOTTED', clearInfo.spotted + 'X', '#f88'],
    ['EXTRA FILTH', clearInfo.extra, '#ffd23a'],
    ['SLIPS CAUSED', clearInfo.slips, '#7f7'],
  ];
  rows.forEach((r, i) => {
    if (t > 0.5 + i * 0.5) {
      txt(r[0], 88, 166 + i * 20, r[2]);
      txt(String(r[1]), 328, 166 + i * 20, '#fff', 8, 'right');
    }
  });
  if (t > 2.6) txt('SCORE ' + String(score).padStart(6, '0'), W / 2, 252, '#ffd23a', 8, 'center');
  if (t > 2.6 && Math.floor(time * 3) % 2) txt(level >= TOTAL_LEVELS ? 'THE CITY IS YOURS...' : 'TO THE ROOFTOP...', W / 2, 270, '#aaa', 6, 'center');
}

function drawGameOver() {
  panel(68, 130, 280, 150, '#ff3b3b');
  txtS('GAME OVER', W / 2, 146, '#ff3b3b', 16, 'center');
  txt('YOUR POOPING DAYS ARE DONE', W / 2, 176, '#ccc', 6, 'center');
  txt('SCORE ' + String(score).padStart(6, '0'), W / 2, 196, '#fff', 8, 'center');
  txt('LEVEL ' + level + ' OF ' + TOTAL_LEVELS, W / 2, 212, '#3bb4ff', 8, 'center');
  if (newHi && Math.floor(time * 4) % 2) txt('NEW HIGH SCORE!', W / 2, 230, '#ffd23a', 8, 'center');
  if (stateT <= 0 && Math.floor(time * 2) % 2) txt(TOUCH ? 'TAP TO CONTINUE' : 'PRESS ENTER', W / 2, 256, '#fff', 8, 'center');
}

// --- title screen ---
const STARS = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * 260, p: Math.random() * 6 }));
const SKYLINE = (() => { const a = []; let x = 0; while (x < W) { const w = 14 + Math.random() * 30; a.push({ x, w, h: 30 + Math.random() * 90 }); x += w + 2; } return a; })();
const DEMO_WORKER = workerFrames('worker');

function drawTitle() {
  R(0, 0, W, H, '#05060f');
  for (const s of STARS) if ((Math.floor(time * 2 + s.p) % 6) !== 0) R(Math.round(s.x), Math.round(s.y), 1, 1, '#aab');
  for (const b of SKYLINE) {
    R(Math.round(b.x), Math.round(372 - b.h), Math.round(b.w), Math.round(b.h), '#0e1228');
    for (let y = 372 - b.h + 4; y < 368; y += 6) for (let x = b.x + 3; x < b.x + b.w - 3; x += 5)
      if ((Math.floor(x * 7 + y * 13) % 5) === 0) R(Math.round(x), Math.round(y), 2, 2, '#4a4020');
  }
  const bob = Math.sin(time * 3) * 2;
  txtS('SERIAL', W / 2, 26 + bob, '#ffd23a', 32, 'center');
  txtS('POOPER', W / 2, 64 + bob, '#c8762a', 32, 'center');
  ctx.drawImage(gold() ? GOLD_BIG_POOP : BIG_POOP, W / 2 - 28, 104, 56, 44);
  drawStink(W / 2, 106);
  const rules = [
    'SNEAK THROUGH 10 OFFICE TOWERS',
    'EAT FOOD TO FILL YOUR GUT',
    'POOP ON OFFICE STUFF FOR POINTS',
    "DON'T GET SEEN - HIDE IN PLANTS",
    'WORKERS SLIP ON FLOOR POOPS',
    'DEFILE THE QUOTA, THEN ESCAPE!',
  ];
  rules.forEach((r, i) => txt(r, W / 2, 160 + i * 13, '#e8e8e8', 8, 'center'));
  const ctl = TOUCH
    ? ['D-PAD  MOVE & CLIMB', 'JUMP & POOP BUTTONS', 'DOWN ALSO POOPS   II  PAUSE']
    : ['ARROWS/WASD  MOVE & CLIMB', 'SPACE/Z  JUMP     X  POOP', 'P  PAUSE         M  MUTE'];
  ctl.forEach((r, i) => txt(r, W / 2, 246 + i * 12, '#7cf', 8, 'center'));
  if (!menu && !shop) {
    menuItem('START GAME', TITLE_START_Y, titleSel === 0);
    menuItem('SETTINGS', TITLE_SET_Y, titleSel === 1);
    if (STORE) {
      if (titleSel === 2) menuItem('GOLD POOP', TITLE_GOLD_Y, true);
      else txt('GOLD POOP', W / 2, TITLE_GOLD_Y, '#c99a1e', 8, 'center');
    }
  }
  txt('HI ' + String(hi).padStart(6, '0'), W / 2, STORE ? 328 : 314, '#ff3b3b', 8, 'center');
  // demo: pooper being chased along the street
  R(0, 372, W, 28, '#1a1a1a'); R(0, 372, W, 2, '#666');
  const px = ((time * 70) % (W + 140)) - 40;
  for (let k = 0; k < 6; k++) { const pxk = 20 + k * 80; if (pxk < px - 10) drawSprite(poopImg(), pxk, 367); }
  drawSprite(Math.floor(time * 10) % 2 ? PF.w1 : PF.w2, px - 6, 354);
  const wx = px - 50;
  drawSprite(DEMO_WORKER[1 + (Math.floor(time * 14) % 2)], wx - 6, 352);
  R(Math.round(wx) - 5, 336, 11, 11, '#fff'); txt('!', Math.round(wx) + 1, 338, '#f22', 8, 'center');
  txt('AN ORIGINAL ARCADE GAME', W / 2, 384, '#555', 6, 'center');
}

function drawIntro() {
  R(0, 0, W, H, '#000');
  txtS('LEVEL ' + level + ' OF ' + TOTAL_LEVELS, W / 2, 96, '#ff3b3b', 16, 'center');
  if (level === TOTAL_LEVELS && Math.floor(time * 3) % 2) txt('*** FINAL LEVEL ***', W / 2, 74, '#ffd23a', 8, 'center');
  txt(company, W / 2, 126, '#fff', 8, 'center');
  // mini tower
  const tx = W / 2 - 30;
  for (let f = 0; f < FLOORS; f++) {
    const y = 250 - f * 14;
    R(tx, y, 60, 12, f % 2 ? TOWER_COLORS[level - 1] : FLOOR_INFO[f].wall);
    R(tx, y + 12, 60, 2, '#b8282e');
    for (let i = 0; i < 4; i++) R(tx + 6 + i * 14, y + 3, 8, 6, Math.floor(time * 3 + f + i) % 7 ? '#ffd86a' : '#223');
  }
  drawSprite(PF.stand, tx - 18, 246);
  txt('DEFILE ' + quota + ' THINGS', W / 2, 282, '#ffd23a', 8, 'center');
  txt('THEN ESCAPE VIA THE 6F EXIT', W / 2, 298, '#ffd23a', 8, 'center');
  if (cameras.length) txt('WARNING: SECURITY CAMERAS', W / 2, 320, '#f66', 8, 'center');
  txt(tip, W / 2, 344, '#7cf', 8, 'center');
}

// ---------------------------------------------------------------------
// Level-transition cutscene: escape across the rooftops to the next tower
// ---------------------------------------------------------------------
const CUT = { exitDoor: 0.35, runEnd: 1.5, jump: 1.6, land: 2.3, door: 3.1, end: 4.8 };
const ROOF_A = 262, ROOF_B = 236, EDGE_A = 168, EDGE_B = 236;
function drawTower(x, roofY, w, wall, seed) {
  R(x, roofY, w, H - roofY, wall);
  R(x, roofY, w, 2, 'rgba(255,255,255,0.12)');
  R(x - 3, roofY - 4, w + 6, 4, '#4a4a55');
  for (let yy = roofY + 12; yy < H; yy += 18)
    for (let xx = x + 8; xx < x + w - 10; xx += 16) {
      const lit = ((xx * 7 + yy * 13 + seed * 31) % 5) < 2;
      R(xx, yy, 8, 10, lit ? '#ffd86a' : '#141a3a');
    }
}
function drawRoofDoor(x, roofY, open) {
  R(x - 2, roofY - 26, 22, 26, '#3a3a44');
  R(x + 2, roofY - 22, 14, 22, open ? '#fff0b0' : '#6a4a2a');
  if (open) { ctx.fillStyle = 'rgba(255,240,170,0.18)'; ctx.fillRect(x - 14, roofY - 22, 46, 22); }
}
function drawNightSky() {
  R(0, 0, W, H, '#070a1c');
  R(0, 0, W, 120, '#05071a');
  for (const s of STARS) if ((Math.floor(time * 2 + s.p) % 6) !== 0) R(Math.round(s.x), Math.round(s.y), 1, 1, '#aab');
  ctx.fillStyle = '#f2ecc8'; ctx.beginPath(); ctx.arc(352, 58, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#070a1c'; ctx.beginPath(); ctx.arc(345, 53, 14, 0, Math.PI * 2); ctx.fill();
  for (const b of SKYLINE) R(Math.round(b.x), Math.round(330 - b.h * 0.9), Math.round(b.w), Math.round(b.h * 0.9) + 70, '#0d1128');
}
function drawProgress(cleared, nextBlink) {
  R(0, 344, W, 56, 'rgba(0,0,0,0.8)');
  txt('BUILDINGS', 8, 348, '#888', 6);
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    const bx = 30 + i * 37, bh = 12 + i * 2.6, by = 386 - bh;
    let col = '#2a2a34';
    if (i < cleared) col = TOWER_COLORS[i];
    else if (i === cleared && nextBlink) col = Math.floor(time * 4) % 2 ? '#ffd23a' : '#6a5a20';
    R(bx, Math.round(by), 22, Math.round(bh), col);
    for (let wy = by + 3; wy < 382; wy += 5) R(bx + 4, Math.round(wy), 3, 2, i < cleared ? '#ffd86a' : '#111');
    if (i < cleared) drawSprite(poopImg(), bx + 7, Math.round(by) - 5);
    txt(String(i + 1), bx + 11, 390, i === cleared ? '#ffd23a' : '#777', 6, 'center');
  }
}

function drawCutscene() {
  const t = stateT, L = level;
  drawNightSky();
  // current tower (left) and next, taller tower (right)
  drawTower(-10, ROOF_A, EDGE_A + 10, TOWER_COLORS[L - 1], L);
  drawTower(EDGE_B, ROOF_B, W - EDGE_B + 10, TOWER_COLORS[L], L + 1);
  // rooftop props
  R(30, ROOF_A - 12, 24, 12, '#5a5a66'); R(34, ROOF_A - 10, 16, 2, '#3a3a44');
  R(372, ROOF_B - 40, 2, 40, '#888'); R(370, ROOF_B - 44, 6, 4, Math.floor(time * 2) % 2 ? '#f33' : '#600');
  // billboard on the next tower
  R(306, ROOF_B - 34, 106, 22, '#111'); R(308, ROOF_B - 32, 102, 18, '#2a2416');
  txt('NEXT:', 359, ROOF_B - 30, '#ffd23a', 6, 'center');
  const nm = COMPANIES[L], fs = nm.length > 16 ? 5 : 6;
  txt(nm, 359, ROOF_B - 21, '#fff', fs, 'center');
  // doors
  drawRoofDoor(96, ROOF_A, t > CUT.exitDoor && t < CUT.runEnd + 1.2);
  drawRoofDoor(290, ROOF_B, t > CUT.land + 0.3 && t < CUT.door + 0.5);

  // the pooper
  let px, py, img = PF.stand, alpha = 1;
  const run = Math.floor(time * 12) % 2 ? PF.w1 : PF.w2;
  if (t < CUT.exitDoor) { alpha = 0; px = 105; py = ROOF_A; }
  else if (t < CUT.runEnd) { const k = (t - CUT.exitDoor) / (CUT.runEnd - CUT.exitDoor); px = 105 + (EDGE_A - 6 - 105) * k; py = ROOF_A; img = run; }
  else if (t < CUT.jump) { px = EDGE_A - 6; py = ROOF_A; img = PF.squat; }
  else if (t < CUT.land) {
    const k = (t - CUT.jump) / (CUT.land - CUT.jump);
    px = (EDGE_A - 6) + (EDGE_B + 14 - (EDGE_A - 6)) * k;
    py = ROOF_A + (ROOF_B - ROOF_A) * k - Math.sin(k * Math.PI) * 60;
    img = PF.jump;
  } else if (t < CUT.door) { const k = (t - CUT.land) / (CUT.door - CUT.land); px = EDGE_B + 14 + (299 - EDGE_B - 14) * k; py = ROOF_B; img = run; }
  else { px = 299; py = ROOF_B; alpha = Math.max(0, 1 - (t - CUT.door) * 3); }
  if (alpha > 0) { ctx.globalAlpha = alpha; drawSprite(img, px - 6, py - 18); ctx.globalAlpha = 1; }
  // speed lines during the leap
  if (t >= CUT.jump && t < CUT.land) for (let i = 1; i <= 3; i++) R(Math.round(px - 10 - i * 6), Math.round(py - 10 + i * 2), 4, 1, 'rgba(255,255,255,0.5)');

  // angry worker chasing to the edge
  if (t > 0.8) {
    const k = clamp((t - 0.8) / 1.0, 0, 1);
    const wx = 105 + (EDGE_A - 16 - 105) * k;
    const fr = k < 1 ? DEMO_WORKER[1 + (Math.floor(time * 14) % 2)] : DEMO_WORKER[0];
    drawSprite(fr, wx - 6 + (k >= 1 ? Math.round(Math.sin(time * 30)) : 0), ROOF_A - 20);
    R(Math.round(wx) - 5, ROOF_A - 36, 11, 11, '#fff'); txt(k < 1 ? '!' : '?', Math.round(wx) + 1, ROOF_A - 34, k < 1 ? '#f22' : '#d90', 8, 'center');
    if (k >= 1 && t < CUT.door + 0.6) txtS('GET BACK HERE!', 92, ROOF_A - 52, '#fff', 6, 'center');
  }

  // titles
  if (t < CUT.land) {
    txtS('LEVEL ' + L + ' CLEARED!', W / 2, 40, '#5f5', 16, 'center');
    txt(COMPANIES[L - 1] + ' HAS BEEN DEFILED', W / 2, 66, '#ccc', 6, 'center');
  } else {
    txtS('LEVEL ' + (L + 1) + ' / ' + TOTAL_LEVELS, W / 2, 40, '#ffd23a', 16, 'center');
    txt(L + 1 === TOTAL_LEVELS ? 'THE FINAL TOWER...' : 'ON TO ' + COMPANIES[L], W / 2, 66, '#fff', 8, 'center');
  }
  drawProgress(L, t >= CUT.land);
  if (t > 0.8 && Math.floor(time * 2) % 2) txt(TOUCH ? 'TAP: SKIP' : 'SPACE: SKIP', W - 6, 4, '#666', 6, 'right');
}

// ---------------------------------------------------------------------
// Victory ending after level 10
// ---------------------------------------------------------------------
function startVictory() {
  state = 'victory'; stateT = 0; fireworks = []; fwT = 0;
  victoryInfo = { complete: 10000, lives: lives * 2000 };
  addScore(victoryInfo.complete + victoryInfo.lives);
  saveHi();
  sfx.oneup();
}
function updateVictory(dt) {
  stateT += dt; fwT -= dt;
  if (fwT <= 0) {
    fwT = rnd(0.35, 0.7);
    const cx = rnd(40, W - 40), cy = rnd(50, 170), col = pick(['#ff3b3b', '#ffd23a', '#3bb4ff', '#7f7', '#f6f', '#fff', '#c8762a']);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, sp = rnd(40, 90); fireworks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: rnd(0.8, 1.4), c: col }); }
    noise(0.25, 0.08, 1500); tone('sine', rnd(500, 900), 200, 0.3, 0.04);
  }
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i]; f.t -= dt; f.vy += 50 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.t <= 0) fireworks.splice(i, 1);
  }
}
function drawVictory() {
  const t = stateT;
  drawNightSky();
  for (const f of fireworks) { ctx.globalAlpha = Math.min(1, f.t * 1.5); R(Math.round(f.x), Math.round(f.y), 2, 2, f.c); }
  ctx.globalAlpha = 1;
  // the tallest tower, crowned with a giant poop
  drawTower(W / 2 - 50, 250, 100, TOWER_COLORS[TOTAL_LEVELS - 1], 99);
  ctx.drawImage(gold() ? GOLD_BIG_POOP : BIG_POOP, W / 2 - 28, 206, 56, 44);
  drawStink(W / 2, 208);
  const dance = Math.floor(time * 4) % 2;
  drawSprite(dance ? PF.jump : PF.stand, W / 2 + 34, 232 - (dance ? 4 : 0), Math.floor(time * 2) % 2 === 0);
  txtS('YOU DID IT!', W / 2, 28, '#ffd23a', 16, 'center');
  txt('ALL 10 TOWERS DEFILED', W / 2, 54, '#fff', 8, 'center');
  txt('THE SERIAL POOPER STRIKES AGAIN', W / 2, 68, '#c8a060', 6, 'center');
  panel(W / 2 - 120, 262, 240, 78, '#ffd23a');
  if (t > 0.6) { txt('COMPLETION BONUS', W / 2 - 108, 272, '#7cf'); txt(String(victoryInfo.complete), W / 2 + 108, 272, '#fff', 8, 'right'); }
  if (t > 1.2) { txt('LIVES BONUS', W / 2 - 108, 288, '#7f7'); txt(String(victoryInfo.lives), W / 2 + 108, 288, '#fff', 8, 'right'); }
  if (t > 1.8) { txt('FINAL SCORE', W / 2 - 108, 308, '#ffd23a'); txt(String(score).padStart(6, '0'), W / 2 + 108, 308, '#fff', 8, 'right'); }
  if (t > 1.8 && newHi && Math.floor(time * 4) % 2) txt('NEW HIGH SCORE!', W / 2, 324, '#ff3b3b', 8, 'center');
  drawProgress(TOTAL_LEVELS, false);
  if (t > 3 && Math.floor(time * 2) % 2) txtS(TOUCH ? 'TAP TO CONTINUE' : 'PRESS ENTER', W / 2, 186, '#fff', 8, 'center');
}

// ---------------------------------------------------------------------
// Menus: title / pause options and the sound settings screen
// ---------------------------------------------------------------------
const TITLE_START_Y = 284, TITLE_SET_Y = 298, TITLE_GOLD_Y = 312, PAUSE_RES_Y = 188, PAUSE_SET_Y = 206, PAUSE_QUIT_Y = 224;
let quitArmed = false;
function inRow(y, rowY) { return y >= rowY - 5 && y < rowY + 13; }
function menuItem(text, y, sel) {
  if (sel) txtS('> ' + text + ' <', W / 2, y, Math.floor(time * 3) % 2 ? '#ffd23a' : '#fff', 8, 'center');
  else txt(text, W / 2, y, '#8a8a8a', 8, 'center');
}

function updatePauseMenu() {
  if (pressed.has('up')) { pauseSel = (pauseSel + 2) % 3; quitArmed = false; sfx.menuMove(); }
  if (pressed.has('down')) { pauseSel = (pauseSel + 1) % 3; quitArmed = false; sfx.menuMove(); }
  let act = pressed.has('start') || pressed.has('jump');
  if (tapQ) {
    act = true;
    const sel = inRow(tapQ.y, PAUSE_SET_Y) ? 1 : inRow(tapQ.y, PAUSE_QUIT_Y) ? 2 : 0;
    if (sel !== pauseSel) quitArmed = false;
    pauseSel = sel;
  }
  if (!act) return;
  if (pauseSel === 1) openSettings('pause');
  else if (pauseSel === 2) {
    // Quitting ends the run, so ask for a second press.
    if (!quitArmed) { quitArmed = true; sfx.menuMove(); return; }
    quitToTitle();
  } else togglePause();
}
function quitToTitle() {
  quitArmed = false; paused = false; pauseSel = 0;
  saveHi();
  state = 'title'; titleSel = 0;
  sfx.menuBack();
}

const SET_PX = 48, SET_PW = 320, ROW_H = 24, BAR_W = 100, BAR_X = SET_PX + SET_PW - 20 - BAR_W;
const SLIDERS = { master: 'MASTER VOLUME', music: 'MUSIC', sfx: 'SOUND EFFECTS' };
function setRows() { return ['sound', 'master', 'music', 'sfx', ...(SILENT_SWITCH ? ['silent'] : []), ...(HAPTICS ? ['haptics'] : []), 'test', 'back']; }
function setLayout() {
  const n = setRows().length, h = 46 + n * ROW_H + 26;
  const py = Math.round((H - h) / 2);
  return { py, h, y0: py + 46 };
}
function openSettings(from) { menu = { from, sel: 0 }; sfx.menuSelect(); }
function closeSettings() { menu = null; sfx.menuBack(); }
function previewRow(row) {
  if (row === 'music' && musicBus) { const prev = bus; bus = musicBus; tone('triangle', 110, 0, 0.25, 0.13); bus = prev; }
  else sfx.menuMove();
}
function setSlider(row, v) {
  v = clamp(Math.round(v), 0, 10);
  if (v === settings[row]) return;
  settings[row] = v; saveSettings(); previewRow(row);
}
function activateRow(row, dir = 1) {
  if (row === 'sound') { settings.sound = !settings.sound; saveSettings(); sfx.menuSelect(); }
  else if (row === 'silent') { settings.ignoreSilent = !settings.ignoreSilent; saveSettings(); sfx.menuSelect(); }
  else if (row === 'haptics') { settings.haptics = !settings.haptics; saveSettings(); sfx.menuSelect(); buzz('medium'); }
  else if (SLIDERS[row]) setSlider(row, settings[row] + dir);
  else if (row === 'test') { sfx.fart(false); sfx.plop(); }
  else if (row === 'back') closeSettings();
}
function updateSettings() {
  const rows = setRows();
  if (pressed.has('up')) { menu.sel = (menu.sel + rows.length - 1) % rows.length; sfx.menuMove(); }
  if (pressed.has('down')) { menu.sel = (menu.sel + 1) % rows.length; sfx.menuMove(); }
  const row = rows[menu.sel];
  if (pressed.has('left') || pressed.has('right')) {
    const d = pressed.has('right') ? 1 : -1;
    if (SLIDERS[row]) setSlider(row, settings[row] + d);
    else if (row === 'sound' || row === 'silent' || row === 'haptics') activateRow(row);
  } else if ((pressed.has('start') || pressed.has('jump') || pressed.has('poop')) && !SLIDERS[row]) {
    activateRow(row);
  }
  if (tapQ && menu) {
    const { py, h, y0 } = setLayout();
    const t = tapQ;
    if (t.x < SET_PX || t.x > SET_PX + SET_PW || t.y < py || t.y > py + h) { closeSettings(); return; }
    const i = Math.floor((t.y - (y0 - 6)) / ROW_H);
    if (i < 0 || i >= rows.length) return;
    menu.sel = i;
    const r = rows[i];
    if (SLIDERS[r]) { if (t.x >= BAR_X - 10) setSlider(r, (t.x - BAR_X) / BAR_W * 10 + 0.5); }
    else activateRow(r);
  }
}
function drawSettings() {
  const rows = setRows(), { py, h, y0 } = setLayout();
  R(0, 0, W, H, 'rgba(0,0,0,0.7)');
  R(SET_PX, py, SET_PW, h, '#0b0b12');
  panel(SET_PX, py, SET_PW, h, '#ffd23a');
  txtS('SETTINGS', W / 2, py + 12, '#ffd23a', 16, 'center');
  const right = SET_PX + SET_PW - 20;
  rows.forEach((r, i) => {
    const y = y0 + i * ROW_H, sel = i === menu.sel;
    if (sel) R(SET_PX + 8, y - 6, SET_PW - 16, ROW_H - 4, 'rgba(255,210,58,0.14)');
    const c = sel ? '#ffd23a' : '#ddd';
    const arrows = v => (sel ? '< ' + v + ' >' : v);
    if (r === 'sound') {
      txt('SOUND', SET_PX + 16, y, c);
      txt(arrows(settings.sound ? 'ON' : 'OFF'), right, y, settings.sound ? '#5f5' : '#f66', 8, 'right');
    } else if (SLIDERS[r]) {
      const v = settings[r], dim = !settings.sound;
      txt(SLIDERS[r], SET_PX + 16, y, dim ? '#777' : c);
      txt(v * 10 + '%', BAR_X - 8, y, dim ? '#666' : '#aaa', 6, 'right');
      for (let k = 0; k < 10; k++) R(BAR_X + k * 10, y, 8, 8, k < v ? (dim ? '#4a6a4a' : '#5f5') : '#333');
    } else if (r === 'silent') {
      txt('SILENT SWITCH', SET_PX + 16, y, c);
      txt(arrows(settings.ignoreSilent ? 'IGNORE' : 'MUTES'), right, y, '#7cf', 8, 'right');
    } else if (r === 'haptics') {
      txt('VIBRATION', SET_PX + 16, y, c);
      txt(arrows(settings.haptics ? 'ON' : 'OFF'), right, y, settings.haptics ? '#5f5' : '#f66', 8, 'right');
    } else if (r === 'test') {
      txt('PLAY TEST SOUND', SET_PX + 16, y, c);
    } else if (r === 'back') {
      txt('BACK', SET_PX + 16, y, c);
    }
  });
  txt(TOUCH ? 'TAP A ROW - TAP A BAR TO SET VOLUME' : 'UP/DOWN CHOOSE  LEFT/RIGHT ADJUST  ESC BACK',
    W / 2, py + h - 16, '#888', 6, 'center');
}

// ---------------------------------------------------------------------
// Gold Poop shop (iOS app only)
// ---------------------------------------------------------------------
const SHOP_X = 48, SHOP_W = 320, SHOP_Y = 40, SHOP_H = 320, SHOP_ROW0 = 268;
function shopRows() { return store.owned ? ['back'] : ['buy', 'restore', 'back']; }
function openShop() { shop = { sel: 0, armed: false }; store.message = ''; sfx.menuSelect(); storeSend('load'); }
function closeShop() { shop = null; sfx.menuBack(); }
function shopBusy() { return store.state === 'buying' || store.state === 'loading'; }
function shopActivate(row) {
  if (row === 'back') { closeShop(); return; }
  if (shopBusy()) return;
  if (row === 'restore') { store.message = ''; storeSend('restore'); sfx.menuSelect(); return; }
  if (row === 'buy') {
    if (!store.price || store.state === 'unavailable') { store.message = 'PLEASE TRY AGAIN LATER'; storeSend('load'); sfx.empty(); return; }
    // It's a big purchase: ask twice in-game before the App Store sheet appears.
    if (!shop.armed) { shop.armed = true; sfx.menuMove(); return; }
    shop.armed = false; store.message = ''; storeSend('buy'); sfx.menuSelect();
  }
}
function updateShop() {
  const rows = shopRows();
  if (shop.sel >= rows.length) shop.sel = 0;
  if (pressed.has('up')) { shop.sel = (shop.sel + rows.length - 1) % rows.length; shop.armed = false; sfx.menuMove(); }
  if (pressed.has('down')) { shop.sel = (shop.sel + 1) % rows.length; shop.armed = false; sfx.menuMove(); }
  if (pressed.has('start') || pressed.has('jump') || pressed.has('poop')) shopActivate(rows[shop.sel]);
  if (tapQ && shop) {
    const t = tapQ;
    if (t.x < SHOP_X || t.x > SHOP_X + SHOP_W || t.y < SHOP_Y || t.y > SHOP_Y + SHOP_H) { closeShop(); return; }
    const i = Math.floor((t.y - (SHOP_ROW0 - 6)) / 18);
    if (i < 0 || i >= rows.length) return;
    if (i !== shop.sel) shop.armed = false;
    shop.sel = i;
    shopActivate(rows[i]);
  }
}
function drawShop() {
  R(0, 0, W, H, 'rgba(0,0,0,0.7)');
  R(SHOP_X, SHOP_Y, SHOP_W, SHOP_H, '#0b0b12');
  panel(SHOP_X, SHOP_Y, SHOP_W, SHOP_H, '#e8b820');
  txtS('GOLD POOP', W / 2, SHOP_Y + 14, '#ffd23a', 16, 'center');
  // the merchandise, with sparkles
  const bob = Math.sin(time * 3) * 2;
  ctx.drawImage(GOLD_BIG_POOP, W / 2 - 35, SHOP_Y + 44 + bob, 70, 55);
  for (let k = 0; k < 4; k++) {
    const ph = (time * 1.3 + k * 0.25) % 1, a = k * 1.7 + Math.floor(time * 1.3 + k * 0.25) * 2.3;
    const sx = Math.round(W / 2 + Math.cos(a) * 46), sy = Math.round(SHOP_Y + 72 + Math.sin(a) * 30);
    if (ph < 0.5) { R(sx, sy - 2, 1, 5, '#fff'); R(sx - 2, sy, 5, 1, '#fff'); }
  }
  const y0 = SHOP_Y + 118;
  txt('EVERY POOP YOU MAKE,', W / 2, y0, '#e8e8e8', 8, 'center');
  txt('SOLID 24 KARAT GOLD.', W / 2, y0 + 13, '#e8e8e8', 8, 'center');
  txt('COSMETIC ONLY - SAME GAMEPLAY', W / 2, y0 + 32, '#888', 6, 'center');
  txt('ONE-TIME PURCHASE, YOURS FOREVER', W / 2, y0 + 42, '#888', 6, 'center');
  if (store.owned) txtS('OWNED! YOUR POOP IS GOLD', W / 2, y0 + 64, '#5f5', 8, 'center');
  else if (store.price) txtS(store.price, W / 2, y0 + 62, '#ffd23a', 16, 'center');
  else txt(store.state === 'unavailable' ? 'STORE NOT AVAILABLE RIGHT NOW' : 'LOADING PRICE...', W / 2, y0 + 66, '#aaa', 8, 'center');
  // status line
  const msg = store.state === 'buying' ? 'TALKING TO THE APP STORE...'
    : store.state === 'pending' ? 'PURCHASE PENDING APPROVAL'
    : store.message;
  if (msg) txt(msg, W / 2, y0 + 88, store.state === 'error' ? '#ff6b6b' : '#7cf', 6, 'center');
  shopRows().forEach((r, i) => {
    const y = SHOP_ROW0 + i * 18, sel = i === shop.sel;
    let label = r === 'buy' ? 'BUY GOLD POOP' : r === 'restore' ? 'RESTORE PURCHASES' : 'BACK';
    if (r === 'buy' && shop.armed) { txtS((TOUCH ? 'TAP' : 'PRESS') + ' AGAIN TO BUY', W / 2, y, '#ff6b6b', 8, 'center'); return; }
    if (r !== 'back' && shopBusy()) { txt(label, W / 2, y, '#555', 8, 'center'); return; }
    menuItem(label, y, sel);
  });
}

// ---------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------
let last = performance.now();
// One tick: menus/overlays take the input when open, otherwise the game updates.
function step(dt) {
  if (menu) { time += dt; updateSettings(); pressed.clear(); }
  else if (shop) { time += dt; updateShop(); pressed.clear(); }
  else if (paused) { time += dt; updatePauseMenu(); pressed.clear(); }
  else update(dt);
  tapQ = null;
}
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  step(dt);
  musicTick();
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// tiny debug/test hook
window.__SP = { get state() { return state; }, get player() { return player; }, get workers() { return workers; }, get score() { return score; },
  get objects() { return objects; }, get foods() { return foods; }, get cameras() { return cameras; }, get floorPoops() { return floorPoops; }, get extra() { return { gut, defiled, quota, exitOpen, lives, level, combo, bonus, stats }; },
  setState: s => { state = s; }, newGame, keys, pressed,
  goLevel: n => { level = n; startLevel(); }, LEVELS, TOTAL_LEVELS,
  get menu() { return menu; }, get paused() { return paused; }, get titleSel() { return titleSel; }, get pauseSel() { return pauseSel; }, settings,
  get gains() { return master ? { master: master.gain.value, music: musicBus.gain.value, sfx: sfxBus.gain.value } : null; },
  store, get shop() { return shop; }, initAudio, togglePause, get quitArmed() { return quitArmed; }, tap: (x, y) => { tapQ = { x, y }; }, setLayout, setRows,
  tick: (n = 1) => { for (let i = 0; i < n; i++) step(1 / 60); render(); },
  step: (n = 1) => { for (let i = 0; i < n; i++) { update(1 / 60); } render(); },
  set: o => { if ('lives' in o) lives = o.lives; if ('gut' in o) gut = o.gut; if ('defiled' in o) defiled = o.defiled; if ('exitOpen' in o) exitOpen = o.exitOpen; } };
})();
