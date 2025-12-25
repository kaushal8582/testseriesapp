import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../constants';

interface BadgeProps {
  label: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'default';
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'default', style }) => {
  const getBadgeStyle = () => {
    const baseStyle = [styles.badge];
    
    switch (variant) {
      case 'success':
        baseStyle.push(styles.success);
        break;
      case 'warning':
        baseStyle.push(styles.warning);
        break;
      case 'error':
        baseStyle.push(styles.error);
        break;
      case 'info':
        baseStyle.push(styles.info);
        break;
      default:
        baseStyle.push(styles.default);
    }

    if (style) {
      baseStyle.push(style);
    }

    return baseStyle;
  };

  const getTextStyle = () => {
    const baseStyle = [styles.text];
    
    if (variant === 'default') {
      baseStyle.push(styles.defaultText);
    }

    return baseStyle;
  };

  return (
    <View style={getBadgeStyle()}>
      <Text style={getTextStyle()}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  success: {
    backgroundColor: COLORS.success + '20',
  },
  warning: {
    backgroundColor: COLORS.warning + '20',
  },
  error: {
    backgroundColor: COLORS.error + '20',
  },
  info: {
    backgroundColor: COLORS.info + '20',
  },
  default: {
    backgroundColor: COLORS.border,
  },
  text: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.text,
  },
  defaultText: {
    color: COLORS.textSecondary,
  },
});

