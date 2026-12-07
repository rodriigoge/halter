import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { exerciseImages, type Exercise } from '../features/exercises/catalog';
import { Icon } from './Icon';
import { useColors } from './theme';

// The library has two photos per exercise (start and end of the movement).
// Alternating them reads as a short animation, like a GIF.

const FRAME_MS = 900;

export function ExerciseImage({
  exercise,
  size,
  height,
  radius = 16,
  animate = true,
  frame,
  style,
}: {
  exercise: Pick<Exercise, 'name' | 'source'>;
  /** Square size; or pass height with a stretching width. */
  size?: number;
  height?: number;
  radius?: number;
  animate?: boolean;
  /** Force a frame (0 start, 1 end) instead of animating. */
  frame?: 0 | 1;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const [tick, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const urls = exerciseImages(exercise);

  useEffect(() => {
    if (!animate || frame !== undefined) return;
    const id = setInterval(() => setTick((t) => t + 1), FRAME_MS);
    return () => clearInterval(id);
  }, [animate, frame]);

  const current = frame ?? ((tick % 2) as 0 | 1);
  const box: ViewStyle = {
    width: size ?? '100%',
    height: size ?? height,
    borderRadius: radius,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  };

  if (failed) {
    return (
      <View style={[box, { backgroundColor: colors.surfaceMuted }, style]}>
        <Icon
          name="dumbbell"
          size={Math.min(44, (size ?? height ?? 80) * 0.35)}
          color={colors.inkSecondary}
        />
      </View>
    );
  }

  return (
    <View
      style={[box, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Demonstração: ${exercise.name}`}
    >
      {urls.map((uri, i) => (
        <Image
          key={uri}
          source={{ uri }}
          contentFit="cover"
          cachePolicy="disk"
          transition={150}
          onError={() => setFailed(true)}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: i === current ? 1 : 0,
          }}
        />
      ))}
    </View>
  );
}
