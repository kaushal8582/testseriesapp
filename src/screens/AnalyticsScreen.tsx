import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Ionicons } from '@expo/vector-icons';
import { apiClient } from '../api/client';
import { ApiResponse } from '../types';

interface AnalyticsData {
  totalEvents: number;
  eventsByType: Record<string, number>;
  dailyActivity: Record<string, number>;
  testCompletions: number;
  powerUpsUsed: number;
  achievementsUnlocked: number;
  levelUps: number;
  coinsEarned: number;
  coinsSpent: number;
}

export const AnalyticsScreen: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await apiClient.get<ApiResponse<AnalyticsData>>('/analytics/user');
      setAnalytics(response.data.data);
    } catch (error: any) {
      console.error('Failed to load analytics:', error);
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
    return <Loading message="Loading analytics..." />;
  }

  if (!analytics) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.emptyContainer}>
          <Ionicons name="analytics-outline" size={64} color={COLORS.textSecondary} />
          <Text style={styles.emptyText}>No analytics data available</Text>
        </View>
      </SafeAreaView>
    );
  }

  const dailyActivityEntries = Object.entries(analytics.dailyActivity || {})
    .sort(([a], [b]) => new Date(b).getTime() - new Date(a).getTime())
    .slice(0, 7);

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
            <Ionicons name="analytics" size={24} color="#EC4899" />
            <Text style={styles.title}>Analytics</Text>
          </View>
          <Text style={styles.subtitle}>Your detailed performance insights</Text>
        </View>

        {/* Summary Cards */}
        <View style={styles.section}>
          <View style={styles.summaryGrid}>
            <Card style={styles.summaryCard}>
              <Ionicons name="checkmark-circle" size={32} color={COLORS.secondary} />
              <Text style={styles.summaryValue}>{analytics.testCompletions || 0}</Text>
              <Text style={styles.summaryLabel}>Tests Completed</Text>
            </Card>

            <Card style={styles.summaryCard}>
              <Ionicons name="trophy" size={32} color={COLORS.accent} />
              <Text style={styles.summaryValue}>{analytics.achievementsUnlocked || 0}</Text>
              <Text style={styles.summaryLabel}>Achievements</Text>
            </Card>

            <Card style={styles.summaryCard}>
              <Ionicons name="flash" size={32} color={COLORS.primary} />
              <Text style={styles.summaryValue}>{analytics.powerUpsUsed || 0}</Text>
              <Text style={styles.summaryLabel}>Power Ups Used</Text>
            </Card>

            <Card style={styles.summaryCard}>
              <Ionicons name="trending-up" size={32} color={COLORS.success} />
              <Text style={styles.summaryValue}>{analytics.levelUps || 0}</Text>
              <Text style={styles.summaryLabel}>Level Ups</Text>
            </Card>
          </View>
        </View>

        {/* Coins Stats */}
        <View style={styles.section}>
          <Card style={styles.coinsCard}>
            <View style={styles.coinsHeader}>
              <Ionicons name="logo-bitcoin" size={24} color={COLORS.accent} />
              <Text style={styles.coinsTitle}>Coins Activity</Text>
            </View>
            <View style={styles.coinsRow}>
              <View style={styles.coinItem}>
                <Text style={styles.coinLabel}>Earned</Text>
                <Text style={[styles.coinValue, { color: COLORS.success }]}>
                  +{analytics.coinsEarned || 0}
                </Text>
              </View>
              <View style={styles.coinDivider} />
              <View style={styles.coinItem}>
                <Text style={styles.coinLabel}>Spent</Text>
                <Text style={[styles.coinValue, { color: COLORS.error }]}>
                  -{analytics.coinsSpent || 0}
                </Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Daily Activity */}
        {dailyActivityEntries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Activity (Last 7 Days)</Text>
            <Card style={styles.activityCard}>
              {dailyActivityEntries.map(([date, count]) => (
                <View key={date} style={styles.activityItem}>
                  <Text style={styles.activityDate}>
                    {new Date(date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                  <View style={styles.activityBarContainer}>
                    <View
                      style={[
                        styles.activityBar,
                        {
                          width: `${Math.min(100, (count / Math.max(...dailyActivityEntries.map(([, c]) => c))) * 100)}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.activityCount}>{count}</Text>
                </View>
              ))}
            </Card>
          </View>
        )}

        {/* Event Types */}
        {Object.keys(analytics.eventsByType || {}).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Event Types</Text>
            <Card style={styles.eventsCard}>
              {Object.entries(analytics.eventsByType).map(([type, count]) => (
                <View key={type} style={styles.eventItem}>
                  <Text style={styles.eventType}>{type.replace(/_/g, ' ').toUpperCase()}</Text>
                  <Text style={styles.eventCount}>{count}</Text>
                </View>
              ))}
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
    marginBottom: SPACING.xs,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  summaryCard: {
    width: '47%',
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: 0,
  },
  summaryValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  coinsCard: {
    padding: SPACING.lg,
    marginHorizontal: 0,
  },
  coinsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  coinsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  coinsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coinItem: {
    flex: 1,
    alignItems: 'center',
  },
  coinDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  coinLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  coinValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
  },
  activityCard: {
    padding: SPACING.lg,
    marginHorizontal: 0,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  activityDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    minWidth: 60,
  },
  activityBarContainer: {
    flex: 1,
    height: 20,
    backgroundColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  activityBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },
  activityCount: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    minWidth: 30,
    textAlign: 'right',
  },
  eventsCard: {
    padding: SPACING.lg,
    marginHorizontal: 0,
  },
  eventItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  eventType: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
  },
  eventCount: {
    fontSize: FONT_SIZES.md,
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
