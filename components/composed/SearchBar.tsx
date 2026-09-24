import { IconSearch, IconX } from '@tabler/icons-react-native';
import { Pressable } from 'react-native';

import { AppInput } from '@/components/primitives/AppInput';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search places…',
  onClear,
}: SearchBarProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <AppInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      returnKeyType="search"
      autoCorrect={false}
      autoCapitalize="none"
      leftIcon={<IconSearch size={18} color={palette.onSurfaceMuted} />}
      rightIcon={
        value.length > 0 ? (
          <Pressable onPress={handleClear} hitSlop={8}>
            <IconX size={16} color={palette.onSurfaceMuted} />
          </Pressable>
        ) : undefined
      }
    />
  );
}
