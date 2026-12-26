// Draws the app icons as PNGs, with no dependencies: an "H" that is also a
// dumbbell (orange plates for the legs, the bar as the crossbar) with lavender
// collars on the outside, on a dark background.
// Run: node scripts/make-icons.mjs
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x17, 0x18, 0x1b];
const ORANGE = [0xff, 0x8a, 0x1f];
const LAVENDER = [0xdc, 0xd6, 0xfb];
const WHITE = [0xff, 0xff, 0xff];
const CLEAR = 'clear';

/* PNG encoding */

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (kind, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(kind, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
function png(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* Shapes, in a 0..100 design space */

/** Rounded rectangle (x, y, w, h, r), rotated `deg` around (px, py). */
function rect(x, y, w, h, r, deg = 0, px = 0, py = 0, grow = 0) {
  const a = (-deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const hw = w / 2 + grow;
  const hh = h / 2 + grow;
  const rr = r + grow;
  return (X, Y) => {
    const dx0 = X - px;
    const dy0 = Y - py;
    const ux = px + dx0 * cos - dy0 * sin;
    const uy = py + dx0 * sin + dy0 * cos;
    const dx = Math.max(Math.abs(ux - cx) - (hw - rr), 0);
    const dy = Math.max(Math.abs(uy - cy) - (hh - rr), 0);
    return dx * dx + dy * dy <= rr * rr;
  };
}
const full = () => true;

// x, y, width, height, radius in the 0..100 design space.
const PLATES = [
  [20, 22, 17, 56, 8],
  [63, 22, 17, 56, 8],
];
const BAR = [35, 45, 30, 10, 4];
const COLLARS = [
  [12, 36, 6, 28, 3],
  [82, 36, 6, 28, 3],
];

/** The mark's layers: orange "H" (plates and bar) and lavender collars. */
function mark({ h, collar }) {
  return [
    ...COLLARS.map((c) => ({ shape: rect(...c), color: collar })),
    ...PLATES.map((p) => ({ shape: rect(...p), color: h })),
    { shape: rect(...BAR), color: h },
  ];
}

/* Rasteriser */

/**
 * Paints the layers in order. `scale` shrinks the art around the middle of
 * the canvas; `offset` moves it (the art sits a little right of and below
 * centre in the design space). Background layers ignore both.
 */
function render(
  size,
  layers,
  { scale = 1, offset = [0, 0], samples = 4 } = {},
) {
  const out = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = ((px + (sx + 0.5) / samples) / size) * 100;
          const v = ((py + (sy + 0.5) / samples) / size) * 100;
          const x = 50 + (u - 50) / scale - offset[0];
          const y = 50 + (v - 50) / scale - offset[1];
          let color = null;
          for (const layer of layers) {
            const inside = layer.background
              ? layer.shape(u, v)
              : layer.shape(x, y);
            if (inside) color = layer.color === CLEAR ? null : layer.color;
          }
          if (color) {
            r += color[0];
            g += color[1];
            b += color[2];
            a += 1;
          }
        }
      }
      const i = (py * size + px) * 4;
      out[i] = a ? Math.round(r / a) : 0;
      out[i + 1] = a ? Math.round(g / a) : 0;
      out[i + 2] = a ? Math.round(b / a) : 0;
      out[i + 3] = Math.round((a / (samples * samples)) * 255);
    }
  }
  return png(size, out);
}

const background = (shape) => ({ shape, color: BG, background: true });
// The mark takes about two thirds of the square's width, with room around it.
const MARK_SCALE = 0.88;
// Android shows only the middle 72 of the 108 units of an adaptive icon.
const ADAPTIVE_SCALE = MARK_SCALE * (72 / 108);
const colors = { h: ORANGE, collar: LAVENDER };

const dir = new URL('../assets/icon/', import.meta.url);
mkdirSync(dir, { recursive: true });
const write = (name, data) => {
  writeFileSync(new URL(name, dir), data);
  console.log(`assets/icon/${name}`);
};

// iOS / legacy icon: full square, the system rounds the corners.
write(
  'icon.png',
  render(1024, [background(full), ...mark(colors)], { scale: MARK_SCALE }),
);
// Splash: the icon as a rounded square on the dark splash background.
write(
  'splash-icon.png',
  render(512, [background(rect(0, 0, 100, 100, 22)), ...mark(colors)], {
    scale: MARK_SCALE,
  }),
);
// Android adaptive icon: the background colour comes from app.json and the
// launcher may crop it to a circle, so the art stays in the safe zone.
write(
  'adaptive-foreground.png',
  render(1024, mark(colors), { scale: ADAPTIVE_SCALE }),
);
// Themed (monochrome) icon: the whole mark in one colour.
write(
  'adaptive-monochrome.png',
  render(1024, mark({ h: WHITE, collar: WHITE }), { scale: ADAPTIVE_SCALE }),
);
