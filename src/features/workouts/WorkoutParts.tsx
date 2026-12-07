import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Card, KneeTag, SectionHeader } from '../../design-system/components';
import { ExerciseImage } from '../../design-system/ExerciseImage';
import { Icon } from '../../design-system/Icon';
import { useColors } from '../../design-system/theme';
import { fonts, radii, type } from '../../design-system/tokens';
import { dayMonth } from '../../shared/dates';
import { exerciseById, muscleLabel } from '../exercises/catalog';
import { formatKg, lastPerformance, targetLabel } from './stats';
import type { DraftSet, WorkoutData } from './types';

// Pieces of the workout screen: one exercise with its sets, and the
// "how did it feel" pickers (RIR and knee pain).

const RIR = [0, 1, 2, 3, 4];
const PAIN = Array.from({ length: 11 }, (_, i) => i);

/** "32,5" ⇄ 32.5; empty or invalid text keeps the previous number. */
const parseNumber = (text: string, fallback: number) => {
  const n = Number(text.replace(',', '.'));
  return text.trim() === '' || Number.isNaN(n) ? fallback : n;
};
export const showNumber = (n: number) => String(n).replace('.', ',');

export function NumberCell({
  value,
  onChange,
  label,
  decimal,
  done = false,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decimal?: boolean;
  done?: boolean;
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

/** One exercise of the workout: photo, target, last time and its sets. */
export function ExerciseSets({
  data,
  exerciseId,
  target,
  note,
  sets,
  onChange,
  compact = false,
  badge,
}: {
  data: Pick<WorkoutData, 'sessions' | 'sets'>;
  exerciseId: string;
  target: { sets: number; repsMin: number; repsMax: number };
  note?: string | null;
  sets: DraftSet[];
  onChange: (sets: DraftSet[]) => void;
  /** Smaller photo, for exercises shown together in a bi-set or tri-set. */
  compact?: boolean;
  /** Short tag over the photo, like "1" and "2" in a bi-set. */
  badge?: string;
}) {
  const colors = useColors();
  const exercise = exerciseById(exerciseId);
  const last = lastPerformance(data, exerciseId);

  const patchSet = (i: number, patch: Partial<DraftSet>) =>
    onChange(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));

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
    onChange([
      ...sets,
      {
        reps: previous?.reps ?? target.repsMin,
        weightKg: previous?.weightKg ?? 0,
        done: false,
      },
    ]);
  };

  return (
    <View style={{ gap: 14 }}>
      {exercise ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Abre como fazer o exercício"
          onPress={() => router.push(`/exercicio/${exercise.id}`)}
        >
          <ExerciseImage
            exercise={exercise}
            height={compact ? 150 : 200}
            radius={radii.hero}
          />
          {badge ? (
            <View
              style={{
                position: 'absolute',
                top: 10,
                left: 10,
                minWidth: 34,
                height: 34,
                paddingHorizontal: 8,
                borderRadius: 17,
                backgroundColor: colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.display,
                  fontSize: 15,
                  color: colors.onAccent,
                }}
              >
                {badge}
              </Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}

      <View style={{ gap: 6 }}>
        <Text
          accessibilityRole="header"
          style={[
            type.title,
            {
              color: colors.ink,
              fontSize: compact ? 22 : 26,
              lineHeight: compact ? 27 : 31,
            },
          ]}
        >
          {exercise?.name ?? exerciseId}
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
            {targetLabel(target.sets, target.repsMin, target.repsMax)}
          </Text>
          {exercise ? <KneeTag impact={exercise.knee} /> : null}
        </View>
        {note ? (
          <Text style={[type.small, { color: colors.ink }]}>📝 {note}</Text>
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
                    onPress: () => onChange(sets.filter((_, j) => j !== i)),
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
    </View>
  );
}

export type Feel = { rir: number | null; kneePain: number | null };

/** RIR and knee pain of an exercise (or of a whole bi-set). */
export function FeelPickers({
  feel,
  onChange,
}: {
  feel: Feel;
  onChange: (patch: Partial<Feel>) => void;
}) {
  const colors = useColors();
  return (
    <>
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
                onPress={() => onChange({ rir: on ? null : r })}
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
                onPress={() => onChange({ kneePain: on ? null : p })}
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
    </>
  );
}
