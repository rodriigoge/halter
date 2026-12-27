import Svg, {
  ClipPath,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

// The Halter mark, the same drawing as the app icon (scripts/make-icons.mjs):
// a white kettlebell with a bolt, pale handle and shade, on a sunset gradient.

const PALE = '#FFD9B0';
const CORAL = '#F7664F';

const HANDLE = 'M37 47L33.5 34Q31 23 42 23H58Q69 23 66.5 34L63 47';
const BODY =
  'M50 39C66 39 74 50 74 60C74 69 69 75 64 78H36C31 75 26 69 26 60C26 50 34 39 50 39Z';
const SHADE = 'M61 36C69 50 68 68 56 80H80V36Z';
const BOLT = 'M53.5 49L42.5 62H49L46.5 71L57.5 58H51Z';

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      accessibilityRole="image"
      accessibilityLabel="Halter"
    >
      <Defs>
        <LinearGradient id="logo-sunset" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFA23A" />
          <Stop offset="1" stopColor="#F2495C" />
        </LinearGradient>
        <ClipPath id="logo-body">
          <Path d={BODY} />
        </ClipPath>
      </Defs>
      <Rect width={100} height={100} rx={26} fill="url(#logo-sunset)" />
      <Path
        d={HANDLE}
        fill="none"
        stroke={PALE}
        strokeWidth={8.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d={BODY} fill="#FFFFFF" />
      <Path d={SHADE} fill={PALE} clipPath="url(#logo-body)" />
      <Path
        d={BOLT}
        fill={CORAL}
        stroke={CORAL}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
