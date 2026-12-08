import React from 'react';
import { View, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  IconArrowLeft,
  IconAdjustments,
  IconStar,
  IconSettings,
  IconLogout,
  IconChevronRight,
} from '@tabler/icons-react-native';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { ReputationCard } from '@/components/composed/ReputationCard';
import { useMe } from '@/hooks/useUser';
import { AuthService } from '@/services/auth';

interface MenuRowProps {
  icon: React.ComponentType<any>;
  label: string;
  onPress: () => void;
  danger?: boolean;
}

function MenuRow({ icon: Icon, label, onPress, danger }: MenuRowProps) {
  return (
    <TouchableOpacity onPress={onPress} className="flex-row items-center gap-md py-md">
      <View className="h-9 w-9 items-center justify-center rounded-lg bg-surface-subtle">
        <AppIcon Icon={Icon} size="sm" color={danger ? 'error' : 'muted'} />
      </View>
      <View className="flex-1">
        <AppText variant="body-md" color={danger ? 'error' : 'default'}>
          {label}
        </AppText>
      </View>
      {!danger && <AppIcon Icon={IconChevronRight} size="sm" color="muted" />}
    </TouchableOpacity>
  );
}

function initials(name?: string) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function ProfileHomeScreen() {
  const router = useRouter();
  const { data: meRes } = useMe();
  const user = meRes?.data;

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => AuthService.signOut(),
      },
    ]);
  };

  return (
    <AppScreen scroll>
      <View className="mb-lg flex-row items-center gap-md">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-surface-subtle"
        >
          <AppIcon Icon={IconArrowLeft} size="md" color="default" />
        </TouchableOpacity>
        <AppText variant="title-lg">Profile</AppText>
      </View>

      <View className="mb-lg flex-row items-center gap-md">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-surface-subtle">
          <AppText variant="title-sm" color="muted">
            {initials(user?.display_name)}
          </AppText>
        </View>
        <View className="flex-1">
          <AppText variant="title-sm">{user?.display_name ?? '—'}</AppText>
        </View>
      </View>

      <ReputationCard />

      <View className="mt-lg">
        <MenuRow
          icon={IconAdjustments}
          label="Preferences"
          onPress={() => router.push('/(tabs)/profile/preferences')}
        />
        <MenuRow
          icon={IconStar}
          label="Your Contributions"
          onPress={() => router.push('/(tabs)/profile/contributions')}
        />
        <MenuRow
          icon={IconSettings}
          label="Settings"
          onPress={() => router.push('/(tabs)/profile/settings')}
        />
      </View>

      <View className="mt-lg border-t border-surface-subtle pt-md">
        <MenuRow icon={IconLogout} label="Log out" onPress={handleLogout} danger />
      </View>
    </AppScreen>
  );
}
