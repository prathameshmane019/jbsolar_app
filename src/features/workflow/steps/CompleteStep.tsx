import { Text, View } from 'react-native';

import { Button, Card, Skeleton } from '@/components/ui';
import { formatCurrency, formatDate, theme } from '@/theme';

import { ErrorMessage, Section } from '../components/shared';
import type { WorkflowController } from '../useWorkflow';
import { useTheme } from '@/theme/ThemeProvider';

export function CompleteStep({ w }: { w: WorkflowController }) {
  const { tokens } = useTheme();
  const {
    router,
    currentPolicy,
    payment,
    policyQuery,
    invoiceQuery,
    invoiceAction,
    handleInvoiceAction,
  } = w;
  const invoice = invoiceQuery.data ?? payment?.invoice;
  const policy = policyQuery.data ?? currentPolicy;
  const transactionId = invoice?.gatewayPaymentId ?? invoice?.paymentNumber;

  return (
    <Section
      title="5. Policy complete"
      subtitle="Payment has been verified by JB Solar and the policy is active."
    >
      <View style={styles.content}>
        <Card variant="subtle">
          <View style={styles.content}>
            <Text style={[styles.successTitle, { color: tokens.colors.success }]}>Policy active</Text>
            <Text style={[styles.policyNumber, { color: tokens.colors.textPrimary }]}>{policy?.policyNumber}</Text>
            <Text style={[styles.body, { color: tokens.colors.textPrimary }]}>Farmer · {policy?.farmerName}</Text>
            {invoice ? (
              <>
                <Text style={[styles.body, { color: tokens.colors.textPrimary }]}>
                  Paid {formatCurrency(invoice.totalAmount)} ·{' '}
                  {formatDate(invoice.paidAt ?? invoice.invoiceDate)}
                </Text>
                {transactionId ? (
                  <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>Transaction ID · {transactionId}</Text>
                ) : null}
              </>
            ) : null}
          </View>
        </Card>

        {invoiceQuery.isPending ? (
          <Card>
            <View style={styles.content}>
              <Skeleton height={20} width="65%" />
              <Skeleton height={20} width="42%" />
            </View>
          </Card>
        ) : null}

        {invoiceQuery.isError ? (
          <View style={styles.content}>
            <ErrorMessage message="The invoice could not be loaded." />
            <Button
              variant="secondary"
              loading={invoiceQuery.isFetching}
              loadingText="Loading invoice…"
              onPress={() => void invoiceQuery.refetch()}
            >
              Retry invoice
            </Button>
          </View>
        ) : null}

        {invoice ? (
          <Card>
            <View style={styles.content}>
              <View style={styles.invoiceHeader}>
                <View style={styles.invoiceCopy}>
                  <Text style={[styles.eyebrow, { color: tokens.colors.textSecondary }]}>TAX INVOICE</Text>
                  <Text style={[styles.invoiceNumber, { color: tokens.colors.textPrimary }]}>{invoice.invoiceNumber}</Text>
                </View>
                <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>{formatDate(invoice.invoiceDate)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={[styles.body, { color: tokens.colors.textPrimary }]}>Total paid</Text>
                <Text style={[styles.totalAmount, { color: tokens.colors.primary }]}>{formatCurrency(invoice.totalAmount)}</Text>
              </View>
            </View>
          </Card>
        ) : null}

        <View style={styles.content}>
          <Button
            disabled={!invoice || !policy || invoiceAction !== null}
            loading={invoiceAction === 'share'}
            loadingText="Preparing invoice…"
            onPress={() => {
              if (invoice) void handleInvoiceAction(invoice, 'share');
            }}
          >
            Share invoice
          </Button>
          <Button
            variant="secondary"
            disabled={!policy || invoiceAction !== null}
            onPress={() => {
              if (!policy) return;
              router.replace({
                pathname: '/policy/[id]',
                params: { id: policy.id },
              });
            }}
          >
            View policy
          </Button>
        </View>
      </View>
    </Section>
  );
}

const styles = {
  content: { gap: theme.spacing[3] },
  successTitle: { color: theme.colors.success.default, ...theme.typography.heading },
  policyNumber: { color: theme.colors.text.primary, ...theme.typography.label },
  body: { color: theme.colors.text.body, ...theme.typography.body },
  secondary: { color: theme.colors.text.secondary, ...theme.typography.secondary },
  eyebrow: { color: theme.colors.text.secondary, ...theme.typography.caption, letterSpacing: 0.6 },
  invoiceHeader: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, justifyContent: 'space-between' as const, gap: theme.spacing[3] },
  invoiceCopy: { flex: 1, gap: theme.spacing[1] },
  invoiceNumber: { color: theme.colors.text.primary, ...theme.typography.label },
  totalRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: theme.spacing[3] },
  totalAmount: { color: theme.colors.primary.dark, ...theme.typography.heading },
};
