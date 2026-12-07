import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BodyMap } from '../../../src/design-system/BodyMap';
import {
  Button,
  CheckChip,
  IconButton,
  Screen,
  ScreenHeader,
  SectionHeader,
  Sheet,
  Stepper,
  TextField,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { fonts, radii, space, type } from '../../../src/design-system/tokens';
import { WEEKDAYS_SHORT } from '../../../src/shared/dates';
import {
  exerciseById,
  GROUP_COLOR,
  GROUP_LABEL,
  GROUPS,
  type MuscleGroup,
} from '../../../src/features/exercises/catalog';
import {
  ExerciseRow,
  LibraryFilters,
  useLibraryFilters,
} from '../../../src/features/exercises/components';
import {
  lastPerformance,
  targetLabel,
  topSet,
  formatKg,
} from '../../../src/features/workouts/stats';
import {
  blockLabel,
  canLinkNext,
  normalizeLinks,
  planBlocks,
} from '../../../src/features/workouts/flow';
import type { PlanDraft } from '../../../src/features/workouts/types';
import { useWorkouts } from '../../../src/features/workouts/WorkoutProvider';

type Item = PlanDraft['exercises'][number];

const nextLetter = (taken: string[]) =>
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((l) => !taken.includes(l)) ?? 'A';

export default function EditPlan() {
  const colors = useColors();
  const w = useWorkouts();
  const params = useLocalSearchParams<{ id: string }>();
  const existing = params.id !== 'nova' ? w.planById.get(params.id) : undefined;

  const [letter, setLetter] = useState(
    existing?.letter ?? nextLetter(w.plans.map((p) => p.letter)),
  );
  const [title, setTitle] = useState(existing?.title ?? '');
  const [weekday, setWeekday] = useState<number | null>(
    existing?.weekday ?? null,
  );
  const [items, setItems] = useState<Item[]>(
    existing?.exercises.map(
      ({ exerciseId, sets, repsMin, repsMax, note, linkNext }) => ({
        exerciseId,
        sets,
        repsMin,
        repsMax,
        note,
        linkNext,
      }),
    ) ?? [],
  );
  const [extraGroups, setExtraGroups] = useState<Set<MuscleGroup>>(new Set());
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const itemGroups = useMemo(
    () =>
      new Set(
        items
          .map((i) => exerciseById(i.exerciseId)?.group)
          .filter((g): g is MuscleGroup => Boolean(g)),
      ),
    [items],
  );
  const selected = useMemo(
    () => new Set<MuscleGroup>([...itemGroups, ...extraGroups]),
    [itemGroups, extraGroups],
  );

  const toggleGroup = (g: MuscleGroup) => {
    if (selected.has(g)) {
      const count = items.filter(
        (i) => exerciseById(i.exerciseId)?.group === g,
      ).length;
      const unselect = () => {
        setItems((prev) =>
          prev.filter((i) => exerciseById(i.exerciseId)?.group !== g),
        );
        setExtraGroups((prev) => {
          const n = new Set(prev);
          n.delete(g);
          return n;
        });
      };
      if (count > 0) {
        Alert.alert(
          `Tirar ${GROUP_LABEL[g]}?`,
          `${count === 1 ? 'O exercício' : `Os ${count} exercícios`} de ${GROUP_LABEL[g].toLowerCase()} também ${count === 1 ? 'sai' : 'saem'} da ficha.`,
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Tirar', style: 'destructive', onPress: unselect },
          ],
        );
      } else unselect();
    } else {
      setExtraGroups((prev) => new Set(prev).add(g));
    }
  };

  const addExercise = (exerciseId: string) => {
    setItems((prev) =>
      prev.some((i) => i.exerciseId === exerciseId)
        ? prev.filter((i) => i.exerciseId !== exerciseId)
        : [
            ...prev,
            { exerciseId, sets: 3, repsMin: 8, repsMax: 12, note: null },
          ],
    );
  };

  const move = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setEditing((e) => (e === null ? e : e + delta));
  };

  const save = async () => {
    if (!letter.trim() || !title.trim()) {
      setError('Dê uma letra e um nome para a ficha.');
      return;
    }
    if (items.length === 0) {
      setError('Adicione pelo menos um exercício.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await w.savePlan({
        id: existing?.id,
        letter: letter.trim().toUpperCase(),
        title: title.trim(),
        weekday,
        exercises: normalizeLinks(items),
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(
      `Excluir a ficha ${existing.letter}?`,
      'Os treinos já feitos com ela continuam no histórico.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await w.deletePlan(existing.id);
              router.back();
            } catch (e) {
              Alert.alert('Não deu certo', e instanceof Error ? e.message : '');
            }
          },
        },
      ],
    );
  };

  const filters = useLibraryFilters(null);
  const pickerGroups =
    selected.size > 0 ? [...selected] : GROUPS.map((g) => g.id);
  const pickerResults = filters.results.filter((e) =>
    filters.group ? true : pickerGroups.includes(e.group),
  );
  const editingItem = editing !== null ? items[editing] : null;
  const editingExercise = editingItem
    ? exerciseById(editingItem.exerciseId)
    : null;

  return (
    <Screen
      withTabBar={false}
      footer={
        <View style={{ gap: space.sm }}>
          {error ? (
            <Text
              accessibilityRole="alert"
              style={[type.small, { color: colors.danger }]}
            >
              {error}
            </Text>
          ) : null}
          <Button
            label="Salvar ficha"
            loading={saving}
            onPress={() => void save()}
          />
        </View>
      }
    >
      <ScreenHeader
        title={existing ? 'Editar ficha' : 'Nova ficha'}
        onBack={() => router.back()}
        right={
          existing ? (
            <IconButton icon="trash" label="Excluir ficha" onPress={remove} />
          ) : undefined
        }
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <TextInput
          value={letter}
          onChangeText={(t) => setLetter(t.toUpperCase().slice(0, 3))}
          accessibilityLabel="Letra da ficha"
          autoCapitalize="characters"
          maxLength={3}
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: colors.accent,
            color: colors.onAccent,
            textAlign: 'center',
            fontFamily: fonts.display,
            fontSize: letter.length > 1 ? 20 : 28,
          }}
        />
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Nome da ficha (ex.: Pernas)"
          placeholderTextColor={colors.inkSecondary}
          accessibilityLabel="Nome da ficha"
          maxLength={60}
          style={{
            flex: 1,
            color: colors.ink,
            fontFamily: fonts.display,
            fontSize: 24,
            letterSpacing: -0.5,
            paddingVertical: 8,
          }}
        />
      </View>

      <View style={{ gap: space.sm }}>
        <Text style={[type.small, { color: colors.inkSecondary }]}>
          Dia da semana
        </Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {WEEKDAYS_SHORT.map((label, i) => {
            const on = weekday === i;
            return (
              <Pressable
                key={label}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={label}
                onPress={() => setWeekday(on ? null : i)}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.ink : colors.surface,
                }}
              >
                <Text
                  style={[
                    type.captionStrong,
                    { color: on ? colors.canvas : colors.inkSecondary },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: space.lg, paddingTop: space.xs }}>
        <View>
          <Text
            accessibilityRole="header"
            style={[type.title, { color: colors.ink, fontSize: 24 }]}
          >
            Grupos musculares
          </Text>
          <Text
            style={[
              type.small,
              { color: colors.inkSecondary, marginTop: 4, fontSize: 14 },
            ]}
          >
            Escolha o que esta ficha vai treinar. Toque no corpo ou nos nomes.
          </Text>
        </View>
        <BodyMap selected={selected} onToggle={toggleGroup} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {GROUPS.map((g) => (
            <CheckChip
              key={g.id}
              label={g.label}
              selected={selected.has(g.id)}
              onPress={() => toggleGroup(g.id)}
            />
          ))}
        </View>
        <Text style={[type.small, { color: colors.inkSecondary }]}>
          <Text style={{ fontFamily: fonts.bold, color: colors.accentInk }}>
            {selected.size}{' '}
            {selected.size === 1 ? 'grupo escolhido' : 'grupos escolhidos'}
          </Text>{' '}
          · {items.length} {items.length === 1 ? 'exercício' : 'exercícios'} na
          ficha
        </Text>
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Exercícios" hint="toque para ajustar" />
        {blocksWithIndex(items).map((block) => {
          const label = blockLabel(block.length);
          const rows = block.map(({ item, index }) => {
            const ex = exerciseById(item.exerciseId);
            const last = topSet(
              lastPerformance(w, item.exerciseId)?.sets ?? [],
            );
            return (
              <Pressable
                key={item.exerciseId}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1}. ${ex?.name ?? item.exerciseId}, ${targetLabel(item.sets, item.repsMin, item.repsMax)}${label ? `, ${label.toLowerCase()}` : ''}. Ajustar`}
                onPress={() => setEditing(index)}
                style={({ pressed }) => ({
                  backgroundColor: colors.surface,
                  borderRadius: radii.row,
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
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
                    {index + 1}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[type.itemTitle, { color: colors.ink }]}>
                    {ex?.name ?? item.exerciseId}
                  </Text>
                  <Text
                    style={[
                      type.caption,
                      { color: colors.inkSecondary, marginTop: 2 },
                    ]}
                  >
                    <Text
                      style={{
                        color: ex ? GROUP_COLOR[ex.group] : colors.inkSecondary,
                      }}
                    >
                      ●
                    </Text>{' '}
                    {ex ? GROUP_LABEL[ex.group] : ''} ·{' '}
                    {targetLabel(item.sets, item.repsMin, item.repsMax)}
                    {last ? ` · ${formatKg(last.weightKg)}` : ''}
                    {item.note ? ` · ${item.note}` : ''}
                  </Text>
                </View>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.surfaceMuted,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="edit" size={16} color={colors.accentInk} />
                </View>
              </Pressable>
            );
          });
          if (!label) return rows;
          return (
            <View
              key={`block-${block[0].index}`}
              style={{
                borderWidth: 1.5,
                borderColor: colors.accent,
                borderRadius: radii.row + 6,
                padding: 6,
                gap: 6,
              }}
            >
              <Text
                style={[
                  type.captionStrong,
                  {
                    color: colors.accentInk,
                    paddingHorizontal: 8,
                    paddingTop: 4,
                  },
                ]}
              >
                {label} · um seguido do outro, sem descanso
              </Text>
              {rows}
            </View>
          );
        })}
        <Pressable
          accessibilityRole="button"
          onPress={() => setPicking(true)}
          style={{
            height: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon
              name="plus"
              size={16}
              color={colors.onAccent}
              strokeWidth={2.6}
            />
          </View>
          <Text style={[type.label, { color: colors.accentInk, fontSize: 15 }]}>
            Adicionar exercício da biblioteca
          </Text>
        </Pressable>
      </View>

      <Sheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Adicionar exercícios"
        footer={
          <Button
            label={`Concluir · ${items.length} na ficha`}
            onPress={() => setPicking(false)}
          />
        }
      >
        <LibraryFilters filters={filters} groups={pickerGroups} />
        {pickerResults.map((e) => (
          <ExerciseRow
            key={e.id}
            exercise={e}
            added={items.some((i) => i.exerciseId === e.id)}
            onToggle={() => addExercise(e.id)}
          />
        ))}
        {pickerResults.length === 0 ? (
          <Text
            style={[
              type.small,
              { color: colors.inkSecondary, textAlign: 'center' },
            ]}
          >
            Nenhum exercício com esses filtros.
          </Text>
        ) : null}
      </Sheet>

      <Sheet
        visible={editingItem !== null}
        onClose={() => setEditing(null)}
        title={editingExercise?.name ?? 'Exercício'}
        footer={<Button label="Pronto" onPress={() => setEditing(null)} />}
      >
        {editingItem && editing !== null ? (
          <View style={{ gap: space.lg }}>
            <ScrollView horizontal contentContainerStyle={{ gap: space.xl }}>
              <Stepper
                label="Séries"
                value={editingItem.sets}
                min={1}
                max={10}
                onChange={(v) => update(setItems, editing, { sets: v })}
              />
              <Stepper
                label="Reps mín."
                value={editingItem.repsMin}
                min={1}
                max={100}
                onChange={(v) =>
                  update(setItems, editing, {
                    repsMin: v,
                    repsMax: Math.max(v, editingItem.repsMax),
                  })
                }
              />
              <Stepper
                label="Reps máx."
                value={editingItem.repsMax}
                min={1}
                max={100}
                onChange={(v) =>
                  update(setItems, editing, {
                    repsMax: v,
                    repsMin: Math.min(v, editingItem.repsMin),
                  })
                }
              />
            </ScrollView>
            <TextField
              label="Observação (opcional)"
              value={editingItem.note ?? ''}
              onChangeText={(t) =>
                update(setItems, editing, { note: t || null })
              }
              placeholder="Ex.: amplitude parcial"
              maxLength={200}
            />
            {editing < items.length - 1 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  backgroundColor: colors.surfaceMuted,
                  borderRadius: radii.tile,
                  padding: 14,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[type.label, { color: colors.ink }]}>
                    Fazer junto com o próximo
                  </Text>
                  <Text style={[type.caption, { color: colors.inkSecondary }]}>
                    {canLinkNext(items, editing) || editingItem.linkNext
                      ? `Bi-set ou tri-set com ${exerciseById(items[editing + 1].exerciseId)?.name ?? 'o próximo'}, na mesma tela do treino.`
                      : 'Um bloco junta no máximo 3 exercícios (tri-set).'}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Fazer junto com o próximo exercício"
                  value={Boolean(editingItem.linkNext)}
                  disabled={
                    !editingItem.linkNext && !canLinkNext(items, editing)
                  }
                  onValueChange={(v) =>
                    update(setItems, editing, { linkNext: v })
                  }
                  trackColor={{ true: colors.accent, false: colors.muscleOff }}
                  thumbColor={colors.ink}
                />
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button
                label="Subir"
                icon="arrowUp"
                variant="outline"
                disabled={editing === 0}
                onPress={() => move(editing, -1)}
                style={{ flex: 1 }}
              />
              <Button
                label="Descer"
                icon="arrowDown"
                variant="outline"
                disabled={editing === items.length - 1}
                onPress={() => move(editing, 1)}
                style={{ flex: 1 }}
              />
            </View>
            <Button
              label="Tirar da ficha"
              icon="trash"
              variant="danger"
              onPress={() => {
                const index = editing;
                setEditing(null);
                setItems((prev) => prev.filter((_, i) => i !== index));
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

/** Plan blocks with each item's index in the flat list. */
function blocksWithIndex(items: Item[]) {
  const indexed = items.map((item, index) => ({
    item,
    index,
    linkNext: item.linkNext,
  }));
  return planBlocks(indexed);
}

function update(
  setItems: (fn: (prev: Item[]) => Item[]) => void,
  index: number,
  patch: Partial<Item>,
) {
  setItems((prev) =>
    prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
  );
}
