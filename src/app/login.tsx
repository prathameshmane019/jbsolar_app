import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { Banner, Button, TextField } from '@/components/ui';
import { EyeIcon, EyeOffIcon } from '@/components/ui/icons';
import { getApiErrorMessage, loginAgent } from '@/lib/api';
import { theme } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/auth-store';

const loginSchema = z.object({
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { tokens } = useTheme();
  const { t } = useTranslation(['common', 'auth']);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { mobile: '', password: '' },
  });

  const loginMutation = useMutation({
    mutationFn: loginAgent,
    onSuccess: async (session) => {
      if (session.role !== 'VENDOR_AGENT') {
        setError('root.serverError', {
          type: 'server',
          message: 'This account is not registered as a vendor agent.',
        });
        return;
      }

      try {
        await setSession(session);
        router.replace('/dashboard');
      } catch (error) {
        setError('root.serverError', {
          type: 'server',
          message: getApiErrorMessage(error),
        });
      }
    },
    onError: (error) => {
      setError('root.serverError', {
        type: 'server',
        message: getApiErrorMessage(error),
      });
    },
  });

  const submit = handleSubmit(({ mobile, password }) => {
    loginMutation.mutate({ mobile: mobile.trim(), password });
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: tokens.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { backgroundColor: tokens.colors.background },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <View style={[styles.brandPanel, { backgroundColor: tokens.colors.primaryPressed }]}>
              <Image
                accessibilityLabel="JB Solar Solutions LLP"
                source={require('../../public/jb-solar-logo-transparent.png')}
                resizeMode="contain"
                style={styles.logo}
              />
            </View>

            <View style={styles.headingBlock}>
              <Text style={[styles.eyebrow, { color: tokens.colors.primary }]}>JB SOLAR OPERATIONS</Text>
              <Text style={[styles.heading, { color: tokens.colors.textPrimary }]}>{t('auth:workspace')}</Text>
              <Text style={[styles.description, { color: tokens.colors.textSecondary }]}>{t('auth:workspaceDescription')}</Text>
            </View>


            <View style={styles.form}>
              <Controller
                control={control}
                name="mobile"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    label={t('auth:registeredMobile')}
                    placeholder="+91 98765 43210"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="phone-pad"
                    maxLength={10}
                    returnKeyType="next"
                    blurOnSubmit={false}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    error={errors.mobile?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextField
                    ref={passwordRef}
                    label={t('auth:password')}
                    placeholder="Enter your password"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry={!showPassword}
                    autoComplete="current-password"
                    textContentType="password"
                    error={errors.password?.message}
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={() => void submit()}
                    trailing={
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                        onPress={() => setShowPassword((visible) => !visible)}
                        style={styles.passwordToggle}
                      >
                        {showPassword
                          ? <EyeOffIcon size={20} color={tokens.colors.textSecondary} strokeWidth={1.8} />
                          : <EyeIcon size={20} color={tokens.colors.textSecondary} strokeWidth={1.8} />}
                      </Pressable>
                    }
                  />
                )}
              />

              {errors.root?.serverError?.message ? (
                <Banner tone="error">{errors.root.serverError.message}</Banner>
              ) : null}

              <Button
                onPress={() => void submit()}
                loading={loginMutation.isPending}
                loadingText="Signing in…"
                accessibilityLabel="Sign in"
              >
                {t('auth:signIn')}
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.surface.subtle },
  keyboard: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: theme.spacing[4] },
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: theme.spacing[6] },
  brandPanel: {
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[4],
    backgroundColor: theme.colors.primary.dark,
    borderRadius: theme.radius.surface,
  },
  logo: { width: '100%', height: 100 },
  headingBlock: { gap: theme.spacing[2] },
  eyebrow: {
    color: theme.colors.primary.dark,
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  heading: { color: theme.colors.text.primary, ...theme.typography.title },
  description: { color: theme.colors.text.secondary, ...theme.typography.body },
  form: { gap: theme.spacing[4] },
  passwordToggle: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
