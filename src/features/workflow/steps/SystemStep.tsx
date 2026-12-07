import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Card, EmptyState, FilterChips, Skeleton, StatusPill } from '@/components/ui';
import { Field } from '@/components/form-field';
import { formatCurrency, theme } from '@/theme';

import { ErrorMessage, MutationError, Section } from '../components/shared';
import { HEAD_PRESETS, HP_PRESETS } from '../helpers';
import type { WorkflowController } from '../useWorkflow';
import { useTheme } from '@/theme/ThemeProvider';

export function SystemStep({ w }: { w: WorkflowController }) {
  const { tokens } = useTheme();
  const {
    farmer,
    currentPolicy,
    pendingFarmerPolicies,
    resumePendingPolicy,
    powerHp,
    setPowerHp,
    headMeters,
    setHeadMeters,
    plansQuery,
    selectedPlan,
    setSelectedPlan,
    policyCreation,
    policyUpdate,
    canCreatePolicy,
    isCompletingExisting,
    startPolicy,
  } = w;

  const farmerName = farmer?.fullName ?? currentPolicy?.farmerName ?? 'farmer';
  const isSaving = policyCreation.isPending || policyUpdate.isPending;
  const hasValidPower = Number.isFinite(Number(powerHp)) && Number(powerHp) > 0;
  const hasValidHead = Number.isFinite(Number(headMeters)) && Number(headMeters) > 0;

  return (
    <Section
      title="2. Pump and plan"
      subtitle={`Enter the pump details${isCompletingExisting ? '' : ' and choose coverage'} for ${farmerName}.`}
    >
      <View style={styles.content}>
        {farmer ? (
          <Card variant="subtle">
            <Text style={[styles.farmerName, { color: tokens.colors.textPrimary }]}>{farmer.fullName}</Text>
            <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
              {[farmer.village, farmer.district].filter(Boolean).join(', ')} · {farmer.mobile}
            </Text>
          </Card>
        ) : null}

        {pendingFarmerPolicies.length ? (
          <Card>
            <View style={styles.content}>
              <View style={styles.pendingHeader}>
                <Text style={[styles.sectionTitle, { color: tokens.colors.textPrimary }]}>
                  Pending policy found
                </Text>
                <StatusPill status="PENDING" />
              </View>
              <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>
                Resume an existing policy instead of creating a duplicate.
              </Text>
              {pendingFarmerPolicies.map((pending) => (
                <Button
                  key={pending.id}
                  variant="secondary"
                  onPress={() => resumePendingPolicy(pending)}
                >
                  <Text style={[theme.typography.button, { color: tokens.colors.primary }]}>
                    Resume {pending.policyNumber} · {formatCurrency(pending.totalAmount)}
                  </Text>
                </Button>
              ))}
            </View>
          </Card>
        ) : null}

        <PresetField
          label="Pump power"
          placeholder="Enter pump power"
          suffix="HP"
          value={powerHp}
          onChange={setPowerHp}
          presets={HP_PRESETS}
          presetSuffix="HP"
        />
        <PresetField
          label="Motor head"
          placeholder="Enter motor head"
          suffix="m"
          value={headMeters}
          onChange={setHeadMeters}
          presets={HEAD_PRESETS}
          presetSuffix="m"
        />

        {!isCompletingExisting ? (
          <View style={styles.content}>
            <Text style={[styles.groupLabel, { color: tokens.colors.textSecondary }]}>
              POLICY PLAN
            </Text>
            {plansQuery.isPending ? (
              <View style={styles.content}>
                <Skeleton height={72} />
                <Skeleton height={72} />
              </View>
            ) : plansQuery.isError ? (
              <View style={styles.content}>
                <ErrorMessage message="Policy plans are unavailable right now." />
                <Button
                  variant="secondary"
                  loading={plansQuery.isFetching}
                  loadingText="Loading plans…"
                  onPress={() => void plansQuery.refetch()}
                >
                  Retry plans
                </Button>
              </View>
            ) : plansQuery.data?.length ? (
              plansQuery.data.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  isSelected={selectedPlan?.id === plan.id}
                  onSelect={() => setSelectedPlan(plan)}
                />
              ))
            ) : (
              <EmptyState
                title="No active plans"
                description="Contact your administrator to make a plan available."
              />
            )}
          </View>
        ) : null}

        {!hasValidPower ? (
          <Text style={[styles.validationHint, { color: tokens.colors.warning }]}>
            Enter a pump power greater than zero.
          </Text>
        ) : null}
        {!hasValidHead ? (
          <Text style={[styles.validationHint, { color: tokens.colors.warning }]}>
            Enter a motor head greater than zero.
          </Text>
        ) : null}
        {!isCompletingExisting && !selectedPlan ? (
          <Text style={[styles.validationHint, { color: tokens.colors.warning }]}>
            Select a policy plan to continue.
          </Text>
        ) : null}

        <MutationError error={policyCreation.error} />
        <MutationError error={policyUpdate.error} />

        <Button
          disabled={!canCreatePolicy}
          loading={isSaving}
          loadingText="Saving policy…"
          onPress={startPolicy}
        >
          {isCompletingExisting ? 'Save pump details and continue' : 'Create policy and continue'}
        </Button>
      </View>
    </Section>
  );
}

type PresetFieldProps = {
  label: string;
  placeholder: string;
  suffix: string;
  value: string;
  onChange: (value: string) => void;
  presets: string[];
  presetSuffix: string;
};

function PresetField({
  label,
  placeholder,
  suffix,
  value,
  onChange,
  presets,
  presetSuffix,
}: PresetFieldProps) {
  const options = useMemo(
    () => presets.map((preset) => ({ value: preset, label: `${preset} ${presetSuffix}` })),
    [presetSuffix, presets],
  );

  return (
    <View style={styles.content}>
      <Field
        label={label}
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        suffix={suffix}
      />
      <FilterChips options={options} value={value} onChange={onChange} />
    </View>
  );
}

function PlanCard({
  plan,
  isSelected,
  onSelect,
}: {
  plan: NonNullable<WorkflowController['plansQuery']['data']>[number];
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { tokens } = useTheme();
  const total = plan.price * (1 + plan.gstPercentage / 100);

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      onPress={onSelect}
    >
      <Card variant={isSelected ? 'selected' : 'default'}>
        <View style={styles.planHeader}>
          <Text style={[styles.planName, { color: tokens.colors.textPrimary }]}>{plan.name}</Text>
          <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>{plan.durationMonths} months</Text>
        </View>
        {plan.description ? <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>{plan.description}</Text> : null}
        <View style={styles.planFooter}>
          <Text style={[styles.planPrice, { color: tokens.colors.primary }]}>{formatCurrency(total)}</Text>
          <Text style={[styles.secondary, { color: tokens.colors.textSecondary }]}>Includes {plan.gstPercentage}% GST</Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = {
  content: { gap: theme.spacing[3] },
  pendingHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: theme.spacing[2],
  },
  farmerName: { color: theme.colors.text.primary, ...theme.typography.label },
  secondary: { color: theme.colors.text.secondary, ...theme.typography.secondary },
  sectionTitle: { color: theme.colors.text.primary, ...theme.typography.heading },
  groupLabel: { color: theme.colors.text.secondary, ...theme.typography.caption, letterSpacing: 0.6 },
  validationHint: { color: theme.colors.warning.default, ...theme.typography.secondary },
  planHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: theme.spacing[3] },
  planName: { flex: 1, color: theme.colors.text.primary, ...theme.typography.label },
  planFooter: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: theme.spacing[2], marginTop: theme.spacing[3] },
  planPrice: { color: theme.colors.primary.dark, ...theme.typography.heading },
};
