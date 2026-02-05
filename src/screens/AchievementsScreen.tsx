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
import { getAchievements, Achievement, UserAchievement } from '../api/gamification';

export const AchievementsScreen: React.FC = () => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getAchievements();
      setAchievements(data.achievements || []);
      setUserAchievements(data.userAchievements || []);
    } catch (error: any) {
      console.error('Failed to load achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const isUnlocked = (achievementId: string) => {
    return userAchievements.some(
      (ua) => (typeof ua.achievementId === 'string' ? ua.achievementId : ua.achievementId._id) === achievementId && ua.isUnlocked
    );
  };

  const getProgress = (achievementId: string) => {
    const userAchievement = userAchievements.find(
      (ua) => (typeof ua.achievementId === 'string' ? ua.achievementId : ua.achievementId._id) === achievementId
    );
    return userAchievement?.progress || 0;
  };

  if (loading) {
    return <Loading message="Loading achievements..." />;
  }

  const unlockedCount = userAchievements.filter((ua) => ua.isUnlocked).length;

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
            <Ionicons name="medal" size={24} color={COLORS.secondary} />
            <Text style={styles.title}>Achievements</Text>
          </View>
          <Text style={styles.subtitle}>
            {unlockedCount} of {achievements.length} unlocked
          </Text>
        </View>

        {/* Achievements List */}
        {achievements.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No achievements available</Text>
          </View>
        ) : (
          <View style={styles.achievementsList}>
            {achievements.map((achievement) => {
              const unlocked = isUnlocked(achievement._id);
              const progress = getProgress(achievement._id);

              return (
                <Card key={achievement._id} style={styles.achievementCard}>
                  <View style={styles.achievementContent}>
                    <View
                      style={[
                        styles.achievementIcon,
                        { backgroundColor: unlocked ? COLORS.secondary + '20' : COLORS.border },
                      ]}
                    >
                      <Ionicons
                        name={unlocked ? 'trophy' : 'trophy-outline'}
                        size={32}
                        color={unlocked ? COLORS.secondary : COLORS.textSecondary}
                      />
                    </View>
                    <View style={styles.achievementInfo}>
                      <Text style={styles.achievementTitle}>{achievement.title}</Text>
                      <Text style={styles.achievementDescription}>{achievement.description}</Text>
                      {!unlocked && (
                        <View style={styles.progressContainer}>
                          <View style={styles.progressBar}>
                            <View
                              style={[
                                styles.progressFill,
                                { width: `${Math.min(100, progress)}%` },
                              ]}
                            />
                          </View>
                          <Text style={styles.progressText}>{progress}%</Text>
                        </View>
                      )}
                      {unlocked && (
                        <View style={styles.rewardContainer}>
                          <Ionicons name="star" size={16} color={COLORS.accent} />
                          <Text style={styles.rewardText}>
                            +{achievement.reward?.xp || 0} XP, +{achievement.reward?.coins || 0} Coins
                          </Text>
                        </View>
                      )}
                    </View>
                    {unlocked && (
                      <View style={styles.unlockedBadge}>
                        <Ionicons name="checkmark-circle" size={24} color={COLORS.secondary} />
                      </View>
                    )}
                  </View>
                </Card>
              );
            })}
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
  achievementsList: {
    padding: SPACING.lg,
  },
  achievementCard: {
    marginBottom: SPACING.md,
    padding: SPACING.lg,
  },
  achievementContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  achievementIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  achievementDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.secondary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    minWidth: 40,
  },
  rewardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  rewardText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.accent,
    fontWeight: '500',
  },
  unlockedBadge: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
    minHeight: 300,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
});
