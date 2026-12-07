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
  FilterChips,
  Header,
  ListItem,
  SearchBar,
  Skeleton,
} from '@/components/ui';
import { getApiErrorMessage, getPolicies } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatCurrency, theme } from '@/theme';
import type { Policy } from '@/types';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';

type FilterTab = 'ALL' | 'ACTIVE' | 'PENDING';

export default function PoliciesScreen() {
  const router = useRouter();
  const userId = useAuthStore((state) => state.userId);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const { tokens } = useTheme();
  const { t } = useTranslation('common');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const policiesQuery = useQuery({
    queryKey: ['agent-policies', userId],
    queryFn: getPolicies,
    enabled: Boolean(userId),
  });

  const allPolicies = useMemo(() => policiesQuery.data ?? [], [policiesQuery.data]);

  const filteredPolicies = useMemo(() => {
    return allPolicies.filter((policy) => {
      if (filter === 'ACTIVE' && policy.status !== 'ACTIVE') return false;
      if (filter === 'PENDING' && policy.status !== 'PENDING') return false;

      if (debouncedSearch.trim()) {
        const query = debouncedSearch.toLowerCase().trim();
        const matchesFarmer = policy.farmerName.toLowerCase().includes(query);
        const matchesNumber = policy.policyNumber.toLowerCase().includes(query);
        const matchesPlan = policy.planName.toLowerCase().includes(query);
        return matchesFarmer || matchesNumber || matchesPlan;
      }

      return true;
    });
  }, [allPolicies, debouncedSearch, filter]);

  const counts = useMemo(() => ({
    all: allPolicies.length,
    active: allPolicies.filter((policy) => policy.status === 'ACTIVE').length,
    pending: allPolicies.filter((policy) => policy.status === 'PENDING').length,
  }), [allPolicies]);

  const openPolicy = (policy: Policy) => {
    router.push({ pathname: '/policy/[id]', params: { id: policy.id } });
  };

  const renderEmptyState = () => {
    if (policiesQuery.isPending) {
      return (
        <View style={styles.state}>
          <Skeleton height={24} width="88%" />
          <Skeleton height={24} width="72%" />
          <Skeleton height={24} width="80%" />
        </View>
      );
    }

    if (policiesQuery.isError) {
      return (
        <EmptyState
          title={t('policiesUnavailable')}
          description={getApiErrorMessage(policiesQuery.error)}
          action={{ label: t('retry'), onPress: () => void policiesQuery.refetch() }}
        />
      );
    }

    if (debouncedSearch.trim() || filter !== 'ALL') {
      return (
        <EmptyState
          title={t('noMatchingPolicies')}
          description={debouncedSearch.trim()
            ? t('noMatchingPoliciesDescription', { query: debouncedSearch.trim() })
            : t('noPoliciesForFilter')}
          action={{
            label: t('resetFilters'),
            onPress: () => {
              setSearch('');
              setDebouncedSearch('');
              setFilter('ALL');
            },
          }}
        />
      );
    }

    return (
      <EmptyState
        title={t('noPolicies')}
        description={t('startPolicyDescription')}
        action={{ label: t('startPolicy'), onPress: () => router.push('/workflow') }}
      />
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <FlatList
        data={filteredPolicies}
        keyExtractor={(policy) => policy.id}
        renderItem={({ item }) => <PolicyRow policy={item} onPress={() => openPolicy(item)} />}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <Header
              title={t('policies')}
              subtitle={t('policyRecords')}
              trailing={
                <Button
                  variant="secondary"
                  onPress={() => router.push('/workflow')}
                  accessibilityLabel={t('createPolicyAccessibility')}
                >
                  {t('newPolicy')}
                </Button>
              }
            />
            <SearchBar
              value={search}
              onChangeText={setSearch}
              onClear={() => {
                setSearch('');
                setDebouncedSearch('');
              }}
              placeholder={t('searchPoliciesPlaceholder')}
            />
            <FilterChips
              options={[
                { value: 'ALL', label: t('all'), count: counts.all },
                { value: 'ACTIVE', label: t('active'), count: counts.active },
                { value: 'PENDING', label: t('pending'), count: counts.pending },
              ]}
              value={filter}
              onChange={setFilter}
            />
          </View>
        }
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={policiesQuery.isRefetching}
            onRefresh={() => void policiesQuery.refetch()}
            tintColor={tokens.colors.primary}
            colors={[tokens.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

function PolicyRow({ policy, onPress }: { policy: Policy; onPress: () => void }) {
  const { tokens } = useTheme();
  return (
    <ListItem
      title={policy.policyNumber}
      subtitle={`${policy.farmerName} · ${policy.planName}`}
      status={policy.status}
      onPress={onPress}
      trailing={<Text style={[styles.amount, { color: tokens.colors.primary }]}>{formatCurrency(policy.totalAmount)}</Text>}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.surface.subtle },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing[4],
    paddingBottom: theme.spacing[8],
  },
  headerContent: { gap: theme.spacing[4], paddingTop: theme.spacing[4], paddingBottom: theme.spacing[4] },
  state: { alignItems: 'center', justifyContent: 'center', gap: theme.spacing[3], padding: theme.spacing[6] },
  amount: { color: theme.colors.text.body, ...theme.typography.secondary, fontWeight: '500' },
  separator: { height: theme.spacing[2] },
});
