import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { MuscleThumb } from '../../../src/design-system/BodyMap';
import {
  Button,
  Card,
  ErrorBanner,
  IconButton,
  LetterBadge,
  Screen,
  Segmented,
  Tag,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { radii, space, type } from '../../../src/design-system/tokens';
import { today, WEEKDAYS } from '../../../src/shared/dates';
import { GROUP_LABEL } from '../../../src/features/exercises/catalog';
import { nextPlan, planGroups } from '../../../src/features/workouts/stats';
import {
  TEMPLATES,
  type Template,
} from '../../../src/features/workouts/templates';
import { useWorkouts } from '../../../src/features/workouts/WorkoutProvider';

export default function Fichas() {
  const colors = useColors();
  const w = useWorkouts();
  const [tab, setTab] = useState<'mine' | 'models'>('mine');
  const [busy, setBusy] = useState<string | null>(null);
  const next = nextPlan(w.plans, w.sessions, today());

  const applyTemplate = (t: Template) => {
    Alert.alert(
      t.name,
      `Criar ${t.plans.length} fichas (${t.plans.map((p) => p.letter).join(', ')}) a partir deste modelo? Você pode editar tudo depois.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Criar fichas',
          onPress: async () => {
            setBusy(t.id);
            try {
              for (const plan of t.plans) await w.savePlan(plan);
              setTab('mine');
            } catch (e) {
              Alert.alert(
                'Não deu certo',
                e instanceof Error ? e.message : 'Tente de novo.',
              );
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen onRefresh={() => void w.reload()} refreshing={false}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}
      >
        <Text
          accessibilityRole="header"
          style={[type.screenTitle, { color: colors.ink, flex: 1 }]}
        >
          Fichas
        </Text>
        <IconButton
          icon="plus"
          label="Nova ficha"
          tone="accent"
          onPress={() => router.push('/ficha/nova')}
        />
      </View>

      <Segmented
        label="Tipo de ficha"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'mine', label: 'Minhas fichas' },
          { value: 'models', label: 'Modelos prontos' },
        ]}
      />

      {w.error ? <ErrorBanner message={w.error} /> : null}

      {tab === 'mine' ? (
        <View style={{ gap: space.md }}>
          {w.plans.map((p) => {
            const isNext = next?.plan.id === p.id;
            const groups = planGroups(p);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`Ficha ${p.letter}: ${p.title}`}
                onPress={() => router.push(`/ficha/${p.id}`)}
                style={({ pressed }) => ({
                  backgroundColor: colors.surface,
                  borderRadius: radii.card,
                  padding: 18,
                  gap: 18,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <LetterBadge
                    letter={p.letter}
                    size={56}
                    highlighted={isNext}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        type.title,
                        { color: colors.ink, fontSize: 20, lineHeight: 25 },
                      ]}
                    >
                      {p.title}
                    </Text>
                    <Text
                      style={[
                        type.small,
                        { color: colors.inkSecondary, marginTop: 2 },
                      ]}
                    >
                      {[
                        p.weekday !== null ? WEEKDAYS[p.weekday] : null,
                        `${p.exercises.length} exercícios`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  {isNext ? (
                    <Tag
                      label="Próxima"
                      color={colors.accentInk}
                      background={colors.accentSoft}
                    />
                  ) : (
                    <Icon
                      name="chevronRight"
                      size={18}
                      color={colors.inkSecondary}
                    />
                  )}
                </View>
                {groups.length > 0 ? (
                  <View style={{ flexDirection: 'row', gap: 5 }}>
                    {groups.map((g) => (
                      <View key={g} style={{ flex: 1, maxWidth: 54, gap: 6 }}>
                        <View
                          style={{
                            height: 48,
                            borderRadius: 17,
                            overflow: 'hidden',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: colors.surfaceMuted,
                          }}
                        >
                          <MuscleThumb
                            group={g}
                            width={44}
                            outline={colors.surfaceMuted}
                          />
                        </View>
                        <Text
                          numberOfLines={1}
                          style={[
                            type.caption,
                            {
                              fontSize: 10.5,
                              letterSpacing: -0.2,
                              textAlign: 'center',
                              color: colors.inkSecondary,
                            },
                          ]}
                        >
                          {GROUP_LABEL[g]}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/ficha/nova')}
            style={({ pressed }) => ({
              height: 84,
              borderRadius: radii.card,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.muscleOff,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 10,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Icon name="plus" size={22} color={colors.inkSecondary} />
            <Text style={[type.label, { color: colors.inkSecondary }]}>
              Nova ficha
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          {TEMPLATES.map((t) => (
            <Card key={t.id} style={{ gap: 14 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: space.md,
                }}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    style={[
                      type.title,
                      { color: colors.ink, fontSize: 21, lineHeight: 26 },
                    ]}
                  >
                    {t.name}
                  </Text>
                  <Text style={[type.small, { color: colors.inkSecondary }]}>
                    {t.level}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 7 }}>
                  <View style={{ flexDirection: 'row', gap: 5 }}>
                    {Array.from({ length: 7 }, (_, i) => (
                      <View
                        key={i}
                        style={{
                          width: 7,
                          height: 22,
                          borderRadius: 4,
                          backgroundColor:
                            i < parseInt(t.frequency, 10)
                              ? colors.accent
                              : colors.track,
                        }}
                      />
                    ))}
                  </View>
                  <Text
                    style={[type.captionStrong, { color: colors.inkSecondary }]}
                  >
                    {t.frequency}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  type.body,
                  { color: colors.inkSecondary, fontSize: 14, lineHeight: 21 },
                ]}
              >
                {t.description}
              </Text>
              <View style={{ gap: 8 }}>
                {t.plans.map((p) => (
                  <View
                    key={p.letter}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <LetterBadge letter={p.letter} size={30} />
                    <Text style={[type.label, { color: colors.ink, flex: 1 }]}>
                      {p.title}
                    </Text>
                  </View>
                ))}
              </View>
              <Button
                label="Usar como base"
                variant="secondary"
                loading={busy === t.id}
                disabled={busy !== null && busy !== t.id}
                onPress={() => applyTemplate(t)}
                style={{ minHeight: 48 }}
              />
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
