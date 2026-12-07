import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Application from 'expo-application';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Card,
  Dialog,
  EmptyState,
  Header,
  ListItem,
  Skeleton,
  StatusPill,
  FilterChips,
} from '@/components/ui';
import { ArrowLeftIcon } from '@/components/ui/icons';
import { useFeedback } from '@/components/feedback-provider';
import { getAgentProfile, getApiErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatStatus, theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { usePreferencesStore, type AppLanguage } from '@/store/preferences-store';
import type { ThemeMode } from '@/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.userId);
  const mobile = useAuthStore((state) => state.mobile);
  const logout = useAuthStore((state) => state.logout);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { showToast } = useFeedback();
  const { t } = useTranslation(['common', 'auth']);
  const { tokens, mode, setMode } = useTheme();
  const language = usePreferencesStore((state) => state.language);
  const setLanguage = usePreferencesStore((state) => state.setLanguage);

  const profileQuery = useQuery({
    queryKey: ['agent-profile', userId, mobile],
    queryFn: async () => {
      if (!userId || !mobile) throw new Error('Your login session is incomplete. Sign in again.');
      return getAgentProfile(userId, mobile);
    },
    enabled: Boolean(userId && mobile),
  });

  const confirmLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
      queryClient.clear();
      router.replace('/login');
    } catch (error) {
      console.error('Could not sign out of the agent session.', error);
      showToast('Could not sign out. Please try again.', 'error');
    } finally {
      setIsSigningOut(false);
      setLogoutDialogVisible(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => void profileQuery.refetch()}
            tintColor={tokens.colors.primary}
            colors={[tokens.colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <Header
          title={t('common:profile')}
          subtitle="Account and company details"
          leading={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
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

        {profileQuery.isPending ? (
          <Card>
            <View style={styles.loading}>
              <Skeleton height={24} width="62%" />
              <Skeleton height={18} width="42%" />
              <Skeleton height={18} width="54%" />
            </View>
          </Card>
        ) : profileQuery.isError ? (
          <EmptyState
            title="Profile unavailable"
            description={getApiErrorMessage(profileQuery.error)}
            action={{
              label: 'Retry',
              onPress: () => void profileQuery.refetch(),
            }}
          />
        ) : profileQuery.data ? (
          <>
            <Card variant="subtle">
              <View style={styles.identity}>
                <StatusPill status={profileQuery.data.status} />
                <Text style={[styles.name, { color: tokens.colors.textPrimary }]}>{profileQuery.data.fullName}</Text>
                <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>{profileQuery.data.vendorName}</Text>
              </View>
            </Card>

            <Card>
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{t('common:accountDetails')}</Text>
                <Detail label={t('common:registeredMobile')} value={profileQuery.data.mobile} />
                <Detail label={t('common:agentId')} value={profileQuery.data.agentCode} />
                <Detail label={t('common:status')} value={formatStatus(profileQuery.data.status)} />
              </View>
            </Card>

            <Card>
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{t('common:company')}</Text>
                <Detail label={t('common:vendor')} value={profileQuery.data.vendorName} />
                <Detail label={t('common:vendorCode')} value={profileQuery.data.vendorCode} />
              </View>
            </Card>

            <Card>
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{t('common:theme')}</Text>
                <FilterChips<ThemeMode>
                  options={[
                    { value: 'light', label: t('common:light') },
                    { value: 'dark', label: t('common:dark') },
                    { value: 'system', label: t('common:system') },
                  ]}
                  value={mode}
                  onChange={(value) => {
                    void setMode(value).catch((error: unknown) => {
                      console.error('Could not save the selected theme preference.', error);
                      showToast(t('common:themePreferenceSaveFailed'), 'error');
                    });
                  }}
                />
              </View>
            </Card>

            <Card>
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>{t('common:language')}</Text>
                <FilterChips<AppLanguage>
                  options={[
                    { value: 'en', label: t('common:english') },
                    { value: 'hi', label: t('common:hindi') },
                    { value: 'mr', label: t('common:marathi') },
                  ]}
                  value={language}
                  onChange={(value) => void setLanguage(value)}
                />
              </View>
            </Card>

            <ListItem
              title={t('common:appUpdates')}
              subtitle={`Version ${Application.nativeApplicationVersion ?? '-'}`}
              onPress={() => router.push('/update')}
            />

            <Button variant="destructive" onPress={() => setLogoutDialogVisible(true)}>
              {t('common:signOut')}
            </Button>
          </>
        ) : null}
      </ScrollView>

      <Dialog
        visible={logoutDialogVisible}
        title="Sign out?"
        message="You will need to sign in again to continue using JB Solar Operations."
        onDismiss={() => setLogoutDialogVisible(false)}
        actions={
          <>
            <Button
              variant="secondary"
              disabled={isSigningOut}
              onPress={() => setLogoutDialogVisible(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={isSigningOut}
              loadingText="Signing out…"
              onPress={() => void confirmLogout()}
            >
              Sign out
            </Button>
          </>
        }
      />
    </SafeAreaView>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const { tokens } = useTheme();
  return (
    <View style={[styles.detailRow, { borderTopColor: tokens.colors.divider }]}>
      <Text style={[styles.detailLabel, { color: tokens.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: tokens.colors.textPrimary }]}>{value || 'Not provided'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.surface.subtle },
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
    backgroundColor: theme.colors.surface.default,
    borderWidth: 1,
    borderColor: theme.colors.border.default,
  },
  loading: { gap: theme.spacing[3] },
  identity: { gap: theme.spacing[2] },
  name: { color: theme.colors.text.primary, ...theme.typography.heading },
  secondary: { color: theme.colors.text.secondary, ...theme.typography.secondary },
  section: { gap: theme.spacing[3] },
  sectionTitle: { color: theme.colors.text.primary, ...theme.typography.heading },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[2],
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.divider,
  },
  detailLabel: { flex: 1, color: theme.colors.text.secondary, ...theme.typography.secondary },
  detailValue: {
    flex: 1,
    color: theme.colors.text.primary,
    ...theme.typography.secondary,
    textAlign: 'right',
  },
});
