import { Tabs } from 'expo-router';
import { Text, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FarmersIcon, HomeIcon, PolicyIcon, UserIcon } from '@/components/ui/icons';
import { theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';

export default function AgentTabsLayout() {
  const { tokens } = useTheme();
  const { t } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const iconWrapSize = {
    width: tokens.size.touchTarget,
    height: tokens.spacing[6],
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.colors.primary,
        tabBarInactiveTintColor: tokens.colors.textSecondary,
        tabBarStyle: {
          height: tokens.size.control + tokens.spacing[1] + insets.bottom,
          paddingBottom: insets.bottom + tokens.spacing[2],
          backgroundColor: tokens.colors.surface,
          borderTopColor: tokens.colors.border,
          borderTopWidth: 1,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarItemStyle: {
          minHeight: tokens.size.touchTarget,
        },
        tabBarLabel: ({ color, focused, children }) => (
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.tabLabel,
              { color, fontWeight: focused ? '700' : '500' },
            ]}
          >
            {children}
          </Text>
        ),
        tabBarIconStyle: {
          marginTop: tokens.spacing[1],
        },
        sceneStyle: { backgroundColor: tokens.colors.background },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: t('home'),
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                iconWrapSize,
                focused && { backgroundColor: tokens.colors.primaryTint },
              ]}
            >
              <HomeIcon size={tokens.size.icon} color={color} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="farmers/index"
        options={{
          title: t('farmers'),
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                iconWrapSize,
                focused && { backgroundColor: tokens.colors.primaryTint },
              ]}
            >
              <FarmersIcon size={tokens.size.icon} color={color} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="policies"
        options={{
          title: t('policies'),
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                iconWrapSize,
                focused && { backgroundColor: tokens.colors.primaryTint },
              ]}
            >
              <PolicyIcon size={tokens.size.icon} color={color} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('profile'),
          tabBarIcon: ({ color, focused }) => (
            <View
              style={[
                styles.iconWrap,
                iconWrapSize,
                focused && { backgroundColor: tokens.colors.primaryTint },
              ]}
            >
              <UserIcon size={tokens.size.icon} color={color} strokeWidth={focused ? 2 : 1.8} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.control,
  },
  tabLabel: {
    ...theme.typography.caption,
    includeFontPadding: false,
    maxWidth: '100%',
    textAlign: 'center',
  },
});
