import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  Button,
  Dot,
  ErrorBanner,
  IconButton,
  LetterBadge,
  Screen,
  Segmented,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import {
  fonts,
  pastelInk,
  radii,
  space,
  type,
} from '../../../src/design-system/tokens';
import { today, WEEKDAYS } from '../../../src/shared/dates';
import {
  GROUP_COLOR,
  GROUP_LABEL,
} from '../../../src/features/exercises/catalog';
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
          filled
          size={48}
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
                  borderWidth: 1,
                  borderColor: colors.surfaceBorder,
                  borderRadius: 26,
                  padding: 18,
                  gap: 14,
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
                  <LetterBadge letter={p.letter} highlighted={isNext} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        type.bodyStrong,
                        { color: colors.ink, fontSize: 17 },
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
                        isNext ? 'próxima' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <Icon
                    name="chevronRight"
                    size={18}
                    color={colors.inkSecondary}
                  />
                </View>
                {groups.length > 0 ? (
                  <View
                    style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
                  >
                    {groups.map((g) => (
                      <View
                        key={g}
                        style={{
                          height: 28,
                          paddingHorizontal: 10,
                          borderRadius: 14,
                          backgroundColor: colors.surfaceMuted,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Dot color={GROUP_COLOR[g]} />
                        <Text
                          style={[type.captionStrong, { color: colors.ink }]}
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
              height: 92,
              borderRadius: 26,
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
            <View
              key={t.id}
              style={{
                backgroundColor: t.color,
                borderRadius: 26,
                padding: space.xl,
                gap: 10,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    height: 26,
                    paddingHorizontal: 10,
                    borderRadius: 13,
                    backgroundColor: 'rgba(17,18,20,0.1)',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={[type.captionStrong, { color: pastelInk }]}>
                    {t.frequency}
                  </Text>
                </View>
                <Text style={[type.captionStrong, { color: pastelInk }]}>
                  {t.level}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: fonts.display,
                  fontSize: 22,
                  color: pastelInk,
                  marginTop: 4,
                }}
              >
                {t.name}
              </Text>
              <Text style={[type.small, { color: '#34353A' }]}>
                {t.description}
              </Text>
              <Text style={[type.caption, { color: '#34353A' }]}>
                {t.plans.map((p) => `${p.letter}: ${p.title}`).join(' · ')}
              </Text>
              <Button
                label="Usar como base"
                variant="ink"
                loading={busy === t.id}
                disabled={busy !== null && busy !== t.id}
                onPress={() => applyTemplate(t)}
                style={{
                  alignSelf: 'flex-start',
                  minHeight: 44,
                  borderRadius: radii.pill,
                }}
              />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
