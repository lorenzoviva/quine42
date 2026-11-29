// The PNG the Artist looks at (T619): deflate for real, pure, and the sheet of the four sides of a complex or of a Gargantuan structure
// under the body the gates take (rule 9: the body stays bounded, the image comes under it).

import { describe, expect, it } from 'vitest';
import { inflateSync } from 'node:zlib';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles } from '../src/kernel/complex';
import { halved, VIEW_BYTES, views, type Checked } from '../src/kernel/agents/sculptor';
import { boxOf, classOf } from '../src/mj/classes';
import type { Grid3, PaletteEntry } from '../src/mj/engine';
import type { Picture } from '../src/mj/photo';
import { encodePng, zlibDeflate } from '../src/mj/png';
import { MAX_BODY } from '../server/geminiProxy';

/** The pixels of a PNG of ours read back with Node's zlib and the five filters undone. */
function decode(png: Uint8Array): Picture {
  const b = Buffer.from(png);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  const idat: Buffer[] = [];
  for (let o = 8; o < b.length; ) {
    const len = b.readUInt32BE(o);
    if (b.toString('latin1', o + 4, o + 8) === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * 4;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= 4 ? data[y * stride + x - 4] : 0;
      const up = y > 0 ? data[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? data[(y - 1) * stride + x - 4] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const pred = [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][f];
      data[y * stride + x] = (v + pred) & 255;
    }
  }
  return { w, h, data };
}

const noise = (n: number, seed = 1) => {
  const out = new Uint8Array(n);
  let s = seed;
  for (let i = 0; i < n; i++) out[i] = (s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 24;
  return out;
};

const urlBytes = (url: string) => Buffer.from(url.split(',')[1], 'base64');

describe('the PNG writer', () => {
  it('deflates what zlib inflates back, byte for byte', () => {
    const flat = new Uint8Array(200_000).fill(7);
    const runs = Uint8Array.from({ length: 100_000 }, (_, i) => (i >> 9) % 5);
    for (const raw of [new Uint8Array(0), Uint8Array.of(1), Uint8Array.of(1, 2), flat, runs, noise(70_000)]) {
      expect(Buffer.compare(inflateSync(zlibDeflate(raw)), Buffer.from(raw))).toBe(0);
    }
    expect(zlibDeflate(flat).length).toBeLessThan(2_000);
  });

  it('a picture comes back as it was, and flat bands weigh little', () => {
    const w = 301, h = 97;
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data.set(i % w < 150 ? [112, 150, 84, 255] : [(i * 7) & 255, i & 255, (i >> 3) & 255, 255], i * 4);
    const pic = { w, h, data };
    expect(decode(encodePng(pic))).toEqual(pic);
    const random = { w, h, data: new Uint8ClampedArray(noise(w * h * 4, 9)) };
    expect(decode(encodePng(random))).toEqual(random);
    const bands = { w: 1000, h: 400, data: new Uint8ClampedArray(1000 * 400 * 4) };
    for (let i = 0; i < 1000 * 400; i++) bands.data.set(i % 1000 < 500 ? [200, 80, 40, 255] : [40, 80, 200, 255], i * 4);
    expect(encodePng(bands).length).toBeLessThan(bands.data.length / 100);
  });

  it('a halved picture is the mean of its four pixels', () => {
    const p = { w: 2, h: 2, data: new Uint8ClampedArray([0, 0, 0, 255, 100, 0, 0, 255, 0, 200, 0, 255, 100, 200, 4, 255]) };
    expect([...halved(p).data]).toEqual([50, 100, 1, 255]);
  });
});

describe('the sheet the Artist looks at stays under the gates', () => {
  const checked = (grid: Grid3, palette: Record<string, PaletteEntry>) => ({ xml: '', result: { grid }, model: { program: { palette } } }) as unknown as Checked;

  it('under half the body of a gate', () => {
    expect(VIEW_BYTES).toBeLessThanOrEqual(MAX_BODY / 2);
  });

  it('a complex: the four sides of the lot of aurora', () => {
    const mod = complexModules(bundledFiles).find((m) => m.setting === 'aurora')!;
    const r = buildComplex(mod, moduleFiles(bundledFiles, mod.dir), 'lot', 1);
    const url = views(checked(r.grid, r.palette));
    expect(url.length).toBeLessThanOrEqual(VIEW_BYTES);
    // Stored, the sheet of a complex was several megabytes (the 413 of T596); compressed, a fraction of the cap.
    const png = urlBytes(url);
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    expect(w * h * 4).toBeGreaterThan(2 * MAX_BODY);
    expect(url.length).toBeLessThan(VIEW_BYTES / 4);
  }, 120_000);

  it('a Gargantuan structure of many colours, every voxel its own: halved until it is under', () => {
    const [X, Y, Z] = boxOf(classOf('structure')!, 'gargantuan');
    const alphabet = ['.', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const colours = ['#a04030', '#3060a0', '#d0c060', '#40a050', '#806040', '#c0c0c0', '#202020', '#e080c0'];
    const palette: Record<string, PaletteEntry> = Object.fromEntries(alphabet.slice(1).map((c, i) => [c, { color: colours[i] }]));
    const cells = new Uint8Array(X * Y * Z);
    const rnd = noise(X * Y * Z, 5);
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const top = 8 + (((x >> 5) * 31 + (y >> 5) * 17) % 9) * 16;
        for (let z = 0; z < Math.min(Z, top); z++) cells[x + y * X + z * X * Y] = 1 + (rnd[x + y * X + z * X * Y] & 7);
      }
    const grid = { X, Y, Z, cells, alphabet, log: [], epoch: 0 } as unknown as Grid3;
    const url = views(checked(grid, palette));
    expect(url.length).toBeLessThanOrEqual(VIEW_BYTES);
    // Stored at its own size the sheet is over 4000 pixels wide: noise every voxel does not compress, so it is halved, and still looked at.
    expect(urlBytes(url).readUInt32BE(16)).toBeGreaterThan(400);
    expect(urlBytes(url).readUInt32BE(16)).toBeLessThan(2000);
  }, 300_000);
});
