import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import {
  Chip,
  IconButton,
  KneeTag,
  SideScroll,
  ToggleMark,
} from '../../design-system/components';
import { ExerciseImage } from '../../design-system/ExerciseImage';
import { Icon } from '../../design-system/Icon';
import { useColors } from '../../design-system/theme';
import { fonts, radii, space, type } from '../../design-system/tokens';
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
          gap: 14,
          flex: 1,
        }}
      >
        <ExerciseImage
          exercise={exercise}
          size={88}
          radius={20}
          animate={false}
          frame={0}
        />
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={[type.itemTitle, { color: colors.ink, fontSize: 16 }]}>
            {exercise.name}
          </Text>
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {muscleLabel(exercise)} · {exercise.equipment}
          </Text>
          <KneeTag impact={exercise.knee} />
        </View>
      </Pressable>
      {onToggle ? (
        <IconButton
          icon={added ? 'check' : 'plus'}
          label={`${added ? 'Remover' : 'Adicionar'} ${exercise.name}`}
          tone={added ? 'accent' : 'muted'}
          onPress={onToggle}
        />
      ) : onOpen ? (
        <Icon name="chevronRight" size={18} color={colors.inkSecondary} />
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
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 20,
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
      <SideScroll>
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
      </SideScroll>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: hideHighKnee }}
        onPress={() => setHideHighKnee(!hideHighKnee)}
        style={{
          minHeight: 58,
          borderRadius: radii.row,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 18,
        }}
      >
        <Icon name="shield" size={20} color={colors.weight} />
        <Text style={[type.label, { color: colors.ink, flex: 1 }]}>
          Esconder alto impacto no joelho
        </Text>
        <ToggleMark on={hideHighKnee} />
      </Pressable>
    </View>
  );
}
