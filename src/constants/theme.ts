/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

import { theme } from '@/theme';

export const Colors = {
  light: {
    text: theme.colors.text.primary,
    background: theme.colors.surface.default,
    backgroundElement: theme.colors.surface.subtle,
    backgroundSelected: theme.colors.primary.tint,
    textSecondary: theme.colors.text.secondary,
  },
  dark: {
    text: theme.colors.text.primary,
    background: theme.colors.surface.default,
    backgroundElement: theme.colors.surface.subtle,
    backgroundSelected: theme.colors.primary.tint,
    textSecondary: theme.colors.text.secondary,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: theme.spacing[1],
  one: theme.spacing[1],
  two: theme.spacing[2],
  three: theme.spacing[4],
  four: theme.spacing[6],
  five: theme.spacing[8],
  six: theme.spacing[8],
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

export const AppColors = {
  get brand() { return theme.colors.primary.dark; },
  get primary() { return theme.colors.primary.main; },
  get primaryLight() { return theme.colors.primary.focus; },
  get accent() { return theme.colors.primary.main; },
  get accentLight() { return theme.colors.primary.tint; },
  get accentSubtle() { return theme.colors.primary.hover; },
  get solar() { return theme.colors.primary.main; },
  get solarSoft() { return theme.colors.primary.tint; },
  get solarGold() { return theme.colors.primary.focus; },
  get bg() { return theme.colors.surface.subtle; },
  get surface() { return theme.colors.surface.default; },
  get surfaceSubtle() { return theme.colors.surface.subtle; },
  get border() { return theme.colors.border.default; },
  get borderSubtle() { return theme.colors.border.divider; },
  get borderFocus() { return theme.colors.primary.focus; },
  get text() { return theme.colors.text.primary; },
  get textMuted() { return theme.colors.text.secondary; },
  get textSubtle() { return theme.colors.text.muted; },
  get textInverted() { return theme.colors.surface.default; },
  get error() { return theme.colors.error.default; },
  get errorBg() { return theme.colors.error.tint; },
  get errorBorder() { return theme.colors.error.default; },
  get success() { return theme.colors.status.active.text; },
  get successBg() { return theme.colors.status.active.background; },
  get successBorder() { return theme.colors.status.active.text; },
  get warning() { return theme.colors.status.pending.text; },
  get warningBg() { return theme.colors.status.pending.background; },
  get warningBorder() { return theme.colors.status.pending.text; },
} as const;

