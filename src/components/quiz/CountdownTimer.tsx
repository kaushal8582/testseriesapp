import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { Ionicons } from '@expo/vector-icons';

interface CountdownTimerProps {
  minutes: number;
  seconds: number;
  isRed?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({ minutes, seconds, isRed = false }) => {
  const formattedMinutes = minutes.toString().padStart(2, '0');
  const formattedSeconds = seconds.toString().padStart(2, '0');
  const timeString = `${formattedMinutes}:${formattedSeconds}`;

  return (
    <View style={styles.container}>
      <Ionicons 
        name="time-outline" 
        size={20} 
        color={isRed ? COLORS.error : COLORS.textSecondary} 
      />
      <Text style={[styles.timer, isRed && styles.timerRed]}>
        {timeString}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  timer: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  timerRed: {
    color: COLORS.error,
  },
});
