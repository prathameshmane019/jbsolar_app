import * as Application from 'expo-application';
import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Header } from '@/components/ui';
import { ArrowLeftIcon, SunIcon, UserIcon } from '@/components/ui/icons';
import { theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Tone = 'muted' | 'info' | 'success' | 'error';

export default function UpdateScreen() {
  const router = useRouter();
  const { tokens } = useTheme();
  const {
    isUpdateAvailable,
    isUpdatePending,
    isChecking,
    isDownloading,
  } = Updates.useUpdates();

  const [error, setError] = useState<string | null>(null);
  const [checkedOnce, setCheckedOnce] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const busy = isChecking || isDownloading || restarting;

  const handleCheck = async () => {
    setError(null);
    setCheckedOnce(false);

    if (__DEV__ || !Updates.isEnabled) {
      return;
    }

    try {
      await Updates.checkForUpdateAsync();
      setCheckedOnce(true);
    } catch {
      setError(
        'The update service could not be reached. Check your internet connection and try again. If the problem continues, ask your administrator to verify this build’s update channel and that an update is published for its app version.',
      );
    }
  };

  const handleDownload = async () => {
    setError(null);
    try {
      await Updates.fetchUpdateAsync();
      setRestarting(true);
      await Updates.reloadAsync();
    } catch {
      setRestarting(false);
      setError('We could not download the update. Please try again when you have a stable connection.');
    }
  };

  const handleRestart = async () => {
    setError(null);
    try {
      setRestarting(true);
      await Updates.reloadAsync();
    } catch {
      setRestarting(false);
      setError('The app could not restart to apply the update. Please close and reopen the app.');
    }
  };

  // Status + button behaviour
  let statusText = 'Not checked yet';
  let statusTone: Tone = 'muted';
  let buttonLabel = 'Check for Updates';
  let onPress: () => void = handleCheck;

  if (isChecking) {
    statusText = 'Checking…';
    buttonLabel = 'Checking…';
  } else if (isDownloading) {
    statusText = 'Downloading update…';
    statusTone = 'info';
    buttonLabel = 'Downloading…';
  } else if (restarting) {
    statusText = 'Restarting…';
    statusTone = 'info';
    buttonLabel = 'Restarting…';
  } else if (!Updates.isEnabled) {
    statusText = 'Updates are unavailable';
    buttonLabel = 'Updates unavailable';
  } else if (__DEV__) {
    statusText = 'Check in an installed app build';
    buttonLabel = 'Not available in development';
  } else if (error) {
    statusText = 'Could not check for updates';
    statusTone = 'error';
  } else if (isUpdatePending) {
    statusText = 'Update ready to install';
    statusTone = 'success';
    buttonLabel = 'Restart to Apply';
    onPress = handleRestart;
  } else if (isUpdateAvailable) {
    statusText = 'Update available';
    statusTone = 'info';
    buttonLabel = 'Download & Install';
    onPress = handleDownload;
  } else if (checkedOnce) {
    statusText = "You're up to date";
    statusTone = 'success';
  }

  const tones: Record<Tone, { fg: string; bg: string; border: string }> = {
    muted: {
      fg: tokens.colors.textSecondary,
      bg: tokens.colors.surfaceSubtle,
      border: tokens.colors.border,
    },
    info: {
      fg: tokens.colors.info,
      bg: tokens.colors.infoTint,
      border: tokens.colors.info,
    },
    success: {
      fg: tokens.colors.success,
      bg: tokens.colors.successTint,
      border: tokens.colors.success,
    },
    error: {
      fg: tokens.colors.error,
      bg: tokens.colors.errorTint,
      border: tokens.colors.error,
    },
  };
  const activeTone = tones[statusTone];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.screen}>
          <Header
            title="App Updates"
            subtitle="JB SOLAR APP"
            leading={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              style={[
                styles.backButton,
                {
                  backgroundColor: tokens.colors.surface,
                  borderColor: tokens.colors.border,
                },
              ]}
            >
              <ArrowLeftIcon size={20} color={tokens.colors.primary} strokeWidth={1.8} />
            </Pressable>
            }
          />

          <Card style={[styles.statusCard, { backgroundColor: activeTone.bg, borderColor: activeTone.border }]}>
            <View style={styles.row}>
              <View style={[styles.statusIcon, { backgroundColor: tokens.colors.surface }]}>
                <SunIcon size={24} color={activeTone.fg} strokeWidth={1.8} />
              </View>
              <View style={styles.statusCopy}>
                <Text style={[styles.statusLabel, { color: activeTone.fg }]}>UPDATE STATUS</Text>
                <Text style={[styles.statusTitle, { color: activeTone.fg }]}>
                  {statusText}
                </Text>
              </View>
            </View>
          </Card>

          <Card style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <UserIcon size={16} color={tokens.colors.primary} strokeWidth={1.8} />
              <Text style={[styles.cardHeading, { color: tokens.colors.textPrimary }]}>
                App Information
              </Text>
            </View>
            <View style={styles.detailGrid}>
              <Detail label="App Version" value={Application.nativeApplicationVersion ?? '-'} />
              <Detail label="Build Number" value={Application.nativeBuildVersion ?? '-'} />
            </View>
          </Card>

          {error ? (
            <Card
              style={[
                styles.errorCard,
                { backgroundColor: tokens.colors.errorTint, borderColor: tokens.colors.error },
              ]}
            >
              <Text style={[styles.errorText, { color: tokens.colors.error }]}>{error}</Text>
            </Card>
          ) : null}
          {__DEV__ ? (
            <Text style={[styles.availabilityHint, { color: tokens.colors.textSecondary }]}>
              Update checks are available in installed preview or production builds.
            </Text>
          ) : null}

          <Button
            onPress={onPress}
            disabled={busy || !Updates.isEnabled || __DEV__}
            loading={busy}
            loadingText={buttonLabel}
            style={styles.actionButton}
          >
            {buttonLabel}
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  const { tokens } = useTheme();
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { color: tokens.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: tokens.colors.textPrimary }]} numberOfLines={1}>
        {value || 'Not provided'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: theme.spacing[8] },
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: theme.size.maxContentWidth,
    alignSelf: 'center',
    gap: theme.spacing[4],
    padding: theme.spacing[4],
  },
  backButton: {
    width: theme.size.touchTarget,
    height: theme.size.touchTarget,
    borderRadius: theme.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[4],
  },
  statusCard: {
    gap: theme.spacing[4],
  },
  statusIcon: {
    width: theme.size.iconLarge * 2,
    height: theme.size.iconLarge * 2,
    borderRadius: theme.radius.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCopy: { flex: 1, gap: theme.spacing[1] },
  statusLabel: { ...theme.typography.caption, fontWeight: '600', letterSpacing: 0.6 },
  statusTitle: { ...theme.typography.heading },
  infoCard: { gap: theme.spacing[3] },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
  },
  cardHeading: { ...theme.typography.label, fontWeight: '600' },
  detailGrid: { gap: theme.spacing[3] },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing[3],
  },
  detailLabel: { ...theme.typography.secondary },
  detailValue: { maxWidth: '60%', ...theme.typography.secondary },
  errorCard: { borderWidth: 1 },
  errorText: { ...theme.typography.secondary },
  availabilityHint: { ...theme.typography.caption, textAlign: 'center' },
  actionButton: { marginTop: theme.spacing[2] },
});