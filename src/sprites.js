/**
 * src/sprites.js
 * Procedural offscreen-cached 16-bit pixel art generator for "Picozapato" (Balaeniceps rex).
 * Zero external assets; crisp integer-pixel grids with 4-6 hue-shifted shading levels per
 * material, soft warm-umber outlines, and lazy offscreen canvas caching.
 */

export const PALETTE = {
  // Warm cozy 16-bit "Hora Dorada" marsh & Balaeniceps rex palette
  inkDark: '#231a15',
  ink: '#31251f',
  inkSoft: '#4d3b31',

  // Slate-blue plumage (6 hue-shifted levels)
  slateDeep: '#334157',
  slateShadow: '#445770',
  slateBase: '#5e7794',
  slateMid: '#7c98b5',
  slateLight: '#a5bfd4',
  slateBright: '#dce8ed',

  // Fluffy chick down (5 warm pearl-dove levels)
  chickShadow: '#6f737d',
  chickBase: '#969ba6',
  chickLight: '#bdc2cc',
  chickBright: '#e0e1e3',
  chickSun: '#f7f4eb',

  // Iconic Shoebill clog-beak (6 toasted creamy-tan levels)
  beakDark: '#5e3d24',
  beakShadow: '#8f6742',
  beakMid: '#ab7e52',
  beakBase: '#c79c6d',
  beakLight: '#e8c9a1',
  beakGlint: '#fae9cc',

  // Piercing amber eyes & gold (4 levels)
  amberDeep: '#8f4812',
  amberDark: '#c9741c',
  amber: '#f2b538',
  amberBright: '#ffe882',

  // Wading legs & feet (3 warm taupe-charcoal levels)
  legDark: '#3d3534',
  legLight: '#5c5250',
  legBright: '#7d716e',

  // Eggshell & parchment
  eggShadow: '#bfa788',
  eggBase: '#e6d7bd',
  eggLight: '#faf2e1',

  // Woven papyrus nest, wood & lantern
  reedDark: '#52331b',
  reedBase: '#85572f',
  reedLight: '#bd884c',
  reedSun: '#dfb16e',

  // Lush swamp greens & algae
  marshDark: '#21452d',
  marshBase: '#386e44',
  marshLight: '#609c56',
  marshBright: '#9cd173',
  algaeDark: '#435725',
  algaeMid: '#79943b',

  // Lotus blossom, blush & mouth
  lotusDark: '#9e354a',
  lotusBase: '#de5d73',
  lotusLight: '#f79ead',
  lotusBright: '#ffe0e3',

  // Water & dragonfly teal
  waterDark: '#286475',
  waterBase: '#52a3b0',
  waterBright: '#a8e6e8',

  white: '#fffaf0',
};

const CHAR_COLOR = {
  '.': null,
  K: PALETTE.inkDark,
  k: PALETTE.ink,
  j: PALETTE.inkSoft,
  S: PALETTE.slateDeep,
  s: PALETTE.slateShadow,
  b: PALETTE.slateBase,
  m: PALETTE.slateMid,
  l: PALETTE.slateLight,
  w: PALETTE.slateBright,
  W: PALETTE.white,
  g: PALETTE.chickShadow,
  G: PALETTE.chickBase,
  h: PALETTE.chickLight,
  H: PALETTE.chickBright,
  F: PALETTE.chickSun,
  d: PALETTE.beakDark,
  t: PALETTE.beakShadow,
  V: PALETTE.beakMid,
  c: PALETTE.beakBase,
  C: PALETTE.beakLight,
  v: PALETTE.beakGlint,
  O: PALETTE.amberDeep,
  o: PALETTE.amberDark,
  y: PALETTE.amber,
  Y: PALETTE.amberBright,
  p: PALETTE.legDark,
  P: PALETTE.legLight,
  T: PALETTE.legBright,
  e: PALETTE.eggShadow,
  E: PALETTE.eggBase,
  f: PALETTE.eggLight,
  n: PALETTE.reedDark,
  N: PALETTE.reedBase,
  a: PALETTE.reedLight,
  A: PALETTE.reedSun,
  z: PALETTE.marshDark,
  Z: PALETTE.marshBase,
  q: PALETTE.marshLight,
  Q: PALETTE.marshBright,
  D: PALETTE.algaeDark,
  M: PALETTE.algaeMid,
  r: PALETTE.lotusDark,
  R: PALETTE.lotusBase,
  i: PALETTE.lotusLight,
  I: PALETTE.lotusBright,
  u: PALETTE.waterDark,
  U: PALETTE.waterBase,
  x: PALETTE.waterBright,
};

/**
 * Tiny integer-pixel painter for high-detail 16-bit sprites (32x32 to 42x42)
 * so every silhouette, feather scallop, eye highlight, beak curve, and warm
 * umber outline is crisp, zero-AA, and 100% pixel-aligned.
 */
function createPixelGrid(w, h) {
  const buf = Array.from({ length: h }, () => Array(w).fill('.'));

  function set(x, y, ch) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < w && iy >= 0 && iy < h) buf[iy][ix] = ch;
  }

  function get(x, y) {
    if (x < 0 || x >= w || y < 0 || y >= h) return '.';
    return buf[y][x];
  }

  function rect(x, y, rw, rh, ch) {
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) set(x + dx, y + dy, ch);
    }
  }

  function ellipse(cx, cy, rx, ry, ch) {
    const rx2 = rx * rx || 1;
    const ry2 = ry * ry || 1;
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1.0) {
          set(x, y, ch);
        }
      }
    }
  }

  function line(x0, y0, x1, y1, ch, thick = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x0 + (x1 - x0) * t);
      const py = Math.round(y0 + (y1 - y0) * t);
      if (thick <= 1) {
        set(px, py, ch);
      } else {
        rect(px - Math.floor(thick / 2), py - Math.floor(thick / 2), thick, thick, ch);
      }
    }
  }

  function outline(colorCh = 'k', softTopCh = null) {
    const copy = buf.map((row) => row.slice());
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (copy[y][x] !== '.') continue;
        const n = y > 0 && copy[y - 1][x] !== '.';
        const s = y < h - 1 && copy[y + 1][x] !== '.';
        const l = x > 0 && copy[y][x - 1] !== '.';
        const r = x < w - 1 && copy[y][x + 1] !== '.';
        if (n || s || l || r) {
          // Slightly softer warm outline on top-facing edges if requested
          buf[y][x] = softTopCh && s && !n && !l && !r ? softTopCh : colorCh;
        }
      }
    }
  }

  function stamp(gridStrings, ox, oy) {
    for (let r = 0; r < gridStrings.length; r++) {
      const row = gridStrings[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch !== '.' && ch !== ' ') set(ox + c, oy + r, ch);
      }
    }
  }

  function toRows() {
    return buf.map((row) => row.join(''));
  }

  return { set, get, rect, ellipse, line, outline, stamp, toRows };
}

// ---------------------------------------------------------------------------
// 16-BIT EGG GENERATOR (24x26)
// ---------------------------------------------------------------------------
function makeEgg(variant) {
  const g = createPixelGrid(24, 26);
  const ox = variant === 'idle_2' ? 1 : 0;
  const cx = 11 + ox;
  const cy = 13;

  // Base warm ovoid shape
  for (let y = 3; y <= 23; y++) {
    const ny = (y - cy) / 10.2;
    if (Math.abs(ny) > 1) continue;
    // Narrower toward top, plumper toward bottom
    const taper = y < cy ? 1 - (cy - y) * 0.032 : 1 + (y - cy) * 0.008;
    const halfW = Math.round(7.4 * taper * Math.sqrt(Math.max(0, 1 - ny * ny)));
    for (let x = cx - halfW; x <= cx + halfW; x++) {
      let ch = 'E';
      // 4-level directional warm shading (sun top-right, warm shadow bottom-left)
      const light = (x - cx) * 0.55 - (y - cy) * 0.45;
      if (light > 3.2) ch = 'f';
      else if (light < -3.0 || y >= 21) ch = 'e';
      else if (light < -5.2) ch = 'c';
      g.set(x, y, ch);
    }
  }

  // Glossy specular oval highlight (top-left/right sunlit patch)
  g.ellipse(cx - 2, 7, 2.2, 2.6, 'f');
  g.rect(cx - 3, 6, 2, 2, 'W');

  // Marsh-egg organic speckles
  const spots = [
    [cx + 3, 9, 'e'],
    [cx + 4, 10, 't'],
    [cx - 4, 14, 'e'],
    [cx - 3, 15, 't'],
    [cx + 2, 16, 'e'],
    [cx + 3, 17, 'e'],
    [cx - 1, 19, 'e'],
    [cx + 4, 13, 'e'],
    [cx - 5, 11, 'e'],
  ];
  for (const [sx, sy, ch] of spots) {
    if (g.get(sx, sy) !== '.') g.set(sx, sy, ch);
  }

  if (variant === 'crack_1') {
    // Jagged dark crack across center shell
    g.line(cx - 5, 11, cx - 2, 13, 'K');
    g.line(cx - 2, 13, cx + 1, 10, 'K');
    g.line(cx + 1, 10, cx + 3, 13, 'K');
    g.line(cx + 3, 13, cx + 6, 11, 'K');
    g.line(cx - 1, 13, cx + 1, 16, 'd');
    g.set(cx - 2, 12, 'd');
    g.set(cx + 2, 11, 'd');
  } else if (variant === 'crack_2') {
    // Wide opening with adorable gleaming amber chick eye & tiny stubby beak peeking out!
    g.ellipse(cx + 1, 12, 5.2, 3.6, 'K');
    // Jagged white broken shell teeth around rim
    g.set(cx - 3, 9, 'f');
    g.set(cx, 8, 'f');
    g.set(cx + 3, 9, 'f');
    g.set(cx - 2, 15, 'E');
    g.set(cx + 2, 15, 'E');
    // Tiny fluff & gleaming amber eye
    g.rect(cx - 3, 10, 4, 4, 'h');
    g.rect(cx - 2, 11, 2, 2, 'y');
    g.set(cx - 2, 11, 'Y');
    g.set(cx - 1, 12, 'K');
    g.set(cx - 3, 10, 'W');
    // Tiny toasted baby shoebill beak peeking right!
    g.rect(cx + 1, 11, 4, 2, 'C');
    g.rect(cx + 1, 13, 3, 1, 'c');
    g.set(cx + 4, 13, 'd');
    g.set(cx + 2, 11, 'v');
  }

  g.outline('k', 'j');
  return g.toRows();
}

// ---------------------------------------------------------------------------
// 16-BIT WOVEN PAPYRUS NEST (40x17)
// ---------------------------------------------------------------------------
function makeNest() {
  const g = createPixelGrid(40, 17);

  // Outer woven bowl body
  g.ellipse(20, 10, 17.5, 5.6, 'n');
  g.ellipse(20, 9.2, 16.5, 4.8, 'N');

  // Woven straw criss-cross texture (4 warm papyrus shades)
  for (let y = 6; y <= 14; y++) {
    for (let x = 4; x <= 36; x++) {
      if (g.get(x, y) === '.') continue;
      const weave = (x * 2 + y * 3) % 7;
      if (y >= 13) g.set(x, y, weave < 2 ? 'N' : 'n');
      else if (weave === 0 || weave === 1) g.set(x, y, 'a');
      else if (weave === 2 && y <= 10) g.set(x, y, 'A');
      else if (weave === 4) g.set(x, y, 'n');
    }
  }

  // Deep cozy shadowed hollow center
  g.ellipse(20, 7.6, 11.2, 2.3, 'K');
  g.ellipse(20, 7.1, 9.5, 1.4, 'n');
  g.ellipse(20, 7.8, 8.6, 1.2, 'K');

  // Rim golden sunlit straw highlights
  for (let x = 9; x <= 31; x += 3) {
    g.set(x, 5, 'a');
    g.set(x + 1, 5, 'A');
  }

  // Sprouting marsh blades & tiny pink lotus buds tucked into both sides
  g.line(4, 7, 2, 3, 'Z');
  g.line(5, 6, 4, 2, 'q');
  g.set(2, 2, 'R');
  g.set(3, 2, 'I');
  g.set(5, 3, 'Q');

  g.line(35, 7, 37, 3, 'Z');
  g.line(34, 6, 35, 2, 'q');
  g.set(37, 2, 'R');
  g.set(36, 2, 'I');
  g.set(34, 3, 'Q');

  g.outline('k');
  return g.toRows();
}

// ---------------------------------------------------------------------------
// 16-BIT STAGE 1 CHICK GENERATOR (32x32)
// ---------------------------------------------------------------------------
function makeChick(pose) {
  const g = createPixelGrid(32, 32);
  const dy = pose === 'idle_2' ? 1 : pose === 'happy' ? -1 : 0;

  if (pose === 'sleep') {
    // Cozy curled fluffy pearl-grey chick ball
    g.ellipse(14, 21, 9.5, 6.8, 'g');
    g.ellipse(14, 20, 8.6, 6.0, 'G');
    g.ellipse(15, 19, 7.2, 5.0, 'h');
    g.ellipse(15, 17, 5.2, 3.3, 'H');
    g.ellipse(14, 15, 3.0, 1.5, 'F');
    // Cute sprout tuft on head
    g.line(11, 13, 9, 10, 'G');
    g.line(12, 13, 11, 9, 'h');
    g.line(13, 13, 13, 10, 'H');
    // Folded tiny fluffy wing
    g.ellipse(10, 21, 3.8, 2.5, 'g');
    g.ellipse(10, 20.5, 3.0, 1.8, 'G');
    g.set(9, 20, 'h');
    // Closed peaceful eye + cozy blush
    g.rect(17, 19, 3, 1, 'K');
    g.set(16, 20, 'i');
    g.set(17, 20, 'i');
    // Stubby tucked clog beak
    g.rect(21, 19, 6, 4, 'c');
    g.rect(21, 19, 5, 2, 'C');
    g.rect(22, 19, 3, 1, 'v');
    g.rect(21, 22, 5, 1, 't');
    g.rect(21, 21, 5, 1, 'd');
    g.rect(26, 20, 1, 4, 't');
    g.set(26, 23, 'd');
    g.outline('k', 'j');
    return g.toRows();
  }

  // Legs (stubby dark wading feet)
  const legSpread = pose === 'happy' ? 1 : 0;
  g.rect(11 - legSpread, 24 + dy, 2, 5, 'p');
  g.rect(12 - legSpread, 24 + dy, 1, 5, 'P');
  g.rect(9 - legSpread, 28 + dy, 5, 2, 'p');
  g.rect(10 - legSpread, 28 + dy, 3, 1, 'P');

  g.rect(16 + legSpread, 24 + dy, 2, 5, 'p');
  g.rect(17 + legSpread, 24 + dy, 1, 5, 'P');
  g.rect(15 + legSpread, 28 + dy, 5, 2, 'p');
  g.rect(16 + legSpread, 28 + dy, 3, 1, 'P');

  // Plump fluffy round chick body (5-tone warm pearl-dove shading)
  g.ellipse(13, 18 + dy, 7.6, 7.2, 'g');
  g.ellipse(13.5, 17.4 + dy, 7.0, 6.5, 'G');
  g.ellipse(14.5, 16.5 + dy, 5.8, 5.6, 'h');
  g.ellipse(15, 15.2 + dy, 4.4, 4.2, 'H');
  g.ellipse(14.5, 13.5 + dy, 3.0, 2.2, 'F');

  // Big adorable head
  g.ellipse(14, 11.5 + dy, 6.2, 5.5, 'G');
  g.ellipse(14.5, 11 + dy, 5.5, 4.8, 'h');
  g.ellipse(14.5, 9.8 + dy, 4.4, 3.5, 'H');
  g.ellipse(14, 8.2 + dy, 3.0, 1.8, 'F');

  // Messy cute baby head crest tufts!
  g.line(10, 6 + dy, 8, 3 + dy, 'G');
  g.line(11, 6 + dy, 10, 2 + dy, 'h');
  g.line(12, 6 + dy, 12, 3 + dy, 'H');
  g.set(10, 2 + dy, 'F');

  // Fluffy cheek & chest tufts
  g.set(7, 17 + dy, 'G');
  g.set(6, 18 + dy, 'g');
  g.set(7, 20 + dy, 'g');

  // Wing (raised cheerfully on happy, snug at side on idle)
  if (pose === 'happy') {
    g.ellipse(6.5, 15.5 + dy, 3.5, 2.3, 'g');
    g.ellipse(7, 15 + dy, 2.8, 1.8, 'h');
    g.set(6, 14 + dy, 'H');
  } else {
    g.ellipse(9.5, 18.5 + dy, 3.4, 3.2, 'g');
    g.ellipse(9.8, 18 + dy, 2.6, 2.4, 'G');
    g.set(10, 17 + dy, 'h');
  }

  // Oversized stubby shoebill clog-beak (creamy toasted tan!)
  g.rect(19, 10 + dy, 8, 6, 'c');
  g.rect(19, 10 + dy, 7, 2, 'C');
  g.rect(20, 10 + dy, 4, 1, 'v');
  g.rect(19, 12 + dy, 7, 2, 'c');
  g.set(22, 12 + dy, 'V');
  g.set(24, 11 + dy, 'V');
  g.rect(19, 14 + dy, 7, 1, 'd'); // mouth seam
  g.rect(19, 15 + dy, 6, 2, 't'); // lower jaw
  g.rect(26, 11 + dy, 2, 5, 'C');
  g.rect(27, 12 + dy, 1, 5, 'c');
  g.rect(27, 15 + dy, 1, 2, 'd'); // tiny hooked nail!
  g.set(26, 16 + dy, 'd');

  // Big bright sparkling amber eye (or joyful ^ arc on happy!)
  if (pose === 'happy') {
    g.set(15, 11 + dy, 'K');
    g.set(16, 10 + dy, 'K');
    g.set(17, 10 + dy, 'K');
    g.set(18, 11 + dy, 'K');
    // Rosy cheek blush
    g.rect(15, 12 + dy, 3, 2, 'i');
    g.set(16, 12 + dy, 'I');
  } else {
    g.rect(15, 10 + dy, 3, 3, 'y');
    g.set(15, 10 + dy, 'Y');
    g.set(17, 12 + dy, 'o');
    g.set(17, 11 + dy, 'K');
    g.set(16, 10 + dy, 'W');
    // Subtle baby brow
    g.rect(15, 9 + dy, 3, 1, 'g');
  }

  g.outline('k', 'j');
  return g.toRows();
}

// ---------------------------------------------------------------------------
// 16-BIT STAGE 2 JUVENILE SHOEBILL GENERATOR (36x38)
// ---------------------------------------------------------------------------
function makeJuvenile(pose) {
  const g = createPixelGrid(36, 38);
  const dy = pose === 'idle_2' ? 1 : 0;

  // Long lanky wading legs (always grounded cleanly on rows 27..35!)
  const drawLegs = (lx, rx, topY = 25) => {
    g.rect(lx, topY, 2, 34 - topY, 'p');
    g.rect(lx + 1, topY, 1, 34 - topY, 'P');
    g.set(lx + 1, topY + 4, 'T'); // knee highlight
    g.rect(lx - 2, 34, 6, 2, 'p');
    g.rect(lx - 1, 34, 4, 1, 'P');

    g.rect(rx, topY, 2, 34 - topY, 'p');
    g.rect(rx + 1, topY, 1, 34 - topY, 'P');
    g.set(rx + 1, topY + 4, 'T');
    g.rect(rx - 1, 34, 6, 2, 'p');
    g.rect(rx, 34, 4, 1, 'P');
  };

  if (pose === 'bow') {
    drawLegs(12, 18, 24);
    // Leaning hunched body
    g.ellipse(13, 19, 7.6, 6.2, 'S');
    g.ellipse(13.5, 18.5, 6.8, 5.5, 's');
    g.ellipse(14.5, 18, 5.6, 4.6, 'b');
    g.ellipse(16, 18.5, 4.0, 3.8, 'l');
    // Scalloped wing feathers
    g.ellipse(10.5, 18.5, 4.5, 3.6, 's');
    g.ellipse(10.5, 18, 3.6, 2.8, 'b');
    g.set(9, 17, 'm');
    g.set(11, 18, 'm');
    g.set(10, 20, 'S');
    // Bowed head tilted forward-down
    g.ellipse(19, 17, 5.2, 4.6, 'b');
    g.ellipse(19.5, 16.3, 4.4, 3.8, 'm');
    g.ellipse(20, 15.2, 3.2, 2.4, 'l');
    // Messy crest sticking up-back
    g.line(15, 13, 13, 9, 'b');
    g.line(16, 13, 15, 8, 'm');
    g.line(17, 13, 17, 9, 'l');
    // Happy curved closed eye + rosy cheek blush
    g.set(19, 16, 'K');
    g.set(20, 15, 'K');
    g.set(21, 15, 'K');
    g.set(22, 16, 'K');
    g.rect(19, 17, 3, 2, 'i');
    g.set(20, 17, 'I');
    // Large bulbous clog beak tilted gracefully downward-right
    for (let i = 0; i < 9; i++) {
      const bx = 22 + i;
      const by = 16 + Math.floor(i * 0.72);
      g.rect(bx, by, 2, 5, 'c');
      g.rect(bx, by, 2, 2, 'C');
      if (i < 5) g.set(bx, by, 'v');
      if (i % 3 === 1) g.set(bx, by + 2, 'V');
      g.set(bx, by + 3, 'd');
      g.set(bx, by + 4, 't');
    }
    // Hooked nail tip
    g.rect(30, 23, 2, 4, 't');
    g.set(30, 26, 'd');
    g.set(31, 26, 'd');

    g.outline('k', 'j');
    return g.toRows();
  }

  if (pose === 'sleep') {
    drawLegs(13, 19, 26);
    // Cozy tucked body
    g.ellipse(14, 22, 7.8, 6.2, 'S');
    g.ellipse(14.5, 21.5, 7.0, 5.5, 's');
    g.ellipse(15.5, 21, 5.8, 4.6, 'b');
    g.ellipse(17, 21.5, 4.2, 3.8, 'l');
    // Wing detail
    g.ellipse(11.5, 22, 4.6, 3.6, 's');
    g.ellipse(11.5, 21.5, 3.6, 2.6, 'b');
    g.set(10, 21, 'm');
    g.set(12, 22, 'm');
    // Tucked head
    g.ellipse(18, 17, 5.2, 4.5, 'b');
    g.ellipse(18.5, 16.4, 4.4, 3.6, 'm');
    g.ellipse(18.5, 15.2, 3.2, 2.2, 'l');
    // Crest
    g.line(14, 13, 12, 10, 'b');
    g.line(15, 13, 14, 9, 'm');
    // Peaceful shut eye
    g.rect(19, 17, 3, 1, 'K');
    // Resting clog beak
    g.rect(22, 18, 9, 5, 'c');
    g.rect(22, 18, 8, 2, 'C');
    g.rect(23, 18, 5, 1, 'v');
    g.rect(22, 21, 8, 1, 'd');
    g.rect(22, 22, 7, 1, 't');
    g.rect(30, 19, 2, 5, 'c');
    g.rect(30, 23, 2, 1, 'd');

    g.outline('k', 'j');
    return g.toRows();
  }

  // Idle & Clatter standing poses
  drawLegs(13, 19, 26);

  // Upright slender torso + broad light chest
  g.ellipse(14, 21 + dy, 6.8, 7.6, 'S');
  g.ellipse(14.6, 20.5 + dy, 6.2, 7.0, 's');
  g.ellipse(15.5, 20 + dy, 5.2, 6.2, 'b');
  g.ellipse(17.5, 20.5 + dy, 3.6, 5.2, 'l');
  g.ellipse(18.4, 20.5 + dy, 2.2, 4.2, 'w');

  // Short tucked tail bottom-left
  g.line(8, 24 + dy, 5, 27 + dy, 'S', 2);
  g.line(9, 24 + dy, 7, 26 + dy, 's');

  // Layered folded wing with 16-bit feather scallops
  g.ellipse(11.5, 21 + dy, 4.4, 5.4, 'S');
  g.ellipse(11.8, 20.5 + dy, 3.8, 4.6, 's');
  g.ellipse(12.2, 19.6 + dy, 3.0, 3.6, 'b');
  for (let wy = 18; wy <= 24; wy += 2) {
    g.set(10, wy + dy, 'm');
    g.set(12, wy + 1 + dy, 'm');
    g.set(13, wy + dy, 'l');
  }

  // Head & neck
  g.ellipse(15.5, 11.2 + dy, 5.4, 5.2, 'b');
  g.ellipse(16, 10.6 + dy, 4.6, 4.4, 'm');
  g.ellipse(16.2, 9.4 + dy, 3.6, 2.8, 'l');
  g.set(15, 7 + dy, 'w');

  // Unruly teenage 3-feather crest!
  g.line(12, 7 + dy, 9, 3 + dy, 's');
  g.line(13, 6 + dy, 11, 2 + dy, 'b');
  g.line(14, 6 + dy, 13, 3 + dy, 'm');
  g.set(11, 2 + dy, 'l');

  // Piercing amber eye + stern brow
  g.rect(16, 9 + dy, 4, 1, 'S'); // brow
  g.rect(16, 10 + dy, 4, 3, 'y');
  g.set(16, 10 + dy, 'Y');
  g.set(19, 12 + dy, 'o');
  g.set(18, 11 + dy, 'K');
  g.set(17, 10 + dy, 'W');

  if (pose === 'clatter') {
    // Rosy cheek blush during excited clatter!
    g.rect(16, 13 + dy, 3, 2, 'i');
    g.set(17, 13 + dy, 'I');
    // Wide-open clattering clog-beak!
    // Upper mandible raised
    g.rect(20, 7 + dy, 11, 4, 'c');
    g.rect(20, 7 + dy, 10, 2, 'C');
    g.rect(22, 7 + dy, 6, 1, 'v');
    g.set(25, 9 + dy, 'V');
    g.rect(30, 8 + dy, 2, 4, 'c');
    g.rect(31, 10 + dy, 1, 2, 'd');
    // Warm pink open mouth interior
    g.rect(20, 11 + dy, 8, 3, 'r');
    g.rect(21, 12 + dy, 6, 2, 'i');
    // Lower mandible dropped open
    g.rect(20, 14 + dy, 10, 3, 't');
    g.rect(21, 14 + dy, 8, 1, 'd');
    g.rect(22, 16 + dy, 7, 1, 'c');
  } else {
    // Classic closed bulbous clog-beak with hooked nail
    g.rect(20, 10 + dy, 11, 6, 'c');
    g.rect(20, 10 + dy, 10, 2, 'C');
    g.rect(21, 10 + dy, 7, 1, 'v');
    g.set(23, 12 + dy, 'V');
    g.set(27, 12 + dy, 'V');
    g.rect(20, 14 + dy, 10, 1, 'd'); // tomium mouth line
    g.rect(20, 15 + dy, 9, 2, 't');
    g.rect(21, 16 + dy, 7, 1, 'd');
    // Sharp hooked nail tip!
    g.rect(30, 11 + dy, 2, 6, 'C');
    g.rect(31, 12 + dy, 1, 6, 'c');
    g.rect(31, 16 + dy, 1, 2, 'd');
    g.set(30, 17 + dy, 'd');
  }

  g.outline('k', 'j');
  return g.toRows();
}

// ---------------------------------------------------------------------------
// 16-BIT STAGE 3 MAJESTIC ADULT BALAENICEPS REX GENERATOR (42x42)
// ---------------------------------------------------------------------------
function makeAdult(pose) {
  const g = createPixelGrid(42, 42);
  const dy = pose === 'idle_2' ? 1 : pose === 'happy' ? -1 : 0;
  const dx = pose === 'clatter_2' ? 1 : 0;

  // Tall stately dark wading legs with knee highlights & splayed wading toes
  const drawLegs = (lx, rx, topY = 30) => {
    g.rect(lx, topY, 2, 38 - topY, 'p');
    g.rect(lx + 1, topY, 1, 38 - topY, 'P');
    g.set(lx + 1, topY + 3, 'T');
    g.rect(lx - 2, 38, 7, 2, 'p');
    g.rect(lx - 1, 38, 5, 1, 'P');

    g.rect(rx, topY, 2, 38 - topY, 'p');
    g.rect(rx + 1, topY, 1, 38 - topY, 'P');
    g.set(rx + 1, topY + 3, 'T');
    g.rect(rx - 2, 38, 7, 2, 'p');
    g.rect(rx - 1, 38, 5, 1, 'P');
  };

  if (pose === 'bow') {
    drawLegs(14, 21, 28);
    // Broad majestic hunched back & scalloped wing
    g.ellipse(15, 22, 9.2, 7.4, 'S');
    g.ellipse(15.6, 21.4, 8.2, 6.5, 's');
    g.ellipse(16.5, 20.6, 7.0, 5.6, 'b');
    g.ellipse(18.5, 21.2, 4.8, 4.4, 'l');
    // Layered slate wing feathers
    g.ellipse(12, 21.8, 5.4, 4.4, 'S');
    g.ellipse(12.2, 21.2, 4.5, 3.6, 's');
    g.ellipse(12.6, 20.4, 3.4, 2.6, 'b');
    for (let wy = 19; wy <= 24; wy += 2) {
      g.set(10, wy, 'm');
      g.set(12, wy + 1, 'l');
      g.set(14, wy, 'm');
    }
    // Graceful bowing head & swept crest
    g.ellipse(22, 19, 6.2, 5.4, 'b');
    g.ellipse(22.6, 18.2, 5.2, 4.5, 'm');
    g.ellipse(23, 17, 3.8, 3.0, 'l');
    g.line(18, 15, 15, 10, 's');
    g.line(19, 14, 17, 9, 'b');
    g.line(20, 14, 19, 10, 'l');
    // Warm happy squinting eye + rosy blush
    g.set(22, 18, 'K');
    g.set(23, 17, 'K');
    g.set(24, 17, 'K');
    g.set(25, 18, 'K');
    g.rect(22, 19, 4, 2, 'i');
    g.set(23, 19, 'I');
    // Massive bulbous clog-beak tilted respectfully downward-right!
    for (let i = 0; i < 12; i++) {
      const bx = 25 + i;
      const by = 18 + Math.floor(i * 0.76);
      g.rect(bx, by, 2, 6, 'c');
      g.rect(bx, by, 2, 2, 'C');
      if (i < 7) g.set(bx, by, 'v');
      if (i % 3 === 1) g.set(bx, by + 2, 'V');
      g.set(bx, by + 4, 'd');
      g.set(bx, by + 5, 't');
    }
    // Iconic hooked nail tip
    g.rect(36, 27, 2, 5, 't');
    g.rect(36, 30, 2, 2, 'd');

    g.outline('k', 'j');
    return g.toRows();
  }

  if (pose === 'sleep') {
    drawLegs(14, 21, 30);
    // Cozy resting plumage
    g.ellipse(15, 25, 9.2, 7.2, 'S');
    g.ellipse(15.6, 24.4, 8.2, 6.4, 's');
    g.ellipse(16.6, 23.8, 6.8, 5.4, 'b');
    g.ellipse(18.5, 24.5, 4.8, 4.4, 'l');
    g.ellipse(19.5, 24.8, 3.0, 3.4, 'w');
    // Folded wing scallops
    g.ellipse(12, 25, 5.4, 4.4, 'S');
    g.ellipse(12.2, 24.4, 4.4, 3.6, 's');
    g.ellipse(12.6, 23.6, 3.4, 2.6, 'b');
    g.set(10, 24, 'm');
    g.set(12, 25, 'l');
    g.set(14, 24, 'm');
    // Tucked stately head
    g.ellipse(20, 19, 6.2, 5.2, 'b');
    g.ellipse(20.6, 18.2, 5.2, 4.2, 'm');
    g.ellipse(20.8, 17, 3.8, 2.8, 'l');
    // Crest
    g.line(16, 15, 13, 11, 's');
    g.line(17, 15, 15, 10, 'b');
    g.line(18, 15, 17, 11, 'm');
    // Shut eye
    g.rect(21, 19, 4, 1, 'K');
    // Heavy clog beak resting softly on chest
    g.rect(25, 20, 12, 6, 'c');
    g.rect(25, 20, 11, 2, 'C');
    g.rect(26, 20, 7, 1, 'v');
    g.set(29, 22, 'V');
    g.set(33, 22, 'V');
    g.rect(25, 24, 11, 1, 'd');
    g.rect(25, 25, 10, 2, 't');
    g.rect(36, 21, 2, 6, 'c');
    g.rect(36, 26, 2, 2, 'd');

    g.outline('k', 'j');
    return g.toRows();
  }

  // Standing Adult poses: idle_1, idle_2, happy, clatter_1, clatter_2
  drawLegs(14 + dx, 21 + dx, 30);

  // Tucked tail feathers bottom-left
  g.line(8 + dx, 27 + dy, 4 + dx, 31 + dy, 'S', 2);
  g.line(9 + dx, 27 + dy, 6 + dx, 30 + dy, 's');

  // Proud upright torso with lush layered shading
  g.ellipse(15 + dx, 23 + dy, 8.2, 9.0, 'S');
  g.ellipse(15.8 + dx, 22.5 + dy, 7.5, 8.4, 's');
  g.ellipse(16.8 + dx, 22 + dy, 6.4, 7.6, 'b');
  g.ellipse(19.2 + dx, 22.5 + dy, 4.4, 6.4, 'l');
  g.ellipse(20.4 + dx, 22.5 + dy, 2.8, 5.2, 'w');
  g.ellipse(21 + dx, 21.5 + dy, 1.4, 3.2, 'W');

  // Wing (proudly lifted on happy, sculpted layered coverts on idle/clatter)
  if (pose === 'happy') {
    g.ellipse(7.5, 20.5 + dy, 5.0, 3.6, 'S');
    g.ellipse(8.2, 19.8 + dy, 4.2, 2.9, 'b');
    g.ellipse(9.2, 19 + dy, 3.2, 2.0, 'm');
    g.set(7, 19 + dy, 'l');
    g.set(9, 18 + dy, 'l');
    g.set(11, 20 + dy, 'm');
  } else {
    g.ellipse(12 + dx, 23.5 + dy, 5.2, 6.4, 'S');
    g.ellipse(12.4 + dx, 22.8 + dy, 4.5, 5.6, 's');
    g.ellipse(12.8 + dx, 22 + dy, 3.6, 4.6, 'b');
    // Crisp 16-bit feather scallops!
    for (let row = 0; row < 4; row++) {
      const fy = 19 + row * 2 + dy;
      g.set(10 + dx, fy, 'm');
      g.set(12 + dx, fy + 1, 'l');
      g.set(14 + dx, fy, 'm');
      g.set(11 + dx, fy + 1, 'S');
    }
  }

  // Broad neck & stately square-ish prehistoric head
  g.ellipse(16.5 + dx, 12.2 + dy, 6.4, 6.0, 'b');
  g.ellipse(17 + dx, 11.5 + dy, 5.6, 5.2, 'm');
  g.ellipse(17.2 + dx, 10 + dy, 4.4, 3.4, 'l');
  g.ellipse(16.8 + dx, 8.4 + dy, 2.8, 1.6, 'w');

  // Iconic sweeping 3-plume messy head crest!
  g.line(12 + dx, 8 + dy, 8 + dx, 3 + dy, 'S');
  g.line(13 + dx, 7 + dy, 10 + dx, 2 + dy, 'b');
  g.line(14 + dx, 7 + dy, 12 + dx, 1 + dy, 'm');
  g.line(15 + dx, 7 + dy, 14 + dx, 3 + dy, 'l');
  g.set(12 + dx, 1 + dy, 'w');

  // Eye & expression
  if (pose === 'happy') {
    g.set(17, 11 + dy, 'K');
    g.set(18, 10 + dy, 'K');
    g.set(19, 10 + dy, 'K');
    g.set(20, 10 + dy, 'K');
    g.set(21, 11 + dy, 'K');
    // Adorable rosy blush
    g.rect(17, 12 + dy, 4, 2, 'i');
    g.set(18, 12 + dy, 'I');
  } else {
    // Stern brow ridge + gleaming 4x3 piercing amber eye!
    g.rect(17 + dx, 9 + dy, 5, 1, 'S');
    g.rect(17 + dx, 10 + dy, 4, 3, 'y');
    g.set(17 + dx, 10 + dy, 'Y');
    g.set(18 + dx, 10 + dy, 'W'); // specular eye catchlight
    g.set(20 + dx, 12 + dy, 'o');
    g.set(19 + dx, 11 + dy, 'K'); // piercing pupil
    g.set(19 + dx, 12 + dy, 'K');
    if (pose === 'clatter_1' || pose === 'clatter_2') {
      // Rosy animated blush during clatter
      g.rect(17 + dx, 13 + dy, 4, 2, 'i');
      g.set(18 + dx, 13 + dy, 'I');
    }
  }

  // MASSIVE iconic shoe-shaped hooked clog beak!
  if (pose === 'clatter_1') {
    // Wide-open upper & lower mandibles snapping!
    g.rect(22, 6 + dy, 15, 5, 'c');
    g.rect(22, 6 + dy, 14, 2, 'C');
    g.rect(24, 6 + dy, 9, 1, 'v');
    g.set(26, 8 + dy, 'V');
    g.set(31, 8 + dy, 'V');
    g.rect(22, 10 + dy, 14, 1, 'd');
    // Hooked upper tip
    g.rect(36, 7 + dy, 2, 5, 'C');
    g.rect(37, 9 + dy, 1, 4, 'd');
    // Open warm pink interior
    g.rect(22, 11 + dy, 11, 4, 'r');
    g.rect(23, 12 + dy, 9, 2, 'R');
    g.rect(24, 13 + dy, 6, 1, 'i');
    // Lower jaw dropped open
    g.rect(22, 15 + dy, 13, 3, 't');
    g.rect(22, 15 + dy, 12, 1, 'd');
    g.rect(24, 17 + dy, 10, 1, 'c');
  } else {
    const bx = 22 + dx;
    // Bulbous clog-beak upper arch
    g.rect(bx, 10 + dy, 15, 6, 'c');
    g.rect(bx, 9 + dy, 13, 2, 'C');
    g.rect(bx + 2, 9 + dy, 9, 1, 'v');
    g.rect(bx, 11 + dy, 14, 2, 'C');
    // Subtle mottled tan beak spots
    g.set(bx + 3, 12 + dy, 'V');
    g.set(bx + 7, 13 + dy, 'V');
    g.set(bx + 11, 12 + dy, 'V');
    g.set(bx + 5, 13 + dy, 't');
    // Crisp dark tomium mouth seam
    g.rect(bx, 15 + dy, 14, 1, 'd');
    // Thick rounded lower jaw
    g.rect(bx, 16 + dy, 13, 3, 't');
    g.rect(bx + 1, 16 + dy, 11, 1, 'c');
    g.rect(bx + 2, 18 + dy, 9, 1, 'd');
    // Iconic sharp downward hooked nail!
    g.rect(bx + 14, 11 + dy, 2, 7, 'C');
    g.rect(bx + 15, 12 + dy, 2, 7, 'c');
    g.rect(bx + 15, 17 + dy, 2, 3, 'd');
    g.set(bx + 14, 18 + dy, 't');
    // Crisp white snap-impact glint on clatter_2!
    if (pose === 'clatter_2') {
      g.set(bx + 17, 14 + dy, 'W');
      g.set(bx + 17, 15 + dy, 'Y');
      g.set(bx + 16, 15 + dy, 'W');
    }
  }

  g.outline('k', 'j');
  return g.toRows();
}

// ---------------------------------------------------------------------------
// 16-BIT HATS (16x12 — fits cleanly on 44x36 hat previews at scale 2 AND on heads!)
// ---------------------------------------------------------------------------
const HATS_16 = {
  hat_lily: [
    '.....kk..kk.....',
    '....kIIkkIIk....',
    '...kRIiYYiIRk...',
    '...krRRIIRrrk...',
    '..kkrrRRRRrrkk..',
    '.kQQqqZqqZqqQQk.',
    'kQqqZZqqqqZZqqQk',
    'kZqqZZZZZZZZqqZk',
    'kzzZZZzzzzZZZzzk',
    '.kzzzzzzzzzzzzk.',
    '..kkkkkkkkkkkk..',
    '................',
  ],

  hat_explorer: [
    '....kkkkkkkk....',
    '...kCCvvvCCCk...',
    '..kCCCvvvCCCCk..',
    '..kccCCCCCCcck..',
    '.kcccCCCCCCccck.',
    '.kZZZqZYYZqZZZk.',
    '.kzzzqZyyZqzzzk.',
    'kkttttttttttttkk',
    'kCCccccccccccCCk',
    'kVddddddddddddVk',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],

  hat_crown: [
    '................',
    '.kk....kk....kk.',
    '.kYk..kYYk..kYk.',
    '.kYyk.kWWk.kYyk.',
    '.kYyYkYYYYkYyYk.',
    '.koyyYYYYYYyyok.',
    '.koyRYyqqyYRyok.',
    '.koyyYYYYYYyyok.',
    '.kooyyyyyyyyook.',
    '.kOOooooooooOOk.',
    '..kkkkkkkkkkkk..',
    '................',
  ],
};

// ---------------------------------------------------------------------------
// 16-BIT PROPS & ENVIRONMENT
// ---------------------------------------------------------------------------
function makeLungfish(golden) {
  const g = createPixelGrid(22, 13);
  const dark = golden ? 'O' : 'z';
  const base = golden ? 'o' : 'Z';
  const mid = golden ? 'y' : 'U';
  const hi = golden ? 'Y' : 'q';
  const glint = golden ? 'W' : 'x';

  // Sleek forked tail fin on left
  g.line(2, 3, 5, 6, base, 2);
  g.line(2, 9, 5, 6, dark, 2);
  g.set(2, 4, hi);
  g.set(3, 6, mid);

  // Elongated lungfish body
  g.ellipse(12, 6.2, 7.6, 3.8, dark);
  g.ellipse(12.2, 5.8, 7.0, 3.2, base);
  g.ellipse(12.5, 5.2, 6.0, 2.3, mid);
  g.ellipse(12.5, 4.4, 4.5, 1.3, hi);
  // Specular scale glints & dappling
  g.set(10, 4, glint);
  g.set(13, 4, glint);
  g.set(9, 6, hi);
  g.set(12, 7, dark);
  g.set(15, 6, hi);
  // Subtle gill arc
  g.set(15, 5, dark);
  g.set(15, 6, dark);
  g.set(15, 7, dark);
  // Cute bright eye
  g.rect(17, 5, 2, 2, 'W');
  g.set(18, 6, 'K');
  // Small pectoral/pelvic fins
  g.rect(10, 9, 3, 2, base);
  g.rect(15, 9, 2, 2, dark);

  g.outline('k');
  return g.toRows();
}

function makeTwig() {
  const g = createPixelGrid(22, 10);
  // Main gnarled branch
  g.line(2, 6, 19, 5, 'n', 2);
  g.line(3, 6, 18, 5, 'N', 1);
  g.line(5, 5, 16, 4, 'a', 1);
  // Forked upper twig with two fresh leaves
  g.line(11, 5, 15, 2, 'N');
  g.set(14, 2, 'Z');
  g.set(15, 1, 'q');
  g.set(16, 2, 'Q');
  g.set(17, 2, 'Z');
  g.set(9, 3, 'q');
  g.set(10, 3, 'Q');
  g.set(10, 4, 'Z');
  g.outline('k');
  return g.toRows();
}

function makeAlgae() {
  const g = createPixelGrid(22, 13);
  g.ellipse(8, 7.5, 6.2, 3.2, 'D');
  g.ellipse(14.5, 7.8, 5.5, 2.8, 'D');
  g.ellipse(8.5, 6.8, 5.0, 2.4, 'M');
  g.ellipse(14.5, 7.0, 4.2, 2.1, 'M');
  g.ellipse(7.5, 5.8, 2.6, 1.2, 'Q');
  g.ellipse(14.5, 6.0, 2.0, 1.0, 'Q');
  g.set(10, 8, 'z');
  g.set(12, 6, 'D');
  g.set(6, 6, 'W');
  g.set(15, 6, 'W');
  g.outline('k');
  return g.toRows();
}

function makeLilypad() {
  const g = createPixelGrid(24, 14);
  // Rich veined lily pad base
  g.ellipse(12, 8.8, 9.8, 3.8, 'z');
  g.ellipse(12, 8.3, 9.0, 3.2, 'Z');
  g.ellipse(11.5, 7.8, 7.4, 2.3, 'q');
  g.set(6, 7, 'Q');
  g.set(8, 8, 'Q');
  g.set(16, 8, 'Q');
  // Classic notch on right side
  g.rect(19, 8, 4, 2, '.');
  g.set(18, 8, 'z');
  // Multi-petal pink & cream blooming lotus on top!
  g.ellipse(11, 5.2, 4.4, 2.1, 'r');
  g.ellipse(11, 4.6, 3.8, 1.8, 'R');
  g.ellipse(11, 3.8, 2.8, 1.6, 'i');
  g.rect(9, 2, 2, 2, 'I');
  g.rect(12, 2, 2, 2, 'I');
  g.set(11, 2, 'W');
  g.set(11, 4, 'Y'); // golden lotus center
  g.set(10, 4, 'y');

  g.outline('k');
  return g.toRows();
}

function makeLantern() {
  const g = createPixelGrid(16, 24);
  // Sturdy wooden post on left + curved hanging arm
  g.rect(4, 3, 2, 19, 'n');
  g.rect(5, 3, 1, 18, 'N');
  g.rect(2, 21, 6, 2, 'n');
  g.rect(3, 21, 4, 1, 'a');
  // Curved top arm & hook
  g.rect(5, 2, 6, 2, 'n');
  g.rect(6, 2, 5, 1, 'N');
  g.rect(10, 3, 2, 2, 'a');
  // Brass cap
  g.rect(8, 5, 6, 2, 'n');
  g.rect(9, 5, 4, 1, 'A');
  // Warm glowing glass panes (cream-gold-amber core!)
  g.rect(8, 7, 6, 6, 'o');
  g.rect(9, 7, 4, 6, 'y');
  g.rect(9, 8, 4, 4, 'Y');
  g.rect(10, 9, 2, 2, 'W');
  // Lantern dark frame bars
  g.set(8, 7, 'n');
  g.set(13, 7, 'n');
  g.set(8, 12, 'n');
  g.set(13, 12, 'n');
  // Brass lantern base
  g.rect(8, 13, 6, 2, 'n');
  g.rect(9, 13, 4, 1, 'a');
  g.rect(10, 15, 2, 1, 'n');

  g.outline('k');
  return g.toRows();
}

function makeReed(side) {
  const g = createPixelGrid(16, 38);
  const flip = side === 'right';
  const fx = (x) => (flip ? 15 - x : x);

  // Two lush swaying papyrus/cattail stalks
  for (let y = 8; y < 37; y++) {
    const sway1 = Math.round(Math.sin(y * 0.14) * 1.4);
    const sway2 = Math.round(Math.cos(y * 0.12) * 1.3);
    g.rect(fx(5 + sway1), y, 2, 1, y > 28 ? 'z' : 'Z');
    g.set(fx(5 + sway1), y, y > 30 ? 'Z' : 'q');
    if (y > 12) {
      g.rect(fx(10 + sway2), y, 2, 1, 'z');
      g.set(fx(10 + sway2), y, 'Z');
    }
  }

  // Rich brown cattail head on main stalk
  g.rect(fx(4), 2, 3, 7, 'n');
  g.rect(fx(4), 3, 2, 5, 'N');
  g.rect(fx(4), 3, 1, 3, 'a');
  g.set(fx(5), 1, 'A');

  // Feathery papyrus umbel on secondary stalk
  g.line(fx(10), 13, fx(7), 9, 'q');
  g.line(fx(10), 13, fx(10), 8, 'Q');
  g.line(fx(10), 13, fx(13), 10, 'q');
  g.set(fx(7), 9, 'Q');
  g.set(fx(13), 10, 'Q');

  // Graceful curving leaf blades
  g.line(fx(6), 24, fx(2), 18, 'q');
  g.line(fx(6), 25, fx(3), 20, 'Z');
  g.line(fx(10), 28, fx(14), 22, 'q');

  g.outline('k');
  return g.toRows();
}

const SMALL_PROPS = {
  dragonfly_1: [
    '..kk...kk..',
    '.kxxk.kxxk.',
    'kxWWxkxxWWk',
    '.kkxUkxkkk.',
    'kUUUUUWWUkk',
    '..kkkkkkk..',
    '...........',
    '...........',
  ],

  dragonfly_2: [
    '...........',
    '...kk.kk...',
    '..kxxkxxk..',
    'kUUUUUWWUkk',
    '..kxxkxxk..',
    '...kk.kk...',
    '...........',
    '...........',
  ],

  butterfly_1: [
    '.kkk...kkk.',
    'kYYYk.kYYYk',
    'kYIWYkYWIYk',
    '.kIIkokIIk.',
    '..kRokRok..',
    '...kkokk...',
    '....kok....',
    '...........',
  ],

  butterfly_2: [
    '...........',
    '...kk.kk...',
    '..kYYkYYk..',
    '.kYIWkWIYk.',
    '..kIIokIk..',
    '...kkokk...',
    '....kok....',
    '...........',
  ],

  heart: [
    '.kkk...kkk.',
    'kRRRk.kRRRk',
    'kRIIRkRRRRk',
    'kRIRRRRRRrk',
    'kRRRRRRRRrk',
    '.kRRRRRRrk.',
    '..kRRRRrk..',
    '...kRRrk...',
    '....krk....',
    '.....k.....',
  ],

  sparkle: [
    '.....k.....',
    '....kYk....',
    '....kWk....',
    '...kYWYk...',
    '.kkYWWWYkk.',
    'kYWWWWWWWYY',
    '.kkYWWWYkk.',
    '...kYWYk...',
    '....kWk....',
    '....kYk....',
    '.....k.....',
  ],

  note: [
    '.....kkkkkk',
    '....kYYYYYk',
    '....kYkkkYk',
    '....kYkkkYk',
    '....kYkkkYk',
    '....kYkkkYk',
    '.kkkkY..kYk',
    'kYYWWYk.kkk',
    'kYYYYyk....',
    'kOyyyOk....',
    '.kkkkk.....',
    '...........',
  ],

  zzz: [
    '.....kkkkkkkk',
    '.....kxxxxxxk',
    '.....kxxkkxxk',
    '........kxxk.',
    '.......kxxk..',
    '.....kxxxxxxk',
    'kkkkkk.kkkkkk',
    'kxxxxk.......',
    '...kxk.......',
    '..kxk........',
    'kxxxxk.......',
    'kkkkkk.......',
    '.............',
  ],

  firefly: [
    '...kYk...',
    '..kYWYk..',
    '.kYWWWYk.',
    'kYWWWWWYk',
    '.kYWWWYk.',
    '..kYWYk..',
    '...kYk...',
    '....k....',
    '.........',
  ],
};

// ---------------------------------------------------------------------------
// 16x16 FIELD JOURNAL & HUD PIXEL ICONS (kept strictly 16x16 for main.js scaling,
// enriched with 16-bit hue-shifted highlights!)
// ---------------------------------------------------------------------------
const ICONS_16 = {
  icon_egg: [
    '.....kkkkkk.....',
    '....kffffffk....',
    '...kfWWffEEEk...',
    '..kfWWffEEtEEk..',
    '..kffffEEEEEEEk.',
    '..kffEEeEEEEEEk.',
    '..kffEEEEEEeEEk.',
    '..kEEEEEEEEEEEk.',
    '.kNNaEEEEEEEEaNk',
    'kNaNnnEEEEEEEnNk',
    'kANaNnnEEEEEnaNk',
    '.kNnNaNnnnnNaNk.',
    '..knNNNaAaNNnk..',
    '...knnnnnnnnk...',
    '....kkkkkkkk....',
    '................',
  ],

  icon_chick: [
    '.....kk.........',
    '....kGgk........',
    '...kGGhkkk......',
    '..kGGhFHhhkk....',
    '.kGhFHhhHhhhk...',
    '.kGhHhyyKhkkkk..',
    '.kGhHhyWKhCCvCk.',
    '.kGhHhyoKhcCCcCk',
    '..kghHHhHhcVtcck',
    '..kGhhHHHhkddkdk',
    '..kGghHHHhhkkkk.',
    '...kgGHHHhhGk...',
    '...kggGGGGggk...',
    '....kkggggkk....',
    '.....kp..pk.....',
    '....kkkkkkk.....',
  ],

  icon_beak: [
    '................',
    '.....kkkkkkk....',
    '...kkCCCCCCvkk..',
    '..kCCCCCCCvvvCk.',
    '.kCCcCCCCCCcCCCk',
    '.kcVtCCCCCCcCCCk',
    'kcccccVtCCVtccCk',
    'kccccccccccccCCk',
    'kkkkkkkkkkkkkdCk',
    '.kdddttttttddkCk',
    '..kddddddddddkCk',
    '...kkkkkkkkkk.kk',
    '..............k.',
    '................',
    '................',
    '................',
  ],

  icon_bow: [
    '..........kk.kk.',
    '.........kRRkRRk',
    '....kk....kRIRk.',
    '...kbmkk...krk..',
    '..kbmllmk...k...',
    '.kbsmllmlk......',
    '.kSsbmkKklk.....',
    '..ksbmliimCk....',
    '..kSsblllcCCk...',
    '...kSsblkcVtCk..',
    '....kSsbk.kddk..',
    '.....kkkk..kk...',
    '......kpPk......',
    '......kppk......',
    '.....kpPPpk.....',
    '.....kkkkkk.....',
  ],

  icon_clatter: [
    '..........k.....',
    '.....kkkk..kY...',
    '...kkCCvCk..k...',
    '..kCCcCCCck.kY..',
    '.kcVtccCCck..k..',
    '.kddddkkkk......',
    '.krrrrk....kY...',
    '.kriiik.....k...',
    '.kddddkkkk..kY..',
    '..kttttCCk.k....',
    '...kkkkkk.k.....',
    '................',
    '....kY..kY......',
    '...kY....kY.....',
    '................',
    '................',
  ],

  icon_fish: [
    '................',
    '................',
    '.......kkkkkk...',
    '.kk..kkZqqqZZkk.',
    'kZqk.kZqUqqUqZZk',
    'kZqZkZqqUqUqqWZk',
    '.kZZZqUUqUqqWKZk',
    '.kZZZuUuUUuuUUZk',
    'kZuZkzzuuuuuuZk.',
    'kZuk..kkzzzk.kk.',
    '.kk.....kkk.....',
    '................',
    '..UU..UUU..UU...',
    '................',
    '................',
    '................',
  ],

  icon_swamp: [
    '..........kk....',
    '.........kYYk...',
    '..kk.....kWYk...',
    '..kNk.....kk....',
    '..kNk......kk...',
    '...kZk....kQqk..',
    '..kZqk...kZqk...',
    '...kZk..kZqk....',
    '...kZk..kZk.....',
    'kUUkZkkkZkkUUUkk',
    'kuxUUUUxUUUUxUUk',
    'kuUUUUUUUUUUUuxk',
    'kUuxUUqQQqUUxuUk',
    'kuUUUUZqqZUUUUuk',
    '.kuuuuuuuuuuuuk.',
    '..kkkkkkkkkkkk..',
  ],

  icon_crown: [
    '................',
    '................',
    '..k....kk....k..',
    '.kYk..kYYk..kYk.',
    '.kYyk.kWWk.kYyk.',
    '.kYyYkYYYYkYyYk.',
    '.koyyYYYYYYyyok.',
    '.koyRYyqqyYRyok.',
    '.koyyYYYYYYyyok.',
    '.kooyyyyyyyyook.',
    '.kOOooooooooOOk.',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
    '................',
  ],

  icon_food: [
    '................',
    '.......kkkkkk...',
    '.kk..kkZqqqZZkk.',
    'kZqk.kZqUqqUqZZk',
    '.kZZZqUUqUqqWKZk',
    '.kZZZuUuUUuuUUZk',
    'kZuk..kzzuuuuZk.',
    '.kk....kkkkkkk..',
    '................',
    '.kkkkkkkkkkkkkk.',
    'kffWWWWWWWWWWffk',
    '.kEEEEEEEEEEEEk.',
    '..keeeeeeeeeek..',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],

  icon_clean: [
    '.......kk.......',
    '......kxxk...k..',
    '.....kxWWxk.kYk.',
    '....kxWWxxxk.k..',
    '...kxWxxxxUk....',
    '...kxxxxxUUk....',
    '..kxxxxUUUUUk...',
    '..kxxxUUUUUUk...',
    '..kxxUUUUUUuk...',
    '..kxUUUUUUuuk...',
    '...kUUUUuuuk....',
    '....kUuuuuk.....',
    '.....kkkkk..k...',
    '..k........kYk..',
    '.kYk........k...',
    '..k.............',
  ],

  icon_sleep: [
    '......kkkk......',
    '....kkYYYYk.....',
    '...kYYYWWk......',
    '..kYYYYYk..kkkk.',
    '..kYYYYk...kxxk.',
    '..kYYYYk....kk..',
    '..kYYYYk...kxxk.',
    '..kYYYYYk..kkkk.',
    '...kYYYYYk......',
    '....kYYYYYYk....',
    '.....kkYYYYYk...',
    '.......kkkkk....',
    '................',
    '................',
    '................',
    '................',
  ],

  icon_game: [
    '................',
    '................',
    '...kkkkkkkkkk...',
    '..kSsbbbbbbSsk..',
    '.ksbbmmmmmmbbsk.',
    '.ksbmkkmmkRmbsk.',
    '.ksbkkkkmmRmbsk.',
    '.ksbmkkmmkmmbsk.',
    '.ksbbmmmmmYbbsk.',
    '.kSsbbbbbbbbSsk.',
    '.kSsbbk..kbbSsk.',
    '..kSsk....kSsk..',
    '...kk......kk...',
    '................',
    '................',
    '................',
  ],

  icon_book: [
    '..kkkkkkkkkkkk..',
    '.kNNNnnnnnnNNNk.',
    '.kNAaffffkffNNk.',
    '.kNafEEEEkfENnk.',
    '.kNafEkkEkfENnk.',
    '.kNafEEEEkfENnk.',
    '.kNafEkkEkfENnk.',
    '.kNafEEEEkfENnk.',
    '.kNafEEEEkfENnk.',
    '.kNAaffffkffNNk.',
    '.kNNNnnRnnnNNNk.',
    '..kkkkkRkkkkkk..',
    '......kRk.......',
    '......krk.......',
    '.......k........',
    '................',
  ],

  icon_sound_on: [
    '................',
    '.......kk.......',
    '......kllk..x...',
    '.....klllk...x..',
    '..kkkllllk.x..x.',
    '.kbbkllllk..x..x',
    '.kbbkllllk..x..x',
    '.kbbkllllk..x..x',
    '.kbbkllllk..x..x',
    '.kbbkllllk.x..x.',
    '..kkkllllk...x..',
    '.....klllk..x...',
    '......kllk......',
    '.......kk.......',
    '................',
    '................',
  ],

  icon_sound_off: [
    '................',
    '.......kk.......',
    '......kllk......',
    '.....klllk......',
    '..kkkllllk.k..k.',
    '.kbbkllllkkRkRk.',
    '.kbbkllllk.kRk..',
    '.kbbkllllkkRkRk.',
    '.kbbkllllk.k..k.',
    '.kbbkllllk......',
    '..kkkllllk......',
    '.....klllk......',
    '......kllk......',
    '.......kk.......',
    '................',
    '................',
  ],
};

const SPRITES = {
  // Stage 0 (24x26 egg + 40x17 woven nest)
  egg_idle_1: makeEgg('idle_1'),
  egg_idle_2: makeEgg('idle_2'),
  egg_crack_1: makeEgg('crack_1'),
  egg_crack_2: makeEgg('crack_2'),
  nest: makeNest(),

  // Stage 1 (32x32 fluffy chick)
  chick_idle_1: makeChick('idle_1'),
  chick_idle_2: makeChick('idle_2'),
  chick_happy: makeChick('happy'),
  chick_sleep: makeChick('sleep'),

  // Stage 2 (36x38 lanky juvenile shoebill)
  juvenile_idle_1: makeJuvenile('idle_1'),
  juvenile_idle_2: makeJuvenile('idle_2'),
  juvenile_bow: makeJuvenile('bow'),
  juvenile_clatter: makeJuvenile('clatter'),
  juvenile_sleep: makeJuvenile('sleep'),

  // Stage 3 (42x42 majestic adult Balaeniceps rex)
  adult_idle_1: makeAdult('idle_1'),
  adult_idle_2: makeAdult('idle_2'),
  adult_bow: makeAdult('bow'),
  adult_clatter_1: makeAdult('clatter_1'),
  adult_clatter_2: makeAdult('clatter_2'),
  adult_happy: makeAdult('happy'),
  adult_sleep: makeAdult('sleep'),

  // Hats (16x12)
  ...HATS_16,

  // Props & Environment
  fish_lung: makeLungfish(false),
  fish_golden: makeLungfish(true),
  twig: makeTwig(),
  algae: makeAlgae(),
  lilypad: makeLilypad(),
  lantern: makeLantern(),
  reed_left: makeReed('left'),
  reed_right: makeReed('right'),
  ...SMALL_PROPS,

  // 15 HUD & Field Journal Icons (16x16)
  ...ICONS_16,
};

const spriteCache = new Map();

function buildSpriteCanvas(grid) {
  if (typeof document === 'undefined') return null;
  const height = grid.length;
  let width = 0;
  for (let i = 0; i < height; i++) {
    if (grid[i].length > width) width = grid[i].length;
  }

  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  octx.imageSmoothingEnabled = false;

  for (let y = 0; y < height; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = CHAR_COLOR[ch];
      if (!color) continue;
      octx.fillStyle = color;
      octx.fillRect(x, y, 1, 1);
    }
  }
  return off;
}

/**
 * Returns an offscreen-cached HTMLCanvasElement for the given spriteKey.
 */
export function getSpriteCanvas(spriteKey) {
  if (spriteCache.has(spriteKey)) {
    return spriteCache.get(spriteKey);
  }
  const grid = SPRITES[spriteKey];
  if (!grid) return null;
  const canvas = buildSpriteCanvas(grid);
  if (canvas) {
    spriteCache.set(spriteKey, canvas);
  }
  return canvas;
}

/**
 * Draws a crisp offscreen-cached pixel sprite onto ctx at (x, y) scaled by `scale`.
 * When `flipX` is true, flips horizontally in-place within the [x, x + w * scale] box.
 */
export function drawSprite(ctx, spriteKey, x, y, scale = 1, flipX = false) {
  if (!ctx) return false;
  const sprite = getSpriteCanvas(spriteKey);
  if (!sprite) return false;

  const w = Math.round(sprite.width * scale);
  const h = Math.round(sprite.height * scale);
  const dx = Math.round(x);
  const dy = Math.round(y);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.translate(dx + w, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, 0, 0, w, h);
  } else {
    ctx.drawImage(sprite, dx, dy, w, h);
  }
  ctx.restore();
  return true;
}

/**
 * Draws a 16x16 Book/HUD pixel icon by iconId.
 */
export function drawPixelIcon(ctx, iconId, x, y, scale = 1) {
  const key = iconId && iconId.startsWith('icon_') ? iconId : `icon_${iconId}`;
  return drawSprite(ctx, key, x, y, scale, false);
}

export const SPRITE_KEYS = Object.keys(SPRITES);
