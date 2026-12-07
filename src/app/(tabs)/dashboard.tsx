import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { getAgentProfile, getApiErrorMessage, getPolicies } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { DashboardView } from '@/features/dashboard/DashboardView';

export default function DashboardScreen() {
  const router = useRouter();
  const userId = useAuthStore((state) => state.userId);
  const mobile = useAuthStore((state) => state.mobile);

  const profileQuery = useQuery({
    queryKey: ['agent-profile', userId, mobile],
    queryFn: async () => {
      if (!userId || !mobile) throw new Error('Session is incomplete');
      return getAgentProfile(userId, mobile);
    },
    enabled: Boolean(userId && mobile),
  });

  const policiesQuery = useQuery({
    queryKey: ['agent-policies', userId],
    queryFn: getPolicies,
    enabled: Boolean(userId),
  });

  const policies = policiesQuery.data ?? [];
  const pendingPolicy = policies.find((policy) => policy.status === 'PENDING');
  const recentPolicies = policies
    .filter((policy) => policy.id !== pendingPolicy?.id)
    .slice(0, 3);
  const refreshing = policiesQuery.isRefetching || profileQuery.isRefetching;
  const refresh = () => {
    void Promise.all([policiesQuery.refetch(), profileQuery.refetch()]);
  };

  return (
    <DashboardView
      profile={profileQuery.data}
      profileLoading={profileQuery.isPending}
      profileError={profileQuery.isError ? getApiErrorMessage(profileQuery.error) : undefined}
      policiesLoading={policiesQuery.isPending}
      policiesError={policiesQuery.isError ? getApiErrorMessage(policiesQuery.error) : undefined}
      refreshing={refreshing}
      pendingPolicy={pendingPolicy}
      recentPolicies={recentPolicies}
      stats={{
        total: policies.length,
        active: policies.filter((policy) => policy.status === 'ACTIVE').length,
        pending: policies.filter((policy) => policy.status === 'PENDING').length,
      }}
      onRefresh={refresh}
      onRetryProfile={() => void profileQuery.refetch()}
      onRetryPolicies={() => void policiesQuery.refetch()}
      onStartPolicy={() => router.push('/workflow')}
      onResumePolicy={(policyId) =>
        router.push({ pathname: '/workflow', params: { policyId } })
      }
      onOpenProfile={() => router.push('/profile')}
      onOpenPolicy={(policyId) =>
        router.push({ pathname: '/policy/[id]', params: { id: policyId } })
      }
      onSeeAll={() => router.push('/policies')}
    />
  );
}
