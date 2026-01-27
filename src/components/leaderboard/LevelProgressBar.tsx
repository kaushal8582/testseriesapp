import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';

interface LevelProgressBarProps {
  level: number;
  currentXP: number;
  xpForNextLevel: number;
  showLabel?: boolean;
  size?: 'small' | 'medium';
}

export const LevelProgressBar: React.FC<LevelProgressBarProps> = ({
  level,
  currentXP,
  xpForNextLevel,
  showLabel = true,
  size = 'medium',
}) => {
  const progressPercentage = xpForNextLevel > 0 
    ? Math.min(100, Math.max(0, (currentXP / xpForNextLevel) * 100))
    : 0;

  const height = size === 'small' ? 4 : 6;
  const fontSize = size === 'small' ? FONT_SIZES.xs : FONT_SIZES.sm;

  return (
    <View style={styles.container}>
      {showLabel && (
        <View style={styles.labelRow}>
          <Text style={[styles.levelText, { fontSize }]}>Level {level}</Text>
          <Text style={[styles.xpText, { fontSize }]}>
            {currentXP} / {xpForNextLevel} XP
          </Text>
        </View>
      )}
      <View style={[styles.progressContainer, { height }]}>
        <View 
          style={[
            styles.progressBar, 
            { 
              width: `${progressPercentage}%`,
              height,
            }
          ]} 
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  levelText: {
    fontWeight: '600',
    color: COLORS.text,
  },
  xpText: {
    color: COLORS.textSecondary,
  },
  progressContainer: {
    width: '100%',
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
});
