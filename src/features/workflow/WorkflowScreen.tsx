import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Skeleton, Stepper } from '@/components/ui';
import { CloseIcon } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';

import { workflowSteps } from './helpers';
import { CompleteStep } from './steps/CompleteStep';
import { EvidenceStep } from './steps/EvidenceStep';
import { FarmerStep } from './steps/FarmerStep';
import { PaymentStep } from './steps/PaymentStep';
import { SystemStep } from './steps/SystemStep';
import { useWorkflow } from './useWorkflow';
import { styles } from './workflow.styles';

export default function WorkflowScreen() {
  const w = useWorkflow();
  const { step, stepIndex, loadingResumePolicy } = w;
  const { tokens } = useTheme();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <View style={[styles.screen, { backgroundColor: tokens.colors.background }]}>
        <WorkflowHeader onClose={() => w.router.back()} />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={w.scrollEnabled}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          <View style={styles.workflowContent}>
            <Stepper
              steps={workflowSteps.map((item) => item.title)}
              currentStep={stepIndex}
            />
            {loadingResumePolicy ? (
              <Card>
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={tokens.colors.primary} size="small" />
                  <View style={styles.loadingCopy}>
                    <Skeleton height={18} width="72%" />
                    <Skeleton height={14} width="48%" />
                  </View>
                </View>
              </Card>
            ) : (
              <>
                {step === 'farmer' && <FarmerStep w={w} />}
                {step === 'system' && <SystemStep w={w} />}
                {step === 'evidence' && <EvidenceStep w={w} />}
                {step === 'payment' && <PaymentStep w={w} />}
                {step === 'complete' && <CompleteStep w={w} />}

                {step !== 'complete' ? (
                  <StepNav
                    stepIndex={stepIndex}
                    disabled={w.policyCreation.isPending || w.policyUpdate.isPending}
                    onBack={w.goBack}
                  />
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function WorkflowHeader({ onClose }: { onClose: () => void }) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  return (
    <View style={styles.topbar}>
      <View style={styles.headerBrand}>
        <View style={styles.topLogo}>
          <Image
            accessibilityLabel={t('appName')}
            source={require('../../../public/jb-solar-app-icon-1024.png')}
            resizeMode="contain"
            style={styles.workflowLogo}
          />
        </View>
        <View style={styles.headerCopy}>
          <Text style={[styles.eyebrow, { color: tokens.colors.textSecondary }]}>{t('fieldRegistration').toUpperCase()}</Text>
          <Text style={[styles.heading, { color: tokens.colors.primary }]}>{t('solarPumpPolicy')}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close workflow"
        onPress={onClose}
        style={[
          styles.closeButton,
          { backgroundColor: tokens.colors.surface, borderColor: tokens.colors.border },
        ]}
      >
        <CloseIcon size={18} color={tokens.colors.primary} strokeWidth={1.8} />
      </Pressable>
    </View>
  );
}

function StepNav({
  stepIndex,
  disabled,
  onBack,
}: {
  stepIndex: number;
  disabled: boolean;
  onBack: () => void;
}) {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  return (
    <View style={styles.navRow}>
      <Button
        variant="secondary"
        disabled={stepIndex === 0 || disabled}
        onPress={onBack}
      >
        {t('previousStep')}
      </Button>
      <Text style={[styles.navHint, { color: tokens.colors.textSecondary }]}>
        Step {stepIndex + 1} of {workflowSteps.length}
      </Text>
    </View>
  );
}
