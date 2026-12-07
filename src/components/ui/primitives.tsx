import { forwardRef, useState, type ComponentProps, type ComponentRef, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { EyeIcon, EyeOffIcon } from '@/components/ui/icons';
import { getStatusTone, formatStatus, statusKey, theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const colors = theme.colors;

export function Button({
  children,
  variant = 'primary',
  loading = false,
  loadingText,
  disabled = false,
  style,
  textStyle,
  ...props
}: Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'text' | 'destructive';
  loading?: boolean;
  loadingText?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { tokens } = useTheme();
  const dynamicColors = tokens.colors;
  const isDisabled = disabled || loading;
  const dynamicButtonStyle =
    variant === 'primary'
      ? { backgroundColor: dynamicColors.primary, borderColor: dynamicColors.primary }
      : variant === 'destructive'
        ? { backgroundColor: dynamicColors.error, borderColor: dynamicColors.error }
        : variant === 'secondary'
          ? { backgroundColor: dynamicColors.surface, borderColor: dynamicColors.border }
          : { backgroundColor: 'transparent', borderColor: 'transparent' };
  const dynamicTextStyle =
    variant === 'primary' || variant === 'destructive'
      ? { color: dynamicColors.onPrimary }
      : { color: dynamicColors.primary };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${variant}`],
        dynamicButtonStyle,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <View style={styles.buttonLoading}>
          <ActivityIndicator
            color={variant === 'primary' || variant === 'destructive' ? dynamicColors.onPrimary : dynamicColors.primaryPressed}
            size="small"
          />
          {typeof children === 'string' ? (
            <Text style={[styles.buttonText, styles[`buttonText_${variant}`], dynamicTextStyle, textStyle]}>
              {loadingText ?? children}
            </Text>
          ) : null}
        </View>
      ) : typeof children === 'string' ? (
        <Text style={[styles.buttonText, styles[`buttonText_${variant}`], dynamicTextStyle, textStyle]}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

export function Card({
  children,
  variant = 'default',
  style,
  ...props
}: PropsWithChildren<{
  variant?: 'default' | 'subtle' | 'selected' | 'warning';
  style?: StyleProp<ViewStyle>;
}> & Omit<ComponentProps<typeof View>, 'children' | 'style'>) {
  const { tokens } = useTheme();
  const dynamicStyle =
    variant === 'subtle'
      ? { backgroundColor: tokens.colors.surfaceSubtle, borderColor: tokens.colors.border }
      : variant === 'selected'
        ? { backgroundColor: tokens.colors.infoTint, borderColor: tokens.colors.primary }
        : variant === 'warning'
          ? {
              backgroundColor: tokens.colors.status.pending.background,
              borderColor: tokens.colors.status.pending.border,
            }
          : { backgroundColor: tokens.colors.surfaceRaised, borderColor: tokens.colors.border };
  return (
    <View style={[styles.card, tokens.shadows.subtle, dynamicStyle, style]} {...props}>
      {children}
    </View>
  );
}

export const TextField = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & {
  label: string;
  helperText?: string;
  error?: string;
  prefix?: string;
  suffix?: string;
  trailing?: ReactNode;
  maskSensitive?: boolean;
  style?: StyleProp<TextStyle>;
}> (function TextField({
  label,
  helperText,
  error,
  prefix,
  suffix,
  trailing,
  maskSensitive = false,
  style,
  ...inputProps
}, ref) {
  const [sensitiveVisible, setSensitiveVisible] = useState(false);
  const { tokens } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: tokens.colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.fieldControl,
          {
            backgroundColor: tokens.colors.surface,
            borderColor: error ? tokens.colors.error : tokens.colors.borderInput,
          },
        ]}
      >
        {prefix ? <Text style={[styles.fieldAffix, { color: tokens.colors.textSecondary }]}>{prefix}</Text> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          placeholderTextColor={tokens.colors.textMuted}
          {...inputProps}
          secureTextEntry={maskSensitive ? !sensitiveVisible : inputProps.secureTextEntry}
          style={[styles.fieldInput, { color: tokens.colors.textPrimary }, style]}
        />
        {suffix ? (
          <Text style={[styles.fieldAffix, { color: tokens.colors.textSecondary }]}>
            {suffix}
          </Text>
        ) : null}
        {maskSensitive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={sensitiveVisible ? 'Hide sensitive value' : 'Show sensitive value'}
            onPress={() => setSensitiveVisible((visible) => !visible)}
            style={styles.sensitiveToggle}
          >
            {sensitiveVisible
              ? <EyeOffIcon size={20} color={colors.text.secondary} strokeWidth={1.8} />
              : <EyeIcon size={20} color={colors.text.secondary} strokeWidth={1.8} />}
          </Pressable>
        ) : null}
        {trailing}
      </View>
      {error || helperText ? (
        <Text accessibilityRole={error ? 'alert' : undefined} style={error ? styles.fieldError : styles.fieldHelper}>
          {error ?? helperText}
        </Text>
      ) : null}
    </View>
  );
});

export function StatusPill({ status }: { status: string }) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  const tone = getStatusTone(status);
  const palette = tokens.colors.status[tone];
  return (
    <View style={[styles.statusPill, { backgroundColor: palette.background }]}>
      <View style={[styles.statusDot, { backgroundColor: palette.text }]} />
      <Text style={[styles.statusText, { color: palette.text }]}>
        {t(statusKey(status), { defaultValue: formatStatus(status) })}
      </Text>
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  status,
  trailing,
  onPress,
}: {
  title: string;
  subtitle?: string;
  status?: string;
  trailing?: ReactNode;
  onPress: () => void;
}) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.listItem,
        { borderBottomColor: tokens.colors.divider },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.listItemCopy}>
        <Text numberOfLines={1} style={[styles.listItemTitle, { color: tokens.colors.textPrimary }]}>{title}</Text>
        {subtitle ? <Text numberOfLines={1} style={[styles.listItemSubtitle, { color: tokens.colors.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {status ? <StatusPill status={status} /> : null}
      {trailing}
    </Pressable>
  );
}

export function Divider() {
  const { tokens } = useTheme();
  return <View style={[styles.divider, { backgroundColor: tokens.colors.divider }]} />;
}

export function SearchBar({
  value,
  onChangeText,
  onClear,
  placeholder = 'Search',
}: {
  value: string;
  onChangeText: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
}) {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.searchBar,
        { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.borderInput },
      ]}
    >
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.muted}
        returnKeyType="search"
        style={[styles.searchInput, { color: tokens.colors.textPrimary }]}
      />
      {value.length > 0 && onClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={onClear}
          hitSlop={8}
          style={styles.searchClear}
        >
          <Text style={[styles.searchClearText, { color: tokens.colors.primary }]}>Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { tokens } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.filterChip,
              {
                backgroundColor: selected ? tokens.colors.infoTint : tokens.colors.surface,
                borderColor: selected ? tokens.colors.primary : tokens.colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                {
                  color: selected ? tokens.colors.primaryPressed : tokens.colors.textSecondary,
                },
              ]}
            >
              {option.label}{option.count === undefined ? '' : ` (${option.count})`}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; onPress: () => void };
}) {
  const { tokens } = useTheme();
  return (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyTitle, { color: tokens.colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.emptyDescription, { color: tokens.colors.textSecondary }]}>
        {description}
      </Text>
      {action ? <Button variant="secondary" onPress={action.onPress}>{action.label}</Button> : null}
    </View>
  );
}

export function Skeleton({ height = 16, width = '100%', style }: {
  height?: number;
  width?: number | `${number}%`;
  style?: StyleProp<ViewStyle>;
}) {
  const { tokens } = useTheme();
  return (
    <View
      accessibilityLabel="Loading"
      style={[styles.skeleton, { height, width, backgroundColor: tokens.colors.skeleton }, style]}
    />
  );
}

export function Banner({ children, tone = 'info' }: PropsWithChildren<{ tone?: 'info' | 'success' | 'warning' | 'error' }>) {
  const { tokens } = useTheme();
  const palette = tone === 'error'
    ? { background: tokens.colors.errorTint, text: tokens.colors.error }
    : tone === 'success'
      ? tokens.colors.status.active
      : tone === 'warning'
        ? tokens.colors.status.pending
        : { background: tokens.colors.infoTint, text: tokens.colors.info };
  return (
    <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: palette.background }]}>
      <Text style={[styles.bannerText, { color: palette.text }]}>{children}</Text>
    </View>
  );
}

export function Screen({ children, scroll = false, style }: PropsWithChildren<{
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}>) {
  const { tokens } = useTheme();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: tokens.colors.background }]}>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.screenContent, style]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, leading, trailing }: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  const { tokens } = useTheme();
  return (
    <View style={styles.header}>
      {leading}
      <View style={styles.headerCopy}>
        <Text style={[styles.headerTitle, { color: tokens.colors.textPrimary }]}>{title}</Text>
        {subtitle ? <Text style={[styles.headerSubtitle, { color: tokens.colors.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

export function Dialog({
  visible,
  title,
  message,
  onDismiss,
  actions,
}: {
  visible: boolean;
  title: string;
  message: string;
  onDismiss: () => void;
  actions: ReactNode;
}) {
  const { tokens } = useTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.modalBackdrop}>
        <View
          accessibilityRole="alert"
          accessibilityViewIsModal
          style={[
            styles.dialog,
            { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.border },
          ]}
        >
          <Text style={[styles.dialogTitle, { color: tokens.colors.textPrimary }]}>{title}</Text>
          <Text style={[styles.dialogMessage, { color: tokens.colors.textSecondary }]}>{message}</Text>
          <View style={styles.dialogActions}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}

export function Sheet({ visible, onDismiss, children }: PropsWithChildren<{
  visible: boolean;
  onDismiss: () => void;
}>) {
  const { tokens } = useTheme();
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close sheet"
        onPress={onDismiss}
        style={styles.sheetBackdrop}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: tokens.colors.surface,
              borderColor: tokens.colors.border,
            },
          ]}
        >
          <View style={[styles.sheetHandle, { backgroundColor: tokens.colors.border }]} />
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Toast({ message, tone = 'success' }: { message: string; tone?: 'success' | 'error' | 'info' }) {
  const { tokens } = useTheme();
  const foreground = tone === 'error'
    ? tokens.colors.error
    : tone === 'success'
      ? tokens.colors.status.active.text
      : tokens.colors.info;
  const background = tone === 'error'
    ? tokens.colors.errorTint
    : tone === 'success'
      ? tokens.colors.status.active.background
      : tokens.colors.infoTint;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { backgroundColor: background }]}>
      <Text style={[styles.toastText, { color: foreground }]}>{message}</Text>
    </View>
  );
}

export function Stepper({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  const { tokens } = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: steps.length, now: currentStep + 1 }}>
      <Text style={[styles.stepperText, { color: tokens.colors.textSecondary }]}>
        Step {currentStep + 1} of {steps.length}: {steps[currentStep]}
      </Text>
      <View style={styles.stepperTrack}>
        {steps.map((step, index) => (
          <View
            key={`${step}-${index}`}
            style={[
              styles.stepperSegment,
              { backgroundColor: index <= currentStep ? tokens.colors.primary : tokens.colors.border },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: theme.spacing[4],
    borderRadius: theme.radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  button_primary: { backgroundColor: colors.primary.dark, borderColor: colors.primary.dark },
  button_secondary: { backgroundColor: colors.surface.default, borderColor: colors.border.default },
  button_text: { backgroundColor: 'transparent', borderColor: 'transparent' },
  button_destructive: { backgroundColor: colors.error.default, borderColor: colors.error.default },
  buttonLoading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing[2] },
  buttonText: { fontSize: theme.typography.body.fontSize, fontWeight: '500' },
  buttonText_primary: { color: colors.surface.default },
  buttonText_secondary: { color: colors.primary.dark },
  buttonText_text: { color: colors.primary.dark },
  buttonText_destructive: { color: colors.surface.default },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.78 },
  card: {
    padding: theme.spacing[4],
    borderRadius: theme.radius.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    backgroundColor: colors.surface.default,
  },
  card_default: {},
  card_subtle: { backgroundColor: colors.surface.subtle },
  card_selected: { backgroundColor: colors.primary.tint, borderColor: colors.primary.main, borderWidth: 2 },
  card_warning: { backgroundColor: colors.warning.tint },
  field: { gap: theme.spacing[1] },
  fieldLabel: { color: colors.text.body, ...theme.typography.label },
  fieldControl: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing[3],
    borderWidth: 1,
    borderColor: colors.border.input,
    borderRadius: theme.radius.control,
    backgroundColor: colors.surface.default,
  },
  fieldControlError: { borderColor: colors.error.default },
  fieldInput: { flex: 1, minWidth: 0, paddingVertical: theme.spacing[2], color: colors.text.primary, fontSize: 16 },
  fieldAffix: { color: colors.text.secondary, fontSize: 14 },
  sensitiveToggle: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  fieldHelper: { color: colors.text.secondary, ...theme.typography.caption },
  fieldError: { color: colors.error.default, ...theme.typography.caption },
  statusPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: theme.spacing[1], borderRadius: theme.radius.pill, paddingHorizontal: theme.spacing[2], paddingVertical: theme.spacing[1] },
  statusDot: { width: theme.spacing[2], height: theme.spacing[2], borderRadius: theme.radius.pill },
  statusText: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  listItem: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3], paddingVertical: theme.spacing[2], borderBottomWidth: 1, borderBottomColor: colors.border.divider },
  listItemCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  listItemTitle: { color: colors.text.primary, ...theme.typography.body, fontWeight: '500' },
  listItemSubtitle: { color: colors.text.secondary, ...theme.typography.secondary },
  divider: { height: 1, backgroundColor: colors.border.divider },
  searchBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing[3], borderWidth: 1, borderColor: colors.border.input, borderRadius: theme.radius.control, backgroundColor: colors.surface.default },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: theme.spacing[2], color: colors.text.primary, fontSize: 16 },
  searchClear: { minHeight: 40, justifyContent: 'center', paddingHorizontal: theme.spacing[2] },
  searchClearText: { color: colors.primary.dark, fontSize: 14, fontWeight: '500' },
  chips: { gap: theme.spacing[2], paddingVertical: theme.spacing[1] },
  filterChip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: theme.spacing[3], borderRadius: theme.radius.pill, borderWidth: 1, borderColor: colors.border.default, backgroundColor: colors.surface.default },
  filterChipSelected: { backgroundColor: colors.primary.tint, borderColor: colors.primary.main },
  filterChipText: { color: colors.text.secondary, ...theme.typography.secondary },
  filterChipTextSelected: { color: colors.primary.dark, fontWeight: '500' },
  emptyState: { alignItems: 'flex-start', gap: theme.spacing[3], paddingVertical: theme.spacing[8] },
  emptyTitle: { color: colors.text.primary, ...theme.typography.heading },
  emptyDescription: { color: colors.text.secondary, ...theme.typography.body },
  skeleton: { borderRadius: theme.radius.control, backgroundColor: colors.surface.subtle },
  banner: { padding: theme.spacing[3], borderRadius: theme.radius.surface },
  bannerText: { ...theme.typography.secondary },
  screen: { flex: 1, backgroundColor: colors.surface.subtle },
  screenContent: { flexGrow: 1, padding: theme.spacing[4], gap: theme.spacing[4] },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3] },
  headerCopy: { flex: 1, minWidth: 0 },
  headerTitle: { color: colors.text.primary, ...theme.typography.heading },
  headerSubtitle: { color: colors.text.secondary, ...theme.typography.secondary },
  modalBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing[4], backgroundColor: 'rgba(32,40,32,0.35)' },
  dialog: { width: '100%', maxWidth: 420, gap: theme.spacing[3], padding: theme.spacing[6], borderRadius: theme.radius.surface, borderWidth: 1, elevation: theme.elevation.subtle },
  dialogTitle: { color: colors.text.primary, ...theme.typography.heading },
  dialogMessage: { color: colors.text.secondary, ...theme.typography.body },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: theme.spacing[2], marginTop: theme.spacing[2] },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(32,40,32,0.35)' },
  sheet: { gap: theme.spacing[4], padding: theme.spacing[4], paddingBottom: theme.spacing[8], borderTopLeftRadius: theme.radius.surface, borderTopRightRadius: theme.radius.surface, borderTopWidth: 1, borderColor: colors.border.default, elevation: theme.elevation.subtle },
  sheetHandle: { width: 36, height: 4, alignSelf: 'center', borderRadius: theme.radius.pill, backgroundColor: colors.border.default },
  toast: { paddingHorizontal: theme.spacing[4], paddingVertical: theme.spacing[3], borderRadius: theme.radius.surface },
  toastText: { ...theme.typography.secondary, fontWeight: '500' },
  stepperText: { marginBottom: theme.spacing[2], ...theme.typography.secondary },
  stepperTrack: { flexDirection: 'row', gap: theme.spacing[1] },
  stepperSegment: { flex: 1, height: 4, borderRadius: theme.radius.pill },
});
