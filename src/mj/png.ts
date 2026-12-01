// A minimal PNG writer, pure (no canvas, no zlib, the same in the browser and in Node): RGBA, a filter per row and deflate with the
// fixed codes (T619). An image costs the model the same tokens whatever its size in bytes, but the body the gates take is bounded
// (rule 9): a sheet of the four sides of a complex, stored, did not pass.

import type { Picture } from './photo';

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array, from: number, to: number): number {
  let c = 0xffffffff;
  for (let i = from; i < to; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1, b = 0;
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

// Deflate with fixed Huffman codes and LZ77 on hash chains (RFC 1951): no tables to send, and the flat bands of a photograph at the
// cartoon look (rows of the same pixel, rows like the one above) shrink to a few bits a run. Pure, so the browser has it too (T619).

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
/** The length code of every match length (3..258), and the distance code of every distance (1..32768). */
const LEN_CODE = new Uint8Array(259);
const DIST_CODE = new Uint8Array(32769);
for (let c = 0; c < LEN_BASE.length; c++) for (let l = LEN_BASE[c]; l < (c + 1 < LEN_BASE.length ? LEN_BASE[c + 1] : 259); l++) LEN_CODE[l] = c;
for (let c = 0; c < DIST_BASE.length; c++) for (let d = DIST_BASE[c]; d < (c + 1 < DIST_BASE.length ? DIST_BASE[c + 1] : 32769); d++) DIST_CODE[d] = c;

const WINDOW = 32768;
const MIN_MATCH = 3;
const MAX_MATCH = 258;
const HASH_BITS = 15;
/** How many earlier places a match is looked for at: enough for the photographs, bounded for the largest sheets. */
const CHAIN = 48;

class Bits {
  buf: Uint8Array;
  len = 0;
  private acc = 0;
  private n = 0;
  constructor(size: number) {
    this.buf = new Uint8Array(Math.max(64, size));
  }
  /** `count` bits of `value`, least significant first (the order of extra bits and headers). */
  put(value: number, count: number): void {
    this.acc |= value << this.n;
    this.n += count;
    while (this.n >= 8) {
      this.byte(this.acc & 255);
      this.acc >>>= 8;
      this.n -= 8;
    }
  }
  /** A Huffman code, most significant bit first. */
  code(code: number, count: number): void {
    let r = 0;
    for (let i = 0; i < count; i++) r |= ((code >>> i) & 1) << (count - 1 - i);
    this.put(r, count);
  }
  byte(b: number): void {
    if (this.len === this.buf.length) {
      const next = new Uint8Array(this.buf.length * 2);
      next.set(this.buf);
      this.buf = next;
    }
    this.buf[this.len++] = b;
  }
  flush(): void {
    if (this.n > 0) this.byte(this.acc & 255);
    this.acc = 0;
    this.n = 0;
  }
}

function literal(out: Bits, v: number): void {
  if (v < 144) out.code(0x30 + v, 8);
  else if (v < 256) out.code(0x190 + v - 144, 9);
  else if (v < 280) out.code(v - 256, 7);
  else out.code(0xc0 + v - 280, 8);
}

function match(out: Bits, len: number, dist: number): void {
  const lc = LEN_CODE[len];
  literal(out, 257 + lc);
  if (LEN_EXTRA[lc]) out.put(len - LEN_BASE[lc], LEN_EXTRA[lc]);
  const dc = DIST_CODE[dist];
  out.code(dc, 5);
  if (DIST_EXTRA[dc]) out.put(dist - DIST_BASE[dc], DIST_EXTRA[dc]);
}

/** A zlib stream (RFC 1950) of one deflate block with the fixed codes. */
export function zlibDeflate(raw: Uint8Array): Uint8Array {
  const out = new Bits((raw.length >>> 3) + 1024);
  out.byte(0x78);
  out.byte(0x01);
  out.put(1, 1); // the last block
  out.put(1, 2); // fixed Huffman codes
  const head = new Int32Array(1 << HASH_BITS).fill(-1);
  const prev = new Int32Array(WINDOW);
  const hash = (i: number) => (((raw[i] << 10) ^ (raw[i + 1] << 5) ^ raw[i + 2]) * 0x9e3779b1) >>> (32 - HASH_BITS);
  const insert = (i: number) => {
    if (i + MIN_MATCH > raw.length) return;
    const h = hash(i);
    prev[i & (WINDOW - 1)] = head[h];
    head[h] = i;
  };
  const n = raw.length;
  let i = 0;
  while (i < n) {
    let bestLen = 0, bestDist = 0;
    if (i + MIN_MATCH <= n) {
      const max = Math.min(MAX_MATCH, n - i);
      let j = head[hash(i)];
      for (let chain = CHAIN; j >= 0 && i - j <= WINDOW && chain > 0; chain--) {
        if (raw[j + bestLen] === raw[i + bestLen]) {
          let l = 0;
          while (l < max && raw[j + l] === raw[i + l]) l++;
          if (l > bestLen) {
            bestLen = l;
            bestDist = i - j;
            if (l === max) break;
          }
        }
        const p = prev[j & (WINDOW - 1)];
        if (p >= j) break;
        j = p;
      }
    }
    if (bestLen >= MIN_MATCH) {
      match(out, bestLen, bestDist);
      for (let k = 0; k < bestLen; k++) insert(i + k);
      i += bestLen;
    } else {
      literal(out, raw[i]);
      insert(i);
      i++;
    }
  }
  literal(out, 256); // the end of the block
  out.flush();
  const ad = adler32(raw);
  out.byte(ad >>> 24);
  out.byte((ad >>> 16) & 0xff);
  out.byte((ad >>> 8) & 0xff);
  out.byte(ad & 0xff);
  return out.buf.slice(0, out.len);
}

const paeth = (a: number, b: number, c: number) => {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** The rows with the PNG filter each compresses best at (the sum of the bytes as signed numbers, the usual measure). */
function filtered(p: Picture): Uint8Array {
  const { w, h, data } = p;
  const stride = w * 4;
  const raw = new Uint8Array(h * (stride + 1));
  const tries = [0, 1, 2, 3, 4].map(() => new Uint8Array(stride));
  for (let y = 0; y < h; y++) {
    const row = y * stride, up = row - stride;
    for (let x = 0; x < stride; x++) {
      const v = data[row + x];
      const a = x >= 4 ? data[row + x - 4] : 0;
      const b = y > 0 ? data[up + x] : 0;
      const c = x >= 4 && y > 0 ? data[up + x - 4] : 0;
      tries[0][x] = v;
      tries[1][x] = v - a;
      tries[2][x] = v - b;
      tries[3][x] = v - ((a + b) >>> 1);
      tries[4][x] = v - paeth(a, b, c);
    }
    let best = 0, bestSum = Infinity;
    for (let f = 0; f < 5; f++) {
      let s = 0;
      const t = tries[f];
      for (let x = 0; x < stride; x++) s += t[x] < 128 ? t[x] : 256 - t[x];
      if (s < bestSum) {
        bestSum = s;
        best = f;
      }
    }
    const o = y * (stride + 1);
    raw[o] = best;
    raw.set(tries[best], o + 1);
  }
  return raw;
}

export function encodePng(p: Picture): Uint8Array {
  const { w, h } = p;
  const idat = zlibDeflate(filtered(p));
  const chunks: Array<[string, Uint8Array]> = [
    ['IHDR', new Uint8Array([w >>> 24, (w >>> 16) & 255, (w >>> 8) & 255, w & 255, h >>> 24, (h >>> 16) & 255, (h >>> 8) & 255, h & 255, 8, 6, 0, 0, 0])],
    ['IDAT', idat],
    ['IEND', new Uint8Array(0)],
  ];
  const size = 8 + chunks.reduce((s, [, d]) => s + 12 + d.length, 0);
  const out = new Uint8Array(size);
  out.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  let o = 8;
  for (const [type, d] of chunks) {
    out[o] = d.length >>> 24;
    out[o + 1] = (d.length >>> 16) & 255;
    out[o + 2] = (d.length >>> 8) & 255;
    out[o + 3] = d.length & 255;
    for (let i = 0; i < 4; i++) out[o + 4 + i] = type.charCodeAt(i);
    out.set(d, o + 8);
    const c = crc32(out, o + 4, o + 8 + d.length);
    out[o + 8 + d.length] = c >>> 24;
    out[o + 9 + d.length] = (c >>> 16) & 255;
    out[o + 10 + d.length] = (c >>> 8) & 255;
    out[o + 11 + d.length] = c & 255;
    o += 12 + d.length;
  }
  return out;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Bytes in base64 (what a data URL carries; also the photo of the editor's assistant, T628). */
export function base64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    s += B64[(n >>> 18) & 63] + B64[(n >>> 12) & 63] + (i + 1 < bytes.length ? B64[(n >>> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
  }
  return s;
}

/** A picture as a data URL (what the model layer sends as an image). */
export const pngDataUrl = (p: Picture): string => `data:image/png;base64,${base64(encodePng(p))}`;
