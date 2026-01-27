import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { StatBadge } from './StatBadge';
import { LeaderboardEntry } from '../../api/leaderboard';

interface LeaderboardItemProps {
  entry: LeaderboardEntry;
  leaderboardType: 'global' | 'weekly';
  isCurrentUser?: boolean;
  onPress?: () => void;
}

export const LeaderboardItem: React.FC<LeaderboardItemProps> = ({
  entry,
  leaderboardType,
  isCurrentUser = false,
  onPress,
}) => {
  const userName = entry.user?.name || entry.name || 'Unknown User';
  const profilePicture = entry.user?.profilePicture || entry.avatar;
  const rank = entry.rank || 0;
  const level = entry.level || 1;
  const testsCompleted = entry.testsCompleted || entry.totalTests || 0;
  const streak = entry.streak || 0;

  const displayValue = leaderboardType === 'global'
    ? `${entry.totalXP || 0} XP`
    : leaderboardType === 'weekly'
    ? `${entry.weeklyXP || 0} XP`
    : `${entry.score || 0}/${entry.totalMarks || 0}`;

  const getRankIcon = () => {
    if (rank === 1) return 'trophy';
    if (rank === 2) return 'medal';
    if (rank === 3) return 'medal';
    if (rank <= 10) return 'star';
    return null;
  };

  const getRankIconColor = () => {
    if (rank === 1) return '#FFD700';
    if (rank === 2) return '#C0C0C0';
    if (rank === 3) return '#CD7F32';
    if (rank <= 10) return COLORS.accent;
    return COLORS.textSecondary;
  };

  const rankIcon = getRankIcon();
  const rankIconColor = getRankIconColor();

  const content = (
    <View style={[
      styles.container,
      isCurrentUser && styles.containerCurrent
    ]}>
      {/* Rank Badge */}
      <View style={[
        styles.rankBadge,
        rank <= 3 && styles.rankBadgeTop,
        rank === 1 && styles.rankBadgeFirst
      ]}>
        {rankIcon ? (
          <Ionicons name={rankIcon} size={20} color={rankIconColor} />
        ) : (
          <Text style={[
            styles.rankText,
            rank <= 10 && styles.rankTextTop
          ]}>
            #{rank}
          </Text>
        )}
      </View>

      {/* Avatar */}
      {profilePicture && typeof profilePicture === 'string' && profilePicture.trim() !== '' ? (
        <Image source={{ uri: profilePicture }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="person" size={20} color={COLORS.textSecondary} />
        </View>
      )}

      {/* User Info */}
      <View style={styles.userInfo}>
        <View style={styles.userNameRow}>
          <Text style={[
            styles.userName,
            isCurrentUser && styles.userNameCurrent
          ]} numberOfLines={1}>
            {userName}
          </Text>
          {isCurrentUser && (
            <View style={styles.youBadge}>
              <Text style={styles.youBadgeText}>You</Text>
            </View>
          )}
        </View>
        <View style={styles.statsRow}>
          <View style={styles.levelBadge}>
            <Ionicons name="trophy-outline" size={12} color={COLORS.primary} />
            <Text style={styles.levelText}>L{level}</Text>
          </View>
          <StatBadge
            icon="document-text"
            value={testsCompleted}
            size="small"
            color={COLORS.secondary}
          />
          {streak > 0 && (
            <StatBadge
              icon="flame"
              value={streak}
              size="small"
              color={COLORS.error}
            />
          )}
        </View>
      </View>

      {/* Score Info */}
      <View style={styles.scoreInfo}>
        <Text style={[
          styles.scoreText,
          isCurrentUser && styles.scoreTextCurrent
        ]}>
          {displayValue}
        </Text>
        {rank <= 3 && (
          <View style={styles.rankNumberContainer}>
            <Text style={styles.rankNumberText}>#{rank}</Text>
          </View>
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    gap: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  containerCurrent: {
    backgroundColor: COLORS.primary + '10',
    borderWidth: 2,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  rankBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankBadgeTop: {
    backgroundColor: COLORS.accent + '20',
  },
  rankBadgeFirst: {
    backgroundColor: '#FFD700' + '30',
  },
  rankText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  rankTextTop: {
    color: COLORS.accent,
    fontWeight: 'bold',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  userNameCurrent: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  youBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 8,
  },
  youBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 8,
  },
  levelText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.primary,
  },
  scoreInfo: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  scoreTextCurrent: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  rankNumberContainer: {
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 6,
  },
  rankNumberText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
