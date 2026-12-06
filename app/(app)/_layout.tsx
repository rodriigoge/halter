import { Stack } from 'expo-router';
import { useColors } from '../../src/design-system/theme';
import { useAuth } from '../../src/features/auth/AuthProvider';
import { WorkoutProvider } from '../../src/features/workouts/WorkoutProvider';

// Only mounted while signed in, so the data belongs to the current user and
// is dropped on sign out.
export default function SignedInLayout() {
  const colors = useColors();
  const { user } = useAuth();
  if (!user) return null;
  return (
    <WorkoutProvider key={user.id} userId={user.id}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ficha/[id]" />
        <Stack.Screen name="exercicio/[id]" />
        <Stack.Screen
          name="treino"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
        />
      </Stack>
    </WorkoutProvider>
  );
}
