import type { PropsWithChildren, ReactNode } from 'react';
import { RefreshControl, StyleSheet, Text, View, type RefreshControlProps, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useConnectivity } from '@/hooks/use-connectivity';
import { useTheme } from '@/theme/ThemeProvider';
import { Banner, Button } from './primitives';

export function Section({
  title,
  subtitle,
  trailing,
  children,
  style,
}: PropsWithChildren<{
  title?: string;
  subtitle?: string;
  trailing?: ReactNode;
  style?: ViewStyle;
}>) {
  const { tokens } = useTheme();
  return (
    <View style={[styles.section, { gap: tokens.spacing[3] }, style]}>
      {title || subtitle || trailing ? (
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionCopy, { gap: tokens.spacing[1] }]}>
            {title ? (
              <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{title}</Text>
            ) : null}
            {subtitle ? (
              <Text style={[styles.sectionSubtitle, { color: tokens.colors.textSecondary }]}>{subtitle}</Text>
            ) : null}
          </View>
          {trailing}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function FormSection({
  title,
  subtitle,
  children,
}: PropsWithChildren<{ title: string; subtitle?: string }>) {
  const { tokens } = useTheme();
  return (
    <View style={[styles.formSection, { gap: tokens.spacing[3] }]}>
      <View style={{ gap: tokens.spacing[1] }}>
        <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.sectionSubtitle, { color: tokens.colors.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function StatRow({
  items,
}: {
  items: { label: string; value: string }[];
}) {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.statRow,
        {
          backgroundColor: tokens.colors.surface,
          borderBottomColor: tokens.colors.border,
          borderBottomWidth: 1,
        },
      ]}
    >
      {items.map((item) => (
        <View key={item.label} style={styles.stat}>
          <Text style={[styles.statValue, { color: tokens.colors.textPrimary }]}>{item.value}</Text>
          <Text style={[styles.statLabel, { color: tokens.colors.textSecondary }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function OfflineBanner() {
  const { t } = useTranslation('common');
  const { isOnline } = useConnectivity();
  if (isOnline) return null;
  return <Banner tone="warning">{t('offline')}</Banner>;
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  const { t } = useTranslation('common');
  const { tokens } = useTheme();
  return (
    <View style={[styles.errorState, { borderColor: tokens.colors.errorTint, backgroundColor: tokens.colors.errorTint }]}>
      <Text style={[styles.errorTitle, { color: tokens.colors.error }]}>{title}</Text>
      <Text style={[styles.errorDescription, { color: tokens.colors.textSecondary }]}>{description}</Text>
      {onRetry ? (
        <Button variant="secondary" onPress={onRetry}>
          {retryLabel ?? t('retry')}
        </Button>
      ) : null}
    </View>
  );
}

export function PullToRefresh({
  refreshing,
  onRefresh,
  tintColor,
  props,
}: {
  refreshing: boolean;
  onRefresh: () => void;
  tintColor?: string;
  props?: Omit<RefreshControlProps, 'refreshing' | 'onRefresh'>;
}) {
  const { tokens } = useTheme();
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={tintColor ?? tokens.colors.primary}
      colors={[tintColor ?? tokens.colors.primary]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  section: {},
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  sectionCopy: { flex: 1 },
  sectionTitle: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  sectionSubtitle: { fontSize: 14, lineHeight: 20 },
  formSection: { paddingBottom: 24, borderBottomWidth: 1 },
  statRow: { flexDirection: 'row', minHeight: 72 },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  statValue: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  statLabel: { fontSize: 12, lineHeight: 16 },
  errorState: { gap: 12, padding: 16, borderWidth: 1, borderRadius: 12 },
  errorTitle: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  errorDescription: { fontSize: 14, lineHeight: 20 },
});
