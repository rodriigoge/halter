// Draws the app icons as PNGs, with no dependencies: a lavender workout
// card ("ficha") with a lime dumbbell in front, on a dark background. Pieces
// are cut apart by an outline in the background colour, as in Contta's icon.
// Run: node scripts/make-icons.mjs
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0x17, 0x18, 0x1b];
const LIME = [0xd4, 0xf5, 0x4a];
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
const any = (shapes) => (x, y) => shapes.some((s) => s(x, y));
const full = () => true;

const OUTLINE = 2; // half of the 4-unit cut-out stroke

// The ficha: a card tilted -10° with three list lines.
const CARD = [24, 20, 44, 54, 8, -10, 46, 46];
const LINES = [
  [31, 30, 20, 5, 2.5],
  [31, 40, 28, 5, 2.5],
  [31, 50, 16, 5, 2.5],
].map(([x, y, w, h, r]) => rect(x, y, w, h, r, -10, 46, 46));

// The dumbbell tilted -30° around (60, 66), painted piece by piece.
const DUMBBELL = [
  [36, 63, 48, 6, 3],
  [42, 51, 8, 30, 3],
  [70, 51, 8, 30, 3],
  [34, 57, 6, 18, 3],
  [80, 57, 6, 18, 3],
];
const piece = ([x, y, w, h, r], grow = 0) =>
  rect(x, y, w, h, r, -30, 60, 66, grow);

/** The mark's layers; `cut` paints the cut-outs (background or clear). */
function mark({ card, bell, cut }) {
  const layers = [
    { shape: rect(...CARD), color: card },
    { shape: any(LINES), color: cut },
  ];
  for (const p of DUMBBELL) {
    layers.push({ shape: piece(p, OUTLINE), color: cut });
    layers.push({ shape: piece(p), color: bell });
  }
  return layers;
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
  { scale = 1, offset = [-4, -2], samples = 4 } = {},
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
const colors = { card: LAVENDER, bell: LIME, cut: BG };

const dir = new URL('../assets/icon/', import.meta.url);
mkdirSync(dir, { recursive: true });
const write = (name, data) => {
  writeFileSync(new URL(name, dir), data);
  console.log(`assets/icon/${name}`);
};

// iOS / legacy icon: full square, the system rounds the corners.
write('icon.png', render(1024, [background(full), ...mark(colors)]));
// Splash: the icon as a rounded square on the dark splash background.
write(
  'splash-icon.png',
  render(512, [background(rect(0, 0, 100, 100, 22)), ...mark(colors)]),
);
// Android adaptive icon: the background colour comes from app.json and the
// launcher may crop it to a circle, so the art shrinks into the safe zone.
write('adaptive-foreground.png', render(1024, mark(colors), { scale: 0.8 }));
// Themed (monochrome) icon: one colour, the cut-outs become transparent.
write(
  'adaptive-monochrome.png',
  render(1024, mark({ card: WHITE, bell: WHITE, cut: CLEAR }), {
    scale: 0.8,
  }),
);
