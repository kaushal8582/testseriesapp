import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  RefreshControl,
  Animated,
} from 'react-native';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import * as leaderboardApi from '../api/leaderboard';
import { LeaderboardEntry } from '../api/leaderboard';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { UserPositionCard } from '../components/leaderboard/UserPositionCard';
import { LeaderboardPodium } from '../components/leaderboard/LeaderboardPodium';
import { LeaderboardItem } from '../components/leaderboard/LeaderboardItem';

type LeaderboardScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Leaderboard'>;
type LeaderboardScreenRouteProp = RouteProp<RootStackParamList, 'Leaderboard'>;

interface Props {
  navigation: LeaderboardScreenNavigationProp;
  route: LeaderboardScreenRouteProp;
}

type LeaderboardType = 'global' | 'weekly';

export const LeaderboardScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const [leaderboardType, setLeaderboardType] = useState<LeaderboardType>('global');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<{ 
    rank: number; 
    score: number; 
    totalMarks: number; 
    accuracy: number;
    userXP?: number;
    userLevel?: number;
    totalUsers?: number;
    percentile?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalUsers, setTotalUsers] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(0));
  const [userXP, setUserXP] = useState<{ totalXP: number; weeklyXP: number }>({ totalXP: 0, weeklyXP: 0 });

  useEffect(() => {
    // Reset animations when switching tabs
    fadeAnim.setValue(0);
    slideAnim.setValue(leaderboardType === 'global' ? 0 : 1);
    loadLeaderboard();
  }, [leaderboardType]);

  const loadLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [leaderboardData, rankData] = await Promise.all([
        leaderboardType === 'global'
          ? leaderboardApi.getGlobalLeaderboard({ limit: 50 })
          : leaderboardApi.getWeeklyLeaderboard({ limit: 50 }),
        leaderboardApi.getMyRank(leaderboardType),
      ]);

      // Map backend data to frontend format
      // Backend returns: { rank, userId, name, email, level, totalXP/weeklyXP, etc. }
      // Frontend expects: { rank, user: { _id, name, email }, ... }
      const validLeaderboard = (leaderboardData?.leaderboard || [])
        .map((entry: any) => {
          // If entry has userId/name/email directly (global/weekly format)
          if (entry.userId || entry.name) {
            return {
              ...entry,
              user: {
                _id: entry.userId || entry.user?._id || '',
                name: entry.name || entry.user?.name || 'Unknown User',
                email: entry.email || entry.user?.email || '',
                profilePicture: entry.avatar || entry.user?.profilePicture,
              },
            };
          }
          // If entry already has user object (test-specific format)
          return entry;
        })
        .filter((entry: any) => {
          // Filter out entries without valid user data
          const userName = entry.user?.name || entry.name;
          const userEmail = entry.user?.email || entry.email;
          return userName || userEmail;
        });

      setLeaderboard(validLeaderboard);
      setMyRank(rankData);
      setTotalUsers(leaderboardData?.pagination?.total || 0);
      
      // Extract XP from rankData (backend returns userXP and userLevel)
      if (rankData && rankData.userXP !== undefined) {
        setUserXP({
          totalXP: leaderboardType === 'global' ? (rankData.userXP || 0) : userXP.totalXP,
          weeklyXP: leaderboardType === 'weekly' ? (rankData.userXP || 0) : userXP.weeklyXP,
        });
      }
      
      // Fade in and slide animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: leaderboardType === 'global' ? 0 : 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (error: any) {
      console.error('Failed to load leaderboard:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to load leaderboard';
      setError(errorMessage);
      setLeaderboard([]);
      setMyRank(null);
      setTotalUsers(0);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    fadeAnim.setValue(0);
    await loadLeaderboard();
    setRefreshing(false);
  };

  // Get user's entry from leaderboard
  const getUserEntry = (): LeaderboardEntry | null => {
    if (!user?._id) return null;
    return leaderboard.find(
      (entry) => (entry.user?._id || entry.userId) === user._id
    ) || null;
  };

  // Get user stats for position card
  const getUserStats = () => {
    const userEntry = getUserEntry();
    // For global: use totalXP, for weekly: use weeklyXP
    // If user not in top 50, use XP from myRank (backend provides userXP)
    let xpValue = 0;
    if (userEntry) {
      xpValue = leaderboardType === 'global' 
        ? (userEntry.totalXP || 0)
        : (userEntry.weeklyXP || 0);
    } else if (myRank && myRank.userXP !== undefined) {
      // User not in top 50, use XP from myRank response
      xpValue = myRank.userXP;
    } else {
      // Fallback to state
      xpValue = leaderboardType === 'global' 
        ? userXP.totalXP 
        : userXP.weeklyXP;
    }
    
    const level = userEntry?.level || myRank?.userLevel || (user as any)?.gamification?.level || 1;
    const testsCompleted = userEntry?.testsCompleted || userEntry?.totalTests || 0;
    const streak = userEntry?.streak || (user as any)?.studyStreak?.currentStreak || 0;
    
    return { userXP: xpValue, level, testsCompleted, streak };
  };

  if (loading) {
    return <Loading message="Loading leaderboard..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.container}>
        {/* <View style={styles.header}>
          <Text style={styles.headerTitle}>Leaderboard</Text>
        </View> */}

        {/* Type Selector */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, leaderboardType === 'global' && styles.typeButtonActive]}
            onPress={() => {
              if (leaderboardType !== 'global') {
                setLeaderboardType('global');
              }
            }}
            activeOpacity={0.7}
          >
            <Ionicons 
              name="globe" 
              size={18} 
              color={leaderboardType === 'global' ? COLORS.white : COLORS.textSecondary} 
              style={{ marginRight: SPACING.xs }}
            />
            <Text style={[styles.typeButtonText, leaderboardType === 'global' && styles.typeButtonTextActive]}>
              Global
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, leaderboardType === 'weekly' && styles.typeButtonActive]}
            onPress={() => {
              if (leaderboardType !== 'weekly') {
                setLeaderboardType('weekly');
              }
            }}
            activeOpacity={0.7}
          >
            <Ionicons 
              name="calendar" 
              size={18} 
              color={leaderboardType === 'weekly' ? COLORS.white : COLORS.textSecondary} 
              style={{ marginRight: SPACING.xs }}
            />
            <Text style={[styles.typeButtonText, leaderboardType === 'weekly' && styles.typeButtonTextActive]}>
              Weekly
            </Text>
          </TouchableOpacity>
        </View>

        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {/* User Position Card */}
            {myRank && (
              <UserPositionCard
                rank={myRank.rank}
                totalUsers={totalUsers}
                userXP={getUserStats().userXP}
                level={getUserStats().level}
                testsCompleted={getUserStats().testsCompleted}
                streak={getUserStats().streak}
                leaderboardType={leaderboardType}
                userProfilePicture={user?.profilePicture}
                userName={user?.name}
                onViewProfile={() => navigation.navigate('Profile')}
              />
            )}

            {/* Top 3 Podium */}
            {leaderboard.slice(0, 3).length > 0 && (
              <LeaderboardPodium
                topThree={leaderboard.slice(0, 3)}
                leaderboardType={leaderboardType}
              />
            )}

            {/* Rest of Leaderboard */}
            {leaderboard.length > 3 && (
              <View style={styles.leaderboardList}>
                <Text style={styles.listHeader}>All Rankings</Text>
                {leaderboard.slice(3).map((entry) => {
                  const userId = entry.user?._id || entry.userId || '';
                  const isCurrentUser = userId === user?._id;
                  
                  return (
                    <LeaderboardItem
                      key={entry.rank || userId}
                      entry={entry}
                      leaderboardType={leaderboardType}
                      isCurrentUser={isCurrentUser}
                    />
                  );
                })}
              </View>
            )}

            {leaderboard.length === 0 && !loading && (
              <View style={styles.emptyContainer}>
                <Ionicons name="trophy-outline" size={64} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>
                  {error || 'No leaderboard data available'}
                </Text>
                {error && (
                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={loadLeaderboard}
                  >
                    <Text style={styles.retryButtonText}>Retry</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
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
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    letterSpacing: 0.5,
  },
  typeSelector: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.md,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: 12,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  typeButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  typeButtonTextActive: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  leaderboardList: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
  },
  listHeader: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
    letterSpacing: 0.3,
  },
  podiumFirst: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    marginBottom: 0,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#FFD700',
    minHeight: 260,
  },
  podiumSecond: {
    flex: 0.9,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    marginBottom: 40,
    shadowColor: '#C0C0C0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
    borderWidth: 2,
    borderColor: '#C0C0C0',
    minHeight: 220,
  },
  podiumThird: {
    flex: 0.9,
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    marginBottom: 60,
    shadowColor: '#CD7F32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
    borderWidth: 2,
    borderColor: '#CD7F32',
    minHeight: 200,
  },
  podiumCrown: {
    marginBottom: SPACING.sm,
  },
  podiumMedalSecond: {
    marginBottom: SPACING.sm,
  },
  podiumMedalThird: {
    marginBottom: SPACING.sm,
  },
  podiumAvatarContainer: {
    marginBottom: SPACING.sm,
  },
  podiumAvatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: '#C0C0C0',
  },
  podiumAvatarFirst: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 4,
    borderColor: '#FFD700',
  },
  podiumAvatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#C0C0C0',
  },
  podiumAvatarPlaceholderFirst: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFD700',
  },
  podiumRank: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  podiumRankFirst: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  podiumName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  podiumNameFirst: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  podiumValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  podiumValueFirst: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  podiumSubValue: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  podiumSubValueFirst: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  leaderboardList: {
    marginTop: SPACING.md,
  },
  listHeader: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    gap: SPACING.md,
  },
  leaderboardItemCurrent: {
    backgroundColor: COLORS.primary + '10',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  userAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  userNameCurrent: {
    color: COLORS.primary,
  },
  userEmail: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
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
  accuracyText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    marginTop: SPACING.md,
  },
  retryButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600',
  },
});
