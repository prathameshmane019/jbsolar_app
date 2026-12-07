import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  CameraIcon,
  CheckCircleIcon,
  SearchIcon,
  ZapIcon,
} from '@/components/ui/icons';
import { Card } from '@/components/ui';
import { theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

const steps = [
  {
    title: 'Farmer details',
    description: 'Find an existing farmer or register a new profile.',
    icon: SearchIcon,
  },
  {
    title: 'Pump set & plan',
    description: 'Add pump capacity and motor head, then select a policy plan.',
    icon: ZapIcon,
  },
  {
    title: 'Evidence',
    description: 'Capture the customer signature and pump installation photo.',
    icon: CameraIcon,
  },
  {
    title: 'Payment & policy',
    description: 'Complete payment verification to activate the policy and generate its invoice.',
    icon: CheckCircleIcon,
  },
];

export function WorkflowOverview() {
  const [expanded, setExpanded] = useState(false);
  const { tokens } = useTheme();

  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? 'Hide registration steps' : 'Show registration steps'}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <View style={styles.titleGroup}>
          <Text style={[styles.title, { color: tokens.colors.textPrimary }]}>
            Registration steps
          </Text>
          <Text style={[styles.subtitle, { color: tokens.colors.textSecondary }]}>
            A quick guide to the process
          </Text>
        </View>
        <Text style={[styles.toggle, { color: tokens.colors.primary }]}>
          {expanded ? 'Hide' : 'View steps'}
        </Text>
      </Pressable>

      {expanded ? (
        <View style={styles.steps}>
          {steps.map((step, index) => {
            const StepIcon = step.icon;
            return (
              <View key={step.title} style={styles.row}>
                <View style={[styles.iconWrap, { backgroundColor: tokens.colors.primaryTint }]}>
                  <StepIcon size={17} color={tokens.colors.primary} strokeWidth={1.8} />
                </View>
                <View style={styles.copy}>
                  <Text style={[styles.stepTitle, { color: tokens.colors.textPrimary }]}>
                    {index + 1}. {step.title}
                  </Text>
                  <Text style={[styles.description, { color: tokens.colors.textSecondary }]}>
                    {step.description}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing[3] },
  trigger: {
    minHeight: theme.size.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[3],
  },
  pressed: { opacity: theme.opacity.pressed },
  titleGroup: { flex: 1, gap: theme.spacing[1] },
  title: { ...theme.typography.label, fontWeight: '600' },
  subtitle: { ...theme.typography.secondary },
  toggle: { ...theme.typography.label, fontWeight: '600' },
  steps: { gap: theme.spacing[4], marginTop: theme.spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3] },
  iconWrap: {
    width: theme.size.touchTarget,
    height: theme.size.touchTarget,
    borderRadius: theme.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: theme.spacing[1] },
  stepTitle: { ...theme.typography.label },
  description: { ...theme.typography.secondary },
});
