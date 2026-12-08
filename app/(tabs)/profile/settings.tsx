import React from 'react';
import { View, TouchableOpacity, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { IconArrowLeft } from '@tabler/icons-react-native';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppChip } from '@/components/primitives/AppChip';
import { Colors } from '@/constants/colors';
import { useAppTheme, type ThemeMode } from '@/context/ThemeContext';
import { usePreferences, useUpdatePreferences, useDeleteAccount, useMe } from '@/hooks/useUser';

const THEME_MODES: { label: string; value: ThemeMode }[] = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
];

function Divider() {
  return <View className="h-px bg-background" />;
}

// `rows` (not `children`) so a divider can be inserted between items
// programmatically — NativeWind can't reliably target ":last-child" the way
// web Tailwind can, since RN has no DOM for that pseudo-class to inspect.
function SettingsSection({ title, rows }: { title: string; rows: React.ReactNode[] }) {
  return (
    <View className="mb-lg">
      <View className="mb-xs px-xs">
        <AppText variant="label-sm" color="muted">
          {title.toUpperCase()}
        </AppText>
      </View>
      <View className="overflow-hidden rounded-xl bg-surface-subtle">
        {rows.map((row, i) => (
          <React.Fragment key={i}>
            {i > 0 && <Divider />}
            {row}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

function SettingsRow({
  label,
  control,
  onPress,
  danger,
}: {
  label: string;
  control: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper onPress={onPress} className="flex-row items-center justify-between px-md py-md">
      <AppText variant="body-md" color={danger ? 'error' : 'default'}>
        {label}
      </AppText>
      {control}
    </Wrapper>
  );
}

export default function ProfileSettingsScreen() {
  const router = useRouter();
  const { colorScheme, themeMode, setThemeMode } = useAppTheme();
  const palette = Colors[colorScheme];

  const { data: meRes } = useMe();
  const { data: prefsRes } = usePreferences();
  const updatePrefs = useUpdatePreferences();
  const deleteAccount = useDeleteAccount();

  const notificationsEnabled = prefsRes?.data?.notifications_enabled ?? true;

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This permanently deletes your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAccount.mutate(),
        },
      ],
    );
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
        <AppText variant="title-lg">Settings</AppText>
      </View>

      <SettingsSection
        title="Appearance"
        rows={[
          <View key="modes" className="flex-row gap-sm p-md">
            {THEME_MODES.map((mode) => (
              <AppChip
                key={mode.value}
                label={mode.label}
                variant="filter"
                active={themeMode === mode.value}
                onPress={() => setThemeMode(mode.value)}
              />
            ))}
          </View>,
        ]}
      />

      <SettingsSection
        title="Notifications"
        rows={[
          <SettingsRow
            key="push"
            label="Push notifications"
            control={
              <Switch
                value={notificationsEnabled}
                onValueChange={(value) => updatePrefs.mutate({ notifications_enabled: value })}
                trackColor={{ true: palette.primary, false: palette.outline }}
              />
            }
          />,
        ]}
      />

      <SettingsSection
        title="Account"
        rows={[
          <SettingsRow
            key="email"
            label="Email"
            control={
              <AppText variant="body-sm" color="muted">
                {meRes?.data?.email ?? '—'}
              </AppText>
            }
          />,
          <SettingsRow
            key="delete"
            label="Delete account"
            control={null}
            onPress={handleDeleteAccount}
            danger
          />,
        ]}
      />

      <SettingsSection
        title="About"
        rows={[
          <SettingsRow
            key="version"
            label="App version"
            control={
              <AppText variant="body-sm" color="muted">
                {Constants.expoConfig?.version ?? '—'}
              </AppText>
            }
          />,
        ]}
      />
    </AppScreen>
  );
}
