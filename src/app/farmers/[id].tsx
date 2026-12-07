import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ArrowLeftIcon,
} from '@/components/ui/icons';
import {
  Card,
  EmptyState,
  Header,
  Skeleton,
  StatusPill,
} from '@/components/ui';
import {
  getAgentProfile,
  getApiErrorMessage,
  getFarmersRegisteredByAgent,
  getPolicies,
} from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import type { Policy } from '@/types';
import { formatCurrency, formatDate, theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';

export default function FarmerDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const userId = useAuthStore((state) => state.userId);
  const mobile = useAuthStore((state) => state.mobile);
  const { tokens } = useTheme();
  const { t } = useTranslation('common');

  const profileQuery = useQuery({
    queryKey: ['agent-profile', userId, mobile],
    queryFn: async () => {
      if (!userId || !mobile) throw new Error('Your login session is incomplete. Sign in again.');
      return getAgentProfile(userId, mobile);
    },
    enabled: Boolean(userId && mobile),
  });
  const agentId = profileQuery.data?.id;
  const farmersQuery = useQuery({
    queryKey: ['agent-farmers', agentId],
    queryFn: async () => {
      if (!agentId) throw new Error('Your agent profile is unavailable.');
      return getFarmersRegisteredByAgent(agentId);
    },
    enabled: Boolean(agentId),
  });
  const policiesQuery = useQuery({
    queryKey: ['agent-policies', userId],
    queryFn: getPolicies,
    enabled: Boolean(userId),
  });

  const farmer = farmersQuery.data?.find((record) => record.id === id);
  const farmerPolicies = policiesQuery.data?.filter((policy) => policy.farmerId === id) ?? [];
  const isLoading = profileQuery.isPending || (Boolean(agentId) && farmersQuery.isPending);
  const loadError = profileQuery.error ?? farmersQuery.error;
  const refresh = () => {
    void profileQuery.refetch();
    if (agentId) void farmersQuery.refetch();
    void policiesQuery.refetch();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={
              profileQuery.isRefetching || farmersQuery.isRefetching || policiesQuery.isRefetching
            }
            onRefresh={refresh}
            tintColor={tokens.colors.primary}
            colors={[tokens.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Header
          title={t('farmerDetails')}
          subtitle={t('farmerRecord')}
          leading={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('backToFarmers')}
              onPress={() => router.back()}
              style={[
                styles.backButton,
                { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.border },
              ]}
            >
              <ArrowLeftIcon size={20} color={tokens.colors.primary} strokeWidth={1.8} />
            </Pressable>
          }
        />

        {isLoading ? (
          <Card>
            <View style={styles.loading}>
              <Skeleton height={24} width="65%" />
              <Skeleton height={18} width="52%" />
              <Skeleton height={18} width="78%" />
              <Skeleton height={18} width="58%" />
            </View>
          </Card>
        ) : loadError ? (
          <EmptyState
            title={t('farmerDetailsUnavailable')}
            description={getApiErrorMessage(loadError)}
            action={{ label: t('retry'), onPress: refresh }}
          />
        ) : farmer ? (
          <>
            <Card>
              <View style={styles.hero}>
                <View style={styles.identity}>
                  <Text style={[styles.name, { color: tokens.colors.textPrimary }]}>{farmer.fullName}</Text>
                  <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
                    {t('farmerId')} · {farmer.customerCode}
                  </Text>
                </View>
                <StatusPill status="REGISTERED" />
              </View>
              <View style={styles.section}>
                <DetailRow label={t('mobile')} value={farmer.mobile} />
                <DetailRow
                  label={t('location')}
                  value={[farmer.village, farmer.taluka, farmer.district]
                    .filter(Boolean)
                    .join(', ') || t('notProvided')}
                />
                <DetailRow label={t('address')} value={farmer.address || t('notProvided')} />
                <DetailRow
                  label={t('aadhaar')}
                  value={
                    farmer.aadhaarNumber
                      ? `•••• •••• ${farmer.aadhaarNumber.slice(-4)}`
                      : t('notProvided')
                  }
                />
                <DetailRow label={t('registeredOn')} value={formatDate(farmer.createdAt)} />
              </View>
            </Card>

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{t('policies')}</Text>
              {policiesQuery.isSuccess ? (
                <Text style={[styles.count, { color: tokens.colors.textSecondary }]}>
                  {farmerPolicies.length}
                </Text>
              ) : null}
            </View>

            {policiesQuery.isPending ? (
              <View style={styles.loading}>
                <Skeleton height={88} />
                <Skeleton height={88} />
              </View>
            ) : policiesQuery.isError ? (
              <EmptyState
                title={t('policyHistoryUnavailable')}
                description={getApiErrorMessage(policiesQuery.error)}
                action={{
                  label: t('retry'),
                  onPress: () => void policiesQuery.refetch(),
                }}
              />
            ) : farmerPolicies.length > 0 ? (
              <View style={styles.section}>
                {farmerPolicies.map((policy) => (
                  <PolicySummary
                    key={policy.id}
                    policy={policy}
                    onPress={() =>
                      router.push({ pathname: '/policy/[id]', params: { id: policy.id } })
                    }
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                title={t('noPoliciesForFarmer')}
                description={t('farmerPolicyEmptyDescription')}
              />
            )}
          </>
        ) : (
          <EmptyState
            title={t('farmerNotFound')}
            description={t('farmerNotFoundDescription')}
            action={{
              label: t('backToFarmers'),
              onPress: () => router.replace('/farmers'),
            }}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const { tokens } = useTheme();
  return (
    <View style={[styles.detailRow, { borderTopColor: tokens.colors.divider }]}>
      <Text style={[styles.detailLabel, { color: tokens.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: tokens.colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

function PolicySummary({ policy, onPress }: { policy: Policy; onPress: () => void }) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('policy')} ${policy.policyNumber}`}
      onPress={onPress}
    >
      <Card>
        <View style={styles.policyContent}>
          <View style={styles.policyHeader}>
            <Text style={[styles.policyNumber, { color: tokens.colors.textPrimary }]} numberOfLines={1}>{policy.policyNumber}</Text>
            <StatusPill status={policy.status} />
          </View>
          <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>{policy.planName}</Text>
          <DetailRow label={t('totalPremium')} value={formatCurrency(policy.totalAmount)} />
          <DetailRow
            label={t('pumpHead')}
            value={`${policy.pumpPowerHp} HP · ${policy.motorHeadMeters} m`}
          />
          <DetailRow
            label={t('baseAndGst')}
            value={`${formatCurrency(policy.amount)} · ${formatCurrency(policy.gstAmount)}`}
          />
          <DetailRow
            label={t('coverageDates')}
            value={`${formatDate(policy.startDate)} — ${formatDate(policy.endDate)}`}
          />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: theme.spacing[4],
    padding: theme.spacing[4],
    paddingBottom: theme.spacing[8],
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.control,
    borderWidth: 1,
  },
  loading: { gap: theme.spacing[3] },
  hero: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing[3], paddingBottom: theme.spacing[3] },
  section: { gap: theme.spacing[3] },
  identity: { gap: theme.spacing[1], paddingBottom: theme.spacing[2] },
  name: { ...theme.typography.heading },
  secondary: { ...theme.typography.secondary },
  sectionHeader: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { ...theme.typography.heading },
  count: { ...theme.typography.label },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing[3],
    paddingTop: theme.spacing[2],
    borderTopWidth: 1,
  },
  detailLabel: { flex: 1, ...theme.typography.secondary },
  detailValue: {
    flex: 1.2,
    ...theme.typography.secondary,
    textAlign: 'right',
  },
  policyContent: { gap: theme.spacing[2] },
  policyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[2],
  },
  policyNumber: { flex: 1, ...theme.typography.label },
});
