import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { PerformanceSummary } from '../types';
import * as userApi from '../api/user';
import { getCategoryMasteries, CategoryMastery } from '../api/category';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';

const { width } = Dimensions.get('window');

type NavigationProp = StackNavigationProp<RootStackParamList>;

export const ProgressScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [performance, setPerformance] = useState<PerformanceSummary | null>(null);
  const [studyStreak, setStudyStreak] = useState<{
    currentStreak: number;
    longestStreak: number;
    dailyGoal: number;
    completedToday: number;
    lastActivityDate: string | null;
  } | null>(null);
  const [categoryMasteries, setCategoryMasteries] = useState<CategoryMastery[]>([]);
  const [testAttempts, setTestAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [perfData, streakData, masteries, attempts] = await Promise.all([
        userApi.getUserPerformance().catch(() => null),
        userApi.getUserStudyStreak().catch(() => null),
        getCategoryMasteries().catch(() => []),
        userApi.getUserTestAttempts({ limit: 20 }).catch(() => ({ attempts: [] })),
      ]);

      setPerformance(perfData);
      setStudyStreak(streakData);
      setCategoryMasteries(masteries);
      setTestAttempts(Array.isArray(attempts) ? attempts : (attempts as any).attempts || []);
    } catch (error: any) {
      console.error('Failed to load performance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Calculate performance trends
  const calculateTrends = () => {
    if (testAttempts.length < 2) {
      return { recent: 0, previous: 0, change: 0 };
    }

    const sorted = [...testAttempts]
      .filter((a) => a.status === 'completed' && a.score !== undefined)
      .sort((a, b) => new Date(b.submittedAt || b.createdAt).getTime() - new Date(a.submittedAt || a.createdAt).getTime());

    const recentCount = Math.min(5, Math.floor(sorted.length / 2));
    const previousCount = Math.min(5, sorted.length - recentCount);

    const recent = sorted.slice(0, recentCount);
    const previous = sorted.slice(recentCount, recentCount + previousCount);

    const recentAvg =
      recent.length > 0
        ? recent.reduce((sum, a) => sum + (a.score || 0), 0) / recent.length
        : 0;
    const previousAvg =
      previous.length > 0
        ? previous.reduce((sum, a) => sum + (a.score || 0), 0) / previous.length
        : 0;

    const change = previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;

    return {
      recent: recentAvg,
      previous: previousAvg,
      change: change,
    };
  };

  const trends = calculateTrends();
  const accuracy = performance
    ? typeof performance.accuracy === 'string'
      ? parseFloat(performance.accuracy)
      : performance.accuracy || 0
    : 0;

  if (loading) {
    return <Loading message="Loading performance..." />;
  }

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
          <View style={styles.headerRow}>
            <Ionicons name="stats-chart" size={24} color={COLORS.primary} />
            <Text style={styles.title}>Performance Overview</Text>
          </View>
        </View>

        {/* Performance Overview - 4 Cards */}
        <View style={styles.section}>
          <View style={styles.statsGrid}>
            {/* Overall Accuracy */}
            <Card style={styles.overviewCard}>
              <View style={[styles.iconCircle, { backgroundColor: COLORS.primary }]}>
                <Ionicons name="checkmark-circle" size={32} color={COLORS.white} />
              </View>
              <Text style={styles.overviewValue}>{accuracy.toFixed(0)}%</Text>
              <Text style={styles.overviewLabel}>Overall Accuracy</Text>
            </Card>

            {/* Tests Completed */}
            <Card style={styles.overviewCard}>
              <View style={[styles.iconCircle, { backgroundColor: COLORS.secondary }]}>
                <Ionicons name="checkmark-circle" size={32} color={COLORS.white} />
              </View>
              <Text style={styles.overviewValue}>{performance?.totalTestsCompleted || 0}</Text>
              <Text style={styles.overviewLabel}>Tests Completed</Text>
            </Card>

            {/* Average Score */}
            <Card style={styles.overviewCard}>
              <View style={[styles.iconCircle, { backgroundColor: COLORS.accent }]}>
                <Ionicons name="trending-up" size={32} color={COLORS.white} />
              </View>
              <Text style={styles.overviewValue}>
                {performance?.averageScore?.toFixed(2) || '0.00'}
              </Text>
              <Text style={styles.overviewLabel}>Average Score</Text>
            </Card>

            {/* Study Streak */}
            <Card style={styles.overviewCard}>
              <View style={[styles.iconCircle, { backgroundColor: '#EF4444' }]}>
                <Ionicons name="flame" size={32} color={COLORS.white} />
              </View>
              <Text style={styles.overviewValue}>
                {studyStreak?.currentStreak || 0} {studyStreak?.currentStreak === 1 ? 'day' : 'days'}
              </Text>
              <Text style={styles.overviewLabel}>Study Streak</Text>
            </Card>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="flash" size={20} color={COLORS.accent} />
            <Text style={styles.sectionTitle}>Quick Actions</Text>
          </View>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => navigation.navigate('TestAttemptHistory')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: COLORS.primary + '20' }]}>
                <Ionicons name="time-outline" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.quickActionLabel}>Test History</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => navigation.navigate('Leaderboard')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: COLORS.accent + '20' }]}>
                <Ionicons name="trophy-outline" size={28} color={COLORS.accent} />
              </View>
              <Text style={styles.quickActionLabel}>Leaderboard</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => navigation.navigate('Achievements')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: COLORS.secondary + '20' }]}>
                <Ionicons name="medal-outline" size={28} color={COLORS.secondary} />
              </View>
              <Text style={styles.quickActionLabel}>Achievements</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => navigation.navigate('Analytics')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#EC4899' + '20' }]}>
                <Ionicons name="analytics-outline" size={28} color="#EC4899" />
              </View>
              <Text style={styles.quickActionLabel}>Analytics</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Performance Trends */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="trending-up" size={20} color={COLORS.accent} />
            <Text style={styles.sectionTitle}>Performance Trends</Text>
          </View>
          <Card style={styles.trendsCard}>
            <Text style={styles.trendsLabel}>Recent Average</Text>
            <View style={styles.trendsRow}>
              <Text style={styles.trendsValue}>{trends.recent.toFixed(1)}%</Text>
              <View style={styles.trendsComparison}>
                <Text style={styles.trendsDash}>-</Text>
                <Text style={styles.trendsPrevious}>{trends.previous.toFixed(1)}%</Text>
                <Text style={styles.trendsVs}>vs Previous</Text>
              </View>
            </View>
            {trends.change !== 0 && (
              <View style={styles.trendsChange}>
                <Ionicons
                  name={trends.change > 0 ? 'arrow-up' : 'arrow-down'}
                  size={16}
                  color={trends.change > 0 ? COLORS.success : COLORS.error}
                />
                <Text
                  style={[
                    styles.trendsChangeText,
                    { color: trends.change > 0 ? COLORS.success : COLORS.error },
                  ]}
                >
                  {Math.abs(trends.change).toFixed(1)}%
                </Text>
              </View>
            )}
          </Card>
        </View>

        {/* Category Performance */}
        {categoryMasteries.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="grid" size={20} color={COLORS.secondary} />
              <Text style={styles.sectionTitle}>Category Performance</Text>
            </View>
            <Card style={styles.categoryCard}>
              {categoryMasteries.map((mastery) => {
                const category = typeof mastery.categoryId === 'object' ? mastery.categoryId : null;
                const categoryName = category?.name || 'Unknown';
                const avgScore = mastery.averageScore || 0;
                const testCount = mastery.testsCompleted || 0;

                return (
                  <View key={mastery._id} style={styles.categoryItem}>
                    <View style={styles.categoryInfo}>
                      <Text style={styles.categoryName}>{categoryName}</Text>
                      <View style={styles.categoryStats}>
                        <Text style={styles.categoryPercentage}>{avgScore.toFixed(1)}%</Text>
                        <View style={styles.progressBarContainer}>
                          <View
                            style={[
                              styles.progressBar,
                              { width: `${Math.min(100, Math.max(0, avgScore))}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.categoryTests}>{testCount} tests</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
              <View style={styles.motivationalMessage}>
                <Ionicons name="bulb" size={24} color={COLORS.accent} />
                <Text style={styles.motivationalText}>
                  Keep practicing to improve your performance!
                </Text>
              </View>
            </Card>
          </View>
        )}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  overviewCard: {
    width: (width - SPACING.lg * 2 - SPACING.md) / 2,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: 0,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  overviewValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  overviewLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  quickActionCard: {
    width: (width - SPACING.lg * 2 - SPACING.md) / 2,
    padding: SPACING.lg,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: 0,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  quickActionLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
    textAlign: 'center',
  },
  trendsCard: {
    padding: SPACING.lg,
    marginHorizontal: 0,
  },
  trendsLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  trendsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  trendsValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  trendsComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  trendsDash: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textSecondary,
  },
  trendsPrevious: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textSecondary,
  },
  trendsVs: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  trendsChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  trendsChangeText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  categoryCard: {
    padding: SPACING.lg,
    marginHorizontal: 0,
  },
  categoryItem: {
    marginBottom: SPACING.md,
  },
  categoryInfo: {
    marginBottom: SPACING.sm,
  },
  categoryName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  categoryStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  categoryPercentage: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    minWidth: 50,
  },
  progressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  categoryTests: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    minWidth: 60,
    textAlign: 'right',
  },
  motivationalMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  motivationalText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
