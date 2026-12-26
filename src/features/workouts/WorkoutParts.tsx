import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { KneeTag, LetterBadge } from '../../design-system/components';
import { ExerciseImage } from '../../design-system/ExerciseImage';
import { Icon } from '../../design-system/Icon';
import { useColors } from '../../design-system/theme';
import { fonts, radii, space, type } from '../../design-system/tokens';
import { dayMonth } from '../../shared/dates';
import { exerciseById, muscleLabel } from '../exercises/catalog';
import { formatKg, lastPerformance, targetLabel } from './stats';
import type { DraftSet, WorkoutData } from './types';

// Pieces of the workout screen: the number fields and one exercise with its
// sets.

/** "32,5" ⇄ 32.5; empty or invalid text keeps the previous number. */
const parseNumber = (text: string, fallback: number) => {
  const n = Number(text.replace(',', '.'));
  return text.trim() === '' || Number.isNaN(n) ? fallback : n;
};
const showNumber = (n: number) => String(n).replace('.', ',');

function useNumberInput(value: number, onChange: (value: number) => void) {
  const [text, setText] = useState(showNumber(value));
  const [focused, setFocused] = useState(false);
  return {
    value: focused ? text : showNumber(value),
    onFocus: () => {
      setText(showNumber(value));
      setFocused(true);
    },
    onBlur: () => setFocused(false),
    onChangeText: (t: string) => {
      setText(t);
      onChange(Math.max(0, parseNumber(t, value)));
    },
  };
}

type NumberFieldProps = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  unit?: string;
  decimal?: boolean;
};

/** Number with its unit in a pill, for the kg and reps of a set. */
function NumberCell({
  value,
  onChange,
  label,
  unit,
  decimal,
  done,
}: NumberFieldProps & { done: boolean }) {
  const colors = useColors();
  const input = useRef<TextInput>(null);
  return (
    <Pressable
      accessible={false}
      onPress={() => input.current?.focus()}
      style={{
        flex: 1,
        height: 52,
        borderRadius: 26,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: done ? 'transparent' : colors.surfaceMuted,
      }}
    >
      <TextInput
        ref={input}
        accessibilityLabel={label}
        {...useNumberInput(value, onChange)}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        selectTextOnFocus
        style={{
          // A little room left of centre for loads like 102,5.
          flex: decimal ? 1.3 : 1,
          minWidth: 0,
          height: 52,
          padding: 0,
          textAlign: 'right',
          fontFamily: fonts.display,
          fontSize: 20,
          letterSpacing: -0.6,
          color: colors.ink,
        }}
      />
      <Text style={[type.caption, { flex: 1, color: colors.inkSecondary }]}>
        {unit}
      </Text>
    </Pressable>
  );
}

/** Labelled number in a tile, two to a row, for the cardio fields. */
export function NumberTile({
  value,
  onChange,
  label,
  unit,
  decimal,
  color,
}: NumberFieldProps & { color?: string }) {
  const colors = useColors();
  const input = useRef<TextInput>(null);
  return (
    <Pressable
      accessible={false}
      onPress={() => input.current?.focus()}
      style={{
        width: '48%',
        flexGrow: 1,
        borderRadius: radii.tile,
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
        backgroundColor: colors.surfaceMuted,
      }}
    >
      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <TextInput
          ref={input}
          accessibilityLabel={unit ? `${label} em ${unit}` : label}
          {...useNumberInput(value, onChange)}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          selectTextOnFocus
          style={{
            flex: 1,
            minWidth: 0,
            height: 40,
            padding: 0,
            fontFamily: fonts.display,
            fontSize: 25,
            letterSpacing: -1,
            color: color ?? colors.ink,
          }}
        />
        {unit ? (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {unit}
          </Text>
        ) : null}
      </View>
    </Pressable>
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

  const heading = (
    <View style={{ gap: 7, flex: compact ? 1 : undefined }}>
      <Text
        accessibilityRole="header"
        style={[
          type.title,
          {
            color: colors.ink,
            fontSize: compact ? 21 : 30,
            lineHeight: compact ? 26 : 35,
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
        <Text style={[type.label, { color: colors.inkSecondary }]}>
          {exercise ? `${muscleLabel(exercise)} · ` : ''}Meta{' '}
          {targetLabel(target.sets, target.repsMin, target.repsMax)}
        </Text>
        {exercise ? <KneeTag impact={exercise.knee} /> : null}
      </View>
      {note ? (
        <Text style={[type.small, { color: colors.ink }]}>📝 {note}</Text>
      ) : null}
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      <View
        style={
          compact
            ? { flexDirection: 'row', alignItems: 'center', gap: 14 }
            : { gap: 14 }
        }
      >
        {exercise ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Abre como fazer o exercício"
            onPress={() => router.push(`/exercicio/${exercise.id}`)}
          >
            {compact ? (
              <ExerciseImage exercise={exercise} size={104} radius={26} />
            ) : (
              <ExerciseImage exercise={exercise} height={226} radius={30} />
            )}
            {badge ? (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  left: -4,
                  borderWidth: 4,
                  borderColor: colors.canvas,
                  borderRadius: 20,
                }}
              >
                <LetterBadge letter={badge} size={32} highlighted />
              </View>
            ) : null}
          </Pressable>
        ) : null}
        {heading}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 4,
        }}
      >
        <Icon name="clock" size={20} color={colors.sets} />
        <View style={{ flex: 1 }}>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {last
              ? `Última vez (${dayMonth(last.date)})`
              : 'Primeira vez neste exercício'}
          </Text>
          <Text style={[type.label, { color: colors.ink }]}>
            {last
              ? last.sets
                  .map((s) => `${s.reps} × ${formatKg(s.weightKg)}`)
                  .join(' · ')
              : 'Comece leve.'}
          </Text>
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 34,
          padding: 9,
          gap: 4,
        }}
      >
        {sets.map((s, i) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderRadius: 31,
              backgroundColor: s.done ? colors.accentSoft : 'transparent',
              padding: 5,
            }}
          >
            <Text
              style={{
                width: 28,
                textAlign: 'center',
                fontFamily: fonts.semibold,
                fontSize: 15,
                color: colors.inkSecondary,
              }}
            >
              {i + 1}
            </Text>
            <NumberCell
              label={`Carga da série ${i + 1} em kg`}
              value={s.weightKg}
              unit="kg"
              decimal
              done={s.done}
              onChange={(weightKg) => patchSet(i, { weightKg })}
            />
            <NumberCell
              label={`Repetições da série ${i + 1}`}
              value={s.reps}
              unit="reps"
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
                width: 52,
                height: 52,
                borderRadius: 26,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: s.done ? 0 : 1.5,
                borderColor: colors.muscleOff,
                backgroundColor: s.done ? colors.accent : 'transparent',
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
            height: 48,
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
            {
              color: colors.inkSecondary,
              textAlign: 'center',
              paddingHorizontal: space.lg,
              paddingBottom: 10,
            },
          ]}
        >
          Segure o ✓ para tirar uma série. Use 0 kg para peso do corpo.
        </Text>
      </View>
    </View>
  );
}
