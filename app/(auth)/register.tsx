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

const registerSchema = z.object({
  displayName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);
  const authError = useAuthStore((s) => s.authError);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      setApiError(null);
      await AuthService.signUp(data.email, data.password, data.displayName);
      // New signups go through onboarding once, before landing on Explore.
      router.replace('/(auth)/onboarding');
    } catch (error: any) {
      setApiError(error.message || 'Failed to create account. Please try again.');
    }
  };

  return (
    <AppScreen scroll keyboardAware padded>
      <View className="min-h-full flex-1 justify-center py-4xl">
        <View className="mb-3xl gap-sm">
          <AppText variant="display">Join Us</AppText>
          <AppText variant="body-lg" color="muted">
            Create an account to start saving your favorite spots.
          </AppText>
        </View>

        <View className="gap-2xl">
          {(apiError || authError) && (
            <View className="rounded-sm border border-error p-md">
              <AppText color="error" variant="body-sm">
                {apiError || authError}
              </AppText>
            </View>
          )}

          <Controller
            control={control}
            name="displayName"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Full Name"
                placeholder="John Doe"
                autoCapitalize="words"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.displayName?.message}
              />
            )}
          />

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
                placeholder="Create a password"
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
              Create Account
            </AppButton>
          </View>
        </View>

        <View className="mt-3xl flex-row justify-center gap-sm">
          <AppText color="muted">Already have an account?</AppText>
          <Link href="/(auth)/login">
            <AppText color="accent" variant="label-md">
              Sign in
            </AppText>
          </Link>
        </View>
      </View>
    </AppScreen>
  );
}
