import { Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { monthName, parseISODate, toISODate } from '../shared/dates';
import { useColors } from './theme';
import { type } from './tokens';

/** Dots for every day of a month; trained days in orange, today in ink. */
export function MonthDots({
  year,
  month,
  trained,
  today,
}: {
  year: number;
  month: number;
  trained: ReadonlySet<string>;
  today: string;
}) {
  const colors = useColors();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // weeks start on Monday
  const days = new Date(year, month + 1, 0).getDate();
  const cells: { key: string; color: string }[] = [];
  for (let i = 0; i < offset; i++)
    cells.push({ key: `pad${i}`, color: 'transparent' });
  for (let d = 1; d <= days; d++) {
    const iso = toISODate(new Date(year, month, d));
    cells.push({
      key: iso,
      color: trained.has(iso)
        ? colors.accent
        : iso === today
          ? colors.ink
          : colors.track,
    });
  }
  const count = [...trained].filter((d) => {
    const date = parseISODate(d);
    return date.getFullYear() === year && date.getMonth() === month;
  }).length;
  return (
    <View
      style={{ gap: 10 }}
      accessible
      accessibilityLabel={`${monthName(month)}: ${count} ${count === 1 ? 'treino' : 'treinos'}`}
    >
      <Text style={[type.small, { color: colors.inkSecondary }]}>
        {monthName(month)}
      </Text>
      <View
        style={{
          width: 7 * 14 + 6 * 6,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        {cells.map((c) => (
          <View
            key={c.key}
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: c.color,
            }}
          />
        ))}
      </View>
    </View>
  );
}

/** Thin vertical pills over a track; the highlighted one carries the colour. */
export function PillBars({
  values,
  labels,
  highlight,
  color,
  height = 96,
  max = Math.max(...values),
  showValues = false,
}: {
  values: number[];
  labels?: string[];
  /** Index of the coloured bar; the others stay grey. */
  highlight: number;
  color: string;
  height?: number;
  max?: number;
  showValues?: boolean;
}) {
  const colors = useColors();
  const thickness = 10;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {values.map((v, i) => {
        const on = i === highlight;
        const text = String(v).replace('.', ',');
        return (
          <View
            key={i}
            accessible={Boolean(labels)}
            accessibilityLabel={labels ? `${labels[i]}: ${text}` : undefined}
            style={{ flex: 1, alignItems: 'center', gap: 8 }}
          >
            {showValues ? (
              <Text
                style={[
                  type.captionStrong,
                  { color: on ? colors.ink : colors.inkSecondary },
                ]}
              >
                {text}
              </Text>
            ) : null}
            <View
              style={{
                width: thickness,
                height,
                borderRadius: thickness / 2,
                backgroundColor: colors.track,
                justifyContent: 'flex-end',
              }}
            >
              <View
                style={{
                  height:
                    v > 0 && max > 0
                      ? Math.max(thickness, (v / max) * height)
                      : 0,
                  borderRadius: thickness / 2,
                  backgroundColor: on ? color : colors.muscleOff,
                }}
              />
            </View>
            {labels ? (
              <Text
                numberOfLines={1}
                style={[
                  type.caption,
                  {
                    fontSize: 10,
                    letterSpacing: -0.2,
                    color: on ? colors.ink : colors.inkSecondary,
                  },
                ]}
              >
                {labels[i]}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Smooth line over a fading area; the last point is marked. */
export function AreaChart({
  values,
  width,
  height = 120,
  color,
}: {
  values: number[];
  width: number;
  height?: number;
  color: string;
}) {
  const colors = useColors();
  if (values.length < 2 || width <= 0) return null;
  const pad = 12;
  const max = Math.max(...values);
  const span = max - Math.min(...values) || 1;
  const points = values.map((v, i) => ({
    x: 8 + (i * (width - 16)) / (values.length - 1),
    y: pad + ((max - v) / span) * (height - pad * 2 - 8),
  }));
  const line = points.reduce((path, p, i) => {
    if (i === 0) return `M${p.x} ${p.y}`;
    const before = points[i - 1];
    const middle = (before.x + p.x) / 2;
    return `${path} C${middle} ${before.y} ${middle} ${p.y} ${p.x} ${p.y}`;
  }, '');
  const end = points[points.length - 1];
  return (
    <Svg width={width} height={height} accessibilityElementsHidden>
      <Defs>
        <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.32} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {[0.2, 0.5, 0.8].map((y) => (
        <Line
          key={y}
          x1={0}
          x2={width}
          y1={height * y}
          y2={height * y}
          stroke={colors.surfaceBorder}
          strokeDasharray="4 6"
        />
      ))}
      <Path
        d={`${line} L${end.x} ${height} L8 ${height} Z`}
        fill="url(#area)"
      />
      <Path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle
        cx={end.x}
        cy={end.y}
        r={5.5}
        fill={color}
        stroke={colors.surface}
        strokeWidth={3}
      />
    </Svg>
  );
}
