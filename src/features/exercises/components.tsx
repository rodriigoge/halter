import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Chip, KneeTag } from '../../design-system/components';
import { ExerciseImage } from '../../design-system/ExerciseImage';
import { Icon } from '../../design-system/Icon';
import { useColors } from '../../design-system/theme';
import { fonts, radii, space, touch, type } from '../../design-system/tokens';
import {
  GROUPS,
  muscleLabel,
  searchExercises,
  type Exercise,
  type MuscleGroup,
} from './catalog';

/** Library row: animated thumbnail, name, muscle, equipment and knee tag. */
export function ExerciseRow({
  exercise,
  onOpen,
  added,
  onToggle,
}: {
  exercise: Exercise;
  onOpen?: () => void;
  added?: boolean;
  onToggle?: () => void;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radii.row,
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver ${exercise.name}`}
        onPress={onOpen}
        disabled={!onOpen}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          flex: 1,
        }}
      >
        <ExerciseImage
          exercise={exercise}
          size={76}
          animate={false}
          frame={0}
        />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[type.itemTitle, { color: colors.ink }]}>
            {exercise.name}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            {muscleLabel(exercise)} · {exercise.equipment}
          </Text>
          <KneeTag impact={exercise.knee} />
        </View>
      </Pressable>
      {onToggle ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${added ? 'Remover' : 'Adicionar'} ${exercise.name}`}
          accessibilityState={{ selected: added }}
          onPress={onToggle}
          style={({ pressed }) => ({
            width: touch,
            height: touch,
            borderRadius: touch / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: added ? colors.accent : colors.surfaceMuted,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon
            name={added ? 'check' : 'plus'}
            size={18}
            color={added ? colors.onAccent : colors.ink}
            strokeWidth={2.6}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Search field, group chips and the knee filter, over a filtered list. */
export function useLibraryFilters(initialGroup: MuscleGroup | null = null) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(initialGroup);
  const [hideHighKnee, setHideHighKnee] = useState(false);
  const results = useMemo(
    () => searchExercises({ query, group, hideHighKnee }),
    [query, group, hideHighKnee],
  );
  return {
    query,
    setQuery,
    group,
    setGroup,
    hideHighKnee,
    setHideHighKnee,
    results,
  };
}

export function LibraryFilters({
  filters,
  groups = GROUPS.map((g) => g.id),
}: {
  filters: ReturnType<typeof useLibraryFilters>;
  groups?: MuscleGroup[];
}) {
  const colors = useColors();
  const { query, setQuery, group, setGroup, hideHighKnee, setHideHighKnee } =
    filters;
  return (
    <View style={{ gap: space.md }}>
      <View
        style={{
          height: 52,
          borderRadius: 26,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 18,
        }}
      >
        <Icon name="search" size={20} color={colors.inkSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar: leg press, stiff, rosca…"
          placeholderTextColor={colors.inkSecondary}
          accessibilityLabel="Buscar exercício"
          autoCorrect={false}
          returnKeyType="search"
          style={{
            flex: 1,
            color: colors.ink,
            fontFamily: fonts.medium,
            fontSize: 15,
          }}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.sm }}
      >
        <Chip
          label="Todos"
          selected={group === null}
          onPress={() => setGroup(null)}
        />
        {GROUPS.filter((g) => groups.includes(g.id)).map((g) => (
          <Chip
            key={g.id}
            label={g.label}
            selected={group === g.id}
            onPress={() => setGroup(group === g.id ? null : g.id)}
          />
        ))}
      </ScrollView>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: hideHighKnee }}
        onPress={() => setHideHighKnee(!hideHighKnee)}
        style={{
          height: 52,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 14,
        }}
      >
        <Icon
          name="shield"
          size={20}
          color={hideHighKnee ? colors.accentInk : colors.inkSecondary}
        />
        <Text style={[type.label, { color: colors.ink, flex: 1 }]}>
          Esconder alto impacto no joelho
        </Text>
        <View
          style={{
            width: 44,
            height: 26,
            borderRadius: 13,
            padding: 3,
            backgroundColor: hideHighKnee ? colors.accent : colors.muscleOff,
            alignItems: hideHighKnee ? 'flex-end' : 'flex-start',
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: hideHighKnee ? colors.onAccent : '#F4F4F1',
            }}
          />
        </View>
      </Pressable>
    </View>
  );
}
