import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { StatBadge } from './StatBadge';
import { LeaderboardEntry } from '../../api/leaderboard';

interface LeaderboardPodiumProps {
  topThree: LeaderboardEntry[];
  leaderboardType: 'global' | 'weekly';
}

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({
  topThree,
  leaderboardType,
}) => {
  if (topThree.length === 0) {
    return null;
  }

  const getDisplayValue = (entry: LeaderboardEntry) => {
    if (leaderboardType === 'global') {
      return `${entry.totalXP || 0} XP`;
    } else if (leaderboardType === 'weekly') {
      return `${entry.weeklyXP || 0} XP`;
    }
    return `${entry.score || 0}/${entry.totalMarks || 0}`;
  };

  const getSecondEntry = () => topThree[1];
  const getFirstEntry = () => topThree[0];
  const getThirdEntry = () => topThree[2];

  const renderPodiumCard = (
    entry: LeaderboardEntry | undefined,
    position: 1 | 2 | 3,
    style: any
  ) => {
    if (!entry) return null;

    const userName = entry.user?.name || entry.name || 'Unknown User';
    const profilePicture = entry.user?.profilePicture || entry.avatar;
    const displayValue = getDisplayValue(entry);
    const level = entry.level || 1;
    const testsCompleted = entry.testsCompleted || entry.totalTests || 0;
    const streak = entry.streak || 0;

    const medalColor = position === 1 ? '#FFD700' : position === 2 ? '#C0C0C0' : '#CD7F32';
    const medalIcon = position === 1 ? 'trophy' : 'medal';

    return (
      <View style={style}>
        <View style={styles.medalContainer}>
          <Ionicons name={medalIcon} size={position === 1 ? 40 : 32} color={medalColor} />
        </View>
        <View style={styles.avatarContainer}>
          {profilePicture && typeof profilePicture === 'string' && profilePicture.trim() !== '' ? (
            <Image 
              source={{ uri: profilePicture }} 
              style={[
                styles.avatar,
                position === 1 && styles.avatarFirst
              ]} 
            />
          ) : (
            <View style={[
              styles.avatarPlaceholder,
              position === 1 && styles.avatarPlaceholderFirst
            ]}>
              <Ionicons 
                name="person" 
                size={position === 1 ? 40 : 32} 
                color={COLORS.textSecondary} 
              />
            </View>
          )}
          {position === 1 && (
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>L{level}</Text>
            </View>
          )}
        </View>
        <Text style={[
          styles.rank,
          position === 1 && styles.rankFirst
        ]}>
          #{entry.rank}
        </Text>
        <Text style={[
          styles.name,
          position === 1 && styles.nameFirst
        ]} numberOfLines={1}>
          {userName}
        </Text>
        <Text style={[
          styles.xpValue,
          position === 1 && styles.xpValueFirst
        ]}>
          {displayValue}
        </Text>
        <View style={styles.statsRow}>
          <StatBadge
            icon="document-text"
            value={testsCompleted}
            size="small"
            color={COLORS.secondary}
          />
          <StatBadge
            icon="flame"
            value={streak}
            size="small"
            color={COLORS.error}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 2nd Place */}
      {renderPodiumCard(
        getSecondEntry(),
        2,
        styles.podiumSecond
      )}

      {/* 1st Place */}
      {renderPodiumCard(
        getFirstEntry(),
        1,
        styles.podiumFirst
      )}

      {/* 3rd Place */}
      {renderPodiumCard(
        getThirdEntry(),
        3,
        styles.podiumThird
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    minHeight: 320,
  },
  podiumFirst: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    marginBottom: 0,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
    borderWidth: 3,
    borderColor: '#FFD700',
    minHeight: 300,
  },
  podiumSecond: {
    flex: 0.9,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    marginBottom: 50,
    shadowColor: '#C0C0C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#C0C0C0',
    minHeight: 250,
  },
  podiumThird: {
    flex: 0.9,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    marginBottom: 70,
    shadowColor: '#CD7F32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#CD7F32',
    minHeight: 230,
  },
  medalContainer: {
    marginBottom: SPACING.sm,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.sm,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: '#C0C0C0',
  },
  avatarFirst: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#FFD700',
  },
  avatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#C0C0C0',
  },
  avatarPlaceholderFirst: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#FFD700',
  },
  levelBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  levelBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  rank: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  rankFirst: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  name: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
    maxWidth: '100%',
  },
  nameFirst: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
  },
  xpValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  xpValueFirst: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
});
