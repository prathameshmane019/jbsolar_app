import { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { formatDate, theme } from '@/theme';

import { SearchBar, Sheet } from './primitives';

const colors = theme.colors;

export type SelectOption = {
  label: string;
  value: string;
};

export function Select({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchable = false,
}: {
  label: string;
  value?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return normalized
      ? options.filter((option) => option.label.toLocaleLowerCase().includes(normalized))
      : options;
  }, [options, query]);

  const close = () => {
    setVisible(false);
    setQuery('');
  };

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
          onPress={() => setVisible(true)}
          style={styles.selectTrigger}
        >
          <Text numberOfLines={1} style={[styles.selectValue, !selected && styles.placeholder]}>
            {selected?.label ?? placeholder}
          </Text>
          <Text style={styles.chevron}>⌄</Text>
        </Pressable>
      </View>
      <Sheet visible={visible} onDismiss={close}>
        <Text style={styles.sheetTitle}>{label}</Text>
        {searchable ? (
          <SearchBar value={query} onChangeText={setQuery} onClear={() => setQuery('')} placeholder="Search options" />
        ) : null}
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.options}>
          {filteredOptions.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: option.value === value }}
              onPress={() => {
                onChange(option.value);
                close();
              }}
              style={styles.option}
            >
              <Text style={styles.optionText}>{option.label}</Text>
            </Pressable>
          ))}
          {filteredOptions.length === 0 ? <Text style={styles.noOptions}>No matching options.</Text> : null}
        </ScrollView>
      </Sheet>
    </>
  );
}

const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = 'Select date',
}: {
  label: string;
  value?: string;
  onChange: (date: string) => void;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const initialDate = value ? new Date(`${value}T00:00:00`) : new Date();
  const [shownMonth, setShownMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(shownMonth);
  const firstDay = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), 1).getDay();
  const dayCount = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 0).getDate();
  const days: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ];

  const moveMonth = (amount: number) => {
    setShownMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? formatDate(value) : placeholder}`}
          onPress={() => setVisible(true)}
          style={styles.selectTrigger}
        >
          <Text style={[styles.selectValue, !value && styles.placeholder]}>
            {value ? formatDate(value) : placeholder}
          </Text>
        </Pressable>
      </View>
      <Sheet visible={visible} onDismiss={() => setVisible(false)}>
        <View style={styles.monthHeader}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => moveMonth(-1)} style={styles.monthButton}>
            <Text style={styles.monthArrow}>‹</Text>
          </Pressable>
          <Text style={styles.monthTitle}>{monthLabel}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => moveMonth(1)} style={styles.monthButton}>
            <Text style={styles.monthArrow}>›</Text>
          </Pressable>
        </View>
        <View style={styles.calendarGrid}>
          {weekdays.map((day, index) => (
            <Text key={`${day}-${index}`} style={styles.weekday}>{day}</Text>
          ))}
          {days.map((day, index) => {
            if (day === null) return <View key={`empty-${index}`} style={styles.calendarCell} />;
            const date = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), day);
            const dateValue = toLocalIsoDate(date);
            const selected = value === dateValue;
            return (
              <Pressable
                key={dateValue}
                accessibilityRole="button"
                accessibilityLabel={formatDate(dateValue)}
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange(dateValue);
                  setVisible(false);
                }}
                style={[styles.calendarCell, selected && styles.calendarCellSelected]}
              >
                <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{day}</Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

export function DocumentUpload({
  label,
  fileName,
  previewUri,
  status = 'idle',
  error,
  progress,
  onSelect,
  onRetry,
}: {
  label: string;
  fileName?: string;
  previewUri?: string;
  status?: 'idle' | 'uploading' | 'uploaded' | 'failed';
  error?: string;
  progress?: number;
  onSelect: () => void;
  onRetry?: () => void;
}) {
  const uploading = status === 'uploading';
  return (
    <View style={styles.upload}>
      <Text style={styles.label}>{label}</Text>
      {previewUri ? <Image accessibilityLabel={`${label} preview`} source={{ uri: previewUri }} style={styles.preview} /> : null}
      {fileName ? <Text numberOfLines={1} style={styles.fileName}>{fileName}</Text> : null}
      {uploading ? (
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: progress ?? 0 }} style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, progress ?? 0))}%` }]} />
        </View>
      ) : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={uploading}
        onPress={status === 'failed' && onRetry ? onRetry : onSelect}
        style={styles.uploadButton}
      >
        <Text style={styles.uploadButtonText}>
          {uploading ? 'Uploading…' : status === 'failed' ? 'Retry upload' : fileName ? 'Replace file' : 'Select file'}
        </Text>
      </Pressable>
      {status === 'uploaded' ? <Text style={styles.uploaded}>Uploaded</Text> : null}
    </View>
  );
}

const styles = {
  field: { gap: theme.spacing[1] },
  label: { color: colors.text.body, ...theme.typography.label },
  selectTrigger: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: theme.spacing[3],
    borderWidth: 1,
    borderColor: colors.border.input,
    borderRadius: theme.radius.control,
    backgroundColor: colors.surface.default,
  },
  selectValue: { flex: 1, color: colors.text.primary, ...theme.typography.body },
  placeholder: { color: colors.text.muted },
  chevron: { color: colors.text.secondary, fontSize: 20 },
  sheetTitle: { color: colors.text.primary, ...theme.typography.heading },
  options: { maxHeight: 360 },
  option: { minHeight: 48, justifyContent: 'center' as const, borderBottomWidth: 1, borderBottomColor: colors.border.divider },
  optionText: { color: colors.text.body, ...theme.typography.body },
  noOptions: { color: colors.text.secondary, paddingVertical: theme.spacing[4], ...theme.typography.secondary },
  monthHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  monthButton: { width: 48, height: 48, alignItems: 'center' as const, justifyContent: 'center' as const },
  monthArrow: { color: colors.primary.dark, fontSize: 28 },
  monthTitle: { color: colors.text.primary, ...theme.typography.heading },
  calendarGrid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const },
  weekday: { width: '14.2857%' as const, textAlign: 'center' as const, color: colors.text.secondary, paddingVertical: theme.spacing[2], ...theme.typography.caption },
  calendarCell: { width: '14.2857%' as const, height: 44, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: theme.radius.pill },
  calendarCellSelected: { backgroundColor: colors.primary.main },
  dayText: { color: colors.text.body, ...theme.typography.secondary },
  dayTextSelected: { color: colors.surface.default },
  upload: { gap: theme.spacing[2], padding: theme.spacing[3], borderWidth: 1, borderColor: colors.border.default, borderRadius: theme.radius.surface },
  preview: { width: '100%' as const, height: 180, borderRadius: theme.radius.control, backgroundColor: colors.surface.subtle },
  fileName: { color: colors.text.body, ...theme.typography.secondary },
  progressTrack: { height: 4, overflow: 'hidden' as const, borderRadius: theme.radius.pill, backgroundColor: colors.primary.tint },
  progressFill: { height: '100%' as const, backgroundColor: colors.primary.main },
  error: { color: colors.error.default, ...theme.typography.caption },
  uploadButton: { minHeight: 44, justifyContent: 'center' as const, alignItems: 'center' as const, borderWidth: 1, borderColor: colors.border.default, borderRadius: theme.radius.control },
  uploadButtonText: { color: colors.primary.dark, ...theme.typography.secondary, fontWeight: '500' as const },
  uploaded: { color: colors.status.active.text, ...theme.typography.caption },
};
