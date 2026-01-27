import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { StatBadge } from './StatBadge';
import { LevelProgressBar } from './LevelProgressBar';

interface UserPositionCardProps {
  rank: number | null;
  totalUsers: number;
  userXP: number;
  level: number;
  testsCompleted: number;
  streak: number;
  leaderboardType: 'global' | 'weekly';
  onViewProfile?: () => void;
  userProfilePicture?: string;
  userName?: string;
}

export const UserPositionCard: React.FC<UserPositionCardProps> = ({
  rank,
  totalUsers,
  userXP,
  level,
  testsCompleted,
  streak,
  leaderboardType,
  onViewProfile,
  userProfilePicture,
  userName,
}) => {
  if (rank === null) {
    return null;
  }

  const percentile = totalUsers > 0 
    ? Math.round(((totalUsers - rank) / totalUsers) * 100)
    : 0;

  const getMotivationalMessage = () => {
    if (rank <= 10) return "🏆 You're in the top tier! Keep it up!";
    if (rank <= 50) return "⭐ Great progress! You're doing amazing!";
    if (rank <= 100) return "💪 Keep pushing forward! You're getting there!";
    return "📚 Every step counts! Keep studying!";
  };

  const getRankColor = () => {
    if (rank <= 10) return COLORS.accent;
    if (rank <= 50) return COLORS.primary;
    return COLORS.textSecondary;
  };

  // Calculate XP for next level (assuming 100 XP per level)
  const xpForNextLevel = 100;
  const currentXP = userXP % 100;

  return (
    <View style={[styles.container, styles.gradient]}>
      <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.rankSection}>
              <Text style={styles.rankLabel}>Your Rank</Text>
              <View style={styles.rankContainer}>
                <Text style={[styles.rankNumber, { color: getRankColor() }]}>
                  #{rank}
                </Text>
                {percentile > 0 && (
                  <Text style={styles.percentile}>
                    Top {percentile}%
                  </Text>
                )}
              </View>
            </View>
            {userProfilePicture ? (
              <Image 
                source={{ uri: userProfilePicture }} 
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={32} color={COLORS.white} />
              </View>
            )}
          </View>

          <Text style={styles.motivationalMessage}>
            {getMotivationalMessage()}
          </Text>

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name="trophy" size={20} color={COLORS.accent} />
              <Text style={styles.statValue}>
                {userXP} XP
              </Text>
              <Text style={styles.statLabel}>
                {leaderboardType === 'global' ? 'Total' : 'This Week'}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="document-text" size={20} color={COLORS.secondary} />
              <Text style={styles.statValue}>{testsCompleted}</Text>
              <Text style={styles.statLabel}>Tests</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="flame" size={20} color={COLORS.error} />
              <Text style={styles.statValue}>{streak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
          </View>

          <View style={styles.levelSection}>
            <LevelProgressBar
              level={level}
              currentXP={currentXP}
              xpForNextLevel={xpForNextLevel}
              size="small"
            />
          </View>

          {onViewProfile && (
            <TouchableOpacity 
              style={styles.profileButton}
              onPress={onViewProfile}
            >
              <Text style={styles.profileButtonText}>View Full Profile</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.white} />
            </TouchableOpacity>
          )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  gradient: {
    backgroundColor: COLORS.primary,
  },
  content: {
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  rankSection: {
    flex: 1,
  },
  rankLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    opacity: 0.9,
    marginBottom: SPACING.xs,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
  },
  rankNumber: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  percentile: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.9,
    fontWeight: '600',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  motivationalMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    marginBottom: SPACING.md,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  statItem: {
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.white,
    opacity: 0.8,
  },
  levelSection: {
    marginBottom: SPACING.md,
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    gap: SPACING.xs,
  },
  profileButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
});
