import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button, EmptyState, Skeleton } from '@/components/ui';
import {
  formatCurrency,
  formatStatus,
  getStatusTone,
  statusKey,
  theme,
} from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import type { AgentProfile, Policy } from '@/types';

type DashboardStats = {
  total: number;
  active: number;
  pending: number;
};

type DashboardViewProps = {
  profile?: AgentProfile;
  profileLoading: boolean;
  profileError?: string;
  policiesLoading: boolean;
  policiesError?: string;
  refreshing: boolean;
  pendingPolicy?: Policy;
  recentPolicies: Policy[];
  stats: DashboardStats;
  onRefresh: () => void;
  onRetryProfile: () => void;
  onRetryPolicies: () => void;
  onStartPolicy: () => void;
  onResumePolicy: (policyId: string) => void;
  onOpenProfile: () => void;
  onOpenPolicy: (policyId: string) => void;
  onSeeAll: () => void;
};

export function DashboardView({
  profile,
  profileLoading,
  profileError,
  policiesLoading,
  policiesError,
  refreshing,
  pendingPolicy,
  recentPolicies,
  stats,
  onRefresh,
  onRetryProfile,
  onRetryPolicies,
  onStartPolicy,
  onResumePolicy,
  onOpenProfile,
  onOpenPolicy,
  onSeeAll,
}: DashboardViewProps) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');

  const initials = getInitials(profile?.fullName ?? t('agent'));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={tokens.colors.primary}
            colors={[tokens.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { minHeight: tokens.size.touchTarget }]}>
          <Image
            accessibilityLabel={t('appName')}
            source={require('../../../public/jb-solar-app-icon-1024.png')}
            resizeMode="contain"
            style={[styles.logoMark, { width: tokens.size.avatar, height: tokens.size.avatar }]}
          />
          <View style={styles.headerCopy}>
            <Text
              numberOfLines={1}
              style={[styles.welcome, { color: tokens.colors.textSecondary }]}
            >
              {t('welcomeBack')}
            </Text>
            {profileLoading ? (
              <Skeleton height={tokens.typography.bodyStrong.lineHeight} width="82%" />
            ) : (
              <Text
                accessibilityRole="header"
                ellipsizeMode="tail"
                numberOfLines={1}
                style={[styles.agentName, { color: tokens.colors.textPrimary }]}
              >
                {profile?.fullName ?? t('agent')}
              </Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('openProfile')}
            onPress={onOpenProfile}
            style={[
              styles.profileAvatar,
              {
                width: tokens.size.avatar,
                height: tokens.size.avatar,
                backgroundColor: tokens.colors.primaryTint,
              },
            ]}
          >
            <Text style={[styles.avatarInitials, { color: tokens.colors.primary }]}>
              {initials}
            </Text>
          </Pressable>
        </View>

        {profileError ? (
          <EmptyState
            title={t('profileUnavailable')}
            description={profileError}
            action={{ label: t('retry'), onPress: onRetryProfile }}
          />
        ) : null}

        <View
          style={[
            styles.hero,
            { backgroundColor: tokens.colors.brandSurface },
          ]}
        >
          <View
            pointerEvents="none"
            style={[
              styles.sunRing,
              {
                width: tokens.size.touchTarget * 3,
                height: tokens.size.touchTarget * 3,
                right: -tokens.spacing[8],
                top: -tokens.spacing[8],
                borderColor: tokens.colors.brandMotif,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.sunRingInner,
              {
                width: tokens.size.touchTarget * 2,
                height: tokens.size.touchTarget * 2,
                right: -tokens.spacing[4],
                top: -tokens.spacing[4],
                borderColor: tokens.colors.brandMotif,
              },
            ]}
          />
          <Text
            ellipsizeMode="tail"
            numberOfLines={1}
            style={[styles.vendorName, { color: tokens.colors.brandSurfaceText }]}
          >
            {profile?.vendorName ?? t('fieldOperations')}
          </Text>
          <Text style={[styles.heroTitle, { color: tokens.colors.brandSurfaceText }]}>
            {t('startPolicy')}
          </Text>
          <Text style={[styles.heroHint, { color: tokens.colors.brandSurfaceText }]}>
            {t('startPolicyHint')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onStartPolicy}
            style={({ pressed }) => [
              styles.heroButton,
              {
                backgroundColor: tokens.colors.brandActionSurface,
                minHeight: tokens.size.touchTarget,
              },
              pressed && { opacity: tokens.opacity.pressed },
            ]}
          >
            <Text style={[styles.heroButtonText, { color: tokens.colors.brandActionText }]}>
              {t('startNow')}
            </Text>
          </Pressable>
        </View>

        {pendingPolicy ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>
              {t('needsAttention')}
            </Text>
            <View
              style={[
                styles.attentionCard,
                {
                  backgroundColor: tokens.colors.surfaceRaised,
                  borderColor: tokens.colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.attentionBadge,
                  { backgroundColor: tokens.colors.status.pending.background },
                ]}
              >
                <Text style={[styles.attentionLabel, { color: tokens.colors.status.pending.text }]}>
                  {t('paymentPending')}
                </Text>
              </View>
              <Text
                ellipsizeMode="tail"
                numberOfLines={1}
                style={[styles.attentionFarmer, { color: tokens.colors.textPrimary }]}
              >
                {pendingPolicy.farmerName}
              </Text>
              <View style={styles.attentionDetails}>
                <View style={styles.attentionCopy}>
                  <Text
                    numberOfLines={1}
                    style={[styles.policyReference, { color: tokens.colors.textSecondary }]}
                  >
                    {pendingPolicy.policyNumber}
                  </Text>
                  <Text style={[styles.attentionAmount, { color: tokens.colors.textPrimary }]}>
                    {formatCurrency(pendingPolicy.totalAmount)}
                  </Text>
                </View>
                <Button variant="secondary" onPress={() => onResumePolicy(pendingPolicy.id)}>
                  {t('resume')}
                </Button>
              </View>
            </View>
          </View>
        ) : null}

        {policiesLoading ? (
          <StatsLoading />
        ) : policiesError ? null : (
          <StatsStrip stats={stats} />
        )}

        <View style={styles.section}>
          <View style={[styles.sectionHeader, { minHeight: tokens.size.touchTarget }]}>
            <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>
              {t('recentPolicies')}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onSeeAll}
              style={[styles.seeAllButton, { minHeight: tokens.size.touchTarget }]}
            >
              <Text style={[styles.seeAllText, { color: tokens.colors.primary }]}>
                {t('seeAll')}
              </Text>
            </Pressable>
          </View>

          {policiesLoading ? (
            <RecentLoading />
          ) : policiesError ? (
            <EmptyState
              title={t('policiesUnavailable')}
              description={policiesError}
              action={{ label: t('retry'), onPress: onRetryPolicies }}
            />
          ) : recentPolicies.length > 0 ? (
            <View
              style={[
                styles.recentList,
                {
                  backgroundColor: tokens.colors.surfaceRaised,
                  borderColor: tokens.colors.border,
                },
              ]}
            >
              {recentPolicies.map((policy, index) => (
                <View key={policy.id}>
                  <RecentPolicyRow policy={policy} onPress={() => onOpenPolicy(policy.id)} />
                  {index < recentPolicies.length - 1 ? (
                    <View
                      style={[
                        styles.rowDivider,
                        {
                          backgroundColor: tokens.colors.divider,
                          marginLeft: tokens.size.avatar + tokens.spacing[3] + tokens.spacing[2],
                        },
                      ]}
                    />
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyRecent, { color: tokens.colors.textSecondary }]}>
              {t('noRecentPolicies')}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatsStrip({ stats }: { stats: DashboardStats }) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  const items = [
    { label: t('statTotal'), value: stats.total },
    { label: t('statActive'), value: stats.active },
    { label: t('statPending'), value: stats.pending },
  ];

  return (
    <View
      style={[
        styles.statsStrip,
        {
          backgroundColor: tokens.colors.surfaceRaised,
          borderColor: tokens.colors.border,
        },
      ]}
    >
      {items.map((item, index) => (
        <View key={item.label} style={styles.statCell}>
          <Text style={[styles.statValue, { color: tokens.colors.textPrimary }]}>
            {item.value}
          </Text>
          <Text
            style={[styles.statLabel, { color: tokens.colors.textSecondary }]}
            numberOfLines={2}
          >
            {item.label}
          </Text>
          {index < items.length - 1 ? (
            <View style={[styles.statDivider, { backgroundColor: tokens.colors.divider }]} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

function StatsLoading() {
  const { tokens } = useTheme();

  return (
    <View
      style={[
        styles.statsStrip,
        { backgroundColor: tokens.colors.surfaceRaised, borderColor: tokens.colors.border },
      ]}
    >
      {[0, 1, 2].map((item) => (
        <View key={item} style={styles.statCell}>
          <Skeleton height={theme.typography.heading.lineHeight} width="45%" />
          <Skeleton height={theme.typography.caption.lineHeight} width="65%" />
        </View>
      ))}
    </View>
  );
}

function RecentLoading() {
  const { tokens } = useTheme();

  return (
    <View
      style={[
        styles.recentLoading,
        { backgroundColor: tokens.colors.surfaceRaised, borderColor: tokens.colors.border },
      ]}
    >
      {[0, 1, 2].map((item) => (
        <View key={item} style={styles.loadingRow}>
          <Skeleton height={tokens.size.avatar} width={tokens.size.avatar} />
          <View style={styles.loadingCopy}>
            <Skeleton height={theme.typography.bodyStrong.lineHeight} width="78%" />
            <Skeleton height={theme.typography.caption.lineHeight} width="58%" />
          </View>
        </View>
      ))}
    </View>
  );
}

function RecentPolicyRow({ policy, onPress }: { policy: Policy; onPress: () => void }) {
  const { tokens } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${policy.farmerName}, ${policy.policyNumber}, ${policy.planName}, ${formatCurrency(policy.totalAmount)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.policyRow,
        { minHeight: tokens.size.touchTarget + theme.spacing[4] },
        pressed && { opacity: tokens.opacity.pressed },
      ]}
    >
      <View
        style={[
          styles.farmerAvatar,
          { backgroundColor: tokens.colors.primaryTint, width: tokens.size.avatar, height: tokens.size.avatar },
        ]}
      >
        <Text style={[styles.avatarInitials, { color: tokens.colors.primary }]}>
          {getInitials(policy.farmerName)}
        </Text>
      </View>
      <View style={styles.policyCopy}>
        <Text
          ellipsizeMode="tail"
          numberOfLines={1}
          style={[styles.farmerName, { color: tokens.colors.textPrimary }]}
        >
          {policy.farmerName}
        </Text>
        <Text
          ellipsizeMode="tail"
          numberOfLines={1}
          style={[styles.policySubtitle, { color: tokens.colors.textSecondary }]}
        >
          {`${policy.policyNumber} · ${policy.planName}`}
        </Text>
      </View>
      <View style={styles.policyMeta}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.policyAmount, { color: tokens.colors.textPrimary }]}
        >
          {formatCurrency(policy.totalAmount)}
        </Text>
        <StatusLabel status={policy.status} />
      </View>
    </Pressable>
  );
}

function StatusLabel({ status }: { status: Policy['status'] }) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  const palette = tokens.colors.status[getStatusTone(status)];

  return (
    <View
      accessibilityRole="text"
      style={[styles.statusLabel, { backgroundColor: palette.background }]}
    >
      <View style={[styles.statusDot, { backgroundColor: palette.text }]} />
      <Text
        numberOfLines={1}
        style={[styles.statusText, { color: palette.text }]}
      >
        {t(statusKey(status), { defaultValue: formatStatus(status) })}
      </Text>
    </View>
  );
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const parts = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  return parts
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toLocaleUpperCase();
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: theme.spacing[4],
    paddingHorizontal: theme.spacing[4],
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[8],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[3],
  },
  logoMark: { borderRadius: theme.radius.control },
  headerCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  welcome: { ...theme.typography.caption },
  agentName: { ...theme.typography.bodyStrong },
  profileAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
  },
  avatarInitials: { ...theme.typography.label, fontWeight: '600' },
  hero: {
    position: 'relative',
    overflow: 'hidden',
    gap: theme.spacing[2],
    padding: theme.spacing[4],
    borderRadius: theme.radius.surface,
  },
  sunRing: {
    position: 'absolute',
    borderWidth: 1,
    borderRadius: theme.radius.pill,
  },
  sunRingInner: {
    position: 'absolute',
    borderWidth: 1,
    borderRadius: theme.radius.pill,
  },
  vendorName: { ...theme.typography.caption, fontWeight: '600' },
  heroTitle: { ...theme.typography.heading },
  heroHint: { ...theme.typography.secondary },
  heroButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing[2],
    paddingHorizontal: theme.spacing[4],
    borderRadius: theme.radius.control,
  },
  heroButtonText: { ...theme.typography.button },
  section: { gap: theme.spacing[3] },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[2],
  },
  sectionTitle: { ...theme.typography.heading },
  seeAllButton: {
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[2],
  },
  seeAllText: { ...theme.typography.label, fontWeight: '600' },
  attentionCard: {
    gap: theme.spacing[2],
    padding: theme.spacing[4],
    borderWidth: 1,
    borderRadius: theme.radius.surface,
  },
  attentionLabel: { ...theme.typography.caption, fontWeight: '600' },
  attentionBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[1],
    borderRadius: theme.radius.pill,
  },
  attentionFarmer: { ...theme.typography.subheading },
  attentionDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[3],
  },
  attentionCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  policyReference: { ...theme.typography.caption },
  attentionAmount: { ...theme.typography.bodyStrong },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: theme.spacing[3],
    borderWidth: 1,
    borderRadius: theme.radius.surface,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing[1],
    paddingHorizontal: theme.spacing[2],
  },
  statValue: { ...theme.typography.heading, fontVariant: ['tabular-nums'] },
  statLabel: { ...theme.typography.caption, textAlign: 'center' },
  statDivider: {
    position: 'absolute',
    right: 0,
    top: theme.spacing[2],
    bottom: theme.spacing[2],
    width: 1,
  },
  recentList: { borderWidth: 1, borderRadius: theme.radius.surface, overflow: 'hidden' },
  policyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
    padding: theme.spacing[3],
  },
  farmerAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
  },
  policyCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  farmerName: { ...theme.typography.bodyStrong },
  policySubtitle: { ...theme.typography.caption },
  policyMeta: {
    maxWidth: '36%',
    minWidth: 0,
    alignItems: 'flex-end',
    gap: theme.spacing[1],
  },
  policyAmount: { ...theme.typography.label, fontVariant: ['tabular-nums'] },
  statusLabel: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[1],
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[1],
    borderRadius: theme.radius.pill,
  },
  statusDot: { width: theme.spacing[2], height: theme.spacing[2], borderRadius: theme.radius.pill },
  statusText: { flexShrink: 1, ...theme.typography.caption, fontWeight: '600' },
  emptyRecent: { paddingVertical: theme.spacing[3], ...theme.typography.body },
  recentLoading: {
    gap: theme.spacing[2],
    padding: theme.spacing[3],
    borderWidth: 1,
    borderRadius: theme.radius.surface,
  },
  rowDivider: { height: 1 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3] },
  loadingCopy: { flex: 1, gap: theme.spacing[2] },
});
