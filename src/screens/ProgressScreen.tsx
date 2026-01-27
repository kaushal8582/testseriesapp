import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { PerformanceSummary } from '../types';
import * as userApi from '../api/user';
import { Ionicons } from '@expo/vector-icons';

export const ProgressScreen: React.FC = () => {
  const [performance, setPerformance] = useState<PerformanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const perfData = await userApi.getUserPerformance();
      setPerformance(perfData);
    } catch (error: any) {
      console.error('Failed to load performance:', error);
      setPerformance(null);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (loading) {
    return <Loading message="Loading progress..." />;
  }

  if (!performance) {
    return (
      <View style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />
        <View style={styles.emptyContainer}>
          <Ionicons name="stats-chart-outline" size={64} color={COLORS.textSecondary} />
          <Text style={styles.emptyText}>No progress data available</Text>
        </View>
      </View>
    );
  }

  const totalMarks = performance.totalQuestions || 0;
  const accuracy = typeof performance.accuracy === 'string' 
    ? parseFloat(performance.accuracy) 
    : (performance.accuracy || 0);
  const totalAttempted = performance.totalQuestionsAttempted || 0;
  const totalCorrect = performance.totalCorrect || 0;
  const totalWrong = performance.totalWrong || 0;
  const totalSkipped = performance.totalSkipped || 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Your Progress</Text>
          <Text style={styles.subtitle}>Track your performance and improvement</Text>
        </View>

        {/* Main Stats Cards - 2x2 Grid */}
        <View style={styles.statsGrid}>
          <Card style={styles.mainStatCard}>
            <View style={[styles.mainStatIconContainer, { backgroundColor: COLORS.primary + '15' }]}>
              <Ionicons name="trophy" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.mainStatValue}>{performance.totalScore || 0}</Text>
            <Text style={styles.mainStatLabel}>Total Score</Text>
          </Card>

          <Card style={styles.mainStatCard}>
            <View style={[styles.mainStatIconContainer, { backgroundColor: COLORS.secondary + '15' }]}>
              <Ionicons name="document-text" size={32} color={COLORS.secondary} />
            </View>
            <Text style={styles.mainStatValue}>{performance.totalTestsCompleted || 0}</Text>
            <Text style={styles.mainStatLabel}>Tests Completed</Text>
          </Card>

          <Card style={styles.mainStatCard}>
            <View style={[styles.mainStatIconContainer, { backgroundColor: COLORS.accent + '15' }]}>
              <Ionicons name="stats-chart" size={32} color={COLORS.accent} />
            </View>
            <Text style={styles.mainStatValue}>{accuracy.toFixed(1)}%</Text>
            <Text style={styles.mainStatLabel}>Accuracy</Text>
          </Card>

          <Card style={styles.mainStatCard}>
            <View style={[styles.mainStatIconContainer, { backgroundColor: COLORS.success + '15' }]}>
              <Ionicons name="checkmark-circle" size={32} color={COLORS.success} />
            </View>
            <Text style={styles.mainStatValue}>{performance.averageScore?.toFixed(1) || '0.0'}</Text>
            <Text style={styles.mainStatLabel}>Average Score</Text>
          </Card>
        </View>

        {/* Performance Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance Breakdown</Text>
          
          <View style={styles.performanceGrid}>
            <Card style={styles.performanceCard}>
              <View style={[styles.performanceIconCircle, { backgroundColor: COLORS.success + '20' }]}>
                <Ionicons name="checkmark-circle" size={28} color={COLORS.success} />
              </View>
              <Text style={styles.performanceValue}>{totalCorrect}</Text>
              <Text style={styles.performanceLabel}>Correct</Text>
            </Card>

            <Card style={styles.performanceCard}>
              <View style={[styles.performanceIconCircle, { backgroundColor: COLORS.error + '20' }]}>
                <Ionicons name="close-circle" size={28} color={COLORS.error} />
              </View>
              <Text style={styles.performanceValue}>{totalWrong}</Text>
              <Text style={styles.performanceLabel}>Wrong</Text>
            </Card>

            <Card style={styles.performanceCard}>
              <View style={[styles.performanceIconCircle, { backgroundColor: COLORS.warning + '20' }]}>
                <Ionicons name="remove-circle" size={28} color={COLORS.warning} />
              </View>
              <Text style={styles.performanceValue}>{totalSkipped}</Text>
              <Text style={styles.performanceLabel}>Skipped</Text>
            </Card>

            <Card style={styles.performanceCard}>
              <View style={[styles.performanceIconCircle, { backgroundColor: COLORS.primary + '20' }]}>
                <Ionicons name="play-circle" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.performanceValue}>{totalAttempted}</Text>
              <Text style={styles.performanceLabel}>Attempts</Text>
            </Card>
          </View>
        </View>

        {/* Additional Stats */}
        <View style={styles.section}>
          <Card style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <Ionicons name="information-circle" size={20} color={COLORS.primary} />
              <Text style={styles.detailCardTitle}>Additional Statistics</Text>
            </View>
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Total Questions</Text>
                <Text style={styles.detailValue}>{totalMarks}</Text>
              </View>
              <View style={styles.detailDivider} />
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Total Attempts</Text>
                <Text style={styles.detailValue}>{totalAttempted}</Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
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
    paddingBottom: SPACING.xl,
  },
  header: {
    padding: SPACING.lg,
    paddingTop: SPACING.lg + 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  mainStatCard: {
    width: '47%',
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: 0,
  },
  mainStatIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  mainStatValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  mainStatLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  performanceCard: {
    width: '47%',
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: 0,
  },
  performanceIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  performanceValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  performanceLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  detailCard: {
    marginHorizontal: 0,
    padding: SPACING.lg,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  detailCardTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
  },
  detailDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  detailLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  detailValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.primary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
});
