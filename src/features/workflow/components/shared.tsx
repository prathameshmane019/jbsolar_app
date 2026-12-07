import { Heading, HStack, Text, VStack } from '@gluestack-ui/themed';
import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AlertCircleIcon, CheckIcon, CloseIcon } from '@/components/ui/icons';
import { getApiErrorMessage } from '@/lib/api';

import type { EvidenceState } from '../helpers';
import { styles } from '../workflow.styles';
import { useTheme } from '@/theme/ThemeProvider';

export function Section({
  title,
  subtitle,
  children,
}: PropsWithChildren<{ title: string; subtitle: string }>) {
  const { tokens } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeadingBlock}>
          <Heading size="md" style={[styles.sectionHeading, { color: tokens.colors.primary }]}>{title}</Heading>
          <Text style={[styles.sectionSubtitle, { color: tokens.colors.textSecondary }]}>{subtitle}</Text>
      </View>
        {children}
    </View>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.errorBox,
        {
          backgroundColor: tokens.colors.errorTint,
          borderColor: tokens.colors.error,
        },
      ]}
    >
      <HStack alignItems="flex-start" style={{ gap: 8 }}>
        <AlertCircleIcon size={16} color={tokens.colors.error} strokeWidth={1.8} />
        <Text
          accessibilityRole="alert"
          style={[styles.errorText, { color: tokens.colors.error }]}
        >
          {message}
        </Text>
      </HStack>
    </View>
  );
}

export function MutationError({ error }: { error: unknown }) {
  return error ? <ErrorMessage message={getApiErrorMessage(error)} /> : null;
}

export function AttachmentStatusRow({
  item,
  onRetry,
}: {
  item: NonNullable<EvidenceState>;
  onRetry: () => void;
}) {
  const { tokens } = useTheme();
  const isUploaded = item.status === 'uploaded';
  const isFailed = item.status === 'failed';

  return (
    <HStack
      style={[
        styles.attachmentRow,
        { gap: 8, backgroundColor: tokens.colors.surfaceSubtle },
      ]}
      alignItems="center"
    >
      <View
        style={[
          styles.statusMiniCircle,
          { backgroundColor: tokens.colors.status.neutral.background },
          isUploaded ? styles.statusMiniCircleSuccess : isFailed ? styles.statusMiniCircleError : {},
          isUploaded
            ? { backgroundColor: tokens.colors.status.active.background }
            : isFailed
              ? { backgroundColor: tokens.colors.status.failed.background }
              : null,
        ]}
      >
        {isUploaded ? (
          <CheckIcon size={12} color={tokens.colors.status.active.text} strokeWidth={1.8} />
        ) : isFailed ? (
          <CloseIcon size={12} color={tokens.colors.status.failed.text} strokeWidth={1.8} />
        ) : (
          <ActivityIndicator color={tokens.colors.primary} size="small" />
        )}
      </View>
      <VStack style={[styles.attachmentCopy, { gap: 4 }]}>
        <Text
          numberOfLines={1}
          style={[styles.attachmentName, { color: tokens.colors.textPrimary }]}
        >
          {item.name}
        </Text>
        <Text
          style={[
            styles.attachmentStatus,
            { color: isFailed ? tokens.colors.error : tokens.colors.textSecondary },
          ]}
        >
          {isUploaded
            ? 'Uploaded securely'
            : item.status === 'uploading'
              ? 'Uploading to cloud…'
              : item.error ?? 'Upload failed'}
        </Text>
      </VStack>
      {isFailed ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={[
            styles.retryPill,
            { backgroundColor: tokens.colors.status.failed.background },
          ]}
        >
          <Text style={[styles.retryText, { color: tokens.colors.status.failed.text }]}>Retry</Text>
        </Pressable>
      ) : null}
    </HStack>
  );
}
