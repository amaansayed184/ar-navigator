import React, { useState } from 'react';
import { View, Pressable, LayoutAnimation } from 'react-native';
import { IconChevronDown, IconChevronUp } from '@tabler/icons-react-native';
import { AppText } from './AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';

// LayoutAnimation is enabled by default in iOS and some newer Android architectures.
// We omit the experimental android flage here to suppress the React Native New Architecture Warning.

interface AppAccordionProps {
  title: React.ReactNode | string;
  children: React.ReactNode;
  initialExpanded?: boolean;
}

export function AppAccordion({ title, children, initialExpanded = false }: AppAccordionProps) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View className="overflow-hidden rounded-xl bg-surface-subtle">
      <Pressable
        onPress={toggleExpand}
        className="flex-row items-center justify-between p-4 active:opacity-70"
      >
        <View className="flex-1">
          {typeof title === 'string' ? <AppText variant="body-lg">{title}</AppText> : title}
        </View>
        <View className="ml-2">
          {expanded ? (
            <IconChevronUp size={20} color={palette.onSurfaceMuted} />
          ) : (
            <IconChevronDown size={20} color={palette.onSurfaceMuted} />
          )}
        </View>
      </Pressable>
      {expanded && <View className="px-4 pb-4 pt-1">{children}</View>}
    </View>
  );
}
