import { forwardRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KNEE_COLOR, type KneeImpact } from '../features/exercises/catalog';
import { Icon, type IconName } from './Icon';
import { makeStyles, useColors } from './theme';
import { fonts, radii, space, touch, type } from './tokens';

/* Buttons */

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ink';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useButtonStyles();
  const colors = useColors();
  const blocked = disabled || loading;
  const fg =
    variant === 'primary'
      ? colors.onAccent
      : variant === 'ink'
        ? '#FFFFFF'
        : variant === 'danger'
          ? colors.danger
          : variant === 'secondary'
            ? colors.onSecondary
            : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !blocked && { opacity: 0.8 },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Icon name={icon} size={18} color={fg} strokeWidth={2.4} />
          ) : null}
          <Text style={[styles.label, { color: fg }]}>{label}</Text>
          {iconRight ? (
            <Icon name={iconRight} size={18} color={fg} strokeWidth={2.4} />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const useButtonStyles = makeStyles((c) => ({
  base: {
    minHeight: 54,
    borderRadius: radii.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: c.accent },
  secondary: { backgroundColor: c.secondary },
  ink: { backgroundColor: '#111214' },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: c.surfaceBorder,
  },
  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: c.surfaceBorder,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
}));

export function IconButton({
  icon,
  label,
  onPress,
  filled = false,
  size = touch,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  filled?: boolean;
  size?: number;
}) {
  const colors = useColors();
  const fg = filled ? colors.onAccent : colors.onSecondary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? colors.accent : colors.secondary,
        borderWidth: filled ? 0 : 1,
        borderColor: colors.surfaceBorder,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={icon} size={20} color={fg} strokeWidth={2.2} />
    </Pressable>
  );
}

/* Surfaces */

export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radii.card,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          padding: padded ? space.xl : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
  hint,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  hint?: string;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: space.md,
      }}
    >
      <Text
        accessibilityRole="header"
        style={[type.section, { color: colors.ink }]}
      >
        {title}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {action}
          </Text>
        </Pressable>
      ) : hint ? (
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/* Chips */

/** Filled pill used for filters (group in the library, period). */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: 38,
        paddingHorizontal: space.lg,
        borderRadius: 19,
        justifyContent: 'center',
        backgroundColor: selected ? colors.ink : colors.secondary,
        borderWidth: selected ? 0 : 1,
        borderColor: colors.surfaceBorder,
      }}
    >
      <Text
        style={[
          type.label,
          { color: selected ? colors.canvas : colors.inkSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Outlined pill with a check, used to pick muscle groups. */
export function CheckChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{
        height: 40,
        paddingLeft: 10,
        paddingRight: 14,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1.5,
        borderColor: selected ? colors.accentInk : colors.muscleOff,
      }}
    >
      <Icon
        name={selected ? 'check' : 'plus'}
        size={16}
        color={selected ? colors.accentInk : colors.inkSecondary}
        strokeWidth={2.6}
      />
      <Text
        style={[
          type.label,
          { color: selected ? colors.ink : colors.inkSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: 26,
        padding: 5,
        gap: 6,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.ink : 'transparent',
            }}
          >
            <Text
              style={[
                type.label,
                {
                  fontFamily: fonts.bold,
                  color: selected ? colors.canvas : colors.inkSecondary,
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Small marks */

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

/** "Joelho: médio" with a colored dot; the word carries the meaning. */
export function KneeTag({
  impact,
  style,
}: {
  impact: KneeImpact;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          alignSelf: 'flex-start',
          height: 24,
          paddingHorizontal: space.sm,
          borderRadius: 12,
          backgroundColor: colors.surfaceMuted,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
        },
        style,
      ]}
    >
      <Dot color={KNEE_COLOR[impact]} size={7} />
      <Text style={[type.captionStrong, { color: colors.ink, fontSize: 11 }]}>
        Joelho: {impact}
      </Text>
    </View>
  );
}

/** Round badge with the plan letter (lime when highlighted). */
export function LetterBadge({
  letter,
  size = 54,
  highlighted = false,
  outlined = false,
}: {
  letter: string;
  size?: number;
  highlighted?: boolean;
  outlined?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: highlighted
          ? colors.accent
          : outlined
            ? 'transparent'
            : colors.surfaceMuted,
        borderWidth: outlined ? 2 : 0,
        borderColor: colors.accentInk,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.display,
          fontSize: size * 0.44,
          color: highlighted ? colors.onAccent : colors.ink,
        }}
      >
        {letter}
      </Text>
    </View>
  );
}

/** Ring around the plan letter; progress from 0 to 1. */
export function ProgressRing({
  progress,
  letter,
  size = 76,
}: {
  progress: number;
  letter: string;
  size?: number;
}) {
  const colors = useColors();
  const stroke = 5;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} accessibilityElementsHidden>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.surfaceMuted}
          strokeWidth={stroke}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${length}`}
          strokeDashoffset={length * (1 - Math.max(0, Math.min(1, progress)))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          inset: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{ fontFamily: fonts.display, fontSize: 30, color: colors.ink }}
        >
          {letter}
        </Text>
      </View>
    </View>
  );
}

/** Big display number with a small grey unit: "96,6 kg". */
export function BigNumber({
  value,
  unit,
  size = 34,
  color,
  style,
}: {
  value: string;
  unit?: string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  const colors = useColors();
  return (
    <Text
      style={[
        {
          fontFamily: fonts.display,
          fontSize: size,
          lineHeight: size * 1.1,
          letterSpacing: size > 24 ? -1 : -0.3,
          color: color ?? colors.ink,
        },
        style,
      ]}
    >
      {value}
      {unit ? (
        <Text
          style={{
            fontSize: Math.max(13, size * 0.45),
            color: color ? color : colors.inkSecondary,
          }}
        >
          {` ${unit}`}
        </Text>
      ) : null}
    </Text>
  );
}

/* Screen scaffold: safe areas, pull to refresh and room for the tab bar. */

export function Screen({
  children,
  refreshing,
  onRefresh,
  withTabBar = true,
  contentStyle,
  footer,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  withTabBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Pinned under the scroll view (a primary action). */
  footer?: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          {
            paddingTop: insets.top + space.lg,
            paddingHorizontal: space.xl,
            paddingBottom: footer
              ? space.xl
              : insets.bottom + (withTabBar ? 120 : 40),
            gap: space.lg + 2,
          },
          contentStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing)}
              onRefresh={onRefresh}
              tintColor={colors.ink}
              colors={[colors.ink]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: insets.bottom + (withTabBar ? 100 : space.lg),
            backgroundColor: colors.canvas,
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

export function ScreenHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
      }}
    >
      {onBack ? (
        <IconButton icon="back" label="Voltar" onPress={onBack} />
      ) : null}
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={[
          onBack
            ? { ...type.label, color: colors.inkSecondary }
            : type.screenTitle,
          {
            color: onBack ? colors.inkSecondary : colors.ink,
            flex: 1,
            textAlign: onBack ? 'center' : 'left',
          },
        ]}
      >
        {title}
      </Text>
      {right ?? (onBack ? <View style={{ width: touch }} /> : null)}
    </View>
  );
}

export function EmptyState({
  title,
  message,
  action,
  onAction,
}: {
  title: string;
  message: string;
  action?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: 28 }}>
      <Text
        style={[type.bodyStrong, { color: colors.ink, textAlign: 'center' }]}
      >
        {title}
      </Text>
      <Text
        style={[
          type.small,
          { color: colors.inkSecondary, textAlign: 'center' },
        ]}
      >
        {message}
      </Text>
      {action ? (
        <Button
          label={action}
          onPress={onAction}
          style={{ marginTop: space.sm, alignSelf: 'stretch' }}
        />
      ) : null}
    </Card>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="alert"
      style={{
        borderRadius: radii.tile,
        padding: space.md,
        backgroundColor: colors.surfaceMuted,
        flexDirection: 'row',
        gap: space.sm,
        alignItems: 'center',
      }}
    >
      <Dot color={colors.danger} />
      <Text style={[type.small, { color: colors.ink, flex: 1 }]}>
        {message}
      </Text>
    </View>
  );
}

/* Inputs */

export const TextField = forwardRef<
  TextInput,
  TextInputProps & { label: string; error?: string | null }
>(function TextField({ label, error, style, ...props }, ref) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.small, { color: colors.inkSecondary }]}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.inkSecondary}
        style={[
          {
            minHeight: 52,
            borderRadius: radii.tile,
            borderWidth: 1,
            borderColor: error ? colors.danger : colors.surfaceBorder,
            backgroundColor: colors.surface,
            paddingHorizontal: space.lg,
            color: colors.ink,
            fontFamily: fonts.medium,
            fontSize: 16,
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          style={[type.caption, { color: colors.danger }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
});

/** − value + control for sets, reps and kg. */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  format = (v: number) => String(v),
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  format?: (value: number) => string;
}) {
  const colors = useColors();
  const clamp = (v: number) =>
    Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  const button = (icon: IconName, delta: number, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${a11y} ${label}`}
      onPress={() => onChange(clamp(value + delta))}
      hitSlop={6}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        borderRadius: radii.field,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceMuted,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={icon} size={18} color={colors.ink} strokeWidth={2.4} />
    </Pressable>
  );
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {button('minus', -step, 'Diminuir')}
        <Text
          accessibilityLabel={`${label}: ${format(value)}`}
          style={{
            minWidth: 56,
            textAlign: 'center',
            fontFamily: fonts.display,
            fontSize: 20,
            color: colors.ink,
          }}
        >
          {format(value)}
        </Text>
        {button('plus', step, 'Aumentar')}
      </View>
    </View>
  );
}

/* Bottom sheet */

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityLabel="Fechar"
        onPress={onClose}
        style={{ flex: 1, backgroundColor: colors.overlay }}
      />
      <View
        style={{
          backgroundColor: colors.canvas,
          borderTopLeftRadius: radii.hero,
          borderTopRightRadius: radii.hero,
          padding: space.xl,
          paddingBottom: insets.bottom + space.xl,
          gap: space.lg,
          maxHeight: '85%',
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
        >
          <Text
            accessibilityRole="header"
            style={[type.title, { color: colors.ink, flex: 1, fontSize: 22 }]}
          >
            {title}
          </Text>
          <IconButton icon="close" label="Fechar" onPress={onClose} />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: space.lg }}
        >
          {children}
        </ScrollView>
        {footer}
      </View>
    </Modal>
  );
}
