import { Platform } from 'react-native';

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type AppLocale = 'en-IN' | 'hi-IN' | 'mr-IN';
export type AppStatusTone = 'active' | 'pending' | 'neutral' | 'failed';

type ToneColors = { background: string; text: string; border: string };

type ShadowStyle = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

/* -------------------------------------------------------------------------- */
/*  Shared (mode-independent) tokens                                          */
/* -------------------------------------------------------------------------- */

const systemFont = Platform.select({
  ios: 'System',
  android: 'Roboto',
  default: 'sans-serif',
});

const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32, 12: 48 } as const;

const radius = { control: 8, surface: 12, sheet: 20, pill: 999 } as const;

/** Minimum interactive target and common control heights (dp). */
const size = {
  touchTarget: 48,
  control: 52,
  icon: 22,
  iconLarge: 28,
  avatar: 44,
  screenPadding: 16,
  maxContentWidth: 560,
} as const;

/** Animation durations in ms. Collapse to 0 when Reduce Motion is on. */
const motion = { fast: 150, normal: 200, slow: 250 } as const;

/** Opacity helpers so no screen invents its own numbers. */
const opacity = { disabled: 0.45, pressed: 0.86, scrim: 0.5 } as const;

const font = (
  fontSize: number,
  lineHeight: number,
  fontWeight: '400' | '500' | '600' | '700',
  letterSpacing = 0,
) => ({ fontFamily: systemFont, fontSize, lineHeight, fontWeight, letterSpacing });

/**
 * Line heights are generous (about 1.4-1.5x) so Devanagari matras
 * (Hindi/Marathi) are never clipped. Use `scaleTypography` for font scale.
 */
const typography = {
  display: font(32, 42, '700', -0.4),
  title: font(24, 34, '600', -0.2),
  heading: font(20, 30, '600', -0.1),
  subheading: font(17, 26, '600'),
  body: font(16, 25, '400'),
  bodyStrong: font(16, 25, '600'),
  secondary: font(14, 22, '400'),
  label: font(14, 22, '500'),
  button: font(16, 24, '600'),
  caption: font(12, 18, '400'),
  /** Amounts, counts, IDs: stable column widths. */
  numeric: { ...font(16, 25, '600'), fontVariant: ['tabular-nums' as const] },
} as const;

export type TypographyKey = keyof typeof typography;

/** Scales font + line height by the user's font scale, capped for layout safety. */
export function scaleTypography(
  style: (typeof typography)[TypographyKey],
  fontScale: number,
  maxScale = 1.6,
) {
  const factor = Math.min(Math.max(fontScale, 1), maxScale);
  return {
    ...style,
    fontSize: Math.round(style.fontSize * factor),
    lineHeight: Math.round(style.lineHeight * factor),
  };
}

/* -------------------------------------------------------------------------- */
/*  Palettes                                                                  */
/* -------------------------------------------------------------------------- */

const tone = (background: string, text: string, border: string): ToneColors => ({
  background,
  text,
  border,
});

const lightColors = {
  background: '#F6F8F3',
  surface: '#FFFFFF',
  surfaceSubtle: '#EFF3EA',
  surfaceRaised: '#FFFFFF',
  border: '#DDE4D8',
  borderInput: '#BFCABA',
  divider: '#E8EDE3',
  overlay: '#0F1A12',
  brandSurface: '#07412B',
  brandSurfaceText: '#FFFFFF',
  brandActionSurface: '#FFFFFF',
  brandActionText: '#07412B',
  brandMotif: 'rgba(255,255,255,0.08)',

  textPrimary: '#16201A',
  textSecondary: '#46534A',
  textMuted: '#5F6B61',
  textDisabled: '#8D978A',

  /** Brand green used for emphasis, icons, links. */
  brand: '#477E50',
  /** Filled controls: darker so white text clears 6:1. */
  primary: '#2F6B45',
  primaryPressed: '#22543A',
  primaryTint: '#E3EFE2',
  onPrimary: '#FFFFFF',
  focus: '#6E9B70',

  /** Solar amber: use sparingly for highlights (one per screen at most). */
  accent: '#B9770E',
  accentTint: '#FDF1D8',
  onAccent: '#FFFFFF',

  success: '#1F7A4D',
  successTint: '#E4F4EB',
  warning: '#8A5A0F',
  warningTint: '#FFF3D6',
  error: '#B3382B',
  errorTint: '#FCECE9',
  info: '#1F5F8B',
  infoTint: '#E6F1F8',

  skeleton: '#E6EBE1',
  skeletonHighlight: '#F3F6EF',

  status: {
    active: tone('#E4F4EB', '#1F7A4D', '#BFE3CE'),
    pending: tone('#FFF3D6', '#8A5A0F', '#F2DAA0'),
    neutral: tone('#EDF0EA', '#4F5A51', '#D6DCD2'),
    failed: tone('#FCECE9', '#B3382B', '#F2C4BD'),
  },

  gradient: {
    hero: ['#2F6B45', '#3E8A57'] as readonly [string, string],
    solar: ['#F3B53F', '#E08E1B'] as readonly [string, string],
  },
};

const darkColors: typeof lightColors = {
  background: '#0E1410',
  surface: '#161E18',
  surfaceSubtle: '#1D2720',
  surfaceRaised: '#202B23',
  border: '#2F3C32',
  borderInput: '#4A5B4D',
  divider: '#243027',
  overlay: '#000000',
  brandSurface: '#07412B',
  brandSurfaceText: '#FFFFFF',
  brandActionSurface: '#FFFFFF',
  brandActionText: '#07412B',
  brandMotif: 'rgba(255,255,255,0.08)',

  textPrimary: '#F1F5EE',
  textSecondary: '#C3CEC1',
  textMuted: '#9DAA9B',
  textDisabled: '#6B776A',

  brand: '#82B58A',
  primary: '#7DB887',
  primaryPressed: '#9CCBA4',
  primaryTint: '#1C3023',
  onPrimary: '#0B1A0F',
  focus: '#A1C9A7',

  accent: '#F0B550',
  accentTint: '#3A2E17',
  onAccent: '#1D1405',

  success: '#6FCB98',
  successTint: '#16331F',
  warning: '#E8BF74',
  warningTint: '#38301C',
  error: '#F4A093',
  errorTint: '#40231E',
  info: '#8EC3E6',
  infoTint: '#1A2F3D',

  skeleton: '#1F2A22',
  skeletonHighlight: '#2A372D',

  status: {
    active: tone('#16331F', '#6FCB98', '#24513A'),
    pending: tone('#38301C', '#E8BF74', '#5A4A28'),
    neutral: tone('#262F27', '#C3CEC1', '#3A473C'),
    failed: tone('#40231E', '#F4A093', '#64362F'),
  },

  gradient: {
    hero: ['#1C3A28', '#2A5639'] as readonly [string, string],
    solar: ['#F0B550', '#D98E22'] as readonly [string, string],
  },
};

/* -------------------------------------------------------------------------- */
/*  Elevation: shadows in light mode, borders + tonal lift in dark mode       */
/* -------------------------------------------------------------------------- */

const lightShadows: Record<'none' | 'subtle' | 'raised', ShadowStyle> = {
  none: { shadowColor: '#000', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  subtle: { shadowColor: '#16201A', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 1 },
  raised: { shadowColor: '#16201A', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 6 },
};

const darkShadows: typeof lightShadows = {
  none: lightShadows.none,
  subtle: lightShadows.none,
  raised: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 8 },
};

/* -------------------------------------------------------------------------- */
/*  Public token objects                                                      */
/* -------------------------------------------------------------------------- */

export type AppTokens = {
  mode: ResolvedTheme;
  colors: typeof lightColors;
  spacing: typeof spacing;
  radius: typeof radius;
  size: typeof size;
  motion: typeof motion;
  opacity: typeof opacity;
  shadows: typeof lightShadows;
  /** @deprecated use `shadows.subtle` */
  elevation: { subtle: 2 };
  typography: typeof typography;
};

const common = { spacing, radius, size, motion, opacity, typography, elevation: { subtle: 2 } as const };

export const lightTokens: AppTokens = { mode: 'light', colors: lightColors, shadows: lightShadows, ...common };
export const darkTokens: AppTokens = { mode: 'dark', colors: darkColors, shadows: darkShadows, ...common };

export function resolveTokens(mode: ThemeMode, systemScheme: ResolvedTheme | null | undefined): AppTokens {
  const resolved: ResolvedTheme = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  return resolved === 'dark' ? darkTokens : lightTokens;
}

/**
 * Compatibility aliases for screens that have not migrated yet.
 * Light palette only. Delete once nothing imports `theme`.
 * @deprecated use `useTheme()`
 */
export const theme = {
  colors: {
    neutral: {
      0: lightColors.surface,
      50: lightColors.background,
      100: lightColors.surfaceSubtle,
      200: lightColors.border,
      300: lightColors.borderInput,
      500: lightColors.textMuted,
      700: lightColors.textSecondary,
      900: lightColors.textPrimary,
    },
    text: {
      primary: lightColors.textPrimary,
      body: lightColors.textPrimary,
      secondary: lightColors.textSecondary,
      muted: lightColors.textMuted,
    },
    primary: {
      main: lightColors.brand,
      dark: lightColors.primaryPressed,
      focus: lightColors.focus,
      tint: lightColors.primaryTint,
      hover: '#EDF2E9',
    },
    surface: { default: lightColors.surface, subtle: lightColors.background },
    border: { default: lightColors.border, input: lightColors.borderInput, divider: lightColors.divider },
    error: { default: lightColors.error, tint: lightColors.errorTint },
    success: { default: lightColors.success, tint: lightColors.successTint },
    warning: { default: lightColors.warning, tint: lightColors.warningTint },
    info: { default: lightColors.info, tint: lightColors.infoTint },
    status: lightColors.status,
  },
  spacing,
  radius,
  size,
  motion,
  opacity,
  elevation: common.elevation,
  typography,
} as const;

export function setCompatibilityTheme(tokens: AppTokens): void {
  const colors = tokens.colors;
  Object.assign(theme.colors.neutral, {
    0: colors.surface,
    50: colors.background,
    100: colors.surfaceSubtle,
    200: colors.border,
    300: colors.borderInput,
    500: colors.textMuted,
    700: colors.textSecondary,
    900: colors.textPrimary,
  });
  Object.assign(theme.colors.text, {
    primary: colors.textPrimary,
    body: colors.textPrimary,
    secondary: colors.textSecondary,
    muted: colors.textMuted,
  });
  Object.assign(theme.colors.primary, {
    main: colors.brand,
    dark: colors.primary,
    focus: colors.focus,
    tint: colors.primaryTint,
    hover: colors.primaryTint,
  });
  Object.assign(theme.colors.surface, {
    default: colors.surface,
    subtle: colors.background,
  });
  Object.assign(theme.colors.border, {
    default: colors.border,
    input: colors.borderInput,
    divider: colors.divider,
  });
  Object.assign(theme.colors.error, { default: colors.error, tint: colors.errorTint });
  Object.assign(theme.colors.success, { default: colors.success, tint: colors.successTint });
  Object.assign(theme.colors.warning, { default: colors.warning, tint: colors.warningTint });
  Object.assign(theme.colors.info, { default: colors.info, tint: colors.infoTint });
  theme.colors.status.active.background = colors.status.active.background;
  theme.colors.status.active.text = colors.status.active.text;
  theme.colors.status.pending.background = colors.status.pending.background;
  theme.colors.status.pending.text = colors.status.pending.text;
  theme.colors.status.neutral.background = colors.status.neutral.background;
  theme.colors.status.neutral.text = colors.status.neutral.text;
  theme.colors.status.failed.background = colors.status.failed.background;
  theme.colors.status.failed.text = colors.status.failed.text;
}

/* -------------------------------------------------------------------------- */
/*  Status helpers                                                            */
/* -------------------------------------------------------------------------- */

const knownStatusTones: Record<string, AppStatusTone> = {
  ACTIVE: 'active',
  SUCCESS: 'active',
  REGISTERED: 'active',
  UPLOADED: 'active',
  PENDING: 'pending',
  EXPIRED: 'neutral',
  INACTIVE: 'neutral',
  REFUNDED: 'neutral',
  FAILED: 'failed',
  REJECTED: 'failed',
  CANCELLED: 'failed',
};

const warnedStatuses = new Set<string>();

/** Unknown statuses render neutral and are logged once (dev only). */
export function getStatusTone(status: string): AppStatusTone {
  const key = status.trim().toUpperCase();
  const found = knownStatusTones[key];
  if (!found && __DEV__ && !warnedStatuses.has(key)) {
    warnedStatuses.add(key);
    console.warn(`[theme] Unknown status "${key}" rendered as neutral.`);
  }
  return found ?? 'neutral';
}

/** i18n key for a status. Never translate the raw API value, map it: t(statusKey(s)). */
export function statusKey(status: string): string {
  return `common:statusLabels.${status.trim().toUpperCase()}`;
}

/** English fallback only. Prefer `t(statusKey(status))`. */
export function formatStatus(status: string): string {
  const normalized = status.trim().toLocaleLowerCase();
  return normalized ? normalized[0].toLocaleUpperCase() + normalized.slice(1) : status;
}

/* -------------------------------------------------------------------------- */
/*  Locale-aware formatting (pass the active i18n locale)                     */
/* -------------------------------------------------------------------------- */

/** Fallback shown for missing values. Replace with t('common:notProvided') at call sites. */
const EMPTY = '\u2014';

export function formatNumber(value: number, locale: AppLocale = 'en-IN', max = 2): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: max }).format(value);
}

/** Indian grouping, rupee symbol: ₹1,25,000.50 */
export function formatCurrency(amount: number, locale: AppLocale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

function parseDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** DD MMM YYYY */
export function formatDate(value: string, locale: AppLocale = 'en-IN'): string {
  const date = parseDate(value);
  if (!date) return EMPTY;
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export function formatDateTime(value: string, locale: AppLocale = 'en-IN'): string {
  const date = parseDate(value);
  if (!date) return EMPTY;
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** "2 min ago" style text for "Last checked". */
export function formatRelativeTime(value: string | number | Date, locale: AppLocale = 'en-IN'): string {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return EMPTY;
  const seconds = Math.round((then - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}