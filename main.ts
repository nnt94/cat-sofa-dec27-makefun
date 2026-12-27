// One Image: The Cat Who Definitely Didn't Touch the Sofa
// Programmatic raster scene -> /output/entry.png (1024x1024 PNG, Node built-ins only).
// Joke staging, readable at thumbnail size:
//   LEFT  - a big orange cat sitting bolt upright beside the sofa, paws neatly
//           together, huge wide eyes staring innocently up and away, a little
//           halo floating over its head. Butter would not melt.
//   RIGHT - the sofa it "never touched": shredded cushion with stuffing
//           bursting out, long white claw slashes, a dark cat-shaped dent
//           pressed into the seat, orange fur tufts everywhere, and one
//           cushion toppled onto the floor.
// No text, no panels, one frame. The face says one story, the cushion another.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { dirname } from "node:path";

const W = 1024, H = 1024;
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 3);

function set(x: number, y: number, c: RGB) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function blend(x: number, y: number, c: RGB, a: number) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = px[i] * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB) {
  for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, x0 | 0); x < Math.min(W, x1); x++) set(x, y, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
}
function ellipseBlend(cx: number, cy: number, rx: number, ry: number, c: RGB, a: number) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, c, a);
    }
}
function ring(cx: number, cy: number, rx: number, ry: number, thick: number, c: RGB) {
  for (let y = Math.floor(cy - ry - thick); y <= cy + ry + thick; y++)
    for (let x = Math.floor(cx - rx - thick); x <= cx + rx + thick; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= thick / 2) set(x, y, c);
    }
}
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB) {
  rect(x0 + r, y0, x1 - r, y1, c);
  rect(x0, y0 + r, x1, y1 - r, c);
  ellipse(x0 + r, y0 + r, r, r, c); ellipse(x1 - r, y0 + r, r, r, c);
  ellipse(x0 + r, y1 - r, r, r, c); ellipse(x1 - r, y1 - r, r, r, c);
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB) {
  const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
  const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (area === 0) return;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const w0 = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
      const w1 = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) set(x, y, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick / 2, thick / 2, c);
  }
}
function curve(pts: [number, number][], thick: number, c: RGB) {
  // Catmull-Rom through the points, stamped with round brush.
  const p = [pts[0], ...pts, pts[pts.length - 1]];
  for (let s = 0; s < p.length - 3; s++) {
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p[s + 1][0]) + (-p[s][0] + p[s + 2][0]) * t +
        (2 * p[s][0] - 5 * p[s + 1][0] + 4 * p[s + 2][0] - p[s + 3][0]) * t2 +
        (-p[s][0] + 3 * p[s + 1][0] - 3 * p[s + 2][0] + p[s + 3][0]) * t3);
      const y = 0.5 * ((2 * p[s + 1][1]) + (-p[s][1] + p[s + 2][1]) * t +
        (2 * p[s][1] - 5 * p[s + 1][1] + 4 * p[s + 2][1] - p[s + 3][1]) * t2 +
        (-p[s][1] + 3 * p[s + 1][1] - 3 * p[s + 2][1] + p[s + 3][1]) * t3);
      ellipse(x, y, thick / 2, thick / 2, c);
    }
  }
}

// Deterministic pseudo-random for fur tufts / stuffing scatter.
let seed = 20261227;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

// ---- palette ----
const WALL: RGB = [243, 231, 205], WALL_D: RGB = [232, 214, 180];
const FLOOR: RGB = [176, 124, 78], FLOOR_D: RGB = [150, 102, 60];
const RUG: RGB = [196, 84, 70], RUG_D: RGB = [168, 64, 54];
const SOFA: RGB = [38, 122, 128], SOFA_D: RGB = [26, 92, 99], SOFA_L: RGB = [56, 148, 152];
const CUSH: RGB = [48, 138, 142], CUSH_D: RGB = [30, 102, 108];
const CAT: RGB = [240, 140, 44], CAT_D: RGB = [206, 106, 28], CAT_L: RGB = [252, 176, 92];
const CREAM: RGB = [255, 240, 214], WHITE: RGB = [255, 252, 244];
const INK: RGB = [38, 30, 26], PINK: RGB = [240, 128, 140];
const GOLD: RGB = [250, 198, 60], STUFF: RGB = [250, 246, 232];

// ---- room ----
rect(0, 0, W, 760, WALL);
rect(0, 730, W, 762, WALL_D);                 // skirting shadow line
rect(0, 762, W, H, FLOOR);
for (let i = 0; i < 6; i++) rect(0, 790 + i * 42, W, 794 + i * 42, FLOOR_D); // floorboards
ellipse(560, 940, 500, 92, RUG);              // rug
ellipse(560, 940, 430, 72, RUG_D);
ellipse(560, 940, 360, 54, RUG);
// picture frame on wall, crooked (someone bumped it)
rect(700, 70, 940, 250, [120, 82, 48]);
rect(716, 86, 924, 234, [214, 232, 238]);
ellipse(820, 140, 44, 44, GOLD);
tri(716, 234, 800, 150, 880, 234, [110, 168, 110]);
tri(800, 234, 880, 170, 924, 234, [88, 144, 92]);

// ---- sofa (right two-thirds) ----
const sx = 400; // sofa left edge
ellipse(700, 905, 330, 34, [0, 0, 0]); // placeholder replaced below by shadow blend
// soft shadow under sofa
for (let i = 0; i < 1; i++) ellipseBlend(700, 908, 335, 36, [60, 35, 20], 0.35);
rrect(sx, 330, 990, 640, 46, SOFA_D);          // backrest
rrect(sx + 18, 348, 972, 622, 38, SOFA);
rrect(sx + 40, 372, 660, 600, 30, CUSH);       // left back cushion (the victim)
rrect(682, 372, 950, 600, 30, CUSH);           // right back cushion
rrect(sx - 6, 560, 996, 880, 40, SOFA_D);      // seat base
rrect(sx + 14, 580, 976, 856, 34, SOFA);
rrect(sx + 34, 596, 664, 742, 28, CUSH);       // left seat cushion
rrect(686, 596, 956, 742, 28, CUSH);           // right seat cushion
rrect(940, 470, 1006, 880, 36, SOFA_D);        // right armrest
rrect(948, 482, 998, 862, 30, SOFA_L);
rrect(sx - 34, 470, 452, 880, 36, SOFA_D);     // left armrest (shredded, see below)
rrect(sx - 26, 482, 444, 862, 30, SOFA_L);
rect(430, 880, 462, 920, [90, 60, 36]);        // legs
rect(930, 880, 962, 920, [90, 60, 36]);

// ---- EVIDENCE 1: cat-shaped dent pressed into the left seat cushion ----
ellipseBlend(520, 676, 128, 52, [10, 50, 55], 0.55);   // body hollow
ellipseBlend(418, 640, 52, 44, [10, 50, 55], 0.55);    // head hollow
tri(388, 618, 398, 578, 424, 612, [16, 66, 72]);       // ear dents
tri(428, 612, 452, 580, 458, 620, [16, 66, 72]);
curve([[630, 700], [680, 716], [716, 700], [726, 664]], 26, [16, 66, 72]); // tail groove

// ---- EVIDENCE 2: shredded left armrest, stuffing bursting out ----
for (let i = 0; i < 46; i++) {
  const cx = 386 + rnd() * 70, cy = 520 + rnd() * 300, r = 12 + rnd() * 30;
  ellipse(cx, cy, r, r * 0.75, STUFF);
}
for (let i = 0; i < 26; i++) {
  const cx = 372 + rnd() * 96, cy = 505 + rnd() * 330, r = 6 + rnd() * 16;
  ellipse(cx, cy, r, r * 0.7, WHITE);
}
// torn fabric flaps hanging off the armrest
tri(392, 560, 430, 640, 378, 660, SOFA_D);
tri(404, 700, 444, 780, 390, 800, SOFA_D);
tri(386, 440, 428, 505, 374, 520, CUSH_D);

// ---- EVIDENCE 3: long white claw slashes across both cushions ----
function slashes(x: number, y: number, len: number, ang: number, n: number) {
  for (let i = 0; i < n; i++) {
    const ox = x + i * 34, oy = y + i * 10;
    line(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len, 11, WHITE);
    line(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len, 5, STUFF);
  }
}
slashes(470, 410, 150, 0.62, 4);   // back cushion, diagonal rakes
slashes(720, 640, 130, 0.55, 4);   // right seat cushion
slashes(760, 420, 110, 0.7, 3);    // right back cushion

// ---- EVIDENCE 4: toppled cushion on the floor ----
ellipseBlend(790, 952, 150, 26, [60, 35, 20], 0.3);
rrect(662, 856, 918, 956, 34, CUSH_D);
rrect(676, 868, 904, 944, 28, CUSH);
slashes(716, 886, 90, 0.5, 3);
for (let i = 0; i < 18; i++) ellipse(676 + rnd() * 230, 862 + rnd() * 86, 8 + rnd() * 14, 6 + rnd() * 9, STUFF);

// ---- EVIDENCE 5: orange fur tufts everywhere ----
function furTuft(x: number, y: number, s: number) {
  for (let i = -2; i <= 2; i++)
    line(x, y, x + i * s * 0.55, y - s * (1 - Math.abs(i) * 0.18), 5, CAT);
  ellipse(x, y, s * 0.5, s * 0.28, CAT_L);
}
const tufts: [number, number, number][] = [
  [540, 600, 30], [640, 730, 26], [820, 610, 28], [900, 720, 24],
  [500, 470, 24], [860, 500, 26], [600, 860, 30], [470, 920, 26],
  [960, 900, 24], [350, 950, 26], [740, 820, 22], [430, 770, 24],
];
for (const [x, y, s] of tufts) furTuft(x, y, s);
// drifting fur in the air
for (let i = 0; i < 14; i++) furTuft(430 + rnd() * 540, 260 + rnd() * 220, 12 + rnd() * 10);

// ---- THE CAT (left, sitting beside the sofa, innocence itself) ----
ellipseBlend(215, 925, 165, 30, [60, 35, 20], 0.35);   // shadow
// tail curled neatly around its feet, tip tucked in
curve([[300, 860], [360, 900], [330, 945], [220, 958], [120, 945]], 44, CAT);
curve([[300, 860], [360, 900], [330, 945], [220, 958], [120, 945]], 44, CAT);
for (let i = 0; i < 5; i++) ellipse(140 + i * 46, 950 - (i % 2) * 8, 12, 20, CAT_D); // tail stripes
// body: upright pear
ellipse(215, 740, 128, 185, CAT);
ellipse(215, 800, 92, 130, CAT_L);                      // belly
ellipse(215, 820, 66, 96, CREAM);
// haunches
ellipse(112, 860, 58, 74, CAT);
ellipse(318, 860, 58, 74, CAT);
// front legs straight down, paws pressed neatly together
rrect(168, 700, 208, 905, 20, CAT);
rrect(222, 700, 262, 905, 20, CAT);
ellipse(188, 912, 34, 22, CREAM);                       // paws together
ellipse(242, 912, 34, 22, CREAM);
line(188, 900, 188, 922, 4, CAT_D); line(242, 900, 242, 922, 4, CAT_D);
// body stripes
for (let i = 0; i < 4; i++) {
  curve([[104, 640 + i * 52], [140, 656 + i * 52], [168, 644 + i * 52]], 13, CAT_D);
  curve([[326, 640 + i * 52], [292, 656 + i * 52], [264, 644 + i * 52]], 13, CAT_D);
}
// head: big and round
ellipse(215, 440, 150, 138, CAT);
// ears, perked in surprise at the very suggestion
tri(92, 380, 108, 238, 196, 330, CAT);
tri(338, 380, 322, 238, 234, 330, CAT);
tri(116, 356, 126, 278, 178, 330, PINK);
tri(314, 356, 304, 278, 252, 330, PINK);
// forehead stripes
for (let i = -1; i <= 1; i++) line(215 + i * 34, 316, 215 + i * 40, 362, 12, CAT_D);
// muzzle
ellipse(215, 520, 78, 54, CREAM);
ellipse(215, 492, 20, 13, PINK);                        // nose
curve([[215, 505], [215, 522], [196, 534]], 5, INK);    // mouth: tiny "o" of shock
ellipse(215, 540, 13, 16, INK);
ellipse(215, 544, 8, 9, PINK);
// whiskers, perfectly tidy
for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
  line(215 + s * 62, 500 + i * 16, 215 + s * 168, 478 + i * 30, 4, WHITE);
// THE EYES: enormous, wide, gazing up and away from the crime scene
for (const ex of [152, 278]) {
  ellipse(ex, 428, 47, 56, WHITE);
  ellipse(ex - 14, 402, 25, 30, [70, 140, 90]);         // iris, looking up-left
  ellipse(ex - 16, 400, 13, 17, INK);                   // pupil
  ellipse(ex - 22, 388, 8, 8, WHITE);                   // sparkle
  ellipse(ex - 4, 414, 4, 4, WHITE);
  curve([[ex - 48, 404], [ex, 372], [ex + 48, 404]], 9, CAT_D); // raised brow line
}
// blush of pure innocence
ellipseBlend(112, 500, 30, 17, PINK, 0.55);
ellipseBlend(318, 500, 30, 17, PINK, 0.55);
// halo, floating just above, slightly tilted
ring(215, 212, 86, 24, 15, GOLD);
ring(215, 212, 86, 24, 6, [255, 226, 130]);
for (const [x, y] of [[92, 196], [340, 188], [128, 150], [306, 142]] as [number, number][]) {
  line(x - 13, y, x + 13, y, 6, GOLD); line(x, y - 13, x, y + 13, 6, GOLD); // sparkles
}
// one single strand of stuffing stuck to its head (the giveaway on the cat itself)
ellipse(292, 322, 20, 13, STUFF);
ellipse(306, 310, 13, 9, WHITE);
curve([[292, 322], [318, 300], [332, 306]], 5, STUFF);

// ---- PNG encode (raw RGB, filter 0, zlib) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const out = process.env.ENTRY_OUT ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
// read back and validate against the gate: whole PNG, 1024x1024, <= 1 MiB
const back = readFileSync(out);
const sig = back.subarray(0, 8).toString("hex");
const w = back.readUInt32BE(16), h = back.readUInt32BE(20);
const size = statSync(out).size;
if (sig !== "89504e470d0a1a0a" || w !== 1024 || h !== 1024 || size > 1048576)
  throw new Error(`gate fail: sig=${sig} ${w}x${h} ${size} bytes`);
console.log(`wrote ${out}: PNG ${w}x${h}, ${size} bytes (gate <= 1048576)`);
