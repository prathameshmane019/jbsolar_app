import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  EmptyState,
  Header,
  ListItem,
  SearchBar,
  Skeleton,
  Banner,
} from '@/components/ui';
import { getAgentProfile, getApiErrorMessage, getFarmersRegisteredByAgent, getPolicies } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { theme } from '@/theme';
import type { Farmer } from '@/types';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';

export default function FarmersScreen() {
  const router = useRouter();
  const userId = useAuthStore((state) => state.userId);
  const mobile = useAuthStore((state) => state.mobile);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const { tokens } = useTheme();
  const { t } = useTranslation('common');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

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

  const farmers = useMemo(() => {
    const query = debouncedSearch.trim().toLocaleLowerCase();
    const records = farmersQuery.data ?? [];
    if (!query) return records;
    return records.filter((farmer) =>
      [
        farmer.fullName,
        farmer.customerCode,
        farmer.mobile,
        farmer.village,
        farmer.taluka,
        farmer.district,
      ].some((value) => value.toLocaleLowerCase().includes(query)),
    );
  }, [debouncedSearch, farmersQuery.data]);

  const policyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    policiesQuery.data?.forEach((policy) => {
      counts.set(policy.farmerId, (counts.get(policy.farmerId) ?? 0) + 1);
    });
    return counts;
  }, [policiesQuery.data]);

  const isRefreshing =
    profileQuery.isRefetching || farmersQuery.isRefetching || policiesQuery.isRefetching;
  const refresh = () => {
    void profileQuery.refetch();
    if (agentId) void farmersQuery.refetch();
    void policiesQuery.refetch();
  };

  const renderEmptyState = () => {
    if (profileQuery.isPending || (Boolean(agentId) && farmersQuery.isPending)) {
      return (
        <View style={styles.loadingState}>
          <Skeleton height={18} width="70%" />
          <Skeleton height={18} width="50%" />
        </View>
      );
    }

    if (profileQuery.isError || farmersQuery.isError) {
      const error = profileQuery.error ?? farmersQuery.error;
      return (
        <EmptyState
          title={t('farmersUnavailable')}
          description={getApiErrorMessage(error)}
          action={{ label: t('retry'), onPress: refresh }}
        />
      );
    }

    if (debouncedSearch.trim()) {
      return (
        <EmptyState
          title={t('noMatchingFarmers')}
          description={t('noMatchingFarmersDescription', { query: debouncedSearch.trim() })}
          action={{ label: t('clearSearch'), onPress: () => setSearch('') }}
        />
      );
    }

    return (
      <EmptyState
        title={t('noFarmersRegistered')}
        description={t('farmersEmptyDescription')}
        action={{ label: t('registerFarmer'), onPress: () => router.push('/workflow') }}
      />
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <FlatList
        data={farmers}
        keyExtractor={(farmer) => farmer.id}
        renderItem={({ item }) => (
          <FarmerRow
            farmer={item}
            policyCount={policyCounts.get(item.id)}
            onPress={() =>
              router.push({
                pathname: '/farmers/[id]',
                params: { id: item.id },
              })
            }
          />
        )}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <Header title={t('farmers')} subtitle={t('farmerListSubtitle')} />
            {(profileQuery.isError || farmersQuery.isError) && farmersQuery.data ? (
              <Banner tone="warning">
                {t('farmerRefreshWarning')}
              </Banner>
            ) : null}
            {(profileQuery.isError || farmersQuery.isError) && farmersQuery.data ? (
              <Button variant="text" onPress={refresh} style={styles.retryButton}>
                {t('retry')}
              </Button>
            ) : null}
            <SearchBar
              value={search}
              onChangeText={setSearch}
              onClear={() => {
                setSearch('');
                setDebouncedSearch('');
              }}
              placeholder={t('searchFarmersPlaceholder')}
            />
            {farmersQuery.data ? (
              <View style={styles.countRow}>
                <Text style={[styles.resultCount, { color: tokens.colors.textPrimary }]}>
                  {t('farmersCount', { count: farmers.length })}{' '}
                  {debouncedSearch.trim() ? t('farmersFound') : t('farmersRegistered')}
                </Text>
                {policiesQuery.isPending ? (
                  <Text style={[styles.hint, { color: tokens.colors.textSecondary }]}>{t('loadingPolicySummaries')}</Text>
                ) : policiesQuery.isError ? (
                  <Button
                    variant="text"
                    onPress={() => void policiesQuery.refetch()}
                    accessibilityLabel={t('policySummariesUnavailable')}
                  >
                    {t('policySummariesUnavailable')}
                  </Button>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={tokens.colors.primary}
            colors={[tokens.colors.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

function FarmerRow({
  farmer,
  policyCount,
  onPress,
}: {
  farmer: Farmer;
  policyCount?: number;
  onPress: () => void;
}) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  return (
    <ListItem
      title={farmer.fullName}
      subtitle={`${farmer.customerCode} · ${farmer.mobile}`}
      status="REGISTERED"
      onPress={onPress}
      trailing={
        <Text style={[styles.policyCount, { color: tokens.colors.textSecondary }]}>
          {policyCount === undefined
            ? '—'
            : t('policyCount', { count: policyCount })}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing[4],
    paddingBottom: theme.spacing[8],
  },
  headerContent: { gap: theme.spacing[4], paddingTop: theme.spacing[4], paddingBottom: theme.spacing[4] },
  loadingState: { flex: 1, gap: theme.spacing[3], justifyContent: 'center', padding: theme.spacing[6] },
  countRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing[2] },
  resultCount: { ...theme.typography.secondary, fontWeight: '500' },
  hint: { ...theme.typography.caption },
  retryButton: { alignSelf: 'flex-start' },
  policyCount: { ...theme.typography.caption },
  separator: { height: theme.spacing[2] },
});
