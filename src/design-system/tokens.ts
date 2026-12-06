import type { TextStyle } from 'react-native';

// Layout v1 (canvas "Halter — Layout v1"): dark graphite ground, rounded
// graphite cards and one lime accent for action and progress. The light
// theme swaps graphite for white cards and pastel highlights, as in Contta.

export type ColorPalette = {
  canvas: string;
  surface: string;
  /** Inputs, chips and rows inside cards. */
  surfaceMuted: string;
  surfaceBorder: string;
  ink: string;
  inkSecondary: string;
  divider: string;
  /** Lime fill for primary actions and progress, with dark text on it. */
  accent: string;
  onAccent: string;
  /** Lime used as text or an icon on the canvas (darker in light mode). */
  accentInk: string;
  /** Translucent lime behind completed rows. */
  accentSoft: string;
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
  canvas: '#0B0B0C',
  surface: '#17181A',
  surfaceMuted: '#222327',
  surfaceBorder: '#26272B',
  ink: '#F4F4F1',
  inkSecondary: '#9A9BA0',
  divider: '#222327',
  accent: '#D4F54A',
  onAccent: '#0B0B0C',
  accentInk: '#D4F54A',
  accentSoft: 'rgba(212,245,74,0.08)',
  secondary: '#1C1D20',
  onSecondary: '#F4F4F1',
  muscleOff: '#3A3B40',
  bodySkin: '#2A2B2E',
  bodyBase: '#1E1F22',
  danger: '#FF8A80',
  navBackground: '#1C1D20',
  navBorder: '#2A2B2F',
  navIdle: '#9A9BA0',
  navActive: '#D4F54A',
  onNavActive: '#0B0B0C',
  overlay: 'rgba(0,0,0,0.6)',
};

export const lightColors: ColorPalette = {
  canvas: '#F4F3EF',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEDE8',
  surfaceBorder: '#E6E4DE',
  ink: '#111214',
  inkSecondary: '#6B6B70',
  divider: '#F0EEE9',
  accent: '#D4F54A',
  onAccent: '#111214',
  accentInk: '#4F6200',
  accentSoft: 'rgba(212,245,74,0.25)',
  secondary: '#FFFFFF',
  onSecondary: '#111214',
  muscleOff: '#D6D4CE',
  bodySkin: '#BDBBB5',
  bodyBase: '#E4E2DC',
  danger: '#B42318',
  navBackground: '#FFFFFF',
  navBorder: '#E6E4DE',
  navIdle: '#6B6B70',
  navActive: '#111214',
  onNavActive: '#FFFFFF',
  overlay: 'rgba(17,18,20,0.4)',
};

/** Text and icons drawn on any pastel card or lime fill. */
export const pastelInk = '#111214';

/** Pastel highlight cards (light fill and dark text in both themes). */
export const pastel = {
  lime: '#E6F7A8',
  lavender: '#DCD6FB',
  sky: '#CDE7F7',
  peach: '#FDDDBB',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_600SemiBold',
} as const;

export const type = {
  screenTitle: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.6,
  },
  bigNumber: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1,
  },
  section: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  overline: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  captionStrong: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 17 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const radii = {
  hero: 28,
  card: 24,
  row: 22,
  tile: 16,
  field: 12,
  pill: 999,
};

export const touch = 44;
