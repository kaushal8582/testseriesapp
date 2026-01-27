import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';

interface StatBadgeProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string | number;
  label?: string;
  color?: string;
  size?: 'small' | 'medium' | 'large';
}

export const StatBadge: React.FC<StatBadgeProps> = ({
  icon,
  value,
  label,
  color = COLORS.primary,
  size = 'medium',
}) => {
  const iconSize = size === 'small' ? 14 : size === 'large' ? 20 : 16;
  const fontSize = size === 'small' ? FONT_SIZES.xs : size === 'large' ? FONT_SIZES.md : FONT_SIZES.sm;

  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={iconSize} color={color} />
      <View style={styles.textContainer}>
        <Text style={[styles.value, { fontSize, color }]}>{value}</Text>
        {label && <Text style={styles.label}>{label}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  textContainer: {
    flexDirection: 'column',
  },
  value: {
    fontWeight: '600',
    color: COLORS.text,
  },
  label: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
});
