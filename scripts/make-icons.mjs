// Draws the app icons as PNGs, with no dependencies: a white kettlebell with a
// bolt, a pale handle and a pale shaded side, on a sunset gradient.
// Run: node scripts/make-icons.mjs
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const SUNSET = [
  [0xff, 0xa2, 0x3a],
  [0xf2, 0x49, 0x5c],
];
const PALE = [0xff, 0xd9, 0xb0];
const CORAL = [0xf7, 0x66, 0x4f];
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

/** Rounded square that fills the canvas. */
const rounded = (r) => (X, Y) => {
  const dx = Math.max(Math.abs(X - 50) - (50 - r), 0);
  const dy = Math.max(Math.abs(Y - 50) - (50 - r), 0);
  return dx * dx + dy * dy <= r * r;
};
const full = () => true;

/** Turns an SVG path (absolute M, L, H, V, Q, C, Z) into a list of points. */
function flatten(d, steps = 24) {
  const points = [];
  let [x, y] = [0, 0];
  for (const [, cmd, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (args.match(/-?[\d.]+/g) ?? []).map(Number);
    if (cmd === 'Z') continue;
    if (cmd === 'H') n.push(y);
    if (cmd === 'V') n.unshift(x);
    const curve = [x, y, ...n];
    const count = cmd === 'Q' || cmd === 'C' ? steps : 1;
    for (let i = 1; i <= count; i++) {
      const t = i / count;
      const u = 1 - t;
      const at = (k) =>
        cmd === 'C'
          ? u ** 3 * curve[k] +
            3 * u * u * t * curve[k + 2] +
            3 * u * t * t * curve[k + 4] +
            t ** 3 * curve[k + 6]
          : cmd === 'Q'
            ? u * u * curve[k] + 2 * u * t * curve[k + 2] + t * t * curve[k + 4]
            : n[k];
      points.push([at(0), at(1)]);
    }
    [x, y] = points.at(-1);
  }
  return points;
}

/** Skips the costly test for points outside the shape's bounding box. */
function boxed(points, margin, test) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1] = [Math.min(...xs) - margin, Math.max(...xs) + margin];
  const [y0, y1] = [Math.min(...ys) - margin, Math.max(...ys) + margin];
  return (X, Y) => X >= x0 && X <= x1 && Y >= y0 && Y <= y1 && test(X, Y);
}

function fill(d) {
  const points = flatten(d);
  return boxed(points, 0, (X, Y) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if (yi > Y !== yj > Y && X < ((xj - xi) * (Y - yi)) / (yj - yi) + xi)
        inside = !inside;
    }
    return inside;
  });
}

/** A line along the path, with round caps and joins. */
function stroke(d, width) {
  const points = flatten(d);
  if (d.endsWith('Z')) points.push(points[0]);
  const r2 = (width / 2) ** 2;
  return boxed(points, width / 2, (X, Y) => {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const dx = points[i][0] - ax;
      const dy = points[i][1] - ay;
      const length2 = dx * dx + dy * dy || 1;
      const t = ((X - ax) * dx + (Y - ay) * dy) / length2;
      const k = Math.min(Math.max(t, 0), 1);
      if ((X - ax - k * dx) ** 2 + (Y - ay - k * dy) ** 2 <= r2) return true;
    }
    return false;
  });
}

// The same paths are in src/design-system/Logo.tsx.
const HANDLE = 'M37 47L33.5 34Q31 23 42 23H58Q69 23 66.5 34L63 47';
const BODY =
  'M50 39C66 39 74 50 74 60C74 69 69 75 64 78H36C31 75 26 69 26 60C26 50 34 39 50 39Z';
const SHADE = 'M61 36C69 50 68 68 56 80H80V36Z';
const BOLT = 'M53.5 49L42.5 62H49L46.5 71L57.5 58H51Z';

/** The mark's layers, from back to front. */
function mark({ body, pale, bolt }) {
  const inBody = fill(BODY);
  const inShade = fill(SHADE);
  return [
    { shape: stroke(HANDLE, 8.5), color: pale },
    { shape: inBody, color: body },
    { shape: (x, y) => inShade(x, y) && inBody(x, y), color: pale },
    { shape: fill(BOLT), color: bolt },
    { shape: stroke(BOLT, 1.5), color: bolt },
  ];
}

/* Rasteriser */

/**
 * Paints the layers in order. `scale` shrinks the art around the middle of
 * the canvas; background layers ignore it.
 */
function render(size, layers, { scale = 1, samples = 4 } = {}) {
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
          const x = 50 + (u - 50) / scale;
          const y = 50 + (v - 50) / scale;
          let color = null;
          for (const layer of layers) {
            const inside = layer.background
              ? layer.shape(u, v)
              : layer.shape(x, y);
            if (!inside) continue;
            if (layer.color === CLEAR) color = null;
            else if (typeof layer.color === 'function')
              color = layer.color(u, v);
            else color = layer.color;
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

// Android shows only the middle 72 of the 108 units of an adaptive icon.
const ADAPTIVE_SCALE = 72 / 108;

/** Diagonal gradient; `scale` is the part of the canvas that it spans. */
const sunset =
  (scale = 1) =>
  (u, v) => {
    const t = 0.5 + (u + v - 100) / 200 / scale;
    const k = Math.min(Math.max(t, 0), 1);
    return SUNSET[0].map((c, i) => c + (SUNSET[1][i] - c) * k);
  };
const background = (shape, scale) => ({
  shape,
  color: sunset(scale),
  background: true,
});
const colors = { body: WHITE, pale: PALE, bolt: CORAL };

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
  render(512, [background(rounded(22)), ...mark(colors)]),
);
// Android adaptive icon: the launcher crops both layers to its own shape, so
// the art and the whole gradient stay in the part that is always visible.
write(
  'adaptive-background.png',
  render(1024, [background(full, ADAPTIVE_SCALE)], { samples: 1 }),
);
write(
  'adaptive-foreground.png',
  render(1024, mark(colors), { scale: ADAPTIVE_SCALE }),
);
// Themed (monochrome) icon: one colour, with the bolt cut out.
write(
  'adaptive-monochrome.png',
  render(1024, mark({ body: WHITE, pale: WHITE, bolt: CLEAR }), {
    scale: ADAPTIVE_SCALE,
  }),
);
