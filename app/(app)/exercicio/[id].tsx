import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BigNumber,
  Button,
  Card,
  EmptyState,
  Fade,
  IconButton,
  KneeTag,
  LetterBadge,
  Screen,
  ScreenHeader,
  SectionHeader,
  Sheet,
  Tag,
} from '../../../src/design-system/components';
import { ExerciseImage } from '../../../src/design-system/ExerciseImage';
import { useColors } from '../../../src/design-system/theme';
import { radii, space, type } from '../../../src/design-system/tokens';
import { dayMonth, shortDate } from '../../../src/shared/dates';
import {
  exerciseById,
  GROUP_LABEL,
  muscleLabel,
} from '../../../src/features/exercises/catalog';
import {
  formatKg,
  personalRecords,
  targetLabel,
  topSet,
} from '../../../src/features/workouts/stats';
import { useWorkouts } from '../../../src/features/workouts/WorkoutProvider';

export default function ExerciseDetail() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const w = useWorkouts();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = exerciseById(id);
  const [frame, setFrame] = useState<0 | 1 | undefined>(undefined);
  const [choosing, setChoosing] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  const history = useMemo(() => {
    const dates = new Map(w.sessions.map((s) => [s.id, s]));
    const bySession = new Map<string, typeof w.sets>();
    for (const s of w.sets) {
      if (s.exerciseId !== id) continue;
      bySession.set(s.sessionId, [...(bySession.get(s.sessionId) ?? []), s]);
    }
    return [...bySession.entries()]
      .map(([sessionId, sets]) => ({ session: dates.get(sessionId), sets }))
      .filter((h) => h.session)
      .sort((a, b) => b.session!.date.localeCompare(a.session!.date));
  }, [w, id]);

  if (!exercise) {
    return (
      <Screen withTabBar={false}>
        <ScreenHeader title="Exercício" onBack={() => router.back()} />
        <EmptyState
          title="Exercício não encontrado"
          message="Ele pode ter saído da biblioteca."
        />
      </Screen>
    );
  }

  const record = personalRecords(w).find((r) => r.exerciseId === id);
  const last = history[0];
  const lastTop = last ? topSet(last.sets) : null;
  const inPlans = w.plans.filter((p) =>
    p.exercises.some((e) => e.exerciseId === id),
  );
  const inPlan = inPlans[0]?.exercises.find((e) => e.exerciseId === id);

  const addTo = async (planId: string) => {
    const plan = w.planById.get(planId);
    if (!plan) return;
    setAdding(planId);
    try {
      await w.savePlan({
        id: plan.id,
        letter: plan.letter,
        title: plan.title,
        weekday: plan.weekday,
        exercises: [
          ...plan.exercises.map(
            ({ exerciseId, sets, repsMin, repsMax, note }) => ({
              exerciseId,
              sets,
              repsMin,
              repsMax,
              note,
            }),
          ),
          {
            exerciseId: exercise.id,
            sets: 3,
            repsMin: 8,
            repsMax: 12,
            note: null,
          },
        ],
      });
      setChoosing(false);
      Alert.alert(
        'Adicionado',
        `${exercise.name} entrou na ficha ${plan.letter}.`,
      );
    } catch (e) {
      Alert.alert('Não deu certo', e instanceof Error ? e.message : '');
    } finally {
      setAdding(null);
    }
  };

  const tile = (
    label: string,
    value: string,
    unit: string | undefined,
    hint: string,
  ) => (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.surface,
        borderRadius: 24,
        padding: 14,
        gap: 8,
      }}
    >
      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        {label}
      </Text>
      <BigNumber value={value} unit={unit} size={26} />
      <Text
        style={[type.caption, { color: colors.inkSecondary, fontSize: 11 }]}
      >
        {hint}
      </Text>
    </View>
  );

  return (
    <Screen
      withTabBar={false}
      contentStyle={{ paddingTop: 0 }}
      footer={
        <Button
          label="Adicionar a uma ficha"
          icon="plus"
          onPress={() =>
            w.plans.length ? setChoosing(true) : router.push('/ficha/nova')
          }
        />
      }
    >
      <View style={{ marginHorizontal: -space.xl }}>
        <ExerciseImage
          exercise={exercise}
          height={360}
          radius={0}
          frame={frame}
        />
        <Fade color={colors.canvas} from={0.62} />
        <View
          style={{
            position: 'absolute',
            top: insets.top + space.md,
            left: space.xl,
          }}
        >
          <IconButton
            icon="back"
            label="Voltar"
            tone="canvas"
            onPress={() => router.back()}
          />
        </View>
        <View
          style={{
            position: 'absolute',
            bottom: 34,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {([0, 1] as const).map((f) => (
            <Pressable
              key={f}
              accessibilityRole="button"
              accessibilityLabel={
                f === 0 ? 'Mostrar posição inicial' : 'Mostrar posição final'
              }
              onPress={() => setFrame(frame === f ? undefined : f)}
              hitSlop={10}
              style={{
                height: 8,
                width: frame === f ? 24 : 8,
                borderRadius: 4,
                backgroundColor: frame === f ? colors.accent : colors.ink,
              }}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: space.md }}>
        <Text
          accessibilityRole="header"
          style={[
            type.title,
            { color: colors.ink, fontSize: 32, lineHeight: 37 },
          ]}
        >
          {exercise.name}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Tag
            label={muscleLabel(exercise)}
            color={colors.onAccent}
            background={colors.accent}
          />
          {exercise.sub ? (
            <Tag
              label={GROUP_LABEL[exercise.group]}
              background={colors.surface}
            />
          ) : null}
          <Tag label={exercise.equipment} background={colors.surface} />
          <KneeTag impact={exercise.knee} background={colors.surface} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {tile(
          'Última carga',
          lastTop ? formatKg(lastTop.weightKg, false) : '—',
          lastTop && lastTop.weightKg > 0 ? 'kg' : undefined,
          last
            ? `${dayMonth(last.session!.date)} · ${last.sets.length} × ${lastTop?.reps ?? ''}`
            : 'ainda não fez',
        )}
        {tile(
          'Recorde',
          record ? formatKg(record.weightKg, false) : '—',
          record ? 'kg' : undefined,
          record ? `× ${record.reps} reps` : 'sem registro',
        )}
        {tile(
          'Na ficha',
          inPlans.length ? inPlans.map((p) => p.letter).join(', ') : '—',
          undefined,
          inPlan
            ? `${targetLabel(inPlan.sets, inPlan.repsMin, inPlan.repsMax)} reps`
            : 'em nenhuma',
        )}
      </View>

      <Card style={{ gap: 18 }}>
        <SectionHeader title="Como fazer" />
        {exercise.steps.map((step, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
            <LetterBadge letter={String(i + 1)} size={32} />
            <Text
              style={[type.body, { color: colors.ink, flex: 1, paddingTop: 5 }]}
            >
              {step}
            </Text>
          </View>
        ))}
      </Card>

      <Card style={{ gap: space.lg }}>
        <SectionHeader title="Histórico" />
        {history.length === 0 ? (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            As cargas aparecem aqui depois do primeiro treino com este
            exercício.
          </Text>
        ) : (
          <View style={{ gap: space.lg }}>
            {history.slice(0, 12).map((h, i) => {
              const top = topSet(h.sets);
              const plan = h.session!.planId
                ? w.planById.get(h.session!.planId)
                : null;
              return (
                <View
                  key={h.session!.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View>
                    <Text style={[type.label, { color: colors.ink }]}>
                      {shortDate(h.session!.date)}
                    </Text>
                    {plan ? (
                      <Text
                        style={[
                          type.caption,
                          { color: colors.inkSecondary, marginTop: 2 },
                        ]}
                      >
                        Ficha {plan.letter}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[type.label, { color: colors.inkSecondary }]}>
                    {h.sets.length} × {top?.reps}
                    {'   '}
                    <Text
                      style={[
                        type.section,
                        { color: i === 0 ? colors.accentInk : colors.ink },
                      ]}
                    >
                      {top ? formatKg(top.weightKg) : ''}
                    </Text>
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <Sheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        title="Adicionar a qual ficha?"
      >
        {w.plans.map((p) => {
          const has = p.exercises.some((e) => e.exerciseId === exercise.id);
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ disabled: has || adding !== null }}
              disabled={has || adding !== null}
              onPress={() => void addTo(p.id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                padding: 14,
                borderRadius: radii.row,
                backgroundColor: colors.surface,
                opacity: has ? 0.5 : pressed ? 0.8 : 1,
              })}
            >
              <LetterBadge letter={p.letter} highlighted={adding === p.id} />
              <View style={{ flex: 1 }}>
                <Text style={[type.itemTitle, { color: colors.ink }]}>
                  {p.title}
                </Text>
                <Text style={[type.caption, { color: colors.inkSecondary }]}>
                  {has
                    ? 'Já está nesta ficha'
                    : `${p.exercises.length} exercícios`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Sheet>
    </Screen>
  );
}
