import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'text' | 'background' | 'backgroundElement' | 'backgroundSelected' | 'textSecondary';
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const { tokens } = useTheme();
  const colorMap = {
    text: tokens.colors.textPrimary,
    background: tokens.colors.surface,
    backgroundElement: tokens.colors.surfaceSubtle,
    backgroundSelected: tokens.colors.primaryPressed,
    textSecondary: tokens.colors.textSecondary,
  };

  return <View style={[{ backgroundColor: colorMap[type ?? 'background'] }, style]} {...otherProps} />;
}
