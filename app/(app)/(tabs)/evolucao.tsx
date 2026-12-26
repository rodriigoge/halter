import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { AreaChart, PillBars } from '../../../src/design-system/charts';
import {
  BigNumber,
  Card,
  Chip,
  EmptyState,
  Screen,
  SectionHeader,
  SideScroll,
  Tag,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { space, type } from '../../../src/design-system/tokens';
import {
  addDays,
  dayMonth,
  daysBetween,
  today,
} from '../../../src/shared/dates';
import { exerciseById, GROUPS } from '../../../src/features/exercises/catalog';
import {
  formatKg,
  personalRecords,
  sessionsBetween,
  setsByGroup,
  setsOf,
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
    return { sessions, weights, weeks, byGroup, records };
  }, [w.sessions, w.sets, w.weights, period]);

  const perWeek = GROUPS.map(
    (g) => Math.round((view.byGroup[g.id] / view.weeks) * 10) / 10,
  );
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
      <SideScroll>
        {PERIODS.map((p) => (
          <Chip
            key={p.id}
            label={p.label}
            selected={period === p.id}
            onPress={() => setPeriod(p.id)}
          />
        ))}
      </SideScroll>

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
          <View style={{ gap: 10 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <Icon name="scale" size={20} color={colors.weight} />
              <Text style={[type.bodyStrong, { color: colors.ink }]}>
                Peso corporal
              </Text>
            </View>
            <BigNumber
              value={lastWeight ? formatKg(lastWeight.weightKg, false) : '—'}
              unit={lastWeight ? 'kg' : undefined}
            />
          </View>
          {view.weights.length > 1 ? (
            <Tag
              icon={
                delta === 0 ? undefined : delta < 0 ? 'arrowDown' : 'arrowUp'
              }
              color={colors.weight}
              label={`${Math.abs(delta).toFixed(1).replace('.', ',')} kg`}
            />
          ) : null}
        </View>
        <View onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
          {view.weights.length > 1 ? (
            <AreaChart
              values={view.weights.map((x) => x.weightKg)}
              width={chartWidth}
              color={colors.weight}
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

      <Card
        style={{
          backgroundColor: colors.accent,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="dumbbell" size={20} color={colors.onAccent} />
            <Text style={[type.bodyStrong, { color: colors.onAccent }]}>
              Treinos
            </Text>
          </View>
          <Text style={[type.label, { color: '#3A1C00' }]}>
            {(view.sessions.length / view.weeks).toFixed(1).replace('.', ',')}{' '}
            por semana
          </Text>
        </View>
        <BigNumber
          value={String(view.sessions.length)}
          color={colors.onAccent}
        />
      </Card>

      <Card style={{ gap: space.xl }}>
        <SectionHeader title="Séries por grupo" hint="média por semana" />
        <PillBars
          values={perWeek}
          labels={GROUPS.map((g) => (g.id === 'abdomen' ? 'Abd.' : g.label))}
          highlight={perWeek.indexOf(Math.max(...perWeek))}
          color={colors.accent}
          height={124}
          showValues
        />
      </Card>

      <View style={{ gap: 10, marginTop: space.sm }}>
        <SectionHeader title="Recordes" hint="maior carga" />
        {view.records.length === 0 ? (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Os recordes aparecem depois dos primeiros treinos com carga.
          </Text>
        ) : (
          <View style={{ gap: 10 }}>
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
                    gap: 14,
                    padding: 10,
                    paddingRight: 20,
                    borderRadius: 33,
                    backgroundColor: colors.surface,
                  }}
                >
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 23,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor:
                        i < 3 ? colors.accentSoft : colors.surfaceMuted,
                    }}
                  >
                    <Icon
                      name="trophy"
                      size={19}
                      color={i < 3 ? colors.accentInk : colors.inkSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[type.itemTitle, { color: colors.ink }]}
                    >
                      {ex?.name ?? r.exerciseId}
                    </Text>
                    <Text
                      style={[type.caption, { color: colors.inkSecondary }]}
                    >
                      {dayMonth(r.date)}
                    </Text>
                  </View>
                  <Text style={[type.section, { color: colors.ink }]}>
                    {formatKg(r.weightKg)}{' '}
                    <Text style={[type.small, { color: colors.inkSecondary }]}>
                      × {r.reps}
                    </Text>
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
