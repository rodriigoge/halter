import { Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { monthName, parseISODate, toISODate } from '../shared/dates';
import { useColors } from './theme';
import { type } from './tokens';

/** Dots for every day of a month; trained days in lime, today in ink. */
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
  const cells: { key: string; color: string | null }[] = [];
  for (let i = 0; i < offset; i++) cells.push({ key: `pad${i}`, color: null });
  for (let d = 1; d <= days; d++) {
    const iso = toISODate(new Date(year, month, d));
    cells.push({
      key: iso,
      color: trained.has(iso)
        ? colors.accent
        : iso === today
          ? colors.ink
          : iso > today
            ? colors.surfaceMuted
            : colors.muscleOff,
    });
  }
  const count = [...trained].filter((d) => {
    const date = parseISODate(d);
    return date.getFullYear() === year && date.getMonth() === month;
  }).length;
  return (
    <View
      style={{ alignItems: 'center', gap: 10 }}
      accessible
      accessibilityLabel={`${monthName(month)}: ${count} ${count === 1 ? 'treino' : 'treinos'}`}
    >
      <Text style={[type.label, { color: colors.ink }]}>
        {monthName(month)}
      </Text>
      <View
        style={{
          width: 7 * 12 + 6 * 8,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        {cells.map((c) => (
          <View
            key={c.key}
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: c.color ?? 'transparent',
            }}
          />
        ))}
      </View>
    </View>
  );
}

/** Horizontal bars, one row per label. */
export function BarRows({
  rows,
  max,
}: {
  rows: { label: string; value: number; color: string }[];
  max?: number;
}) {
  const colors = useColors();
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r) => (
        <View
          key={r.label}
          accessible
          accessibilityLabel={`${r.label}: ${r.value}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
        >
          <Text style={[type.small, { color: colors.ink, width: 82 }]}>
            {r.label}
          </Text>
          <View
            style={{
              flex: 1,
              height: 14,
              borderRadius: 7,
              backgroundColor: colors.surfaceMuted,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${(r.value / top) * 100}%`,
                height: '100%',
                borderRadius: 7,
                backgroundColor: r.color,
              }}
            />
          </View>
          <Text
            style={[
              type.smallStrong,
              { color: colors.ink, width: 26, textAlign: 'right' },
            ]}
          >
            {r.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Simple line with dots; the last point is hollow. Values left to right. */
export function LineChart({
  values,
  width,
  height = 70,
  color,
  background,
}: {
  values: number[];
  width: number;
  height?: number;
  color: string;
  background: string;
}) {
  if (values.length === 0 || width <= 0) return null;
  const pad = 6;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) =>
    values.length === 1
      ? width / 2
      : pad + (i * (width - 2 * pad)) / (values.length - 1);
  const y = (v: number) => pad + ((max - v) / span) * (height - 2 * pad);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  return (
    <Svg width={width} height={height} accessibilityElementsHidden>
      <Polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {values.map((v, i) =>
        i === values.length - 1 ? (
          <Circle
            key={i}
            cx={x(i)}
            cy={y(v)}
            r={5}
            fill={background}
            stroke={color}
            strokeWidth={2.5}
          />
        ) : (
          <Circle key={i} cx={x(i)} cy={y(v)} r={4} fill={color} />
        ),
      )}
    </Svg>
  );
}

/** Legend dot with a label. */
export function Legend({ color, label }: { color: string; label: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View
        style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }}
      />
      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        {label}
      </Text>
    </View>
  );
}
