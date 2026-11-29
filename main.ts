// The World Today — Saturday 28 November 2026.
// A code-drawn newspaper front page. Node 22, standard library only.
// Everything is drawn in code: a 5x7 bitmap font, a pixel canvas, and a
// hand-rolled PNG encoder (stored-block deflate, so output is deterministic).
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024;
const H = 1024;
const PAPER: [number, number, number] = [248, 243, 232]; // newsprint off-white
const INK: [number, number, number] = [17, 17, 17];
const RED: [number, number, number] = [163, 31, 31];
const GREY: [number, number, number] = [110, 104, 90];
const SKY: [number, number, number] = [214, 226, 232];
const SUN: [number, number, number] = [214, 164, 60];

const px = new Uint8Array(W * H * 3);
function fill(c: [number, number, number]) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function setPixel(x: number, y: number, c: [number, number, number]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number]) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPixel(i, j, c);
}
function hline(x: number, y: number, w: number, thick: number, c: [number, number, number]) {
  rect(x, y, w, thick, c);
}
function frame(x: number, y: number, w: number, h: number, thick: number, c: [number, number, number]) {
  rect(x, y, w, thick, c);
  rect(x, y + h - thick, w, thick, c);
  rect(x, y, thick, h, c);
  rect(x + w - thick, y, thick, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: [number, number, number]) {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    setPixel(x, y, c);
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
function circle(cx: number, cy: number, r: number, c: [number, number, number]) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) setPixel(cx + x, cy + y, c);
    }
  }
}

// ---- 5x7 bitmap font (my own glyphs) ----
type Glyph = string[];
const FONT: Record<string, Glyph> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '00100', '00100', '00100'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
};
function textWidth(s: string, scale: number): number {
  let w = 0;
  for (const ch of s) w += 6 * scale;
  return w - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: [number, number, number]) {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch];
    if (g) {
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r]![col] === '1') rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCentered(cx: number, y: number, s: string, scale: number, c: [number, number, number]) {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? cur + ' ' + w : w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, s: string, scale: number, maxW: number, c: [number, number, number], lineGap = 4): number {
  const lines = wrapText(s, maxW, scale);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * (7 * scale + lineGap), lines[i]!, scale, c);
  return y + lines.length * (7 * scale + lineGap);
}

// ---- PNG encoder: stored-block deflate, fully deterministic ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function adler32(buf: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]!) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
// DEFLATE with fixed Huffman codes and a greedy LZ77 matcher. Flat newsprint
// (long runs of one colour) compresses hard; a stored-block stream would not
// fit the 1 MiB cap.
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];

function deflateFixed(raw: Uint8Array): Uint8Array {
  const out: number[] = [];
  let bitBuf = 0;
  let bitCnt = 0;
  const writeBits = (value: number, count: number) => {
    bitBuf |= value << bitCnt;
    bitCnt += count;
    while (bitCnt >= 8) {
      out.push(bitBuf & 0xff);
      bitBuf >>>= 8;
      bitCnt -= 8;
    }
  };
  const writeCode = (code: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) writeBits((code >> i) & 1, 1);
  };
  const writeLiteral = (b: number) => {
    if (b < 144) writeCode(0x30 + b, 8);
    else writeCode(0x190 + (b - 144), 9);
  };
  const writeLength = (len: number) => {
    let idx = 28;
    for (let i = 0; i < 28; i++) {
      if (len < LEN_BASE[i + 1]!) {
        idx = i;
        break;
      }
    }
    const code = 257 + idx;
    if (code < 280) writeCode(code - 256, 7);
    else writeCode(0xc0 + (code - 280), 8);
    writeBits(len - LEN_BASE[idx]!, LEN_EXTRA[idx]!);
  };
  const writeDistance = (dist: number) => {
    let idx = 29;
    for (let i = 0; i < 29; i++) {
      if (dist < DIST_BASE[i + 1]!) {
        idx = i;
        break;
      }
    }
    writeCode(idx, 5);
    writeBits(dist - DIST_BASE[idx]!, DIST_EXTRA[idx]!);
  };
  // single fixed-Huffman block, final
  writeBits(1, 1); // BFINAL
  writeBits(1, 2); // BTYPE = 01 (fixed Huffman)
  // greedy LZ77 over a 32 KiB window, 3-byte hash
  const head = new Int32Array(65536).fill(-1);
  const hashAt = (p: number) => ((raw[p]! << 8) ^ (raw[p + 1]! << 4) ^ raw[p + 2]!) & 0xffff;
  let p = 0;
  const n = raw.length;
  while (p < n) {
    let matchLen = 0;
    let matchDist = 0;
    if (p + 2 < n) {
      const h = hashAt(p);
      const cand = head[h]!;
      head[h] = p;
      if (cand >= 0 && p - cand <= 32768) {
        let len = 0;
        while (len < 258 && p + len < n && raw[cand + len] === raw[p + len]) len++;
        if (len >= 3) {
          matchLen = len;
          matchDist = p - cand;
        }
      }
    }
    if (matchLen >= 3) {
      writeLength(matchLen);
      writeDistance(matchDist);
      // register hashes for the skipped positions so later matches can use them
      for (let k = 1; k < matchLen; k++) {
        if (p + k + 2 < n) head[hashAt(p + k)] = p + k;
      }
      p += matchLen;
    } else {
      writeLiteral(raw[p]!);
      p++;
    }
  }
  writeCode(0, 7); // end of block (literal 256)
  if (bitCnt > 0) out.push(bitBuf & 0xff);
  return new Uint8Array(out);
}

function encodePNG(): Uint8Array {
  // raw scanlines: one filter byte (0) + RGB per row
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  // zlib stream: header 0x78 0x01, fixed-Huffman deflate, adler32
  const deflated = deflateFixed(raw);
  const z = new Uint8Array(2 + deflated.length + 4);
  z[0] = 0x78;
  z[1] = 0x01;
  z.set(deflated, 2);
  const ad = adler32(raw);
  const o = 2 + deflated.length;
  z[o] = (ad >>> 24) & 0xff;
  z[o + 1] = (ad >>> 16) & 0xff;
  z[o + 2] = (ad >>> 8) & 0xff;
  z[o + 3] = ad & 0xff;
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W);
  dv.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const parts: Uint8Array[] = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', z.subarray(0, o + 4)),
    chunk('IEND', new Uint8Array(0)),
  ];
  const total = parts.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

// Lowercase and punctuation glyphs (same 5x7 grid).
Object.assign(FONT, {
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  b: ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
  c: ['00000', '00000', '01110', '10000', '10000', '10000', '01110'],
  d: ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  f: ['00110', '01001', '01000', '11110', '01000', '01000', '01000'],
  g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
  h: ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
  i: ['00000', '00100', '00000', '01100', '00100', '00100', '01110'],
  j: ['00000', '00010', '00000', '00110', '00010', '00010', '01100'],
  k: ['10000', '10000', '10100', '10100', '11000', '10100', '10100'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  n: ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  p: ['00000', '10000', '11110', '10001', '10001', '11110', '10000'],
  q: ['00000', '00001', '01111', '10001', '10001', '01111', '00001'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  t: ['00000', '01000', '11110', '01000', '01000', '01000', '00110'],
  u: ['00000', '00000', '10001', '10001', '10001', '10001', '01111'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  w: ['00000', '00000', '10001', '10001', '10101', '10101', '01010'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  y: ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '01100'],
  ',': ['00000', '00000', '00000', '00000', '00000', '01100', '01000'],
  ':': ['00000', '00000', '01100', '00000', '00000', '01100', '00000'],
  ';': ['00000', '01100', '00000', '00000', '00000', '01100', '01000'],
  "'": ['00000', '00100', '00100', '01000', '00000', '00000', '00000'],
  '"': ['00000', '01010', '01010', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '€': ['01110', '10001', '10000', '11111', '10000', '10001', '01110'],
  '•': ['00000', '00000', '01100', '01100', '00000', '00000', '00000'],
  '—': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
});

// ---- page layout ----
const M = 40; // side margin
const CW = W - 2 * M; // content width

function kicker(x: number, y: number, s: string) {
  drawText(x, y, s, 2, RED);
}

function drawLeadIllustration(x: number, y: number, w: number, h: number) {
  // Stylised skyline at dusk, a missile arc and an interception flash.
  frame(x, y, w, h, 2, INK);
  rect(x + 2, y + 2, w - 4, h - 4, SKY);
  // sun low on the horizon
  circle(x + w - 70, y + h - 58, 22, SUN);
  // skyline silhouette
  const base = y + h - 2;
  const towers: Array<[number, number, number]> = [
    [14, 62, 34],
    [56, 92, 30],
    [94, 48, 36],
    [138, 78, 30],
    [176, 58, 34],
    [218, 96, 30],
    [256, 66, 34],
    [298, 88, 30],
  ];
  for (const [tx, th, tw] of towers) rect(x + tx, base - th, tw, th, INK);
  // missile arc rising from the left, interceptor burst at the top right
  for (let t = 0; t <= 20; t++) {
    const ax = x + 20 + t * 12;
    const ay = base - 20 - Math.round(0.09 * (t * 12) * (20 - t) * 0.28) - t * 2;
    circle(ax, ay, 2, INK);
  }
  // burst: radiating lines around the intercept point
  const bx = x + w - 88;
  const by = y + 34;
  for (let a = 0; a < 12; a++) {
    const ang = (a * Math.PI) / 6;
    line(bx, by, bx + Math.round(Math.cos(ang) * 26), by + Math.round(Math.sin(ang) * 26), RED);
  }
  circle(bx, by, 7, RED);
  circle(bx, by, 3, PAPER);
}

function buildPage() {
  fill(PAPER);
  let y = 10;
  // top line
  drawText(M, y, 'SATURDAY 28 NOVEMBER 2026', 2, INK);
  const rightTop = 'ONE DAY - ONE PAGE';
  drawText(W - M - textWidth(rightTop, 2), y, rightTop, 2, INK);
  y += 22;
  hline(M, y, CW, 2, INK);
  y += 8;
  // masthead
  drawTextCentered(W / 2, y, 'THE WORLD TODAY', 8, INK);
  y += 7 * 8 + 10;
  hline(M, y, CW, 5, INK);
  y += 8;
  hline(M, y, CW, 1, INK);
  y += 12;
  drawTextCentered(W / 2, y, 'SATURDAY 28 NOVEMBER 2026', 3, RED);
  y += 7 * 3 + 12;
  hline(M, y, CW, 1, INK);
  y += 14;

  // ---- lead story: Saudi Arabia / Houthi missiles ----
  kicker(M, y, 'MIDDLE EAST');
  y += 7 * 2 + 8;
  drawText(M, y, 'SAUDI ARABIA INTERCEPTS', 5, INK);
  y += 7 * 5 + 4;
  drawText(M, y, 'MISSILES AIMED AT RIYADH', 5, INK);
  y += 7 * 5 + 10;
  const deck = 'Houthis claim airport and energy strikes; the coalition hits back.';
  y = drawPara(M, y, deck, 2, CW, INK, 3);
  y += 8;
  // body text left, illustration right
  const illW = 380;
  const illH = 140;
  const bodyW = CW - illW - 24;
  const body =
    'Saudi air defences intercepted several projectiles fired towards the kingdom on Saturday, including a cruise missile aimed at Riyadh overnight, the Saudi-led coalition said. The Houthis claimed attacks on King Khalid International Airport and energy sites. The coalition said it struck back at Houthi missile and drone bases.';
  const bodyEnd = drawPara(M, y, body, 2, bodyW, INK, 3);
  drawLeadIllustration(M + bodyW + 24, y, illW, illH);
  drawText(M + bodyW + 24, y + illH + 6, 'ILLUSTRATION: Missile intercepted over Riyadh.', 1, GREY);
  y = Math.max(bodyEnd, y + illH + 6 + 7) + 8;
  hline(M, y, CW, 2, INK);
  y += 8;
  return y;
}

function storyHead(x: number, y: number, w: number, kick: string, lines: string[], scale: number): number {
  kicker(x, y, kick);
  y += 7 * 2 + 6;
  for (const ln of lines) {
    drawText(x, y, ln, scale, INK);
    y += 7 * scale + 3;
  }
  return y + 4;
}

function buildMiddle(y0: number): number {
  const colW = Math.floor((CW - 24) / 2);
  const x2 = M + colW + 24;
  // left: Myanmar
  let y = storyHead(M, y0, colW, 'ASIA', ['MYANMAR AIRSTRIKE', 'HITS SCHOOL; 30 DEAD'], 3);
  y = drawPara(
    M,
    y,
    'A military airstrike hit a school and monastery compound in Sinbaungwe, Magway region, during a religious ceremony on Thursday, the opposition said on Saturday. At least 30 people were killed, among them an infant and schoolchildren. Reuters could not verify the toll.',
    2,
    colW,
    INK,
    3,
  );
  // right: Afghanistan
  let y2 = storyHead(x2, y0, colW, 'ASIA', ['BLAST BESIDE SCHOOL', 'KILLS SEVEN STUDENTS'], 3);
  y2 = drawPara(
    x2,
    y2,
    'An explosion at a depot storing mining explosives beside a middle school in Asadabad, Kunar province, killed at least seven students and injured scores of others on Saturday. Officials blamed apparent negligence at the depot.',
    2,
    colW,
    INK,
    3,
  );
  const yEnd = Math.max(y, y2) + 8;
  hline(M, yEnd, CW, 2, INK);
  return yEnd + 8;
}

function buildBottom(y0: number): number {
  const gap = 20;
  const colW = Math.floor((CW - 2 * gap) / 3);
  const xs = [M, M + colW + gap, M + 2 * (colW + gap)];
  // Taiwan
  let y = storyHead(xs[0]!, y0, colW, 'ASIA', ['TAIWAN VOTES', 'UNDER PRESSURE'], 3);
  y = drawPara(
    xs[0]!,
    y,
    'Taiwan chose mayors and county chiefs on Saturday and voted on restarting nuclear power, as China flew 33 warplanes and sailed eight warships around the island.',
    2,
    colW,
    INK,
    3,
  );
  // Kenya
  let y2 = storyHead(xs[1]!, y0, colW, 'AFRICA', ['CULT LEADER', 'GUILTY: 123 DEAD'], 3);
  y2 = drawPara(
    xs[1]!,
    y2,
    'A Mombasa court found doomsday cult leader Paul Mackenzie guilty of the manslaughter of 123 followers he told to fast to death in Shakahola forest.',
    2,
    colW,
    INK,
    3,
  );
  // Germany
  let y3 = storyHead(xs[2]!, y0, colW, 'EUROPE', ['GERMANY PASSES', '\u20AC556BN BUDGET'], 3);
  y3 = drawPara(
    xs[2]!,
    y3,
    'The Bundestag passed a record \u20AC556 billion budget for 2027 by 317 votes to 260, with \u20AC210.4 billion in new borrowing, the second-highest since the war.',
    2,
    colW,
    INK,
    3,
  );
  const yEnd = Math.max(y, y2, y3) + 8;
  hline(M, yEnd, CW, 2, INK);
  return yEnd + 8;
}

function buildTickerAndFooter(y0: number): number {
  let y = y0;
  drawText(M, y, 'ALSO TODAY:', 2, RED);
  y += 7 * 2 + 6;
  y = drawPara(
    M,
    y,
    'Australia\u2019s conservatives sweep Victoria after 12 years of Labor. France marches draw 44,500. Spain votes Sunday in a snap election.',
    2,
    CW,
    INK,
    3,
  );
  y += 6;
  hline(M, y, CW, 1, INK);
  y += 10;
  drawTextCentered(W / 2, y, 'THE WORLD TODAY - SATURDAY 28 NOVEMBER 2026', 2, GREY);
  y += 7 * 2 + 6;
  drawTextCentered(W / 2, y, 'All stories first reported on 28 November 2026.', 2, GREY);
  return y + 7 * 2;
}

// ---- run ----
const startY = buildPage();
const midY = buildMiddle(startY);
const botY = buildBottom(midY);
const endY = buildTickerAndFooter(botY);
if (endY > H - 4) console.error(`layout overflow: content ends at y=${endY}, page is ${H}`);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
writeFileSync(join(outDir, 'entry.png'), encodePNG());
console.error(`wrote entry.png, content ends at y=${endY}`);

