import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { MonthDots, PillBars } from '../../../src/design-system/charts';
import { MuscleThumb } from '../../../src/design-system/BodyMap';
import {
  BigNumber,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  IconButton,
  LetterBadge,
  Screen,
  SectionHeader,
  Sheet,
  SideScroll,
  StepRing,
  Tag,
} from '../../../src/design-system/components';
import { Icon, type IconName } from '../../../src/design-system/Icon';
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
  nextPlan,
  planSetCount,
  planSetsByGroup,
  relativeDay,
  sessionsBetween,
} from '../../../src/features/workouts/stats';
import { useWorkouts } from '../../../src/features/workouts/WorkoutProvider';
import { GROUP_LABEL } from '../../../src/features/exercises/catalog';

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
        letter: session ? (plan?.letter ?? '✓') : null,
        isToday: date === day,
      };
    });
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
      sessions14: last14.length,
      latest,
      lastWeights: sortedWeights.slice(-7).map((x) => x.weightKg),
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
  }, [w.plans, w.sessions, w.weights, w.planById, day]);

  const next = view.next;
  const activeForNext = next && w.active?.planId === next.plan.id;
  const exercisesDone =
    next && w.active && activeForNext
      ? next.plan.exercises.filter(
          (pe) =>
            (w.active?.logs[pe.exerciseId] ?? []).filter((x) => x.done)
              .length >= pe.sets,
        ).length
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
  // Bars start a little under the lightest day, so the change is visible.
  const weightFloor = Math.min(...view.lastWeights) - 2;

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
              { color: colors.ink, fontSize: 28, lineHeight: 33, marginTop: 4 },
            ]}
          >
            {title}
          </Text>
        </View>
        <IconButton
          icon="plus"
          label="Nova ficha"
          onPress={() => router.push('/ficha/nova')}
        />
      </View>

      {w.error ? <ErrorBanner message={w.error} /> : null}

      <View
        accessibilityLabel="Esta semana"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingTop: 6,
          paddingBottom: space.sm,
        }}
      >
        {view.week.map((d) => (
          <View
            key={d.date}
            accessible
            accessibilityLabel={`${d.label} ${d.number}${d.letter ? `, treino ${d.letter}` : ''}${d.isToday ? ', hoje' : ''}`}
            style={{ alignItems: 'center', gap: 9 }}
          >
            <Text
              style={[
                d.isToday ? type.captionStrong : type.caption,
                { color: d.isToday ? colors.ink : colors.inkSecondary },
              ]}
            >
              {d.label.toLowerCase()}
            </Text>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: d.isToday
                  ? colors.accent
                  : d.letter
                    ? colors.done
                    : colors.surface,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.semibold,
                  fontSize: 15,
                  color: d.isToday
                    ? colors.onAccent
                    : d.letter
                      ? colors.onDone
                      : colors.inkSecondary,
                }}
              >
                {d.letter ?? d.number}
              </Text>
            </View>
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
        <Card style={{ gap: 18 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: space.md,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                accessibilityRole="header"
                style={[type.title, { color: colors.ink, fontSize: 21 }]}
              >
                {activeForNext
                  ? 'Treino em andamento'
                  : next.date === day
                    ? 'Treino de hoje'
                    : 'Próximo treino'}
              </Text>
              <Text style={[type.label, { color: colors.inkSecondary }]}>
                {next.plan.title}
              </Text>
            </View>
            {next.plan.weekday !== null ? (
              <Tag label={WEEKDAYS[next.plan.weekday].toLowerCase()} />
            ) : null}
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ gap: 18 }}>
              <PlanFact
                icon="dumbbell"
                color={colors.accentInk}
                label="Exercícios"
                value={next.plan.exercises.length}
              />
              <PlanFact
                icon="layers"
                color={colors.sets}
                label="Séries"
                value={planSetCount(next.plan)}
              />
            </View>
            <StepRing
              letter={next.plan.letter}
              caption={relativeDay(next.date, day).toLowerCase()}
              steps={next.plan.exercises.length}
              done={exercisesDone}
            />
          </View>
          <View style={{ gap: 10 }}>
            <Button
              label={activeForNext ? 'Continuar treino' : 'Começar treino'}
              icon="play"
              onPress={() => train(next.plan.id)}
            />
            {w.plans.length > 1 ? (
              <Button
                label="Escolher outro treino"
                icon="copy"
                variant="secondary"
                onPress={() => setChoosing(true)}
              />
            ) : null}
          </View>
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

      {next ? (
        <SideScroll>
          {planSetsByGroup(next.plan).map(({ group, sets }) => (
            <View
              key={group}
              accessible
              accessibilityLabel={`${GROUP_LABEL[group]}: ${sets} séries`}
              style={{
                minWidth: 126,
                backgroundColor: colors.surface,
                borderRadius: 24,
                padding: 14,
                gap: 10,
              }}
            >
              <MuscleThumb group={group} width={98} outline={colors.surface} />
              <View>
                <Text style={[type.itemTitle, { color: colors.ink }]}>
                  {GROUP_LABEL[group]}
                </Text>
                <Text style={[type.caption, { color: colors.inkSecondary }]}>
                  {sets} séries
                </Text>
              </View>
            </View>
          ))}
        </SideScroll>
      ) : null}

      <Card style={{ flexDirection: 'row', gap: 18 }}>
        <View style={{ flex: 1, gap: 12, justifyContent: 'space-between' }}>
          <Text style={[type.overline, { color: colors.inkSecondary }]}>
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
          {view.delta !== null ? (
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
            >
              {view.delta !== 0 ? (
                <Icon
                  name={view.delta < 0 ? 'arrowDown' : 'arrowUp'}
                  size={15}
                  color={colors.weight}
                  strokeWidth={2.6}
                />
              ) : null}
              <Text style={[type.label, { color: colors.weight }]}>
                {Math.abs(view.delta).toFixed(1).replace('.', ',')} kg{' '}
                <Text style={{ color: colors.inkSecondary }}>no período</Text>
              </Text>
            </View>
          ) : (
            <Text style={[type.small, { color: colors.inkSecondary }]}>
              Registre no Perfil
            </Text>
          )}
        </View>
        {view.lastWeights.length > 1 ? (
          <View
            style={{
              width: 140,
              paddingLeft: 18,
              borderLeftWidth: 1,
              borderLeftColor: colors.divider,
              justifyContent: 'flex-end',
            }}
          >
            <PillBars
              values={view.lastWeights.map((kg) => kg - weightFloor)}
              highlight={view.lastWeights.length - 1}
              color={colors.weight}
            />
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 18 }}>
        <SectionHeader
          title="Frequência"
          hint={`${view.sessions14} ${view.sessions14 === 1 ? 'treino' : 'treinos'} em 2 semanas`}
        />
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            maxWidth: 340,
          }}
        >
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
      </Card>

      {w.plans.length > 1 ? (
        <View style={{ gap: 14, marginTop: space.sm }}>
          <SectionHeader
            title="Suas fichas"
            action="Ver todas"
            onAction={() => router.push('/fichas')}
          />
          <SideScroll>
            {w.plans.map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`Ficha ${p.letter}: ${p.title}`}
                onPress={() => router.push(`/ficha/${p.id}`)}
                style={({ pressed }) => ({
                  width: 150,
                  minHeight: 142,
                  justifyContent: 'space-between',
                  gap: space.lg,
                  backgroundColor: colors.surface,
                  borderRadius: radii.row,
                  padding: space.lg,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <LetterBadge
                  letter={p.letter}
                  size={42}
                  highlighted={p.id === next?.plan.id}
                />
                <View style={{ gap: 2 }}>
                  <Text
                    numberOfLines={2}
                    style={[type.itemTitle, { color: colors.ink }]}
                  >
                    {p.title}
                  </Text>
                  <Text style={[type.caption, { color: colors.inkSecondary }]}>
                    {p.exercises.length} exercícios
                  </Text>
                </View>
              </Pressable>
            ))}
          </SideScroll>
        </View>
      ) : null}

      <Sheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        title="Qual treino hoje?"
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
                gap: 14,
                padding: 14,
                borderRadius: radii.row,
                borderWidth: 1,
                borderColor:
                  p.id === next?.plan.id ? colors.accent : colors.surface,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <LetterBadge
                letter={p.letter}
                highlighted={p.id === next?.plan.id}
              />
              <View style={{ flex: 1 }}>
                <Text style={[type.bodyStrong, { color: colors.ink }]}>
                  {p.title}
                </Text>
                <Text style={[type.small, { color: colors.inkSecondary }]}>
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
              <Icon name="play" size={18} color={colors.inkSecondary} />
            </Pressable>
          );
        })}
      </Sheet>
    </Screen>
  );
}

/** Icon, label and number in the card of the next workout. */
function PlanFact({
  icon,
  color,
  label,
  value,
}: {
  icon: IconName;
  color: string;
  label: string;
  value: number;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name={icon} size={22} color={color} />
      <View>
        <Text style={[type.small, { color: colors.inkSecondary }]}>
          {label}
        </Text>
        <Text style={[type.section, { color: colors.ink }]}>{value}</Text>
      </View>
    </View>
  );
}
