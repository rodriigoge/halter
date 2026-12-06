import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  KneeTag,
  LetterBadge,
  Screen,
  SectionHeader,
} from '../../src/design-system/components';
import { ExerciseImage } from '../../src/design-system/ExerciseImage';
import { Icon } from '../../src/design-system/Icon';
import { useColors } from '../../src/design-system/theme';
import { fonts, radii, space, type } from '../../src/design-system/tokens';
import { dayMonth } from '../../src/shared/dates';
import {
  exerciseById,
  muscleLabel,
} from '../../src/features/exercises/catalog';
import {
  formatKg,
  lastPerformance,
  targetLabel,
} from '../../src/features/workouts/stats';
import type { DraftSet } from '../../src/features/workouts/types';
import { useWorkouts } from '../../src/features/workouts/WorkoutProvider';

const RIR = [0, 1, 2, 3, 4];
const PAIN = Array.from({ length: 11 }, (_, i) => i);

/** "32,5" ⇄ 32.5; empty or invalid text keeps the previous number. */
const parseNumber = (text: string, fallback: number) => {
  const n = Number(text.replace(',', '.'));
  return text.trim() === '' || Number.isNaN(n) ? fallback : n;
};
const showNumber = (n: number) => String(n).replace('.', ',');

function NumberCell({
  value,
  onChange,
  label,
  decimal,
  done,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decimal?: boolean;
  done: boolean;
}) {
  const colors = useColors();
  const [text, setText] = useState(showNumber(value));
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      accessibilityLabel={label}
      value={focused ? text : showNumber(value)}
      onFocus={() => {
        setText(showNumber(value));
        setFocused(true);
      }}
      onBlur={() => setFocused(false)}
      onChangeText={(t) => {
        setText(t);
        onChange(Math.max(0, parseNumber(t, value)));
      }}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      style={{
        flex: 1,
        height: 46,
        borderRadius: radii.field,
        backgroundColor: done ? 'transparent' : colors.surfaceMuted,
        textAlign: 'center',
        fontFamily: fonts.display,
        fontSize: 18,
        color: colors.ink,
      }}
    />
  );
}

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

  const index = Math.min(active.current, plan.exercises.length - 1);
  const item = plan.exercises[index];
  const exercise = exerciseById(item.exerciseId);
  const sets: DraftSet[] = active.logs[item.exerciseId] ?? [];
  const feel = active.feel[item.exerciseId] ?? { rir: null, kneePain: null };
  const last = lastPerformance(w, item.exerciseId);
  const doneCount = (id: string) =>
    (active.logs[id] ?? []).filter((s) => s.done).length;
  const totalDone = plan.exercises.reduce(
    (sum, pe) => sum + doneCount(pe.exerciseId),
    0,
  );
  const isLast = index === plan.exercises.length - 1;

  const setSets = (next: DraftSet[]) =>
    w.updateActive((a) => ({
      ...a,
      logs: { ...a.logs, [item.exerciseId]: next },
    }));
  const patchSet = (i: number, patch: Partial<DraftSet>) =>
    setSets(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const setFeel = (patch: Partial<typeof feel>) =>
    w.updateActive((a) => ({
      ...a,
      feel: { ...a.feel, [item.exerciseId]: { ...feel, ...patch } },
    }));
  const goTo = (i: number) => w.updateActive((a) => ({ ...a, current: i }));

  const toggleDone = (i: number) => {
    const done = !sets[i].done;
    patchSet(i, { done });
    if (done)
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
  };

  const addSet = () => {
    const previous = sets[sets.length - 1];
    setSets([
      ...sets,
      {
        reps: previous?.reps ?? item.repsMin,
        weightKg: previous?.weightKg ?? 0,
        done: false,
      },
    ]);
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
    if (totalDone === 0) {
      Alert.alert(
        'Nenhuma série feita',
        'Marque as séries feitas com ✓ antes de concluir.',
      );
      return;
    }
    const missing = plan.exercises.filter(
      (pe) => doneCount(pe.exerciseId) === 0,
    ).length;
    Alert.alert(
      'Concluir treino?',
      missing
        ? `${totalDone} séries feitas. ${missing} exercício(s) ficaram sem série e não entram no registro.`
        : `${totalDone} séries feitas.`,
      [
        { text: 'Continuar treinando', style: 'cancel' },
        { text: 'Concluir', onPress: () => void finish() },
      ],
    );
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

  return (
    <Screen
      withTabBar={false}
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {index > 0 ? (
            <IconButton
              icon="back"
              label="Exercício anterior"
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
              label="Próximo exercício"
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
            Ficha {plan.letter} · exercício {index + 1} de{' '}
            {plan.exercises.length}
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
        accessibilityValue={{
          min: 0,
          max: plan.exercises.length,
          now: index + 1,
        }}
        style={{ flexDirection: 'row', gap: 4 }}
      >
        {plan.exercises.map((pe, i) => {
          const full = doneCount(pe.exerciseId) >= pe.sets;
          return (
            <Pressable
              key={pe.id}
              accessibilityLabel={`Ir para o exercício ${i + 1}`}
              onPress={() => goTo(i)}
              hitSlop={{ top: 10, bottom: 10 }}
              style={{
                flex: 1,
                height: 6,
                borderRadius: 3,
                backgroundColor:
                  i === index
                    ? colors.ink
                    : full
                      ? colors.accent
                      : doneCount(pe.exerciseId)
                        ? colors.accentInk
                        : colors.surfaceMuted,
                opacity:
                  i === index || full || doneCount(pe.exerciseId) ? 1 : 0.9,
              }}
            />
          );
        })}
      </View>

      {exercise ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre como fazer o exercício"
          onPress={() => router.push(`/exercicio/${exercise.id}`)}
        >
          <ExerciseImage exercise={exercise} height={200} radius={radii.hero} />
        </Pressable>
      ) : null}

      <View style={{ gap: 6 }}>
        <Text
          accessibilityRole="header"
          style={[
            type.title,
            { color: colors.ink, fontSize: 26, lineHeight: 31 },
          ]}
        >
          {exercise?.name ?? item.exerciseId}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {exercise ? `${muscleLabel(exercise)} · ` : ''}Meta{' '}
            {targetLabel(item.sets, item.repsMin, item.repsMax)}
          </Text>
          {exercise ? <KneeTag impact={exercise.knee} /> : null}
        </View>
        {item.note ? (
          <Text style={[type.small, { color: colors.ink }]}>
            📝 {item.note}
          </Text>
        ) : null}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: colors.accentSoft,
          borderRadius: radii.tile,
          padding: 12,
        }}
      >
        <Icon name="calendar" size={18} color={colors.accentInk} />
        <Text style={[type.small, { color: colors.ink, flex: 1 }]}>
          {last
            ? `Última vez (${dayMonth(last.date)}): ${last.sets
                .map((s) => `${s.reps} × ${formatKg(s.weightKg)}`)
                .join(' · ')}`
            : 'Primeira vez neste exercício. Comece leve.'}
        </Text>
      </View>

      <Card style={{ padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 2 }}>
          <Text
            style={[type.caption, { color: colors.inkSecondary, width: 28 }]}
          >
            Série
          </Text>
          <Text
            style={[
              type.caption,
              { color: colors.inkSecondary, flex: 1, textAlign: 'center' },
            ]}
          >
            kg
          </Text>
          <Text
            style={[
              type.caption,
              { color: colors.inkSecondary, flex: 1, textAlign: 'center' },
            ]}
          >
            Reps
          </Text>
          <View style={{ width: 46 }} />
        </View>
        {sets.map((s, i) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderRadius: radii.field,
              backgroundColor: s.done ? colors.accentSoft : 'transparent',
              paddingVertical: 2,
              paddingHorizontal: 2,
            }}
          >
            <Text
              style={{
                width: 28,
                textAlign: 'center',
                fontFamily: fonts.display,
                fontSize: 16,
                color: colors.inkSecondary,
              }}
            >
              {i + 1}
            </Text>
            <NumberCell
              label={`Carga da série ${i + 1} em kg`}
              value={s.weightKg}
              decimal
              done={s.done}
              onChange={(weightKg) => patchSet(i, { weightKg })}
            />
            <NumberCell
              label={`Repetições da série ${i + 1}`}
              value={s.reps}
              done={s.done}
              onChange={(reps) => patchSet(i, { reps: Math.round(reps) })}
            />
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Série ${i + 1} feita`}
              accessibilityState={{ checked: s.done }}
              onPress={() => toggleDone(i)}
              onLongPress={() =>
                sets.length > 1 &&
                Alert.alert(`Tirar a série ${i + 1}?`, undefined, [
                  { text: 'Cancelar', style: 'cancel' },
                  {
                    text: 'Tirar',
                    style: 'destructive',
                    onPress: () => setSets(sets.filter((_, j) => j !== i)),
                  },
                ])
              }
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: s.done ? colors.accent : colors.surfaceMuted,
              }}
            >
              <Icon
                name="check"
                size={20}
                color={s.done ? colors.onAccent : colors.inkSecondary}
                strokeWidth={2.8}
              />
            </Pressable>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={addSet}
          style={({ pressed }) => ({
            height: 44,
            borderRadius: radii.field,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.muscleOff,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 6,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon name="plus" size={16} color={colors.inkSecondary} />
          <Text style={[type.label, { color: colors.inkSecondary }]}>
            Adicionar série
          </Text>
        </Pressable>
        <Text
          style={[
            type.caption,
            { color: colors.inkSecondary, textAlign: 'center' },
          ]}
        >
          Segure o ✓ para tirar uma série. Use 0 kg para peso do corpo.
        </Text>
      </Card>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Quantas reps sobraram? (RIR)" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {RIR.map((r) => {
            const on = feel.rir === r;
            return (
              <Pressable
                key={r}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${r}${r === 4 ? ' ou mais' : ''} repetições sobrando`}
                onPress={() => setFeel({ rir: on ? null : r })}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.ink : colors.surface,
                }}
              >
                <Text
                  style={[
                    type.label,
                    {
                      fontFamily: fonts.bold,
                      color: on ? colors.canvas : colors.ink,
                    },
                  ]}
                >
                  {r === 4 ? '4+' : r}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Dor no joelho" hint="0 = nenhuma · 10 = forte" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {PAIN.map((p) => {
            const on = feel.kneePain === p;
            const tone =
              p === 0
                ? colors.surface
                : p <= 3
                  ? '#8FE3B0'
                  : p <= 6
                    ? '#F5C451'
                    : '#F2836B';
            return (
              <Pressable
                key={p}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Dor ${p}`}
                onPress={() => setFeel({ kneePain: on ? null : p })}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? tone : colors.surface,
                  borderWidth: on && p === 0 ? 1.5 : 0,
                  borderColor: colors.ink,
                }}
              >
                <Text
                  style={[
                    type.label,
                    {
                      fontFamily: fonts.bold,
                      color: on && p > 0 ? '#111214' : colors.ink,
                    },
                  ]}
                >
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {feel.kneePain !== null && feel.kneePain >= 5 ? (
          <Text style={[type.small, { color: colors.danger }]}>
            Dor alta: reduza a carga ou troque por um exercício de menor impacto
            no joelho.
          </Text>
        ) : null}
      </View>

      {!isLast ? (
        <View style={{ gap: 10 }}>
          <SectionHeader title="A seguir" />
          {plan.exercises.slice(index + 1).map((pe, k) => {
            const ex = exerciseById(pe.exerciseId);
            return (
              <Pressable
                key={pe.id}
                accessibilityRole="button"
                onPress={() => goTo(index + 1 + k)}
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
                {ex ? (
                  <ExerciseImage
                    exercise={ex}
                    size={52}
                    radius={14}
                    animate={false}
                    frame={1}
                  />
                ) : (
                  <LetterBadge letter="?" size={52} />
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={[type.itemTitle, { color: colors.ink }]}
                  >
                    {ex?.name ?? pe.exerciseId}
                  </Text>
                  <Text style={[type.caption, { color: colors.inkSecondary }]}>
                    {targetLabel(pe.sets, pe.repsMin, pe.repsMax)}
                    {doneCount(pe.exerciseId)
                      ? ` · ${doneCount(pe.exerciseId)} feitas`
                      : ''}
                  </Text>
                </View>
                <Icon
                  name="chevronRight"
                  size={18}
                  color={colors.inkSecondary}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}
