// THE WORLD IN ONE PICTURE - SUNDAY 29 NOVEMBER 2026
// A program that draws a newspaper front page summing up the
// world news of Sunday 29 November 2026 in one 1024x1024 PNG.
// Node 22 standard library only. Deterministic: two runs write
// byte-identical files. No network, no fonts, no assets.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER = [247, 243, 232];
const INK = [17, 17, 17];
const RED = [160, 28, 28];
const BLUE = [28, 74, 122];
const GREY = [102, 102, 102];
const LIGHT = [232, 226, 210];
const OCEAN = [188, 214, 232];
const LAND = [196, 188, 150];
const WHITE = [255, 255, 255];

// ---------- canvas ----------
const buf = new Uint8Array(W * H * 3);
function fillAll(c: number[]) {
  for (let i = 0; i < W * H; i++) {
    buf[i * 3] = c[0];
    buf[i * 3 + 1] = c[1];
    buf[i * 3 + 2] = c[2];
  }
}
function px(x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: number[]) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) px(i, j, c);
  }
}
function hline(x: number, y: number, w: number, c: number[]) {
  fillRect(x, y, w, 1, c);
}
function vline(x: number, y: number, h: number, c: number[]) {
  fillRect(x, y, 1, h, c);
}
function rect(x: number, y: number, w: number, h: number, c: number[]) {
  hline(x, y, w, c);
  hline(x, y + h - 1, w, c);
  vline(x, y, h, c);
  vline(x + w - 1, y, h, c);
}
function disc(cx: number, cy: number, r: number, c: number[]) {
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      if (i * i + j * j <= r * r) px(cx + i, cy + j, c);
    }
  }
}
function ring(cx: number, cy: number, r: number, c: number[]) {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}

// ---------- 5x7 bitmap font ----------
// Each glyph is 7 rows of 5 characters, "#" = on, "." = off.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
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
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", "..#..", "..#.."],
  ",": [".....", ".....", ".....", ".....", "..#..", "..#..", ".#..."],
  ":": [".....", "..#..", ".....", ".....", ".....", "..#..", "....."],
  ";": [".....", "..#..", ".....", ".....", "..#..", "..#..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "&": [".##..", "#..#.", "#..#.", ".#...", "#.#.#", "#..#.", ".##.#"],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", "#..#.", "#...#"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "*": [".....", ".#.#.", "..#..", "#####", "..#..", ".#.#.", "....."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "$": ["..#..", ".####", "#.#.#", ".###.", "..#.#", "####.", "..#.."],
  "@": [".###.", "#...#", "#.###", "#.#.#", "#.###", "#....", ".###."],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: number[]) {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] || FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "#") {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawCentered(s: string, y: number, scale: number, c: number[]) {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
function wrapText(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur.length === 0) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur.length > 0) lines.push(cur);
  return lines;
}
function drawBlock(s: string, x: number, y: number, maxChars: number, scale: number, c: number[], lh: number): number {
  const lines = wrapText(s, maxChars);
  for (let i = 0; i < lines.length; i++) {
    drawText(lines[i], x, y + i * lh, scale, c);
  }
  return y + lines.length * lh;
}

// ---------- PNG encoder (deterministic) ----------
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- world map ----------
// Map panel: x 24..700, y 505..690. Equirectangular projection.
const MAP_X = 24;
const MAP_Y = 505;
const MAP_W = 676;
const MAP_H = 185;
function mapXY(lon: number, lat: number): [number, number] {
  const x = MAP_X + Math.round(((lon + 180) / 360) * MAP_W);
  const y = MAP_Y + Math.round(((90 - lat) / 180) * MAP_H);
  return [x, y];
}
function fillPoly(pts: [number, number][], c: number[]) {
  let minY = 1e9;
  let maxY = -1e9;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(Math.round(a[0] + t * (b[0] - a[0])));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = xs[k]; x <= xs[k + 1]; x++) px(x, y, c);
    }
  }
}
function lonLatPoly(coords: [number, number][]): [number, number][] {
  return coords.map(([lo, la]) => mapXY(lo, la));
}
const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-125, 72], [-110, 73], [-95, 80], [-85, 70], [-75, 72], [-65, 60], [-55, 52], [-60, 46], [-70, 42], [-75, 35], [-80, 26], [-90, 21], [-97, 16], [-105, 20], [-115, 28], [-125, 40], [-125, 49], [-140, 60], [-155, 58], [-165, 60]],
  [[-80, 10], [-72, 12], [-62, 10], [-52, 5], [-50, -5], [-40, -10], [-35, -20], [-40, -30], [-48, -28], [-58, -35], [-65, -40], [-70, -50], [-73, -53], [-70, -30], [-75, -20], [-80, -5], [-81, 5]],
  [[-10, 36], [-9, 43], [-2, 48], [-4, 50], [0, 53], [5, 58], [10, 57], [18, 56], [21, 55], [24, 59], [30, 60], [30, 70], [40, 68], [45, 68], [40, 60], [35, 55], [30, 50], [28, 45], [23, 40], [19, 42], [12, 44], [8, 44], [3, 42], [0, 38]],
  [[-17, 15], [-10, 30], [0, 36], [10, 37], [20, 32], [30, 31], [35, 28], [40, 15], [43, 11], [48, 10], [51, 12], [44, 0], [40, -10], [35, -20], [32, -28], [28, -33], [20, -35], [15, -27], [12, -18], [9, -1], [9, 4], [-8, 5], [-13, 8], [-17, 12]],
  [[30, 70], [40, 68], [50, 70], [60, 70], [70, 73], [80, 73], [90, 75], [100, 77], [110, 74], [120, 73], [130, 72], [140, 72], [150, 70], [160, 66], [162, 60], [158, 52], [150, 45], [142, 40], [135, 35], [130, 33], [127, 35], [122, 38], [120, 32], [115, 25], [110, 20], [105, 10], [100, 8], [98, 12], [95, 16], [92, 21], [88, 22], [85, 19], [80, 13], [77, 8], [75, 12], [72, 20], [68, 23], [62, 25], [57, 26], [52, 28], [48, 30], [44, 29], [40, 31], [36, 36], [30, 36], [27, 40], [30, 45], [28, 50]],
  [[113, -22], [114, -30], [115, -35], [120, -34], [129, -32], [132, -32], [136, -35], [140, -38], [145, -38], [150, -37], [153, -32], [153, -27], [150, -22], [146, -19], [142, -15], [142, -11], [136, -12], [132, -11], [130, -13], [126, -14], [122, -17], [118, -20]],
];
// [number, lon, lat, label]
const MAP_PINS: [number, number, number, string][] = [
  [1, 121, 23, "TAIWAN"],
  [2, -3, 40, ""],
  [3, -118, 34, "LOS ANGELES"],
  [4, 34.5, 31.5, ""],
  [5, 32, 49, ""],
  [6, 11.3, 44.5, ""],
  [7, 71, 34.5, ""],
  [8, 56.5, 26.5, ""],
  [9, 46.7, 24.6, ""],
  [10, 174.8, -41.3, "WELLINGTON"],
  [11, 151, -33.9, "SYDNEY"],

];

// ---------- stories ----------
// Main stories: [kicker, headline, summary]
const LEADS: [string, string, string][] = [
  ["TAIWAN VOTES", "KMT HOLDS TAIPEI AS DPP FIGHTS BACK", "THE OPPOSITION KMT WON 11 OF 22 MAYOR AND COUNTY POSTS, THE DPP 10 AND AN INDEPENDENT 1. THE DPP TOOK TAICHUNG. VOTERS PASSED THE NUCLEAR REFERENDUM, 7.43M YES TO 4.56M NO."],
  ["SPAIN VOTES TODAY", "SPAIN GOES TO THE POLLS IN SNAP ELECTION", "38.7 MILLION SPANIARDS VOTE FOR ALL 350 CONGRESS SEATS. POLLS PUT THE PP FIRST AND VOX THIRD, WITH A PP-VOX MAJORITY IN REACH. SANCHEZ CALLED THE VOTE AFTER HIS HOUSING PLAN FAILED."],
];
const COLS: [string, string, string][] = [
  ["LOS ANGELES", "M5.0 QUAKE RATTLES LA", "THE STRONGEST SHAKING IN 12 YEARS HIT OFF MANHATTAN BEACH ON SATURDAY. CHEVRON SAFETY FLARES LIT UP EL SEGUNDO. NO MAJOR DAMAGE OR INJURIES REPORTED."],
  ["GAZA", "STRIKE KILLS TWO MSF STAFF", "AN ISRAELI STRIKE HIT AN MSF CLINIC IN GAZA CITY ON FRIDAY NIGHT. FUNERALS WERE HELD ON SATURDAY. MSF CALLED IT A DIRECT ATTACK."],
  ["UKRAINE", "162 DRONES IN ONE NIGHT", "RUSSIAN STRIKES KILLED 10 AND HURT 55 IN A DAY. UKRAINE SAID A LASER DOWNED A JET DRONE, A FIRST. KYIV NOW LIMITS REPORTS OF STRIKE DAMAGE."],
];
// Index items: short one-liners, numbered to continue the count.
const INDEX: string[] = [
  "6. DAVIS CUP: SPAIN BEAT BRITAIN 2-0, INTO FINAL",
  "7. KUNAR SCHOOL BLAST: 10 DEAD, 110 HURT",
  "8. HORMUZ: TWO MORE TANKERS HIT MINES",
  "9. KUWAIT: 2 ITALIANS KILLED BY DEBRIS",
  "10. SAUDI DEFENCES STOP HOUTHI MISSILES",
  "11. NETANYAHU OFFERS EISENKOT PM FIRST",
  "12. COSTA RICA BARS UN ENVOY ALBANESE",
  "13. NZ HUNG 65-65; OPPORTUNITY KINGMAKER",
  "14. VENEZUELA LEADERS CAPITULATE TO US",
  "15. HACKERS BREACH AIR FORCE CLOUD ONE",
  "16. HOUSE REVOLT FORCES EPSTEIN VOTE",
  "17. OPENAI COUNTERSUES APPLE IN COURT",
  "18. THANKSGIVING STORM CUTS POWER TO 1M",
  "19. LA M4.5 AFTERSHOCK; NO MAJOR DAMAGE",
  "20. BRENTFORD THRASH MAN UTD 4-0 AWAY",
  "21. CHESS: GUKESH V SINDAROV DRAWN, 2-2",
  "22. PANT PASSES STOKES FOR SIXES RECORD",
  "23. MYANMAR STRIKES KILL 35+ CIVILIANS",
  "24. GREECE: 2 MIGRANTS DIE AS 1,100 LAND",
  "25. LAHORE TOPS WORLD POLLUTION RANKING",
  "26. INDIA: DELIMITATION BILL ROW GROWS",
  "27. BRAZILIANS DUPED TO FIGHT FOR RUSSIA",
  "28. FRANCE: VIGILANTES FUEL UNREST",
  "29. SYRIA: FREED, BUT STILL TRAPPED",
  "30. AI FINDINGS COULD BREAK ENCRYPTION",
  "31. NASAS HERA SEES DART CRATER UP CLOSE",
  "32. BRENT SLIPS BEFORE OPEC+ MEETING",
  "33. SYDNEY BUYERS HIT AS A$24M VANISHES",
  "34. 290,000 PETITION TO REMOVE US ENVOY",
];

// ---------- draw the front page ----------
function drawPage() {
  fillAll(PAPER);
  // Top red rule.
  fillRect(0, 0, W, 8, RED);
  // Masthead.
  drawCentered("THE WORLD IN ONE PICTURE", 20, 5, INK);
  drawCentered("ONE DAY - ONE PAGE - THE WHOLE WORLD", 66, 2, GREY);
  // Date band.
  fillRect(24, 88, 976, 34, INK);
  drawCentered("SUNDAY 29 NOVEMBER 2026", 94, 3, WHITE);
  hline(24, 130, 976, INK);
  hline(24, 133, 976, INK);

  // Lead stories: two columns.
  const leadY = 146;
  // Left lead: Taiwan.
  drawText("1. " + LEADS[0][0], 24, leadY, 2, RED);
  let y = drawBlock(LEADS[0][1], 24, leadY + 20, 26, 3, INK, 26);
  drawBlock(LEADS[0][2], 24, y + 6, 38, 2, INK, 16);
  // Right lead: Spain.
  drawText("2. " + LEADS[1][0], 530, leadY, 2, RED);
  y = drawBlock(LEADS[1][1], 530, leadY + 20, 26, 3, INK, 26);
  drawBlock(LEADS[1][2], 530, y + 6, 38, 2, INK, 16);
  // Vertical divider between leads.
  vline(512, 146, 150, GREY);

  // Divider.
  hline(24, 308, 976, INK);
  // Three columns: LA, Gaza, Ukraine.
  const colX = [24, 356, 688];
  const colW = [310, 310, 312];
  for (let i = 0; i < 3; i++) {
    const x = colX[i];
    drawText((i + 3) + ". " + COLS[i][0], x, 320, 2, RED);
    let cy = drawBlock(COLS[i][1], x, 340, 24, 2, INK, 17);
    drawBlock(COLS[i][2], x, cy + 4, 24, 2, INK, 16);
    if (i < 2) vline(x + colW[i] + 11, 320, 148, GREY);
  }

  // Map panel.
  hline(24, 482, 976, INK);
  drawText("WHERE THE NEWS HAPPENED - MAP NUMBERS MATCH THE STORY NUMBERS", 24, 492, 2, BLUE);
  fillRect(MAP_X, MAP_Y, MAP_W, MAP_H, OCEAN);
  rect(MAP_X, MAP_Y, MAP_W, MAP_H, INK);
  // Graticule lines.
  for (let lo = -120; lo <= 120; lo += 60) {
    const [gx] = mapXY(lo, 0);
    for (let yy = MAP_Y + 1; yy < MAP_Y + MAP_H - 1; yy += 2) px(gx, yy, [255, 255, 255]);
  }
  for (let la = -60; la <= 60; la += 30) {
    const [, gy] = mapXY(0, la);
    for (let xx = MAP_X + 1; xx < MAP_X + MAP_W - 1; xx += 2) px(xx, gy, [255, 255, 255]);
  }
  for (const cont of CONTINENTS) {
    fillPoly(lonLatPoly(cont), LAND);
  }
  // Pins with numbers.
  for (const [n, lo, la, label] of MAP_PINS) {
    const [pxx, pyy] = mapXY(lo, la);
    disc(pxx, pyy, 9, RED);
    ring(pxx, pyy, 9, WHITE);
    drawText(String(n), pxx - (n < 10 ? 3 : 6), pyy - 4, 1, WHITE);
    const lx = pxx + 12;
    const ly = pyy - 4;
    drawText(label, lx, ly, 1, INK);
  }

  // Index: the day in brief.
  hline(24, 702, 976, INK);
  drawText("THE DAY IN BRIEF - 34 STORIES FROM SUNDAY 29 NOVEMBER 2026", 24, 712, 2, INK);
  hline(24, 732, 976, INK);
  const idxY = 742;
  const perCol = 17;
  for (let i = 0; i < INDEX.length; i++) {
    const col = i < perCol ? 0 : 1;
    const row = i % perCol;
    const x = col === 0 ? 24 : 512;
    const line = INDEX[i];
    const cut = line.length > 40 ? line.slice(0, 40) : line;
    drawText(cut, x, idxY + row * 15, 2, INK);
  }

  // Footer.
  hline(24, 1000, 976, INK);
  drawCentered("SOURCES: REUTERS - AP - BBC - NYT - THE HINDU - USGS - TAIWAN CEC - 29 NOV 2026 EDITIONS", 1008, 1, GREY);
}

function main() {
  drawPage();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
