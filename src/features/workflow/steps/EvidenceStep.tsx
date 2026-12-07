import { Image, StyleSheet, Text, View } from 'react-native';

import { Button, Card, StatusPill } from '@/components/ui';
import { theme } from '@/theme';

import { SignatureCanvas } from '@/components/signature-canvas';
import {
  AttachmentStatusRow,
  ErrorMessage,
  MutationError,
  Section,
} from '../components/shared';
import type { WorkflowController } from '../useWorkflow';
import { useTheme } from '@/theme/ThemeProvider';

export function EvidenceStep({ w }: { w: WorkflowController }) {
  const { tokens } = useTheme();
  const {
    currentPolicy,
    evidence,
    evidenceError,
    haveBothImages,
    paymentOrder,
    uploadEvidenceImage,
    capturePumpSetImage,
    selectPumpSetImage,
    proceedToPayment,
    setScrollEnabled,
    policyFilesQuery,
  } = w;

  const signature = evidence.CUSTOMER_SIGNATURE;
  const pump = evidence.PUMP_SET_IMAGE;
  const signatureLocked = signature?.status === 'uploaded' || signature?.status === 'uploading';
  const pumpLocked = pump?.status === 'uploaded' || pump?.status === 'uploading';

  return (
    <Section
      title="3. Evidence and consent"
      subtitle="Capture the customer's signature and a clear photo of the installed pump set."
    >
      <View style={styles.stepContent}>
        {currentPolicy ? (
          <Card variant="subtle">
            <View style={styles.policyHeader}>
              <View style={styles.policyCopy}>
                <Text style={[styles.groupLabel, { color: tokens.colors.textSecondary }]}>POLICY IN DRAFT</Text>
                <Text style={[styles.policyNumber, { color: tokens.colors.textPrimary }]}>{currentPolicy.policyNumber}</Text>
                <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
                  {currentPolicy.pumpPowerHp} HP · {currentPolicy.motorHeadMeters} m head
                </Text>
              </View>
              <StatusPill status={currentPolicy.status} />
            </View>
          </Card>
        ) : null}

        <Card>
          <View style={styles.stepContent}>
            <View style={styles.evidenceHeader}>
              <Text style={[styles.groupLabel, { color: tokens.colors.textSecondary }]}>
                CUSTOMER CONSENT
              </Text>
              {signature?.status === 'uploaded' ? (
                <StatusPill status="UPLOADED" />
              ) : null}
            </View>
            <Text style={[styles.evidenceTitle, { color: tokens.colors.textPrimary }]}>Signature</Text>
            <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
              Ask the farmer to sign inside the box to confirm consent to the policy terms.
            </Text>
            <SignatureCanvas
              disabled={signatureLocked}
              onDrawStart={() => setScrollEnabled(false)}
              onDrawEnd={() => setScrollEnabled(true)}
              onSave={(attachment) =>
                void uploadEvidenceImage('CUSTOMER_SIGNATURE', attachment)
              }
            />
            {signature ? (
              <AttachmentStatusRow
                item={signature}
                onRetry={() => void uploadEvidenceImage('CUSTOMER_SIGNATURE', signature)}
              />
            ) : null}
          </View>
        </Card>

        <Card>
          <View style={styles.stepContent}>
            <View style={styles.evidenceHeader}>
              <Text style={[styles.groupLabel, { color: tokens.colors.textSecondary }]}>
                INSTALLATION PHOTO
              </Text>
              {pump?.status === 'uploaded' ? <StatusPill status="UPLOADED" /> : null}
            </View>
            <Text style={[styles.evidenceTitle, { color: tokens.colors.textPrimary }]}>Solar pump set</Text>
            <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
              Capture the pump, panels and motor at the farmer&apos;s site.
            </Text>

            {pump?.uri ? (
              <View
                style={[
                  styles.imagePreviewWrap,
                  { backgroundColor: tokens.colors.surfaceSubtle, borderColor: tokens.colors.border },
                ]}
              >
                <Image
                  accessibilityLabel="Solar pump installation preview"
                  source={{ uri: pump.uri }}
                  style={styles.imagePreview}
                  resizeMode="cover"
                />
              </View>
            ) : null}

            {pump ? (
              <AttachmentStatusRow
                item={pump}
                onRetry={() => void uploadEvidenceImage('PUMP_SET_IMAGE', pump)}
              />
            ) : null}

            <Button
              variant="secondary"
              disabled={pumpLocked}
              onPress={() => void capturePumpSetImage()}
            >
              {pump ? 'Retake pump photo' : 'Capture pump photo'}
            </Button>
            <Button
              variant="secondary"
              disabled={pumpLocked}
              onPress={() => void selectPumpSetImage()}
            >
              {pump ? 'Choose another photo' : 'Choose from gallery'}
            </Button>
          </View>
        </Card>

        {evidenceError ? <ErrorMessage message={evidenceError} /> : null}
        {policyFilesQuery.isError ? (
          <View style={styles.stepContent}>
            <MutationError error={policyFilesQuery.error} />
            <Button
              variant="secondary"
              loading={policyFilesQuery.isFetching}
              loadingText="Checking uploaded evidence…"
              onPress={() => void policyFilesQuery.refetch()}
            >
              Retry evidence check
            </Button>
          </View>
        ) : null}

        <Button
          disabled={!haveBothImages || paymentOrder.isPending}
          loading={paymentOrder.isPending}
          loadingText="Preparing payment…"
          onPress={proceedToPayment}
        >
          Continue to payment
        </Button>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  stepContent: { gap: theme.spacing[3] },
  policyHeader: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, justifyContent: 'space-between' as const, gap: theme.spacing[3] },
  policyCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  groupLabel: { color: theme.colors.text.secondary, ...theme.typography.caption, letterSpacing: 0.6 },
  policyNumber: { color: theme.colors.text.primary, ...theme.typography.heading },
  secondary: { color: theme.colors.text.secondary, ...theme.typography.secondary },
  evidenceHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: theme.spacing[2] },
  evidenceTitle: { color: theme.colors.text.primary, ...theme.typography.label },
  imagePreviewWrap: { borderRadius: theme.radius.control, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.border.default },
  imagePreview: { width: '100%', height: 180 },
});
