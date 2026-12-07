import { TextField } from '@/components/ui';
import { forwardRef, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

export const Field = forwardRef<ComponentRef<typeof TextInput>, {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  suffix?: string;
  prefix?: string;
  helperText?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maskSensitive?: boolean;
}>(function Field({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType,
  suffix,
  prefix,
  helperText,
  autoCapitalize,
  maskSensitive,
}, ref) {
  return (
    <TextField
      ref={ref}
      label={label}
      placeholder={placeholder}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      suffix={suffix}
      prefix={prefix}
      helperText={helperText}
      autoCapitalize={autoCapitalize}
      maskSensitive={maskSensitive}
    />
  );
});
