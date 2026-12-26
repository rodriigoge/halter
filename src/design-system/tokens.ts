import type { TextStyle } from 'react-native';

// Layout v2 (canvas "Halter — Layout v2"): near-black ground, borderless
// rounded cards, big numbers and one orange accent for action and progress.
// The light theme swaps the graphite for white cards.

export type ColorPalette = {
  canvas: string;
  surface: string;
  /** Inputs, chips and rows inside cards. */
  surfaceMuted: string;
  surfaceBorder: string;
  ink: string;
  inkSecondary: string;
  divider: string;
  /** Unfilled part of bars, dots and rings. */
  track: string;
  /** Orange fill for primary actions and progress, with dark text on it. */
  accent: string;
  onAccent: string;
  /** Orange used as text or an icon on the canvas (darker in light mode). */
  accentInk: string;
  /** Faint orange behind completed rows and selected chips. */
  accentSoft: string;
  /** A day of the week already trained. */
  done: string;
  onDone: string;
  /** Data colours: body weight, sets and calories. */
  weight: string;
  sets: string;
  heat: string;
  /** Neutral secondary button. */
  secondary: string;
  onSecondary: string;
  /** Body map: muscles that are not selected, head, hands and feet. */
  muscleOff: string;
  bodySkin: string;
  bodyBase: string;
  danger: string;
  navBackground: string;
  navBorder: string;
  navIdle: string;
  navActive: string;
  onNavActive: string;
  overlay: string;
};

export const darkColors: ColorPalette = {
  canvas: '#0A0A0B',
  surface: '#161618',
  surfaceMuted: '#232326',
  surfaceBorder: '#2B2B2F',
  ink: '#F7F7F4',
  inkSecondary: '#A0A0A6',
  divider: '#2B2B2F',
  track: '#2C2C30',
  accent: '#FF8A1F',
  onAccent: '#0B0B0C',
  accentInk: '#FF8A1F',
  accentSoft: '#2B1B0D',
  done: '#F7F7F4',
  onDone: '#0B0B0C',
  weight: '#8EC9F0',
  sets: '#B9A8F5',
  heat: '#F5C451',
  secondary: '#232326',
  onSecondary: '#F7F7F4',
  muscleOff: '#45454B',
  bodySkin: '#2E2E32',
  bodyBase: '#222225',
  danger: '#FF8A80',
  navBackground: '#000000',
  navBorder: '#2B2B2F',
  navIdle: '#A0A0A6',
  navActive: '#FF8A1F',
  onNavActive: '#0B0B0C',
  overlay: 'rgba(0,0,0,0.62)',
};

export const lightColors: ColorPalette = {
  canvas: '#F3F3F1',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEFEC',
  surfaceBorder: '#E2E2DE',
  ink: '#111214',
  inkSecondary: '#66666C',
  divider: '#E2E2DE',
  track: '#E9E9E5',
  accent: '#FF8A1F',
  onAccent: '#111214',
  accentInk: '#A34100',
  accentSoft: '#FFEAD5',
  done: '#111214',
  onDone: '#FFFFFF',
  weight: '#1F6FA8',
  sets: '#6A55C4',
  heat: '#B4530A',
  secondary: '#EFEFEC',
  onSecondary: '#111214',
  muscleOff: '#CFCFCA',
  bodySkin: '#BEBEB8',
  bodyBase: '#E6E6E2',
  danger: '#B42318',
  navBackground: '#FFFFFF',
  navBorder: '#E2E2DE',
  navIdle: '#66666C',
  navActive: '#FF8A1F',
  onNavActive: '#111214',
  overlay: 'rgba(17,18,20,0.4)',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  /** Titles and numbers. */
  display: 'Inter_600SemiBold',
} as const;

export const type = {
  screenTitle: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.4,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.9,
  },
  section: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.4,
  },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  overline: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 17 },
  captionStrong: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17 },
  small: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const radii = {
  sheet: 36,
  card: 28,
  row: 26,
  tile: 22,
  pill: 999,
};

export const touch = 48;
