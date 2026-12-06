import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  BigNumber,
  Button,
  Card,
  EmptyState,
  KneeTag,
  LetterBadge,
  Screen,
  ScreenHeader,
  SectionHeader,
  Sheet,
} from '../../../src/design-system/components';
import { ExerciseImage } from '../../../src/design-system/ExerciseImage';
import { useColors } from '../../../src/design-system/theme';
import { fonts, radii, space, type } from '../../../src/design-system/tokens';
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
        borderRadius: 20,
        padding: 14,
        gap: 6,
      }}
    >
      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        {label}
      </Text>
      <BigNumber value={value} unit={unit} size={24} />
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
      <ScreenHeader title="" onBack={() => router.back()} />

      <View>
        <ExerciseImage
          exercise={exercise}
          height={260}
          radius={radii.hero}
          frame={frame}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 14,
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
                backgroundColor:
                  frame === f ? colors.accent : 'rgba(17,18,20,0.35)',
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
            { color: colors.ink, fontSize: 30, lineHeight: 35 },
          ]}
        >
          {exercise.name}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <View
            style={{
              height: 30,
              paddingHorizontal: 12,
              borderRadius: 15,
              backgroundColor: colors.accent,
              justifyContent: 'center',
            }}
          >
            <Text style={[type.captionStrong, { color: colors.onAccent }]}>
              {muscleLabel(exercise)}
            </Text>
          </View>
          {exercise.sub ? (
            <View
              style={{
                height: 30,
                paddingHorizontal: 12,
                borderRadius: 15,
                borderWidth: 1,
                borderColor: colors.muscleOff,
                justifyContent: 'center',
              }}
            >
              <Text style={[type.captionStrong, { color: colors.ink }]}>
                {GROUP_LABEL[exercise.group]}
              </Text>
            </View>
          ) : null}
          <View
            style={{
              height: 30,
              paddingHorizontal: 12,
              borderRadius: 15,
              backgroundColor: colors.surface,
              justifyContent: 'center',
            }}
          >
            <Text style={[type.captionStrong, { color: colors.ink }]}>
              {exercise.equipment}
            </Text>
          </View>
          <KneeTag
            impact={exercise.knee}
            style={{
              height: 30,
              borderRadius: 15,
              paddingHorizontal: 12,
              alignSelf: 'auto',
            }}
          />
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

      <Card style={{ gap: space.md, padding: 18 }}>
        <SectionHeader title="Como fazer" />
        {exercise.steps.map((step, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: colors.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 12,
                  color: colors.accentInk,
                }}
              >
                {i + 1}
              </Text>
            </View>
            <Text
              style={[
                type.body,
                { color: colors.ink, flex: 1, fontSize: 14, lineHeight: 20 },
              ]}
            >
              {step}
            </Text>
          </View>
        ))}
      </Card>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Histórico" />
        {history.length === 0 ? (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            As cargas aparecem aqui depois do primeiro treino com este
            exercício.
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
                    paddingVertical: 14,
                    borderBottomWidth:
                      i < Math.min(history.length, 12) - 1 ? 1 : 0,
                    borderBottomColor: colors.divider,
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
                  <Text
                    style={[
                      type.label,
                      { color: i === 0 ? colors.accentInk : colors.ink },
                    ]}
                  >
                    {h.sets.length} × {top?.reps} ·{' '}
                    {top ? formatKg(top.weightKg) : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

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
              <LetterBadge
                letter={p.letter}
                size={44}
                highlighted={adding === p.id}
              />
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
