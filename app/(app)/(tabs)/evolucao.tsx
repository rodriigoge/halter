import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BarRows, LineChart } from '../../../src/design-system/charts';
import {
  BigNumber,
  Card,
  Chip,
  EmptyState,
  Screen,
  SectionHeader,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { radii, space, type } from '../../../src/design-system/tokens';
import {
  addDays,
  dayMonth,
  daysBetween,
  today,
} from '../../../src/shared/dates';
import {
  exerciseById,
  GROUP_COLOR,
  GROUPS,
} from '../../../src/features/exercises/catalog';
import {
  formatKg,
  formatVolume,
  personalRecords,
  sessionsBetween,
  setsByGroup,
  setsOf,
  volumeKg,
} from '../../../src/features/workouts/stats';
import { useWorkouts } from '../../../src/features/workouts/WorkoutProvider';

type Period = '4s' | '3m' | '1a' | 'tudo';
const PERIODS: { id: Period; label: string; days: number | null }[] = [
  { id: '4s', label: '4 semanas', days: 28 },
  { id: '3m', label: '3 meses', days: 91 },
  { id: '1a', label: '1 ano', days: 365 },
  { id: 'tudo', label: 'Tudo', days: null },
];

export default function Evolucao() {
  const colors = useColors();
  const w = useWorkouts();
  const [period, setPeriod] = useState<Period>('4s');
  const [chartWidth, setChartWidth] = useState(0);

  const view = useMemo(() => {
    const to = today();
    const days = PERIODS.find((p) => p.id === period)!.days;
    const from = days === null ? '0000-01-01' : addDays(to, -(days - 1));
    const sessions = sessionsBetween(w.sessions, from, to);
    const sets = setsOf(w.sets, sessions);
    const weights = [...w.weights]
      .filter((x) => x.date >= from && x.date <= to)
      .sort((a, b) => a.date.localeCompare(b.date));
    const first = sessions.reduce<string | null>(
      (min, s) => (min === null || s.date < min ? s.date : min),
      null,
    );
    const span = days ?? (first ? daysBetween(first, to) + 1 : 7);
    const weeks = Math.max(1, span / 7);
    const byGroup = setsByGroup(sets);
    const records = personalRecords({ sessions, sets }).slice(0, 8);
    return { sessions, sets, weights, weeks, byGroup, records };
  }, [w.sessions, w.sets, w.weights, period]);

  const volume = formatVolume(volumeKg(view.sets));
  const firstWeight = view.weights[0];
  const lastWeight = view.weights[view.weights.length - 1];
  const delta =
    firstWeight && lastWeight ? lastWeight.weightKg - firstWeight.weightKg : 0;
  const hasData = w.sessions.length > 0 || w.weights.length > 0;

  return (
    <Screen
      refreshing={w.status === 'loading'}
      onRefresh={() => void w.reload()}
    >
      <Text
        accessibilityRole="header"
        style={[type.screenTitle, { color: colors.ink }]}
      >
        Evolução
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PERIODS.map((p) => (
          <Chip
            key={p.id}
            label={p.label}
            selected={period === p.id}
            onPress={() => setPeriod(p.id)}
          />
        ))}
      </View>

      {!hasData ? (
        <EmptyState
          title="Ainda sem registros"
          message="Conclua um treino ou registre seu peso no Perfil para ver a evolução."
        />
      ) : null}

      <Card style={{ gap: space.md }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <View style={{ gap: 4 }}>
            <Text style={[type.small, { color: colors.inkSecondary }]}>
              Peso corporal
            </Text>
            <BigNumber
              value={lastWeight ? formatKg(lastWeight.weightKg, false) : '—'}
              unit={lastWeight ? 'kg' : undefined}
            />
          </View>
          {view.weights.length > 1 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                height: 28,
                borderRadius: 14,
                backgroundColor: colors.surfaceMuted,
              }}
            >
              <Icon
                name={delta <= 0 ? 'arrowDown' : 'arrowUp'}
                size={14}
                color={colors.ink}
              />
              <Text style={[type.captionStrong, { color: colors.ink }]}>
                {`${Math.abs(delta).toFixed(1).replace('.', ',')} kg`}
              </Text>
            </View>
          ) : null}
        </View>
        <View onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
          {view.weights.length > 1 ? (
            <LineChart
              values={view.weights.map((x) => x.weightKg)}
              width={chartWidth}
              height={90}
              color={colors.accentInk}
              background={colors.surface}
            />
          ) : (
            <Text style={[type.caption, { color: colors.inkSecondary }]}>
              {view.weights.length === 1
                ? `Um registro em ${dayMonth(view.weights[0].date)}. Registre mais para ver a linha.`
                : 'Sem pesagens neste período.'}
            </Text>
          )}
        </View>
        {view.weights.length > 1 ? (
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            <Text style={[type.caption, { color: colors.inkSecondary }]}>
              {dayMonth(firstWeight.date)}
            </Text>
            <Text style={[type.caption, { color: colors.inkSecondary }]}>
              {dayMonth(lastWeight.date)}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: colors.accent,
            borderRadius: radii.card,
            padding: 16,
            gap: 6,
          }}
        >
          <Text style={[type.small, { color: colors.onAccent }]}>Treinos</Text>
          <BigNumber
            value={String(view.sessions.length)}
            color={colors.onAccent}
          />
          <Text style={[type.caption, { color: colors.onAccent }]}>
            {(view.sessions.length / view.weeks).toFixed(1).replace('.', ',')}{' '}
            por semana
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: radii.card,
            padding: 16,
            gap: 6,
          }}
        >
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Volume
          </Text>
          <BigNumber value={volume.value} unit={volume.unit} />
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {view.sets.length} séries
          </Text>
        </View>
      </View>

      <Card style={{ gap: space.lg }}>
        <SectionHeader
          title="Séries por grupo"
          hint={view.weeks > 1 ? 'média por semana' : undefined}
        />
        <BarRows
          rows={GROUPS.map((g) => ({
            label: g.label,
            value: Math.round((view.byGroup[g.id] / view.weeks) * 10) / 10,
            color: GROUP_COLOR[g.id],
          }))}
        />
      </Card>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Recordes" hint="maior carga" />
        {view.records.length === 0 ? (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Os recordes aparecem depois dos primeiros treinos com carga.
          </Text>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radii.row,
              paddingHorizontal: 16,
              paddingVertical: 4,
            }}
          >
            {view.records.map((r, i) => {
              const ex = exerciseById(r.exerciseId);
              return (
                <Pressable
                  key={r.exerciseId}
                  accessibilityRole="button"
                  onPress={() => router.push(`/exercicio/${r.exerciseId}`)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingVertical: 14,
                    borderBottomWidth: i < view.records.length - 1 ? 1 : 0,
                    borderBottomColor: colors.divider,
                  }}
                >
                  <Icon
                    name="trophy"
                    size={18}
                    color={i < 3 ? colors.accentInk : colors.inkSecondary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[type.label, { color: colors.ink }]}
                    >
                      {ex?.name ?? r.exerciseId}
                    </Text>
                    <Text
                      style={[type.caption, { color: colors.inkSecondary }]}
                    >
                      {dayMonth(r.date)}
                    </Text>
                  </View>
                  <Text style={[type.label, { color: colors.ink }]}>
                    {formatKg(r.weightKg)} × {r.reps}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </Screen>
  );
}
