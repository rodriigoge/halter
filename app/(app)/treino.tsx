import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import {
  Button,
  Chip,
  EmptyState,
  IconButton,
  LetterBadge,
  Screen,
  SectionHeader,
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
  FeelPickers,
  NumberCell,
  type Feel,
} from '../../src/features/workouts/WorkoutParts';
import {
  prefillSets,
  useWorkouts,
} from '../../src/features/workouts/WorkoutProvider';

const ABS_TARGET = { sets: 3, repsMin: 12, repsMax: 12 };
const NO_FEEL: Feel = { rir: null, kneePain: null };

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
  const setFeel = (ids: string[], patch: Partial<Feel>) =>
    w.updateActive((a) => {
      const feel = { ...a.feel };
      for (const id of ids) feel[id] = { ...(feel[id] ?? NO_FEEL), ...patch };
      return { ...a, feel };
    });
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
              size={54}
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
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            Ficha {plan.letter} · etapa {index + 1} de {steps.length}
          </Text>
          <Text numberOfLines={1} style={[type.section, { color: colors.ink }]}>
            {plan.title}
          </Text>
        </View>
        {!isLast ? (
          <Pressable
            accessibilityRole="button"
            onPress={confirmFinish}
            hitSlop={10}
          >
            <Text style={[type.smallStrong, { color: colors.accentInk }]}>
              Concluir
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: steps.length, now: index + 1 }}
        style={{ flexDirection: 'row', gap: 4 }}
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
                        ? colors.accentInk
                        : colors.surfaceMuted,
              }}
            />
          );
        })}
      </View>

      {step.kind === 'block' ? (
        <BlockStep
          items={step.items}
          setsOf={setsOf}
          setSets={setSets}
          feel={active.feel[step.items[0].exerciseId] ?? NO_FEEL}
          onFeel={(patch) =>
            setFeel(
              step.items.map((pe) => pe.exerciseId),
              patch,
            )
          }
        />
      ) : null}

      {step.kind === 'abs' ? (
        <View style={{ gap: space.lg }}>
          <StepIntro
            tag="Abdominal"
            text="Para fechar a musculação. Escolha o exercício de hoje."
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {ABS_EXERCISES.map((e) => (
              <Chip
                key={e.id}
                label={e.name}
                selected={e.id === absId}
                onPress={() => chooseAbs(e.id)}
              />
            ))}
          </ScrollView>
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
            tag="Cardio"
            text="Para terminar: esteira, bike ou os dois. Toque no que fez."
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
        <View style={{ gap: 10 }}>
          <SectionHeader title="A seguir" />
          {steps.slice(index + 1).map((s, k) => (
            <NextRow
              key={index + 1 + k}
              step={s}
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
              absId={absId}
              machine={cardioDone[0]?.kind ?? 'esteira'}
              onPress={() => goTo(index + 1 + k)}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function StepIntro({ tag, text }: { tag: string; text: string }) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
      }}
    >
      <View
        style={{
          backgroundColor: colors.accent,
          borderRadius: 14,
          paddingHorizontal: 12,
          paddingVertical: 5,
        }}
      >
        <Text style={[type.captionStrong, { color: colors.onAccent }]}>
          {tag.toUpperCase()}
        </Text>
      </View>
      <Text style={[type.small, { color: colors.inkSecondary, flex: 1 }]}>
        {text}
      </Text>
    </View>
  );
}

/** One exercise, or a bi-set/tri-set shown together on the same screen. */
function BlockStep({
  items,
  setsOf,
  setSets,
  feel,
  onFeel,
}: {
  items: PlanExercise[];
  setsOf: (id: string) => DraftSet[];
  setSets: (id: string, sets: DraftSet[]) => void;
  feel: Feel;
  onFeel: (patch: Partial<Feel>) => void;
}) {
  const colors = useColors();
  const w = useWorkouts();
  const label = blockLabel(items.length);
  return (
    <View style={{ gap: space.lg }}>
      {label ? (
        <StepIntro
          tag={label}
          text="Faça um exercício seguido do outro, sem descanso. Descanse no fim da volta."
        />
      ) : null}
      {items.map((pe, i) => (
        <View
          key={pe.id}
          style={
            label
              ? {
                  gap: space.md,
                  paddingTop: i > 0 ? space.lg : 0,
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
      <FeelPickers feel={feel} onChange={onFeel} />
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
        borderWidth: 1.5,
        borderColor: cardio.done ? colors.accent : colors.surfaceBorder,
        padding: space.md,
        gap: space.md,
      }}
    >
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: cardio.done }}
        accessibilityLabel={`Fiz ${machine.label.toLowerCase()}`}
        onPress={toggle}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <ExerciseImage
          exercise={machine}
          size={64}
          radius={16}
          animate={cardio.done}
          frame={cardio.done ? undefined : 1}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.itemTitle, { color: colors.ink }]}>
            {machine.name}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {last
              ? `Última vez (${dayMonth(last.date)}): ${cardioSummary(last)}`
              : 'Ainda sem registro'}
          </Text>
        </View>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: cardio.done ? colors.accent : colors.surfaceMuted,
          }}
        >
          <Icon
            name={cardio.done ? 'check' : 'plus'}
            size={18}
            color={cardio.done ? colors.onAccent : colors.inkSecondary}
            strokeWidth={2.6}
          />
        </View>
      </Pressable>

      {cardio.done ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Field
            label="Tempo (min)"
            value={cardio.durationMin}
            onChange={(durationMin) => onChange({ durationMin })}
            decimal
          />
          <Field
            label="Calorias (kcal)"
            value={cardio.calories}
            onChange={(calories) =>
              onChange({ calories: Math.round(calories) })
            }
          />
          <Field
            label="Distância (km)"
            value={cardio.distanceKm}
            onChange={(distanceKm) => onChange({ distanceKm })}
            decimal
          />
          {treadmill ? (
            <>
              <Field
                label="Velocidade (km/h)"
                value={cardio.speedKmh}
                onChange={(speedKmh) => onChange({ speedKmh })}
                decimal
              />
              <Field
                label="Inclinação (%)"
                value={cardio.inclinePct}
                onChange={(inclinePct) => onChange({ inclinePct })}
                decimal
              />
            </>
          ) : (
            <Field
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

/** A number the user types, with its label, half a row wide. */
function Field({
  label,
  value,
  onChange,
  decimal,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  decimal?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={{ width: '48%', flexGrow: 1, gap: 6 }}>
      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row' }}>
        <NumberCell
          label={label}
          value={value}
          onChange={onChange}
          decimal={decimal}
        />
      </View>
    </View>
  );
}

function NextRow({
  step,
  title,
  subtitle,
  absId,
  machine,
  onPress,
}: {
  step: WorkoutStep;
  title: string;
  subtitle: string;
  absId: string;
  machine: CardioKind;
  onPress: () => void;
}) {
  const colors = useColors();
  const imageOf =
    step.kind === 'cardio'
      ? CARDIO_MACHINES[machine]
      : exerciseById(step.kind === 'abs' ? absId : step.items[0].exerciseId);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 10,
        borderRadius: radii.row,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {imageOf ? (
        <ExerciseImage
          exercise={imageOf}
          size={52}
          radius={14}
          animate={false}
          frame={1}
        />
      ) : (
        <LetterBadge letter="?" size={52} />
      )}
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
