import Svg, { G, Rect } from 'react-native-svg';

// The Halter mark, the same drawing as the app icon (scripts/make-icons.mjs):
// a lavender workout card with a lime dumbbell in front, cut apart by an
// outline in the background colour.

const BG = '#17181B';
const LIME = '#D4F54A';
const LAVENDER = '#DCD6FB';

const LINES = [
  [31, 30, 20],
  [31, 40, 28],
  [31, 50, 16],
] as const;

// x, y, width, height of each dumbbell piece, painted in this order.
const DUMBBELL = [
  [36, 63, 48, 6],
  [42, 51, 8, 30],
  [70, 51, 8, 30],
  [34, 57, 6, 18],
  [80, 57, 6, 18],
] as const;

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessibilityRole="image"
      accessibilityLabel="Halter"
    >
      <Rect width={100} height={100} rx={22} fill={BG} />
      <G transform="translate(-4 -2)">
        <G transform="rotate(-10 46 46)">
          <Rect x={24} y={20} width={44} height={54} rx={8} fill={LAVENDER} />
          {LINES.map(([x, y, w]) => (
            <Rect key={y} x={x} y={y} width={w} height={5} rx={2.5} fill={BG} />
          ))}
        </G>
        <G transform="rotate(-30 60 66)">
          {DUMBBELL.map(([x, y, w, h]) => (
            <G key={`${x}-${y}`}>
              <Rect
                x={x - 2}
                y={y - 2}
                width={w + 4}
                height={h + 4}
                rx={5}
                fill={BG}
              />
              <Rect x={x} y={y} width={w} height={h} rx={3} fill={LIME} />
            </G>
          ))}
        </G>
      </G>
    </Svg>
  );
}
