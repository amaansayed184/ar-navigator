import React, { useState } from 'react';
import { View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppInput } from '@/components/primitives/AppInput';
import { AppButton } from '@/components/primitives/AppButton';
import { AuthService } from '@/services/auth';
import { useAuthStore } from '@/store/authStore';

const loginSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);
  const authError = useAuthStore((s) => s.authError);
  const [isRetrying, setIsRetrying] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setApiError(null);
      await AuthService.signIn(data.email, data.password);
      router.replace('/(tabs)');
    } catch (error: any) {
      setApiError(error.message || 'Failed to sign in. Please try again.');
    }
  };

  return (
    <AppScreen scroll keyboardAware padded>
      <View className="min-h-full flex-1 justify-center py-4xl">
        <View className="mb-3xl gap-sm">
          <AppText variant="display">Welcome back</AppText>
          <AppText variant="body-lg" color="muted">
            Sign in to discover your next adventure.
          </AppText>
        </View>

        <View className="gap-2xl">
          {(apiError || authError) && (
            <View className="rounded-sm border border-error p-md">
              <AppText color="error" variant="body-sm">
                {apiError || authError}
              </AppText>
              {authError && (
                <AppButton
                  variant="secondary"
                  size="sm"
                  loading={isRetrying}
                  onPress={async () => {
                    setApiError(null);
                    setIsRetrying(true);
                    try {
                      await AuthService.retrySession();
                    } finally {
                      setIsRetrying(false);
                    }
                  }}
                >
                  Retry connection
                </AppButton>
              )}
            </View>
          )}

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Email"
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Password"
                placeholder="Enter your password"
                secure
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.password?.message}
              />
            )}
          />

          <View className="mt-sm">
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              onPress={() => handleSubmit(onSubmit)()}
            >
              Sign In
            </AppButton>
          </View>
        </View>

        <View className="mt-3xl flex-row justify-center gap-sm">
          <AppText color="muted">Don&apos;t have an account?</AppText>
          <Link href="/(auth)/register">
            <AppText color="accent" variant="label-md">
              Create one
            </AppText>
          </Link>
        </View>
      </View>
    </AppScreen>
  );
}
