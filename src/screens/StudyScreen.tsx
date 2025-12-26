import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { StudyTimer } from '../components/StudyTimer';
import { Logo } from '../components/Logo';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Ionicons } from '@expo/vector-icons';

export const StudyScreen: React.FC = () => {
  const [selectedTimer, setSelectedTimer] = useState<25 | 45 | 60>(25);

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.header}>
        <Logo size="medium" showText={true} />
        <Text style={styles.subtitle}>Focus & Study Better</Text>
      </View>

      {/* Study Timer Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="timer-outline" size={24} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Pomodoro Timer</Text>
        </View>
        
        <View style={styles.timerOptions}>
          <TouchableOpacity
            style={[styles.timerOption, selectedTimer === 25 && styles.timerOptionActive]}
            onPress={() => setSelectedTimer(25)}
          >
            <Text style={[styles.timerOptionText, selectedTimer === 25 && styles.timerOptionTextActive]}>
              25 min
            </Text>
            <Text style={styles.timerOptionLabel}>Focus</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.timerOption, selectedTimer === 45 && styles.timerOptionActive]}
            onPress={() => setSelectedTimer(45)}
          >
            <Text style={[styles.timerOptionText, selectedTimer === 45 && styles.timerOptionTextActive]}>
              45 min
            </Text>
            <Text style={styles.timerOptionLabel}>Deep Work</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.timerOption, selectedTimer === 60 && styles.timerOptionActive]}
            onPress={() => setSelectedTimer(60)}
          >
            <Text style={[styles.timerOptionText, selectedTimer === 60 && styles.timerOptionTextActive]}>
              60 min
            </Text>
            <Text style={styles.timerOptionLabel}>Extended</Text>
          </TouchableOpacity>
        </View>

        <StudyTimer initialMinutes={selectedTimer} />
      </View>

      {/* Study Tips */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="bulb-outline" size={24} color={COLORS.accent} />
          <Text style={styles.sectionTitle}>Study Tips</Text>
        </View>
        
        <View style={styles.tipsContainer}>
          <View style={styles.tipCard}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.secondary} />
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Take Regular Breaks</Text>
              <Text style={styles.tipText}>After each study session, take a 5-10 minute break to recharge.</Text>
            </View>
          </View>
          
          <View style={styles.tipCard}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.secondary} />
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Stay Hydrated</Text>
              <Text style={styles.tipText}>Keep water nearby and drink regularly to maintain focus.</Text>
            </View>
          </View>
          
          <View style={styles.tipCard}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.secondary} />
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Review Regularly</Text>
              <Text style={styles.tipText}>Review your mistakes and learn from them to improve.</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Motivational Quote */}
      <View style={styles.section}>
        <View style={styles.quoteCard}>
          <Ionicons name="chatbubble-ellipses-outline" size={32} color={COLORS.primary} />
          <Text style={styles.quoteText}>
            "Success is the sum of small efforts repeated day in and day out."
          </Text>
          <Text style={styles.quoteAuthor}>— Robert Collier</Text>
        </View>
      </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    padding: SPACING.lg,
    paddingTop: SPACING.lg,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  section: {
    padding: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  timerOptions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  timerOption: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 12,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  timerOptionActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  timerOptionText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  timerOptionTextActive: {
    color: COLORS.white,
  },
  timerOptionLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  tipsContainer: {
    gap: SPACING.md,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: SPACING.md,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  tipText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  quoteCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  quoteText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: SPACING.md,
    lineHeight: 24,
  },
  quoteAuthor: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    fontWeight: '500',
  },
});

