import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES } from '../constants';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
  style?: ViewStyle;
  color?: string;
  appName?: string; // Allow custom app name
}

export const Logo: React.FC<LogoProps> = ({ 
  size = 'medium', 
  showText = true,
  style,
  color = COLORS.primary,
  appName = 'ExamZen' // Default to ExamZen
}) => {
  const sizeMap = {
    small: 32,
    medium: 48,
    large: 72,
  };

  const fontSizeMap = {
    small: FONT_SIZES.md,
    medium: FONT_SIZES.xl,
    large: FONT_SIZES.xxxl,
  };

  const iconSizeMap = {
    small: 18,
    medium: 28,
    large: 42,
  };

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconContainer, { width: sizeMap[size], height: sizeMap[size] }]}>
        {/* Modern Logo Design: Book with Checkmark */}
        <View style={[styles.logoWrapper, { 
          width: sizeMap[size], 
          height: sizeMap[size],
          borderRadius: sizeMap[size] * 0.25,
        }]}>
          {/* Gradient-like effect with layered views */}
          <View style={[styles.logoBase, { 
            backgroundColor: color,
            width: sizeMap[size],
            height: sizeMap[size],
            borderRadius: sizeMap[size] * 0.25,
          }]}>
            {/* Book Icon */}
            <Ionicons 
              name="book" 
              size={iconSizeMap[size]} 
              color={COLORS.white}
              style={styles.bookIcon}
            />
            {/* Checkmark overlay */}
            <View style={[styles.checkmarkContainer, {
              width: sizeMap[size] * 0.5,
              height: sizeMap[size] * 0.5,
              borderRadius: sizeMap[size] * 0.25,
              backgroundColor: COLORS.secondary,
              bottom: -sizeMap[size] * 0.15,
              right: -sizeMap[size] * 0.15,
            }]}>
              <Ionicons 
                name="checkmark" 
                size={iconSizeMap[size] * 0.5} 
                color={COLORS.white}
              />
            </View>
          </View>
        </View>
      </View>
      {showText && (
        <View style={styles.textContainer}>
          <Text style={[styles.text, { fontSize: fontSizeMap[size], color }]}>
            {appName}
          </Text>
          <Text style={[styles.tagline, { fontSize: fontSizeMap[size] * 0.4 }]}>
            Master Your Exams
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 12,
    position: 'relative',
  },
  logoWrapper: {
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  logoBase: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  bookIcon: {
    zIndex: 2,
  },
  checkmarkContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  textContainer: {
    alignItems: 'flex-start',
  },
  text: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  tagline: {
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginTop: 2,
    letterSpacing: 0.5,
  },
});

