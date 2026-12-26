import { forwardRef, useEffect, useRef, type ReactNode } from 'react';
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
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
  KeyboardEvents,
} from 'react-native-keyboard-controller';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KNEE_COLOR, type KneeImpact } from '../features/exercises/catalog';
import { Icon, type IconName } from './Icon';
import { makeStyles, useColors } from './theme';
import { fonts, radii, space, touch, type } from './tokens';

/* Buttons */

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';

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
    minHeight: 58,
    borderRadius: radii.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: c.accent },
  secondary: { backgroundColor: c.secondary },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: c.surfaceBorder,
  },
  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: c.surfaceBorder,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21 },
}));

export function IconButton({
  icon,
  label,
  onPress,
  tone = 'surface',
  size = touch,
  color,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  tone?: 'surface' | 'muted' | 'accent' | 'canvas';
  size?: number;
  color?: string;
}) {
  const colors = useColors();
  const background = {
    surface: colors.surface,
    muted: colors.surfaceMuted,
    accent: colors.accent,
    canvas: colors.canvas,
  }[tone];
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
        backgroundColor: background,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon
        name={icon}
        size={20}
        color={color ?? (tone === 'accent' ? colors.onAccent : colors.ink)}
        strokeWidth={2.2}
      />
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
        alignItems: 'center',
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
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={12}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {action}
          </Text>
          <Icon name="chevronRight" size={15} color={colors.inkSecondary} />
        </Pressable>
      ) : hint ? (
        <Text style={[type.small, { color: colors.inkSecondary }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

/**
 * Horizontal list that runs to the screen edges, for children of a Screen
 * (it cancels the screen's side padding).
 */
export function SideScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -space.xl, flexGrow: 0 }}
      contentContainerStyle={{ gap: 10, paddingHorizontal: space.xl }}
    >
      {children}
    </ScrollView>
  );
}

/** Fades whatever is behind it into `color`, from top to bottom. */
export function Fade({ color, from = 0.5 }: { color: string; from?: number }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', inset: 0 }}
      accessibilityElementsHidden
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset={from} stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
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
        height: 44,
        paddingHorizontal: 18,
        borderRadius: 22,
        justifyContent: 'center',
        backgroundColor: selected ? colors.accent : colors.surface,
      }}
    >
      <Text
        style={[
          type.label,
          {
            fontFamily: selected ? fonts.semibold : fonts.medium,
            color: selected ? colors.onAccent : colors.ink,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Pill with a check when selected, used to pick muscle groups. */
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
        height: 44,
        paddingHorizontal: 14,
        borderRadius: 22,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        backgroundColor: selected ? colors.accentSoft : colors.surfaceMuted,
      }}
    >
      {selected ? (
        <Icon name="check" size={15} color={colors.accentInk} strokeWidth={3} />
      ) : null}
      <Text
        style={[
          type.label,
          { color: selected ? colors.accentInk : colors.inkSecondary },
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
        borderRadius: radii.pill,
        padding: 5,
        gap: 4,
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
              height: 46,
              borderRadius: 23,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.ink : 'transparent',
            }}
          >
            <Text
              style={[
                type.label,
                { color: selected ? colors.canvas : colors.inkSecondary },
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

/** Small rounded label, with an optional dot or icon. */
export function Tag({
  label,
  dot,
  icon,
  color,
  background,
}: {
  label: string;
  dot?: string;
  icon?: IconName;
  color?: string;
  background?: string;
}) {
  const colors = useColors();
  const fg = color ?? colors.ink;
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        height: 28,
        paddingHorizontal: 11,
        borderRadius: 14,
        backgroundColor: background ?? colors.surfaceMuted,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {dot ? <Dot color={dot} size={7} /> : null}
      {icon ? (
        <Icon name={icon} size={13} color={fg} strokeWidth={2.4} />
      ) : null}
      <Text style={[type.captionStrong, { color: fg }]}>{label}</Text>
    </View>
  );
}

/** "Joelho: médio" with a colored dot; the word carries the meaning. */
export function KneeTag({
  impact,
  background,
}: {
  impact: KneeImpact;
  background?: string;
}) {
  return (
    <Tag
      label={`Joelho: ${impact}`}
      dot={KNEE_COLOR[impact]}
      background={background}
    />
  );
}

/** The switch drawing; the row around it is what gets pressed. */
export function ToggleMark({ on }: { on: boolean }) {
  const colors = useColors();
  return (
    <View
      style={{
        width: 50,
        height: 30,
        borderRadius: 15,
        padding: 3,
        backgroundColor: on ? colors.accent : colors.muscleOff,
        alignItems: on ? 'flex-end' : 'flex-start',
      }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: on ? colors.onAccent : '#F7F7F4',
        }}
      />
    </View>
  );
}

/** Round badge with the plan letter or a step number. */
export function LetterBadge({
  letter,
  size = 48,
  highlighted = false,
}: {
  letter: string;
  size?: number;
  highlighted?: boolean;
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
        backgroundColor: highlighted ? colors.accent : colors.surfaceMuted,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.display,
          fontSize: size * (letter.length > 1 ? 0.3 : 0.4),
          color: highlighted ? colors.onAccent : colors.ink,
        }}
      >
        {letter}
      </Text>
    </View>
  );
}

/** Plan letter in a glowing disc; one ring segment per exercise. */
export function StepRing({
  letter,
  caption,
  steps,
  done,
  size = 128,
}: {
  letter: string;
  caption: string;
  steps: number;
  done: number;
  size?: number;
}) {
  const colors = useColors();
  const count = Math.max(1, steps);
  const r = 66;
  const length = 2 * Math.PI * r;
  // Round caps add a stroke width to each segment, so the gap covers it.
  const segment = Math.max(1, length / count - (count > 1 ? 13 : 0));
  return (
    <View
      accessible
      accessibilityLabel={`Ficha ${letter}: ${done} de ${steps} exercícios feitos`}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 150 150">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="62%" r="62%">
            <Stop offset="0" stopColor="#FF8A1F" />
            <Stop offset="1" stopColor="#FFD3A3" />
          </RadialGradient>
        </Defs>
        {Array.from({ length: count }, (_, i) => (
          <Circle
            key={i}
            cx={75}
            cy={75}
            r={r}
            fill="none"
            stroke={i < done ? colors.accent : colors.track}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={`${segment} ${length - segment}`}
            transform={`rotate(${(360 / count) * (i + 0.5) - 90 - (segment / length) * 180} 75 75)`}
          />
        ))}
        <Circle cx={75} cy={75} r={53} fill="url(#glow)" />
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
          style={{
            fontFamily: fonts.bold,
            fontSize: letter.length > 1 ? 24 : 36,
            lineHeight: 40,
            letterSpacing: -1.5,
            color: '#111214',
          }}
        >
          {letter}
        </Text>
        <Text style={[type.captionStrong, { color: '#5A2C00', fontSize: 11 }]}>
          {caption}
        </Text>
      </View>
    </View>
  );
}

/** Big display number with a small grey unit: "96,6 kg". */
export function BigNumber({
  value,
  unit,
  size = 46,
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
          letterSpacing: -size * 0.045,
          color: color ?? colors.ink,
        },
        style,
      ]}
    >
      {value}
      {unit ? (
        <Text
          style={{
            fontFamily: fonts.medium,
            letterSpacing: 0,
            fontSize: Math.max(13, size * 0.38),
            color: color ? color : colors.inkSecondary,
          }}
        >
          {` ${unit}`}
        </Text>
      ) : null}
    </Text>
  );
}

/*
 * Screen scaffold: safe areas, pull to refresh, room for the tab bar, and
 * the field being typed in always scrolled above the keyboard.
 */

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
      <KeyboardAwareScrollView
        bottomOffset={space.xxl}
        style={{ flex: 1 }}
        contentContainerStyle={[
          {
            paddingTop: insets.top + space.lg,
            paddingHorizontal: space.xl,
            paddingBottom: footer
              ? space.xl
              : insets.bottom + (withTabBar ? 120 : 40),
            gap: 14,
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
      </KeyboardAwareScrollView>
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
          onBack ? { ...type.label, fontSize: 16 } : type.screenTitle,
          {
            color: colors.ink,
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
            minHeight: 58,
            borderRadius: radii.tile,
            borderWidth: 1,
            borderColor: error ? colors.danger : colors.surface,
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

/** − value + control for sets and reps, in a row or stacked (half width). */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  stacked = false,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  stacked?: boolean;
}) {
  const colors = useColors();
  const change = (delta: number) =>
    onChange(Math.min(max, Math.max(min, value + delta)));
  return (
    <View
      style={{
        flex: stacked ? 1 : undefined,
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        justifyContent: 'space-between',
        gap: space.sm,
        padding: 14,
        borderRadius: radii.row,
        backgroundColor: colors.surface,
      }}
    >
      <Text
        style={[type.label, { color: colors.inkSecondary, paddingLeft: 6 }]}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: stacked ? 0 : 6,
        }}
      >
        <IconButton
          icon="minus"
          tone="muted"
          label={`Diminuir ${label}`}
          onPress={() => change(-step)}
        />
        <Text
          accessibilityLabel={`${label}: ${value}`}
          style={{
            minWidth: stacked ? 36 : 44,
            textAlign: 'center',
            fontFamily: fonts.display,
            fontSize: 26,
            letterSpacing: -0.8,
            color: colors.ink,
          }}
        >
          {value}
        </Text>
        <IconButton
          icon="plus"
          tone="muted"
          label={`Aumentar ${label}`}
          onPress={() => change(step)}
        />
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
  const scroll = useRef<ScrollView>(null);
  const offset = useRef(0);

  // The sheet shrinks to fit above the keyboard; bring the field being
  // typed in back into what is left of it.
  useEffect(() => {
    if (!visible) return;
    const subscription = KeyboardEvents.addListener('keyboardDidShow', () => {
      const input = TextInput.State.currentlyFocusedInput();
      const list = scroll.current?.getNativeScrollRef();
      if (!input || !list) return;
      input.measureInWindow((_x, y, _w, height) =>
        list.measureInWindow((_lx, listY, _lw, listHeight) => {
          const hidden = y + height + space.lg - (listY + listHeight);
          if (hidden > 0)
            scroll.current?.scrollTo({ y: offset.current + hidden });
        }),
      );
    });
    return () => subscription.remove();
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Pressable
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: colors.overlay,
          }}
        />
        <View
          style={{
            flexShrink: 1,
            marginTop: insets.top + space.xxl,
            backgroundColor: colors.canvas,
            borderTopLeftRadius: radii.sheet,
            borderTopRightRadius: radii.sheet,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: colors.surfaceBorder,
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: insets.bottom + space.xl,
            gap: space.lg,
          }}
        >
          <View
            style={{
              width: 44,
              height: 5,
              borderRadius: 3,
              alignSelf: 'center',
              backgroundColor: colors.muscleOff,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
            }}
          >
            <Text
              accessibilityRole="header"
              style={[type.title, { color: colors.ink, flex: 1, fontSize: 24 }]}
            >
              {title}
            </Text>
            <IconButton icon="close" label="Fechar" onPress={onClose} />
          </View>
          <ScrollView
            ref={scroll}
            onScroll={(e) => {
              offset.current = e.nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ gap: 10 }}
          >
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
