import React from 'react';
import { Text, type TextProps } from 'react-native';

export type TextVariant =
  | 'display'
  | 'title-lg'
  | 'title-md'
  | 'title-sm'
  | 'body-lg'
  | 'body-md'
  | 'body-sm'
  | 'label-md'
  | 'label-sm';

export type TextColor = 'default' | 'muted' | 'accent' | 'inverse' | 'error' | 'success';
export type TextAlign = 'left' | 'center' | 'right';

const variantClass: Record<TextVariant, string> = {
  display: 'text-display font-display',
  'title-lg': 'text-title-lg font-display',
  'title-md': 'text-title-md font-display',
  'title-sm': 'text-title-sm font-display',
  'body-lg': 'text-body-lg font-body',
  'body-md': 'text-body-md font-body',
  'body-sm': 'text-body-sm font-body',
  'label-md': 'text-label-md font-body',
  'label-sm': 'text-label-sm font-body',
};

const colorClass: Record<TextColor, string> = {
  default: 'text-on-surface',
  muted: 'text-on-surface-muted',
  accent: 'text-primary',
  inverse: 'text-on-primary', // using on-primary for inverse (or background depending on context)
  error: 'text-error',
  success: 'text-success',
};

const alignClass: Record<TextAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

// Intentionally omitting 'style' and 'className' to prevent style prop leakage as per Phase 2 rules
export interface AppTextProps extends Omit<TextProps, 'style' | 'className'> {
  variant?: TextVariant;
  color?: TextColor;
  align?: TextAlign;
}

export function AppText({
  variant = 'body-md',
  color = 'default',
  align = 'left',
  children,
  ...props
}: AppTextProps) {
  return (
    <Text
      className={`${variantClass[variant]} ${colorClass[color]} ${alignClass[align]}`}
      {...props}
    >
      {children}
    </Text>
  );
}
