import { View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import type { MuscleGroup } from '../features/exercises/catalog';
import { useColors } from './theme';
import { space } from './tokens';

// Front and back figures drawn for Halter (layout v1): each muscle is its
// own shape, separated by thin lines in the canvas color. Selected groups
// light up in orange. Only the left half is drawn; the right is its mirror.

type Part = { d: string; group: MuscleGroup | null };

const SILHOUETTE =
  'M100 58 L88 58 C76 64 60 68 50 76 C42 84 39 98 41 110 C37 128 37 144 39 152 ' +
  'C33 170 29 186 27 198 L41 201 C47 187 53 171 59 153 C62 141 62 129 63 118 ' +
  'C64 142 65 168 65 190 C57 214 55 250 61 286 C63 294 66 300 68 302 ' +
  'C64 334 66 364 70 396 L88 398 C90 362 92 330 88 304 C94 280 98 250 99 216 L100 216 Z';

const DELTOID =
  'M62 74 C50 76 44 88 44 104 C48 100 54 96 60 96 C64 88 66 80 70 76 Z';
const UPPER_ARM =
  'M46 106 C42 118 40 132 42 146 C48 150 54 148 58 142 C60 128 60 114 58 100 C54 100 50 102 46 106 Z';
const FOREARM =
  'M42 150 C36 166 32 182 30 196 L40 198 C46 184 52 168 56 150 C50 153 46 153 42 150 Z';

const FRONT: Part[] = [
  { d: 'M88 60 C80 66 70 70 62 74 L88 72 Z', group: 'costas' },
  { d: DELTOID, group: 'ombros' },
  {
    d: 'M68 78 L99 78 L99 110 C88 116 74 114 64 104 C62 96 64 86 68 78 Z',
    group: 'peito',
  },
  { d: UPPER_ARM, group: 'biceps' },
  { d: FOREARM, group: null },
  {
    d: 'M66 110 C72 116 80 118 85 118 L85 178 C78 172 70 160 66 146 C64 134 64 120 66 110 Z',
    group: 'abdomen',
  },
  {
    d: 'M90 117 H96 A3 3 0 0 1 99 120 V130 A3 3 0 0 1 96 133 H90 A3 3 0 0 1 87 130 V120 A3 3 0 0 1 90 117 Z',
    group: 'abdomen',
  },
  {
    d: 'M90 135 H96 A3 3 0 0 1 99 138 V148 A3 3 0 0 1 96 151 H90 A3 3 0 0 1 87 148 V138 A3 3 0 0 1 90 135 Z',
    group: 'abdomen',
  },
  {
    d: 'M90 153 H96 A3 3 0 0 1 99 156 V166 A3 3 0 0 1 96 169 H90 A3 3 0 0 1 87 166 V156 A3 3 0 0 1 90 153 Z',
    group: 'abdomen',
  },
  { d: 'M87 171 L99 171 L99 204 C94 200 90 192 87 184 Z', group: 'abdomen' },
  {
    d: 'M66 190 C58 214 56 244 60 272 C64 280 70 284 74 282 C72 254 74 226 80 200 Z',
    group: 'pernas',
  },
  {
    d: 'M80 196 C76 226 74 256 76 284 C82 290 90 288 92 282 C94 254 94 226 90 200 Z',
    group: 'pernas',
  },
  { d: 'M90 198 L99 206 L99 244 C96 238 93 222 91 208 Z', group: 'pernas' },
  {
    d: 'M70 302 C66 330 68 362 72 392 L80 392 C82 362 84 332 84 306 Z',
    group: 'pernas',
  },
  {
    d: 'M85 306 C92 322 93 348 88 378 L84 392 C84 362 86 332 85 306 Z',
    group: 'pernas',
  },
];

const BACK: Part[] = [
  { d: 'M100 56 C94 62 86 68 66 76 C78 82 90 96 100 124 Z', group: 'costas' },
  { d: DELTOID, group: 'ombros' },
  {
    d: 'M70 82 C80 86 88 96 93 108 L84 112 C76 104 70 96 68 88 Z',
    group: 'costas',
  },
  {
    d: 'M66 98 C68 120 74 140 86 158 L99 168 L99 128 C92 120 84 116 78 112 C72 108 68 104 66 98 Z',
    group: 'costas',
  },
  {
    d: 'M90 142 L99 132 L99 186 L92 186 C90 170 89 156 90 142 Z',
    group: 'costas',
  },
  { d: UPPER_ARM, group: 'triceps' },
  { d: FOREARM, group: null },
  {
    d: 'M68 188 C72 180 86 178 99 184 L99 224 C88 230 74 228 68 218 C64 208 64 196 68 188 Z',
    group: 'pernas',
  },
  {
    d: 'M66 226 C64 250 66 270 72 288 L84 290 C86 268 86 248 84 230 C78 232 72 230 66 226 Z',
    group: 'pernas',
  },
  {
    d: 'M86 230 C90 252 92 270 90 288 L96 286 C98 266 99 246 98 230 C94 232 90 232 86 230 Z',
    group: 'pernas',
  },
  {
    d: 'M70 300 C64 316 64 336 70 352 C74 358 80 356 82 350 C84 334 84 316 82 302 Z',
    group: 'pernas',
  },
  {
    d: 'M84 302 C92 312 94 334 90 352 C88 356 86 354 85 350 C86 334 86 316 84 302 Z',
    group: 'pernas',
  },
  {
    d: 'M72 356 C72 372 74 386 76 396 L86 396 C86 382 86 368 86 356 Z',
    group: null,
  },
];

/** One body figure; `viewBox` crops it to a region. */
function Figure({
  parts,
  selected,
  onToggle,
  width,
  viewBox = '20 8 160 405',
  outline,
}: {
  parts: Part[];
  selected: ReadonlySet<MuscleGroup>;
  onToggle?: (group: MuscleGroup) => void;
  width: number;
  viewBox?: string;
  /** Gap between the muscles: the colour behind the figure. */
  outline?: string;
}) {
  const colors = useColors();
  const fill = (group: MuscleGroup | null) => {
    if (!group) return colors.muscleOff;
    if (selected.has(group)) return colors.accent;
    return colors.muscleOff;
  };
  const half = (
    <>
      {parts.map((p, i) => (
        <Path
          key={i}
          d={p.d}
          fill={fill(p.group)}
          stroke={outline ?? colors.canvas}
          strokeWidth={1.6}
          strokeLinejoin="round"
          onPress={
            onToggle && p.group
              ? () => onToggle(p.group as MuscleGroup)
              : undefined
          }
        />
      ))}
      <Ellipse cx={34} cy={211} rx={7} ry={13} fill={colors.bodySkin} />
      <Ellipse cx={80} cy={294} rx={10} ry={8} fill={colors.bodySkin} />
      <Ellipse cx={78} cy={406} rx={11} ry={8} fill={colors.bodySkin} />
    </>
  );
  const [, , boxWidth, boxHeight] = viewBox.split(' ').map(Number);
  return (
    <Svg
      width={width}
      height={(width * boxHeight) / boxWidth}
      viewBox={viewBox}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={SILHOUETTE} fill={colors.bodyBase} />
      <G transform="matrix(-1 0 0 1 200 0)">
        <Path d={SILHOUETTE} fill={colors.bodyBase} />
      </G>
      <Ellipse cx={100} cy={34} rx={17} ry={21} fill={colors.bodySkin} />
      <Rect x={88} y={50} width={24} height={16} fill={colors.bodySkin} />
      {half}
      <G transform="matrix(-1 0 0 1 200 0)">{half}</G>
    </Svg>
  );
}

/** Where each muscle group shows best: the figure and the crop. */
const CROPS: Record<MuscleGroup, { parts: Part[]; viewBox: string }> = {
  peito: { parts: FRONT, viewBox: '38 58 124 84' },
  ombros: { parts: FRONT, viewBox: '38 58 124 84' },
  biceps: { parts: FRONT, viewBox: '30 74 140 95' },
  abdomen: { parts: FRONT, viewBox: '34 104 132 90' },
  costas: { parts: BACK, viewBox: '38 58 124 84' },
  triceps: { parts: BACK, viewBox: '30 74 140 95' },
  pernas: { parts: FRONT, viewBox: '38 186 124 84' },
};

/** Small picture of one muscle group, highlighted on the body. */
export function MuscleThumb({
  group,
  width,
  outline,
}: {
  group: MuscleGroup;
  width: number;
  outline?: string;
}) {
  const crop = CROPS[group];
  return (
    <Figure
      parts={crop.parts}
      viewBox={crop.viewBox}
      selected={new Set([group])}
      width={width}
      outline={outline}
    />
  );
}

/**
 * Front and back figures with the `selected` groups in orange. Tapping a
 * muscle calls onToggle.
 */
export function BodyMap({
  selected,
  onToggle,
  width = 140,
  gap = space.xl,
  outline,
}: {
  selected: ReadonlySet<MuscleGroup>;
  onToggle?: (group: MuscleGroup) => void;
  width?: number;
  gap?: number;
  outline?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
      {[FRONT, BACK].map((parts, i) => (
        <Figure
          key={i}
          parts={parts}
          selected={selected}
          onToggle={onToggle}
          width={width}
          outline={outline}
        />
      ))}
    </View>
  );
}
