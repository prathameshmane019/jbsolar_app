import { StyleSheet, Text, View } from 'react-native';

import { Banner, Button, Card, StatusPill } from '@/components/ui';
import { formatCurrency, formatStatus, theme } from '@/theme';
import { PhonePeConfigurationError } from '@/lib/phonepe';

import { ErrorMessage, MutationError, Section } from '../components/shared';
import type { WorkflowController } from '../useWorkflow';
import { useTheme } from '@/theme/ThemeProvider';

export function PaymentStep({ w }: { w: WorkflowController }) {
  const { tokens } = useTheme();
  const {
    currentPolicy,
    payment,
    phonePeOrder,
    paymentOrder,
    paymentStatusQuery,
    paymentStatusRefresh,
    phonePeCheckout,
    phonePeCheckoutResult,
    createPayment,
    launchPhonePePayment,
    confirmPayment,
    setStep,
  } = w;

  return (
    <Section
      title="4. Policy payment"
      subtitle="Complete payment with PhonePe. JB Solar confirms the final status before activating the policy."
    >
      <View style={styles.content}>
        {currentPolicy ? (
          <Card>
            <View style={styles.policyHeader}>
              <View style={styles.policyCopy}>
                <Text style={[styles.eyebrow, { color: tokens.colors.textSecondary }]}>POLICY</Text>
                <Text style={[styles.policyNumber, { color: tokens.colors.textPrimary }]}>{currentPolicy.policyNumber}</Text>
                <Text style={[styles.body, { color: tokens.colors.textPrimary }]}>
                  {currentPolicy.farmerName} · {currentPolicy.planName}
                </Text>
                <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
                  {currentPolicy.pumpPowerHp} HP · {currentPolicy.motorHeadMeters} m head
                </Text>
              </View>
              <StatusPill status={currentPolicy.status} />
            </View>
            <View style={[styles.totalRow, { borderTopColor: tokens.colors.divider }]}>
              <Text style={[styles.totalLabel, { color: tokens.colors.textPrimary }]}>Total premium</Text>
              <Text style={[styles.totalAmount, { color: tokens.colors.primary }]}>{formatCurrency(currentPolicy.totalAmount)}</Text>
            </View>
          </Card>
        ) : null}

        {!phonePeOrder ? (
          <View style={styles.content}>
            {paymentOrder.error instanceof PhonePeConfigurationError ? (
              <ErrorMessage message={paymentOrder.error.message} />
            ) : (
              <MutationError error={paymentOrder.error} />
            )}
            <Button
              loading={paymentOrder.isPending}
              loadingText="Preparing payment…"
              onPress={createPayment}
            >
              Pay with PhonePe
            </Button>
          </View>
        ) : (
          <Card>
            <View style={styles.statusHeader}>
              <Text style={[styles.eyebrow, { color: tokens.colors.textSecondary }]}>
                PAYMENT STATUS
              </Text>
              <StatusPill
                status={payment?.status ?? (paymentStatusQuery.isError ? 'UNKNOWN' : 'PENDING')}
              />
            </View>
            <Text style={[styles.orderReference, { color: tokens.colors.textPrimary }]}>
              Reference · {phonePeOrder.paymentNumber}
            </Text>
            <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
              {payment
                ? `JB Solar status: ${formatStatus(payment.status)}`
                : paymentStatusQuery.isFetching
                  ? 'Checking payment status with JB Solar…'
                  : 'Waiting for payment status from JB Solar…'}
            </Text>

            {paymentStatusQuery.error ? <MutationError error={paymentStatusQuery.error} /> : null}
            {paymentStatusRefresh.error ? (
              <MutationError error={paymentStatusRefresh.error} />
            ) : null}
            {phonePeCheckout.error instanceof PhonePeConfigurationError ? (
              <ErrorMessage message={phonePeCheckout.error.message} />
            ) : (
              <MutationError error={phonePeCheckout.error} />
            )}

            {payment?.status === 'SUCCESS' ? (
              <Button onPress={() => setStep('complete')}>View policy and invoice</Button>
            ) : payment?.status === 'FAILED' ? (
              <Button
                loading={paymentOrder.isPending}
                loadingText="Preparing a new payment…"
                onPress={createPayment}
              >
                Try a new PhonePe payment
              </Button>
            ) : payment?.status === 'REFUNDED' ? (
              <Banner tone="warning">
                This payment was refunded. Contact your administrator before retrying.
              </Banner>
            ) : (
              <View style={styles.content}>
                {phonePeCheckoutResult?.status === 'FAILURE' ||
                phonePeCheckoutResult?.status === 'INTERRUPTED' ? (
                  <Banner tone="warning">
                    PhonePe checkout was {phonePeCheckoutResult.status.toLowerCase()}. Check the
                    JB Solar status before trying again.
                  </Banner>
                ) : null}
                {phonePeCheckoutResult?.error ? (
                  <MutationError error={new Error(phonePeCheckoutResult.error)} />
                ) : null}
                {phonePeCheckoutResult?.status !== 'SUCCESS' ? (
                  <Button
                    loading={phonePeCheckout.isPending}
                    loadingText="Opening PhonePe…"
                    onPress={launchPhonePePayment}
                  >
                    Continue with PhonePe
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  loading={paymentStatusRefresh.isPending}
                  loadingText="Checking with JB Solar…"
                  onPress={confirmPayment}
                >
                  Check payment status
                </Button>
              </View>
            )}
          </Card>
        )}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing[3] },
  policyHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing[3] },
  policyCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  eyebrow: { color: theme.colors.text.secondary, ...theme.typography.caption, letterSpacing: 0.6 },
  policyNumber: { color: theme.colors.text.primary, ...theme.typography.heading },
  body: { color: theme.colors.text.body, ...theme.typography.body },
  secondary: { color: theme.colors.text.secondary, ...theme.typography.secondary },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[3],
    marginTop: theme.spacing[3],
    paddingTop: theme.spacing[3],
    borderTopWidth: 1,
  },
  totalLabel: { color: theme.colors.text.body, ...theme.typography.label },
  totalAmount: { color: theme.colors.primary.dark, ...theme.typography.heading },
  statusHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing[3] },
  orderReference: { color: theme.colors.text.primary, ...theme.typography.label },
});
