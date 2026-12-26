import Svg, { G, Rect } from 'react-native-svg';

// The Halter mark, the same drawing as the app icon (scripts/make-icons.mjs):
// an "H" that is also a dumbbell, orange plates and bar with lavender collars.

const BG = '#17181B';
const ORANGE = '#FF8A1F';
const LAVENDER = '#DCD6FB';

// x, y, width, height, radius of each piece.
const COLLARS = [
  [12, 36, 6, 28, 3],
  [82, 36, 6, 28, 3],
] as const;
const H = [
  [20, 22, 17, 56, 8],
  [63, 22, 17, 56, 8],
  [35, 45, 30, 10, 4],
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
      <Rect width={100} height={100} rx={26} fill={BG} />
      <G transform="translate(6 6) scale(0.88)">
        {COLLARS.map(([x, y, w, h, r]) => (
          <Rect
            key={x}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={r}
            fill={LAVENDER}
          />
        ))}
        {H.map(([x, y, w, h, r]) => (
          <Rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={r}
            fill={ORANGE}
          />
        ))}
      </G>
    </Svg>
  );
}
