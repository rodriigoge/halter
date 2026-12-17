import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Legend, MonthDots } from '../../../src/design-system/charts';
import {
  BigNumber,
  Button,
  Card,
  Dot,
  EmptyState,
  ErrorBanner,
  IconButton,
  LetterBadge,
  ProgressRing,
  Screen,
  SectionHeader,
  Sheet,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { fonts, radii, space, type } from '../../../src/design-system/tokens';
import {
  addDays,
  longDate,
  parseISODate,
  today as todayISO,
  weekStart,
  WEEKDAYS,
  WEEKDAYS_SHORT,
} from '../../../src/shared/dates';
import { useAuth } from '../../../src/features/auth/AuthProvider';
import {
  formatVolume,
  highKneeExercises,
  nextPlan,
  planSetCount,
  relativeDay,
  sessionsBetween,
  setsOf,
  volumeKg,
} from '../../../src/features/workouts/stats';
import { useWorkouts } from '../../../src/features/workouts/WorkoutProvider';
import { KNEE_COLOR } from '../../../src/features/exercises/catalog';

export default function Home() {
  const colors = useColors();
  const { user } = useAuth();
  const w = useWorkouts();
  const day = todayISO();
  const [choosing, setChoosing] = useState(false);

  /** Starts (or resumes) any plan today, whatever day it is set for. */
  const train = (planId: string) => {
    const begin = () => {
      setChoosing(false);
      w.startWorkout(planId);
      router.push('/treino');
    };
    const current = w.active;
    if (!current || current.planId === planId) {
      begin();
      return;
    }
    const letter = w.planById.get(current.planId)?.letter ?? '';
    Alert.alert(
      `Já tem um treino ${letter} em andamento`,
      'Para começar outra ficha, o treino em andamento é descartado.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Descartar e começar',
          style: 'destructive',
          onPress: () => {
            w.discardWorkout();
            begin();
          },
        },
      ],
    );
  };

  const view = useMemo(() => {
    const next = nextPlan(w.plans, w.sessions, day);
    const monday = weekStart(day);
    const week = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const session = w.sessions.find((s) => s.date === date);
      const plan = session?.planId ? w.planById.get(session.planId) : null;
      return {
        date,
        label: WEEKDAYS_SHORT[(i + 1) % 7],
        number: parseISODate(date).getDate(),
        tag: session ? (plan?.letter ?? '✓') : date === day ? 'hoje' : '·',
        trained: Boolean(session),
        isToday: date === day,
      };
    });
    const last7 = sessionsBetween(w.sessions, addDays(day, -6), day);
    const sets7 = setsOf(w.sets, last7);
    const last14 = sessionsBetween(w.sessions, addDays(day, -13), day);
    const sortedWeights = [...w.weights].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    const latest = sortedWeights[sortedWeights.length - 1] ?? null;
    const first = sortedWeights[0] ?? null;
    const now = parseISODate(day);
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
      next,
      week,
      volume: formatVolume(volumeKg(sets7)),
      sets7: sets7.length,
      sessions7: last7.length,
      sessions14: last14.length,
      latest,
      delta:
        latest && first && latest !== first
          ? latest.weightKg - first.weightKg
          : null,
      trained: new Set(w.sessions.map((s) => s.date)),
      months: [
        { year: prev.getFullYear(), month: prev.getMonth() },
        { year: now.getFullYear(), month: now.getMonth() },
      ],
    };
  }, [w.plans, w.sessions, w.sets, w.weights, w.planById, day]);

  const next = view.next;
  const activeForNext = next && w.active?.planId === next.plan.id;
  const activeDone = w.active
    ? Object.values(w.active.logs)
        .flat()
        .filter((s) => s.done).length
    : 0;
  const trainedToday = view.trained.has(day);
  const firstName = user?.firstName ?? '';
  const title = w.active
    ? `Bom treino, ${firstName}`
    : trainedToday
      ? `Treino feito, ${firstName}`
      : next?.date === day
        ? `Dia de treino, ${firstName}`
        : `Bom descanso, ${firstName}`;
  const knee = next ? highKneeExercises(next.plan) : [];

  return (
    <Screen refreshing={false} onRefresh={() => void w.reload()}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <View style={{ flex: 1 }}>
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {longDate(day)}
          </Text>
          <Text
            accessibilityRole="header"
            style={[
              type.title,
              { color: colors.ink, fontSize: 30, lineHeight: 34, marginTop: 4 },
            ]}
          >
            {title}
          </Text>
        </View>
        <IconButton
          icon="plus"
          label="Nova ficha"
          size={48}
          onPress={() => router.push('/ficha/nova')}
        />
      </View>

      {w.error ? <ErrorBanner message={w.error} /> : null}

      <View
        accessibilityLabel="Esta semana"
        style={{ flexDirection: 'row', gap: 4 }}
      >
        {view.week.map((d) => (
          <View
            key={d.date}
            accessible
            accessibilityLabel={`${d.label} ${d.number}${d.trained ? `, treino ${d.tag}` : ''}${d.isToday ? ', hoje' : ''}`}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: 2,
              paddingVertical: 8,
              borderRadius: 16,
              backgroundColor: d.isToday
                ? colors.accent
                : d.trained
                  ? colors.surface
                  : 'transparent',
            }}
          >
            <Text
              style={[
                type.caption,
                { color: d.isToday ? colors.onAccent : colors.inkSecondary },
              ]}
            >
              {d.label}
            </Text>
            <Text
              style={{
                fontFamily: fonts.display,
                fontSize: 17,
                color: d.isToday
                  ? colors.onAccent
                  : d.trained
                    ? colors.accentInk
                    : colors.ink,
              }}
            >
              {d.number}
            </Text>
            <Text
              style={[
                type.captionStrong,
                {
                  fontSize: 11,
                  color: d.isToday
                    ? colors.onAccent
                    : d.trained
                      ? colors.accentInk
                      : colors.inkSecondary,
                },
              ]}
            >
              {d.tag}
            </Text>
          </View>
        ))}
      </View>

      {w.status === 'ready' && w.plans.length === 0 ? (
        <EmptyState
          title="Monte sua primeira ficha"
          message="Escolha os grupos musculares e os exercícios, ou comece por um modelo pronto."
          action="Criar ficha"
          onAction={() => router.push('/ficha/nova')}
        />
      ) : null}

      {next ? (
        <Card style={{ borderRadius: radii.hero, gap: space.lg }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.lg,
            }}
          >
            <ProgressRing
              letter={next.plan.letter}
              progress={
                activeForNext
                  ? activeDone / Math.max(1, planSetCount(next.plan))
                  : 1
              }
            />
            <View style={{ flex: 1 }}>
              <Text style={[type.overline, { color: colors.accentInk }]}>
                {activeForNext ? 'Em andamento' : relativeDay(next.date, day)}
              </Text>
              <Text
                style={[
                  type.title,
                  { color: colors.ink, fontSize: 24, marginTop: 4 },
                ]}
              >
                {next.plan.title}
              </Text>
              <Text
                style={[
                  type.small,
                  { color: colors.inkSecondary, marginTop: 2 },
                ]}
              >
                {next.plan.exercises.length} exercícios ·{' '}
                {planSetCount(next.plan)} séries
              </Text>
            </View>
          </View>
          {knee.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                backgroundColor: colors.surfaceMuted,
                borderRadius: 14,
                padding: space.md,
              }}
            >
              <Dot color={KNEE_COLOR.alto} />
              <Text style={[type.small, { color: colors.ink, flex: 1 }]}>
                {knee.length === 1
                  ? '1 exercício'
                  : `${knee.length} exercícios`}{' '}
                com <Text style={{ fontFamily: fonts.bold }}>alto impacto</Text>{' '}
                no joelho: {knee.join(', ').toLowerCase()}
              </Text>
            </View>
          ) : null}
          <Button
            label={activeForNext ? 'Continuar treino' : 'Começar treino'}
            icon="play"
            onPress={() => train(next.plan.id)}
          />
          {w.plans.length > 1 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setChoosing(true)}
              hitSlop={8}
              style={{ alignSelf: 'center', paddingVertical: 2 }}
            >
              <Text style={[type.label, { color: colors.accentInk }]}>
                Treinar outra ficha hoje
              </Text>
            </Pressable>
          ) : null}
        </Card>
      ) : null}

      {w.active && !activeForNext ? (
        <Button
          label={`Continuar treino ${w.planById.get(w.active.planId)?.letter ?? ''}`}
          variant="secondary"
          icon="play"
          onPress={() => router.push('/treino')}
        />
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Card style={{ flex: 1, gap: 14, padding: 18 }}>
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Peso corporal
          </Text>
          <BigNumber
            value={
              view.latest
                ? view.latest.weightKg.toFixed(1).replace('.', ',')
                : '—'
            }
            unit="kg"
          />
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {view.delta !== null ? (
              <>
                <Text
                  style={{ fontFamily: fonts.bold, color: colors.accentInk }}
                >
                  {view.delta > 0 ? '+' : '−'}
                  {Math.abs(view.delta).toFixed(1).replace('.', ',')} kg
                </Text>{' '}
                no período
              </>
            ) : (
              'Registre no Perfil'
            )}
          </Text>
        </Card>
        <Card style={{ flex: 1, gap: 14, padding: 18 }}>
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Volume · 7 dias
          </Text>
          <BigNumber value={view.volume.value} unit={view.volume.unit} />
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {view.sets7} séries em {view.sessions7}{' '}
            {view.sessions7 === 1 ? 'treino' : 'treinos'}
          </Text>
        </Card>
      </View>

      <Card style={{ borderRadius: radii.hero, gap: space.lg }}>
        <SectionHeader
          title="Frequência"
          hint={`${view.sessions14} ${view.sessions14 === 1 ? 'treino' : 'treinos'} em 2 semanas`}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          {view.months.map((m) => (
            <MonthDots
              key={`${m.year}-${m.month}`}
              year={m.year}
              month={m.month}
              trained={view.trained}
              today={day}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: space.lg }}>
          <Legend color={colors.accent} label="Treinou" />
          <Legend color={colors.ink} label="Hoje" />
        </View>
      </Card>

      {w.plans.length > 1 ? (
        <View style={{ gap: space.md }}>
          <SectionHeader
            title="Suas fichas"
            action="Ver todas"
            onAction={() => router.push('/fichas')}
          />
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}
          >
            {w.plans
              .filter((p) => p.id !== next?.plan.id)
              .slice(0, 4)
              .map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ficha ${p.letter}: ${p.title}`}
                  onPress={() => router.push(`/ficha/${p.id}`)}
                  style={({ pressed }) => ({
                    width: '48%',
                    flexGrow: 1,
                    backgroundColor: colors.surface,
                    borderRadius: radii.card,
                    borderWidth: 1,
                    borderColor: colors.surfaceBorder,
                    padding: space.lg,
                    gap: space.md,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <LetterBadge letter={p.letter} size={40} outlined />
                  <View>
                    <Text style={[type.itemTitle, { color: colors.ink }]}>
                      {p.title}
                    </Text>
                    <Text
                      style={[
                        type.caption,
                        { color: colors.inkSecondary, marginTop: 2 },
                      ]}
                    >
                      {p.exercises.length} exercícios
                    </Text>
                  </View>
                </Pressable>
              ))}
          </View>
        </View>
      ) : null}

      <Sheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        title="Qual ficha hoje?"
      >
        {w.plans.map((p) => {
          const running = w.active?.planId === p.id;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`Treinar a ficha ${p.letter}: ${p.title}`}
              onPress={() => train(p.id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                padding: space.md,
                borderRadius: radii.row,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <LetterBadge letter={p.letter} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={[type.itemTitle, { color: colors.ink }]}>
                  {p.title}
                </Text>
                <Text style={[type.caption, { color: colors.inkSecondary }]}>
                  {running
                    ? 'Em andamento'
                    : [
                        p.weekday !== null ? WEEKDAYS[p.weekday] : null,
                        `${p.exercises.length} exercícios`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
              </View>
              <Icon name="play" size={18} color={colors.accentInk} />
            </Pressable>
          );
        })}
      </Sheet>
    </Screen>
  );
}
