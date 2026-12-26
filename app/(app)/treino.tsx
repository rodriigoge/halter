import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  Button,
  Chip,
  EmptyState,
  IconButton,
  Screen,
  SectionHeader,
  SideScroll,
  ToggleMark,
} from '../../src/design-system/components';
import { ExerciseImage } from '../../src/design-system/ExerciseImage';
import { Icon } from '../../src/design-system/Icon';
import { useColors } from '../../src/design-system/theme';
import { radii, space, type } from '../../src/design-system/tokens';
import { dayMonth } from '../../src/shared/dates';
import { exerciseById } from '../../src/features/exercises/catalog';
import {
  ABS_EXERCISES,
  blockLabel,
  CARDIO_MACHINES,
  CARDIO_KINDS,
  cardioSummary,
  draftCardios,
  finishedCardio,
  lastCardio,
  workoutSteps,
  type WorkoutStep,
} from '../../src/features/workouts/flow';
import { targetLabel } from '../../src/features/workouts/stats';
import type {
  CardioKind,
  DraftCardio,
  DraftSet,
  PlanExercise,
} from '../../src/features/workouts/types';
import {
  ExerciseSets,
  NumberTile,
} from '../../src/features/workouts/WorkoutParts';
import {
  prefillSets,
  useWorkouts,
} from '../../src/features/workouts/WorkoutProvider';

const ABS_TARGET = { sets: 3, repsMin: 12, repsMax: 12 };

export default function Treino() {
  const colors = useColors();
  const w = useWorkouts();
  const [finishing, setFinishing] = useState(false);
  const active = w.active;
  const plan = active ? w.planById.get(active.planId) : undefined;

  if (!active || !plan || plan.exercises.length === 0) {
    return (
      <Screen withTabBar={false}>
        <EmptyState
          title="Nenhum treino em andamento"
          message="Comece um treino pela tela inicial."
          action="Voltar"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const steps = workoutSteps(plan.exercises);
  const index = Math.min(active.current, steps.length - 1);
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const absStep = steps.some((s) => s.kind === 'abs');
  const absId = active.absId ?? ABS_EXERCISES[0].id;
  const cardios = active.cardios ?? draftCardios(w);
  const cardioDone = finishedCardio(cardios);

  const setsOf = (id: string): DraftSet[] => active.logs[id] ?? [];
  const doneCount = (id: string) => setsOf(id).filter((s) => s.done).length;
  const planIds = plan.exercises.map((pe) => pe.exerciseId);
  const totalDone =
    planIds.reduce((sum, id) => sum + doneCount(id), 0) +
    (absStep && !planIds.includes(absId) ? doneCount(absId) : 0);

  const setSets = (id: string, next: DraftSet[]) =>
    w.updateActive((a) => ({ ...a, logs: { ...a.logs, [id]: next } }));
  const setCardio = (kind: CardioKind, patch: Partial<DraftCardio>) =>
    w.updateActive((a) => {
      const current = a.cardios ?? cardios;
      return {
        ...a,
        cardios: { ...current, [kind]: { ...current[kind], ...patch } },
      };
    });
  const chooseAbs = (id: string) =>
    w.updateActive((a) => ({
      ...a,
      absId: id,
      logs: a.logs[id]
        ? a.logs
        : {
            ...a.logs,
            [id]: prefillSets(w, id, ABS_TARGET.sets, ABS_TARGET.repsMin),
          },
    }));
  const goTo = (i: number) => w.updateActive((a) => ({ ...a, current: i }));

  const stepDone = (s: WorkoutStep): 'full' | 'some' | 'none' => {
    if (s.kind === 'cardio') return cardioDone.length ? 'full' : 'none';
    if (s.kind === 'abs') return doneCount(absId) ? 'full' : 'none';
    const counts = s.items.map((pe) => doneCount(pe.exerciseId));
    if (s.items.every((pe, i) => counts[i] >= pe.sets)) return 'full';
    return counts.some(Boolean) ? 'some' : 'none';
  };

  const stepTitle = (s: WorkoutStep) => {
    if (s.kind === 'abs')
      return `Abdominal · ${exerciseById(absId)?.name ?? absId}`;
    if (s.kind === 'cardio')
      return cardioDone.length
        ? `Cardio · ${cardioDone.map((c) => CARDIO_MACHINES[c.kind].label).join(' + ')}`
        : 'Cardio';
    return s.items
      .map((pe) => exerciseById(pe.exerciseId)?.name ?? pe.exerciseId)
      .join(' + ');
  };

  const finish = async () => {
    setFinishing(true);
    try {
      await w.finishWorkout();
      router.back();
    } catch (e) {
      Alert.alert(
        'Não foi possível salvar',
        e instanceof Error ? e.message : 'Tente de novo.',
      );
    } finally {
      setFinishing(false);
    }
  };

  const confirmFinish = () => {
    if (totalDone === 0 && cardioDone.length === 0) {
      Alert.alert(
        'Nada feito ainda',
        'Marque as séries feitas com ✓ (ou o cardio) antes de concluir.',
      );
      return;
    }
    const missing = plan.exercises.filter(
      (pe) => doneCount(pe.exerciseId) === 0,
    ).length;
    const parts = [`${totalDone} séries feitas.`];
    for (const c of cardioDone)
      parts.push(`${CARDIO_MACHINES[c.kind].label}: ${cardioSummary(c)}.`);
    if (missing)
      parts.push(
        `${missing} exercício(s) da ficha ficaram sem série e não entram no registro.`,
      );
    Alert.alert('Concluir treino?', parts.join(' '), [
      { text: 'Continuar treinando', style: 'cancel' },
      { text: 'Concluir', onPress: () => void finish() },
    ]);
  };

  const close = () =>
    Alert.alert(
      'Sair do treino?',
      'O treino fica salvo no celular e você pode continuar depois.',
      [
        { text: 'Ficar', style: 'cancel' },
        {
          text: 'Descartar treino',
          style: 'destructive',
          onPress: () => {
            w.discardWorkout();
            router.back();
          },
        },
        { text: 'Sair e continuar depois', onPress: () => router.back() },
      ],
    );

  const next = steps[index + 1];
  const nextLabel =
    next?.kind === 'abs'
      ? 'Ir para o abdominal'
      : next?.kind === 'cardio'
        ? 'Ir para o cardio'
        : 'Próximo exercício';

  return (
    <Screen
      withTabBar={false}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {index > 0 ? (
            <IconButton
              icon="back"
              label="Etapa anterior"
              onPress={() => goTo(index - 1)}
              size={58}
              tone="muted"
            />
          ) : null}
          {isLast ? (
            <Button
              label="Concluir treino"
              icon="check"
              onPress={confirmFinish}
              loading={finishing}
              style={{ flex: 1 }}
            />
          ) : (
            <Button
              label={nextLabel}
              iconRight="arrowRight"
              onPress={() => goTo(index + 1)}
              style={{ flex: 1 }}
            />
          )}
        </View>
      }
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <IconButton icon="close" label="Sair do treino" onPress={close} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text
            numberOfLines={1}
            style={[type.itemTitle, { color: colors.ink }]}
          >
            Ficha {plan.letter} · {plan.title}
          </Text>
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Etapa {index + 1} de {steps.length}
          </Text>
        </View>
        {!isLast ? (
          <Pressable
            accessibilityRole="button"
            onPress={confirmFinish}
            style={({ pressed }) => ({
              height: 48,
              paddingHorizontal: 16,
              borderRadius: 24,
              justifyContent: 'center',
              backgroundColor: colors.surface,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={[type.label, { color: colors.ink }]}>Concluir</Text>
          </Pressable>
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: steps.length, now: index + 1 }}
        style={{ flexDirection: 'row', gap: 5, marginBottom: 4 }}
      >
        {steps.map((s, i) => {
          const done = stepDone(s);
          return (
            <Pressable
              key={i}
              accessibilityLabel={`Ir para a etapa ${i + 1}: ${stepTitle(s)}`}
              onPress={() => goTo(i)}
              hitSlop={{ top: 10, bottom: 10 }}
              style={{
                flex: s.kind === 'block' ? s.items.length : 1,
                height: 6,
                borderRadius: 3,
                backgroundColor:
                  i === index
                    ? colors.ink
                    : done === 'full'
                      ? colors.accent
                      : done === 'some'
                        ? colors.muscleOff
                        : colors.track,
              }}
            />
          );
        })}
      </View>

      {step.kind === 'block' ? (
        <BlockStep items={step.items} setsOf={setsOf} setSets={setSets} />
      ) : null}

      {step.kind === 'abs' ? (
        <View style={{ gap: space.lg }}>
          <StepIntro title="Abdominal" text="Escolha um para hoje" />
          <SideScroll>
            {ABS_EXERCISES.map((e) => (
              <Chip
                key={e.id}
                label={e.name}
                selected={e.id === absId}
                onPress={() => chooseAbs(e.id)}
              />
            ))}
          </SideScroll>
          <ExerciseSets
            key={absId}
            data={w}
            exerciseId={absId}
            target={ABS_TARGET}
            sets={setsOf(absId)}
            onChange={(sets) => setSets(absId, sets)}
          />
          <Text
            style={[
              type.caption,
              { color: colors.inkSecondary, textAlign: 'center' },
            ]}
          >
            Sem abdominal hoje? É só seguir para o cardio.
          </Text>
        </View>
      ) : null}

      {step.kind === 'cardio' ? (
        <View style={{ gap: space.lg }}>
          <StepIntro
            title="Cardio"
            text="Esteira, bike ou os dois. Toque no que fez."
          />
          {CARDIO_KINDS.map((k) => (
            <CardioMachine
              key={k}
              cardio={cardios[k]}
              onChange={(patch) => setCardio(k, patch)}
              last={lastCardio(w, k)}
            />
          ))}
          <Text
            style={[
              type.caption,
              { color: colors.inkSecondary, textAlign: 'center' },
            ]}
          >
            Só entra no registro o aparelho marcado como feito.
          </Text>
        </View>
      ) : null}

      {!isLast ? (
        <View style={{ gap: 8, marginTop: space.sm }}>
          <SectionHeader title="A seguir" />
          {steps.slice(index + 1).map((s, k) => (
            <NextRow
              key={index + 1 + k}
              title={stepTitle(s)}
              subtitle={
                s.kind === 'block'
                  ? [
                      blockLabel(s.items.length),
                      s.items
                        .map((pe) =>
                          targetLabel(pe.sets, pe.repsMin, pe.repsMax),
                        )
                        .join(' + '),
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : s.kind === 'abs'
                    ? targetLabel(
                        ABS_TARGET.sets,
                        ABS_TARGET.repsMin,
                        ABS_TARGET.repsMax,
                      )
                    : cardioDone.length
                      ? cardioDone.map(cardioSummary).join(' + ')
                      : 'Esteira, bike ou os dois'
              }
              onPress={() => goTo(index + 1 + k)}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function StepIntro({ title, text }: { title: string; text: string }) {
  const colors = useColors();
  return (
    <View style={{ gap: 4 }}>
      <Text
        accessibilityRole="header"
        style={[
          type.title,
          { color: colors.ink, fontSize: 30, lineHeight: 35 },
        ]}
      >
        {title}
      </Text>
      <Text style={[type.body, { color: colors.inkSecondary }]}>{text}</Text>
    </View>
  );
}

/** One exercise, or a bi-set/tri-set shown together on the same screen. */
function BlockStep({
  items,
  setsOf,
  setSets,
}: {
  items: PlanExercise[];
  setsOf: (id: string) => DraftSet[];
  setSets: (id: string, sets: DraftSet[]) => void;
}) {
  const colors = useColors();
  const w = useWorkouts();
  const label = blockLabel(items.length);
  return (
    <View style={{ gap: space.lg }}>
      {label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="link" size={18} color={colors.accentInk} />
          <Text style={[type.small, { color: colors.inkSecondary, flex: 1 }]}>
            <Text style={[type.bodyStrong, { color: colors.ink }]}>
              {label}
            </Text>
            {'  '}um seguido do outro, depois descanse
          </Text>
        </View>
      ) : null}
      {items.map((pe, i) => (
        <View
          key={pe.id}
          style={
            label
              ? {
                  gap: space.md,
                  paddingTop: i > 0 ? space.xl : 4,
                  borderTopWidth: i > 0 ? 1 : 0,
                  borderTopColor: colors.surfaceBorder,
                }
              : undefined
          }
        >
          <ExerciseSets
            data={w}
            exerciseId={pe.exerciseId}
            target={pe}
            note={pe.note}
            sets={setsOf(pe.exerciseId)}
            onChange={(sets) => setSets(pe.exerciseId, sets)}
            compact={Boolean(label)}
            badge={label ? String(i + 1) : undefined}
          />
        </View>
      ))}
    </View>
  );
}

/** One cardio machine: off until tapped, then its fields to type in. */
function CardioMachine({
  cardio,
  onChange,
  last,
}: {
  cardio: DraftCardio;
  onChange: (patch: Partial<DraftCardio>) => void;
  last: ReturnType<typeof lastCardio>;
}) {
  const colors = useColors();
  const machine = CARDIO_MACHINES[cardio.kind];
  const treadmill = cardio.kind === 'esteira';
  const toggle = () => {
    const done = !cardio.done;
    onChange({ done });
    if (done)
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
  };
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radii.card,
        padding: 14,
        gap: 14,
      }}
    >
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: cardio.done }}
        accessibilityLabel={`Fiz ${machine.label.toLowerCase()}`}
        onPress={toggle}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
      >
        <ExerciseImage
          exercise={machine}
          size={68}
          radius={22}
          animate={cardio.done}
          frame={cardio.done ? undefined : 1}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.section, { color: colors.ink }]}>
            {machine.name}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {last
              ? `Última vez (${dayMonth(last.date)}): ${cardioSummary(last)}`
              : 'Ainda sem registro'}
          </Text>
        </View>
        <ToggleMark on={cardio.done} />
      </Pressable>

      {cardio.done ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <NumberTile
            label="Tempo"
            unit="min"
            value={cardio.durationMin}
            onChange={(durationMin) => onChange({ durationMin })}
            decimal
          />
          <NumberTile
            label="Calorias"
            unit="kcal"
            color={colors.heat}
            value={cardio.calories}
            onChange={(calories) =>
              onChange({ calories: Math.round(calories) })
            }
          />
          <NumberTile
            label="Distância"
            unit="km"
            value={cardio.distanceKm}
            onChange={(distanceKm) => onChange({ distanceKm })}
            decimal
          />
          {treadmill ? (
            <>
              <NumberTile
                label="Velocidade"
                unit="km/h"
                value={cardio.speedKmh}
                onChange={(speedKmh) => onChange({ speedKmh })}
                decimal
              />
              <NumberTile
                label="Inclinação"
                unit="%"
                value={cardio.inclinePct}
                onChange={(inclinePct) => onChange({ inclinePct })}
                decimal
              />
            </>
          ) : (
            <NumberTile
              label="Nível"
              value={cardio.level}
              onChange={(level) => onChange({ level: Math.round(level) })}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

function NextRow({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 9,
        paddingHorizontal: 20,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: colors.surfaceBorder,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flex: 1 }}>
        <Text numberOfLines={2} style={[type.itemTitle, { color: colors.ink }]}>
          {title}
        </Text>
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          {subtitle}
        </Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.inkSecondary} />
    </Pressable>
  );
}
