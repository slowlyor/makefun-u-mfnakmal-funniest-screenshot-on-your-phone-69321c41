// Funniest Screenshot On Your Phone — make.fun entry
// Draws a WhatsApp-style phone screenshot: a chat with "Mom" where a
// new-phone mix-up turns into a punchline. Everything is rendered
// pixel-by-pixel from an embedded 5x7 bitmap font into an RGB buffer,
// then PNG-encoded with node:zlib. No network, no external assets,
// fully deterministic: the same bytes every run.

import * as fs from "node:fs";
import * as zlib from "node:zlib";
import * as path from "node:path";

const W = 540;
const H = 960;

// ---------------------------------------------------------------- font --
// 5x7 bitmap font. Each glyph is 7 rows of 5 chars, '#' = ink.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".####", "#....", "#....", "#....", ".####"],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#..#", ".#...", "####.", ".#...", ".#...", ".#..."],
  g: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#", ".###."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: [".....", "..#..", ".....", ".##..", "..#..", "..#..", ".###."],
  j: [".....", "...#.", ".....", "..##.", "...#.", "...#.", "...#.", "##..."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "####.", "#....", "#...."],
  q: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: [".#...", ".#...", "####.", ".#...", ".#...", ".#...", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#..##", ".##.#"],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "....#", "...#.", "..#..", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
};

// Glyphs with descenders (g, j, p, q, y) have 8 rows; render rows 0..6 in
// the normal band and row 7 just below it, so text keeps one baseline.
function glyphRows(ch: string): string[] {
  return FONT[ch] ?? FONT["?"];
}

// ------------------------------------------------------------- canvas --
type RGB = [number, number, number];
const buf = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) put(xx, yy, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) put(x, y, c);
    }
}

function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    put(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function roundRect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: RGB,
): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  fillCircle(x + r, y + r, r, c);
  fillCircle(x + w - r - 1, y + r, r, c);
  fillCircle(x + r, y + h - r - 1, r, c);
  fillCircle(x + w - r - 1, y + h - r - 1, r, c);
}

// Rounded rect outline (1px-ish) drawn by stroking the filled shape twice.
function roundRectOutline(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: RGB,
  t: number,
): void {
  for (let i = 0; i < t; i++) {
    // top/bottom edges
    fillRect(x + r, y + i, w - 2 * r, 1, c);
    fillRect(x + r, y + h - 1 - i, w - 2 * r, 1, c);
    // left/right edges
    fillRect(x + i, y + r, 1, h - 2 * r, c);
    fillRect(x + w - 1 - i, y + r, 1, h - 2 * r, c);
    // corner arcs: plot circle outline points
    const rr = r - i;
    for (let a = 0; a <= 90; a += 6) {
      const rad = (a * Math.PI) / 180;
      const dx = Math.round(Math.cos(rad) * rr);
      const dy = Math.round(Math.sin(rad) * rr);
      put(x + r + dx, y + r - dy, c);
      put(x + w - r - 1 - dx, y + r - dy, c);
      put(x + r + dx, y + h - r - 1 + dy, c);
      put(x + w - r - 1 - dx, y + h - r - 1 + dy, c);
    }
  }
}

// --------------------------------------------------------------- text --
function drawText(
  x: number,
  y: number,
  s: string,
  c: RGB,
  scale: number,
): void {
  let cx = x;
  for (const ch of s) {
    const rows = glyphRows(ch);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let col = 0; col < 5; col++) {
        if (row[col] === "#") {
          for (let dy = 0; dy < scale; dy++)
            for (let dx = 0; dx < scale; dx++)
              put(cx + col * scale + dx, y + r * scale + dy, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, scale) <= maxW || cur === "") {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- png --
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function writePng(file: string): void {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  // Raw scanlines: filter byte 0 + RGB row.
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, png);
}

// -------------------------------------------------------------- colors --
const TEAL: RGB = [7, 94, 84];
const TEAL_DARK: RGB = [6, 78, 70];
const CHAT_BG: RGB = [236, 229, 221];
const CHAT_DOT: RGB = [226, 216, 205];
const WHITE: RGB = [255, 255, 255];
const INK: RGB = [17, 27, 33];
const GREY: RGB = [101, 116, 122];
const GREY_LIGHT: RGB = [134, 150, 160];
const OUT_GREEN: RGB = [217, 253, 211];
const AVATAR_GREEN: RGB = [37, 211, 102];
const ONLINE: RGB = [168, 213, 186];
const INPUT_BG: RGB = [240, 242, 245];
const PLACEHOLDER: RGB = [134, 150, 160];
const DATE_CHIP: RGB = [220, 235, 245];
const DATE_INK: RGB = [70, 90, 105];
const TICK_BLUE: RGB = [83, 189, 235];

// -------------------------------------------------------------- scene --
// Chat background with a faint deterministic dot pattern.
fillRect(0, 0, W, H, CHAT_BG);
{
  let seed = 123456789;
  const rnd = (): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let y = 8; y < H; y += 26) {
    for (let x = 8; x < W; x += 26) {
      if (rnd() < 0.45) fillRect(x, y, 2, 2, CHAT_DOT);
    }
  }
}

// ---- status bar + app header (teal) ----
fillRect(0, 0, W, 104, TEAL);
fillRect(0, 0, W, 2, TEAL_DARK);

// status bar: time left, icons right
drawText(20, 12, "9:41", WHITE, 2);
// signal bars
for (let i = 0; i < 4; i++)
  fillRect(428 + i * 7, 26 - i * 4, 4, 6 + i * 4, WHITE);
// "5G"
drawText(462, 14, "5G", WHITE, 1);
// battery outline + fill + nub
roundRectOutline(486, 12, 34, 16, 3, WHITE, 2);
fillRect(488, 14, 24, 12, WHITE);
fillRect(521, 17, 3, 6, WHITE);

// header row: back chevron, avatar, name, online, icons
drawLine(26, 66, 16, 78, WHITE);
drawLine(16, 78, 26, 90, WHITE);
fillCircle(62, 78, 22, AVATAR_GREEN);
drawText(55, 71, "M", WHITE, 2);
drawText(94, 60, "Mom", WHITE, 2);
drawText(94, 82, "online", ONLINE, 1);
// video camera icon: outlined body + lens triangle
roundRectOutline(446, 70, 20, 15, 3, WHITE, 2);
drawLine(466, 73, 474, 77, WHITE);
drawLine(474, 77, 466, 82, WHITE);
drawLine(466, 82, 466, 73, WHITE);
// phone icon: outlined handset body + speaker dot
roundRectOutline(492, 66, 14, 22, 4, WHITE, 2);
fillRect(496, 70, 6, 2, WHITE);
fillCircle(499, 84, 2, WHITE);

// ---- date chip ----
{
  const label = "TODAY";
  const w = textWidth(label, 1) + 28;
  const x = Math.floor((W - w) / 2);
  roundRect(x, 118, w, 26, 13, DATE_CHIP);
  drawText(x + 14, 126, label, DATE_INK, 1);
}

// ---- messages ----
type Msg = { side: "in" | "out"; text: string; time: string };
const MSGS: Msg[] = [
  { side: "in", text: "honey, I just got a new phone", time: "9:12 PM" },
  { side: "out", text: "nice! how is it?", time: "9:13 PM" },
  {
    side: "in",
    text: "i don't know, i texted you from your dad's phone",
    time: "9:14 PM",
  },
  { side: "out", text: "mom... this IS your number", time: "9:15 PM" },
  { side: "in", text: "no it isn't", time: "9:15 PM" },
  { side: "out", text: "yes it is. it says Mom at the top", time: "9:16 PM" },
  { side: "in", text: "then who have i been texting all week", time: "9:17 PM" },
  { side: "out", text: "...", time: "9:17 PM" },
  { side: "in", text: "he seems nice", time: "9:18 PM" },
];

const SCALE = 2;
const LINE_H = 21;
const META_H = 16; // dedicated bottom row for time + ticks: never overlaps text
const PAD_X = 14;
const PAD_TOP = 10;
const PAD_BOTTOM = 8;
const GAP = 10;
const MAX_BUBBLE_W = 410;

function drawCheck(x: number, y: number, c: RGB): void {
  // small check mark: two line segments
  drawLine(x, y + 4, x + 3, y + 7, c);
  drawLine(x + 3, y + 7, x + 8, y + 1, c);
}

let y = 166;
for (const m of MSGS) {
  const lines = wrapText(m.text, MAX_BUBBLE_W - PAD_X * 2, SCALE);
  const textW = Math.max(...lines.map((l) => textWidth(l, SCALE)));
  const metaW = textWidth(m.time, 1) + 22; // time + double tick
  const bubbleW = Math.min(
    MAX_BUBBLE_W,
    Math.max(textW, metaW) + PAD_X * 2,
  );
  const bubbleH =
    PAD_TOP + lines.length * LINE_H + META_H + PAD_BOTTOM;
  const bx = m.side === "in" ? 14 : W - 14 - bubbleW;
  roundRect(bx, y, bubbleW, bubbleH, 12, m.side === "in" ? WHITE : OUT_GREEN);
  lines.forEach((line, i) => {
    drawText(bx + PAD_X, y + PAD_TOP + i * LINE_H, line, INK, SCALE);
  });
  // timestamp + ticks on their own bottom row inside the bubble
  const ty = y + PAD_TOP + lines.length * LINE_H + 3;
  const tx = bx + bubbleW - PAD_X - textWidth(m.time, 1);
  drawText(tx, ty, m.time, GREY_LIGHT, 1);
  if (m.side === "out") {
    drawCheck(tx - 20, ty + 1, TICK_BLUE);
    drawCheck(tx - 14, ty + 1, TICK_BLUE);
  }
  y += bubbleH + GAP;
}

// ---- bottom: message input bar ----
fillRect(0, H - 74, W, 74, INPUT_BG);
roundRect(14, H - 62, 430, 50, 25, WHITE);
drawText(30, H - 48, "Message", PLACEHOLDER, 2);
// plus icon in the field
drawLine(420, H - 44, 420, H - 30, GREY_LIGHT);
drawLine(413, H - 37, 427, H - 37, GREY_LIGHT);
// mic button
fillCircle(478, H - 37, 24, TEAL);
fillRect(474, H - 50, 8, 18, WHITE);
fillRect(472, H - 32, 12, 3, WHITE);
fillRect(477, H - 29, 2, 6, WHITE);
// iPhone home indicator
roundRect(200, H - 8, 140, 5, 2, [60, 60, 60]);

// -------------------------------------------------------------- output --
const outFile = "/output/entry.png";
writePng(outFile);
const size = fs.statSync(outFile).size;
console.log(`wrote ${outFile} ${W}x${H} ${size} bytes`);
