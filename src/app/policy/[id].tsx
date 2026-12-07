import {
  Button,
  ButtonText, 
  Heading, 
  ScrollView,
  Text, 
} from '@gluestack-ui/themed';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadIcon,
  PolicyIcon,
  ShareIcon,
  UserIcon,
  ZapIcon,
} from '@/components/ui/icons';
import { Card, StatusPill } from '@/components/ui';
import { useFeedback } from '@/components/feedback-provider';
import { AppColors } from '@/constants/theme';
import { getApiErrorMessage, getInvoice, getPolicy } from '@/lib/api';
import {
  createInvoicePdf,
  downloadInvoicePdf,
  shareInvoicePdf,
} from '@/lib/invoice-pdf';
import type { Invoice } from '@/types';
import { formatCurrency, formatDate, formatStatus, getStatusTone, statusKey, theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';

const formatInr = (value?: number | null) =>
  typeof value === 'number'
    ? formatCurrency(value)
    : '—';

export default function PolicyDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [invoiceAction, setInvoiceAction] = useState<'share' | 'download' | null>(null);
  const { showToast } = useFeedback();
  const { tokens } = useTheme();
  const { t } = useTranslation('common');

  const policyQuery = useQuery({
    queryKey: ['policy', id],
    queryFn: () => {
      if (!id) throw new Error('Policy ID is required.');
      return getPolicy(id);
    },
    enabled: Boolean(id),
  });

  const invoiceQuery = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => {
      if (!id) throw new Error('Policy ID is required.');
      return getInvoice(id);
    },
    enabled: Boolean(id),
    retry: 1,
  });

  const policy = policyQuery.data;
  const invoice = invoiceQuery.data;
  const isPending = policy?.status === 'PENDING';
  const isActive = policy?.status === 'ACTIVE';

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/policies');
    }
  };

  const handleInvoicePdf = async (targetInvoice: Invoice, action: 'share' | 'download') => {
    if (invoiceAction) return;
    if (!policy) {
      showToast('Policy details are still loading. Please try again.', 'info');
      return;
    }

    setInvoiceAction(action);
    try {
      const pdfFile = await createInvoicePdf(targetInvoice, policy);
      if (action === 'share') {
        await shareInvoicePdf(pdfFile, targetInvoice.invoiceNumber);
      } else {
        const saved = await downloadInvoicePdf(pdfFile, targetInvoice.invoiceNumber);
        if (saved) {
          showToast('Invoice saved to your device.');
        }
      }
    } catch (error) {
      console.error(`Could not ${action} invoice PDF.`, error);
      showToast(
        action === 'share'
          ? 'Could not share the invoice. Please try again.'
          : 'Could not save the invoice. Please try again.',
        'error',
      );
    } finally {
      setInvoiceAction(null);
    }
  };

  const statusPalette = policy
    ? tokens.colors.status[getStatusTone(policy.status)]
    : tokens.colors.status.neutral;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={[styles.header, { backgroundColor: tokens.colors.surface, borderBottomColor: tokens.colors.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('backToPolicies')}
          onPress={handleBack}
          hitSlop={8}
          style={[
            styles.backButton,
            { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.border },
          ]}
        >
          <ArrowLeftIcon size={20} color={tokens.colors.primary} strokeWidth={1.8} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={[styles.eyebrow, { color: tokens.colors.textSecondary }]}>{t('policyRecord')}</Text>
          <Heading size="md" style={[styles.headerTitle, { color: tokens.colors.primary }]} numberOfLines={1}>
            {policy ? policy.policyNumber : t('policyDetails')}
          </Heading>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { backgroundColor: tokens.colors.background, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {policyQuery.isPending ? (
          <Card style={styles.stateCard}>
            <ActivityIndicator color={tokens.colors.primary} size="large" />
            <Text style={[styles.subtitle, { color: tokens.colors.textSecondary }]}>{t('retrievingPolicy')}</Text>
          </Card>
        ) : policyQuery.isError ? (
          <Card style={styles.stateCard}>
            <Text style={[styles.errorText, { color: tokens.colors.error }]}>{getApiErrorMessage(policyQuery.error)}</Text>
            <Button
              onPress={() => void policyQuery.refetch()}
              style={[styles.primaryButton, { backgroundColor: tokens.colors.primary }]}
            >
              <ButtonText style={{ color: tokens.colors.onPrimary }}>{t('retry')}</ButtonText>
            </Button>
          </Card>
        ) : policy ? (
          <View style={styles.stack}>
            {/* Status Banner */}
            <View
              style={[
                styles.statusBanner,
                { backgroundColor: statusPalette.background, borderColor: tokens.colors.border },
              ]}
            >
              <View style={styles.statusLeft}>
                {isActive ? (
                  <CheckCircleIcon size={24} color={statusPalette.text} strokeWidth={1.8} />
                ) : (
                  <ClockIcon size={24} color={statusPalette.text} strokeWidth={1.8} />
                )}
                <View style={styles.statusTextWrap}>
                  <Text style={[styles.statusBannerTitle, { color: statusPalette.text }]}>
                    {isActive
                      ? t('activeCoverage')
                      : isPending
                        ? t('pendingVerification')
                        : t(statusKey(policy?.status ?? ''), { defaultValue: formatStatus(policy?.status ?? '') })}
                  </Text>
                  <Text style={[styles.statusBannerSub, { color: statusPalette.text }]}>
                    {isActive
                      ? t('coverageActiveDescription')
                      : isPending
                        ? t('pendingPolicyDescription')
                        : t('policyDetailsDescription')}
                  </Text>
                </View>
              </View>

              <StatusPill status={policy.status} />
            </View>

            {/* Tax Invoice */}
            {invoice ? (
              <Card style={styles.invoiceCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.inlineGroup}>
                    <PolicyIcon size={16} color={tokens.colors.primary} strokeWidth={1.8} />
                    <Heading size="sm" style={[styles.invoiceHeading, { color: tokens.colors.primary }]}>
                    {t('taxInvoice')}
                    </Heading>
                  </View>
                  <Text style={[styles.invoiceDate, { color: tokens.colors.textSecondary }]}>{formatDate(invoice.invoiceDate)}</Text>
                </View>

                <View style={styles.invoiceDetails}>
                  <DetailItem label={t('invoiceNumber')} value={invoice.invoiceNumber} />
                  <DetailItem label={t('farmer')} value={invoice.farmerName || policy?.farmerName || t('notConfigured')} />
                  <DetailItem label={t('policy')} value={invoice.policyNumber || policy?.policyNumber || t('notConfigured')} />
                  <DetailItem label={t('paidAmount')} value={formatInr(invoice.totalAmount)} highlight />
                </View>

                <View style={[styles.divider, { backgroundColor: tokens.colors.divider }]} />

                <View style={styles.invoiceActionsRow}>
                  <Button
                    onPress={() => void handleInvoicePdf(invoice, 'download')}
                    isDisabled={invoiceAction !== null}
                    style={[styles.invoiceActionBtn, { backgroundColor: tokens.colors.primary }]}
                  >
                    <View style={styles.btnInner}>
                      <DownloadIcon size={16} color={tokens.colors.onPrimary} strokeWidth={1.8} />
                      <ButtonText style={[styles.invoiceBtnText, { color: tokens.colors.onPrimary }]} numberOfLines={1}>
                        {invoiceAction === 'download' ? t('saving') : t('download')}
                      </ButtonText>
                    </View>
                  </Button>

                  <Button
                    onPress={() => void handleInvoicePdf(invoice, 'share')}
                    isDisabled={invoiceAction !== null}
                    style={[styles.invoiceShareBtn, { borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface }]}
                  >
                    <View style={styles.btnInner}>
                      <ShareIcon size={16} color={tokens.colors.primary} strokeWidth={1.8} />
                      <ButtonText style={[styles.invoiceShareBtnText, { color: tokens.colors.primary }]} numberOfLines={1}>
                        {invoiceAction === 'share' ? t('preparing') : t('sharePdf')}
                      </ButtonText>
                    </View>
                  </Button>
                </View>
              </Card>
            ) : invoiceQuery.isPending && isActive ? (
              <Card style={styles.invoiceLoadingCard}>
                <ActivityIndicator color={tokens.colors.primary} size="small" />
                <Text style={[styles.subtitle, { color: tokens.colors.textSecondary }]}>{t('loadingOfficialInvoice')}</Text>
              </Card>
            ) : null}

            {/* Pending Action */}
            {isPending ? (
              <Card variant="warning" style={styles.pendingActionCard}>
                <Text style={[styles.pendingActionTitle, { color: statusPalette.text }]}>{t('finishPolicyActivation')}</Text>
                <Text style={[styles.pendingActionSub, { color: statusPalette.text }]}>
                  {t('policyActivationDescription')}
                </Text>
                <Button
                  onPress={() =>
                    router.push({
                      pathname: '/workflow',
                      params: { policyId: policy.id },
                    })
                  }
                  style={[styles.primaryActionButton, { backgroundColor: tokens.colors.primary }]}
                >
                  <ButtonText style={[styles.primaryActionText, { color: tokens.colors.onPrimary }]}>
                    {t('continueCompletePolicy')}
                  </ButtonText>
                </Button>
              </Card>
            ) : null}

            <Section title={t('farmer')} icon={<UserIcon size={16} color={tokens.colors.primary} strokeWidth={1.8} />}>
              <DetailItem label={t('farmer')} value={policy.farmerName} highlight />
              <DetailItem label={t('farmerId')} value={policy.customerCode} />
            </Section>

            <Section title={t('policy')} icon={<PolicyIcon size={16} color={tokens.colors.primary} strokeWidth={1.8} />}>
              <DetailItem label={t('policy')} value={policy.policyNumber} highlight />
              <DetailItem label={t('plan')} value={policy.planName} />
            </Section>

            <Section title={t('pumpSite')} icon={<ZapIcon size={16} color={tokens.colors.primary} strokeWidth={1.8} />}>
              <DetailItem label={t('pumpPowerHp')} value={`${policy.pumpPowerHp} HP`} highlight />
              <DetailItem label={t('motorHeadMeters')} value={`${policy.motorHeadMeters} m`} />
            </Section>

            <Section title={t('premium')}>
              <View style={styles.priceRow}>
                <Text style={[styles.priceLabel, { color: tokens.colors.textSecondary }]}>{t('baseAmount')}</Text>
                <Text style={[styles.priceVal, { color: tokens.colors.textPrimary }]}>{formatInr(policy.amount)}</Text>
              </View>
              <View style={styles.priceRow}>
                <Text style={[styles.priceLabel, { color: tokens.colors.textSecondary }]}>{t('gstAmount')}</Text>
                <Text style={[styles.priceVal, { color: tokens.colors.textPrimary }]}>{formatInr(policy.gstAmount)}</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: tokens.colors.divider }]} />
              <View style={styles.totalRow}>
                <View>
                  <Text style={[styles.totalLabel, { color: tokens.colors.textPrimary }]}>{t('totalPremium')}</Text>
                  <Text style={[styles.totalSub, { color: tokens.colors.textSecondary }]}>{t('inclusiveOfGst')}</Text>
                </View>
                <Text style={[styles.totalVal, { color: tokens.colors.primary }]}>{formatInr(policy.totalAmount)}</Text>
              </View>
            </Section>

            <Section title={t('dates')}>
              <DetailItem label={t('startDate')} value={formatDate(policy.startDate)} />
              <DetailItem label={t('endDate')} value={formatDate(policy.endDate)} />
            </Section>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { tokens } = useTheme();
  return (
    <Card style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        {icon}
        <Heading size="sm" style={[styles.sectionTitle, { color: tokens.colors.primary }]}>
          {title}
        </Heading>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </Card>
  );
}

function DetailItem({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  const { tokens } = useTheme();
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { color: tokens.colors.textSecondary }]}>{label}</Text>
      <Text
        style={[
          styles.detailValue,
          {
            color: highlight ? tokens.colors.primary : tokens.colors.textPrimary,
          },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppColors.bg,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: AppColors.bg,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.borderSubtle,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.surface,
    borderWidth: 1,
    borderColor: AppColors.border,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  eyebrow: {
    color: AppColors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.3,
    lineHeight: 14,
  },
  headerTitle: {
    color: AppColors.brand,
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 24,
  },

  /* Layout */
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  stack: {
    gap: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  inlineGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.borderSubtle,
  },

  /* States */
  stateCard: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 22,
  },
  subtitle: {
    color: AppColors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  errorText: {
    color: AppColors.error,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryButton: {
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: theme.radius.control,
    backgroundColor: AppColors.brand,
  },

  /* Status banner */
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: theme.radius.surface,
    padding: 16,
    borderWidth: 1,
  },
  statusBannerActive: {
    backgroundColor: theme.colors.status.active.background,
    borderColor: theme.colors.border.default,
  },
  statusBannerPending: {
    backgroundColor: theme.colors.status.pending.background,
    borderColor: theme.colors.border.default,
  },
  statusBannerOther: {
    backgroundColor: theme.colors.status.neutral.background,
    borderColor: theme.colors.border.default,
  },
  statusLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  statusBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  statusBannerSub: {
    fontSize: 12,
    lineHeight: 18,
  },
  /* Invoice */
  invoiceCard: {
    gap: 14,
  },
  invoiceDetails: {
    gap: 8,
  },
  invoiceHeading: {
    color: AppColors.brand,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 20,
  },
  invoiceDate: {
    color: AppColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  invoiceActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  invoiceActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: theme.radius.control,
    backgroundColor: AppColors.brand,
  },
  invoiceBtnText: {
    color: theme.colors.surface.default,
    fontSize: 16,
    fontWeight: '500',
  },
  invoiceShareBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: theme.radius.control,
    borderColor: AppColors.border,
  },
  invoiceShareBtnText: {
    color: AppColors.brand,
    fontSize: 16,
    fontWeight: '500',
  },
  invoiceLoadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: theme.radius.surface,
  },

  /* Pending action */
  pendingActionCard: {
    gap: 8,
  },
  pendingActionTitle: {
    color: theme.colors.status.pending.text,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  pendingActionSub: {
    color: theme.colors.status.pending.text,
    fontSize: 14,
    lineHeight: 20,
  },
  primaryActionButton: {
    minHeight: 48,
    marginTop: 6,
    borderRadius: theme.radius.control,
    backgroundColor: theme.colors.primary.main,
  },
  primaryActionText: {
    color: theme.colors.surface.default,
    fontSize: 16,
    fontWeight: '500',
  },

  /* Sections */
  sectionCard: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    color: AppColors.brand,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  sectionBody: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  detailLabel: {
    flexShrink: 0,
    maxWidth: '45%',
    color: AppColors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    color: AppColors.brand,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  detailValueHighlight: {
    color: AppColors.primaryLight,
    fontWeight: '800',
  },

  /* Financial summary */
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  priceLabel: {
    color: AppColors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  priceVal: {
    color: AppColors.brand,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  totalLabel: {
    color: AppColors.brand,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
  },
  totalSub: {
    color: AppColors.textSubtle,
    fontSize: 12,
    lineHeight: 16,
  },
  totalVal: {
    color: AppColors.brand,
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 24,
  },
});