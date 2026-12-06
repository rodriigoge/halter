import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen } from '../../../src/design-system/components';
import { useColors } from '../../../src/design-system/theme';
import { space, type } from '../../../src/design-system/tokens';
import { EXERCISES } from '../../../src/features/exercises/catalog';
import {
  ExerciseRow,
  LibraryFilters,
  useLibraryFilters,
} from '../../../src/features/exercises/components';

export default function Exercicios() {
  const colors = useColors();
  const filters = useLibraryFilters();
  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text
          accessibilityRole="header"
          style={[type.screenTitle, { color: colors.ink }]}
        >
          Exercícios
        </Text>
        <Text style={[type.small, { color: colors.inkSecondary }]}>
          {filters.results.length === EXERCISES.length
            ? `${EXERCISES.length} exercícios com demonstração`
            : `${filters.results.length} de ${EXERCISES.length} exercícios`}
        </Text>
      </View>
      <LibraryFilters filters={filters} />
      <View style={{ gap: space.md - 2 }}>
        {filters.results.map((e) => (
          <ExerciseRow
            key={e.id}
            exercise={e}
            onOpen={() => router.push(`/exercicio/${e.id}`)}
          />
        ))}
        {filters.results.length === 0 ? (
          <Text
            style={[
              type.small,
              { color: colors.inkSecondary, textAlign: 'center' },
            ]}
          >
            Nenhum exercício com esses filtros.
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
