import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { BodyMap } from '../../../src/design-system/BodyMap';
import {
  Button,
  Card,
  CheckChip,
  IconButton,
  Screen,
  ScreenHeader,
  SectionHeader,
  Sheet,
  Stepper,
  TextField,
  ToggleMark,
} from '../../../src/design-system/components';
import { ExerciseImage } from '../../../src/design-system/ExerciseImage';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { fonts, radii, space, type } from '../../../src/design-system/tokens';
import { WEEKDAYS } from '../../../src/shared/dates';
import {
  exerciseById,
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
            <IconButton
              icon="trash"
              label="Excluir ficha"
              color={colors.danger}
              onPress={remove}
            />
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
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.accent,
            color: colors.onAccent,
            textAlign: 'center',
            fontFamily: fonts.display,
            fontSize: letter.length > 1 ? 20 : 26,
          }}
        />
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Nome da ficha"
          placeholderTextColor={colors.inkSecondary}
          accessibilityLabel="Nome da ficha"
          maxLength={60}
          style={{
            flex: 1,
            minWidth: 0,
            color: colors.ink,
            fontFamily: fonts.display,
            fontSize: 28,
            letterSpacing: -1,
            paddingVertical: 8,
          }}
        />
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[type.label, { color: colors.inkSecondary }]}>
          Dia da semana
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {WEEKDAYS.map((label, i) => {
            const on = weekday === i;
            return (
              <Pressable
                key={label}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={label}
                onPress={() => setWeekday(on ? null : i)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.accent : colors.surface,
                }}
              >
                <Text
                  style={[
                    type.label,
                    { color: on ? colors.onAccent : colors.inkSecondary },
                  ]}
                >
                  {label[0]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Card style={{ gap: 18, marginTop: space.xs }}>
        <SectionHeader title="Músculos da ficha" hint="toque para marcar" />
        <BodyMap
          selected={selected}
          onToggle={toggleGroup}
          outline={colors.surface}
        />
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
      </Card>

      <View style={{ gap: 10, marginTop: 10 }}>
        <SectionHeader
          title="Exercícios"
          hint={
            items.length
              ? `${items.length} · ${items.reduce((sum, i) => sum + i.sets, 0)} séries`
              : undefined
          }
        />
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
                  borderRadius: 34,
                  borderWidth: 1,
                  borderColor: colors.surfaceBorder,
                  padding: 8,
                  paddingRight: 20,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                {ex ? (
                  <ExerciseImage
                    exercise={ex}
                    size={48}
                    radius={24}
                    animate={false}
                    frame={0}
                  />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={[type.itemTitle, { color: colors.ink }]}
                  >
                    {ex?.name ?? item.exerciseId}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[type.small, { color: colors.inkSecondary }]}
                  >
                    {targetLabel(item.sets, item.repsMin, item.repsMax)}
                    {last ? ` · ${formatKg(last.weightKg)}` : ''}
                    {item.note ? ` · ${item.note}` : ''}
                  </Text>
                </View>
                <Icon name="edit" size={18} color={colors.inkSecondary} />
              </Pressable>
            );
          });
          if (!label) return rows;
          return (
            <View
              key={`block-${block[0].index}`}
              style={{
                backgroundColor: colors.accentSoft,
                borderRadius: radii.sheet,
                padding: 10,
                gap: 8,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 7,
                  paddingHorizontal: 10,
                  paddingTop: 4,
                }}
              >
                <Icon name="link" size={15} color={colors.accentInk} />
                <Text style={[type.smallStrong, { color: colors.accentInk }]}>
                  {label}, feitos juntos
                </Text>
              </View>
              {rows}
            </View>
          );
        })}
        <Button
          label="Adicionar exercício"
          icon="plus"
          variant="outline"
          onPress={() => setPicking(true)}
        />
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
          <View style={{ gap: 10 }}>
            <Stepper
              label="Séries"
              value={editingItem.sets}
              min={1}
              max={10}
              onChange={(v) => update(setItems, editing, { sets: v })}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Stepper
                stacked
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
                stacked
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
            </View>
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
              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Fazer junto com o próximo exercício"
                accessibilityState={{
                  checked: Boolean(editingItem.linkNext),
                  disabled:
                    !editingItem.linkNext && !canLinkNext(items, editing),
                }}
                disabled={!editingItem.linkNext && !canLinkNext(items, editing)}
                onPress={() =>
                  update(setItems, editing, { linkNext: !editingItem.linkNext })
                }
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  backgroundColor: editingItem.linkNext
                    ? colors.accentSoft
                    : colors.surface,
                  borderRadius: radii.row,
                  paddingVertical: 14,
                  paddingHorizontal: 18,
                }}
              >
                <Icon
                  name="link"
                  size={20}
                  color={
                    editingItem.linkNext
                      ? colors.accentInk
                      : colors.inkSecondary
                  }
                />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={[type.itemTitle, { color: colors.ink }]}>
                    Fazer junto com o próximo
                  </Text>
                  <Text style={[type.small, { color: colors.inkSecondary }]}>
                    {canLinkNext(items, editing) || editingItem.linkNext
                      ? `Bi-set ou tri-set com ${exerciseById(items[editing + 1].exerciseId)?.name ?? 'o próximo'}`
                      : 'Um bloco junta no máximo 3 exercícios (tri-set).'}
                  </Text>
                </View>
                <ToggleMark on={Boolean(editingItem.linkNext)} />
              </Pressable>
            ) : null}
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button
                label="Subir"
                icon="arrowUp"
                variant="secondary"
                disabled={editing === 0}
                onPress={() => move(editing, -1)}
                style={{ flex: 1 }}
              />
              <Button
                label="Descer"
                icon="arrowDown"
                variant="secondary"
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
