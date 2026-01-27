import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Image,
  Share,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { useAuth } from '../context/AuthContext';
import * as quizRoomApi from '../api/quizRoom';
import { QuizRoom, QuizRoomAttempt, LeaderboardEntry } from '../types';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';

type QuizResultScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'QuizResult'
>;
type QuizResultScreenRouteProp = RouteProp<RootStackParamList, 'QuizResult'>;

interface Props {
  navigation: QuizResultScreenNavigationProp;
  route: QuizResultScreenRouteProp;
}

export const QuizResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const { roomCode } = route.params;
  const { user } = useAuth();
  const [room, setRoom] = useState<QuizRoom | null>(null);
  const [attempt, setAttempt] = useState<QuizRoomAttempt | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [roomCode])
  );

  const loadData = async () => {
    try {
      setLoading(true);
      const roomData = await quizRoomApi.getRoomDetails(roomCode);
      const attemptData = await quizRoomApi.getUserAttempt(roomCode);

      setRoom(roomData);
      setAttempt(attemptData);
      
      // Fetch leaderboard with roomId (first page, 50 items)
      if (roomData) {
        try {
          const result = await quizRoomApi.getRoomLeaderboard(roomData._id, 1, 50);
          setLeaderboard(result.leaderboard);
          // Note: Can add pagination UI later if needed
        } catch (error) {
          console.error('Failed to load leaderboard:', error);
        }
      }
    } catch (error: any) {
      console.error('Failed to load quiz result:', error);
      Alert.alert('Error', 'Failed to load quiz results');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
  };

  const handleShare = async () => {
    if (!attempt || !room) return;

    try {
      const message = `I scored ${attempt.score}/${attempt.totalMarks} (${attempt.accuracy.toFixed(1)}% accuracy) in ${room.title}! 🎯`;
      await Share.share({
        message,
        title: 'Quiz Results',
      });
    } catch (error: any) {
      console.error('Error sharing:', error);
    }
  };

  const getUserRank = () => {
    if (!user?._id || !leaderboard.length) return null;
    const userEntry = leaderboard.find((entry) => {
      let entryUserId: string | null = null;
      if (entry.userId) {
        entryUserId = typeof entry.userId === 'string' 
          ? entry.userId 
          : (entry.userId && typeof entry.userId === 'object' && entry.userId._id
              ? (typeof entry.userId._id === 'string' ? entry.userId._id : entry.userId._id.toString())
              : null);
      }
      const userFromEntry = entry.user?._id || null;
      return (entryUserId === user._id) || (userFromEntry === user._id);
    });
    return userEntry?.rank || null;
  };

  const getUserInitial = (name: string) => {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
  };

  if (loading) {
    return <Loading message="Loading results..." />;
  }

  if (!room || !attempt) {
    return (
      <View style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={COLORS.error} />
          <Text style={styles.emptyText}>Results not found</Text>
          <Button title="Back to Home" onPress={() => navigation.navigate('Home')} />
        </View>
      </View>
    );
  }

  const userRank = getUserRank();
  const skipped = attempt.skippedAnswers || 0;
  const accuracy = attempt.accuracy || 0;
  const correct = attempt.correctAnswers || 0;
  const wrong = attempt.wrongAnswers || 0;
  const totalMarks = attempt.totalMarks || room.totalMarks || 0;
  const score = attempt.score || 0;
  const percentage = totalMarks > 0 ? ((score / totalMarks) * 100).toFixed(1) : '0.0';

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Quiz Results</Text>
        </View>

        {/* Main Score Card */}
        <View style={styles.mainScoreCard}>
          <Text style={styles.mainScoreLabel}>Your Score</Text>
          <Text style={styles.mainScoreValue}>{score.toFixed(2)} / {totalMarks}</Text>
          <View style={styles.percentageContainer}>
            <Ionicons name="trophy" size={20} color={COLORS.accent} />
            <Text style={styles.percentageText}>{percentage}%</Text>
          </View>
        </View>

        {/* Summary Cards - 2x2 Grid */}
        <View style={styles.summaryContainer}>
          {/* Correct Answers */}
          <Card style={styles.summaryCard}>
            <View style={[styles.summaryIconCircle, { backgroundColor: COLORS.success }]}>
              <Ionicons name="checkmark" size={24} color={COLORS.white} />
            </View>
            <Text style={styles.summaryValue}>{correct}</Text>
            <Text style={styles.summaryLabel}>Correct</Text>
          </Card>

          {/* Wrong Answers */}
          <Card style={styles.summaryCard}>
            <View style={[styles.summaryIconCircle, { backgroundColor: COLORS.error }]}>
              <Ionicons name="close" size={24} color={COLORS.white} />
            </View>
            <Text style={styles.summaryValue}>{wrong}</Text>
            <Text style={styles.summaryLabel}>Wrong</Text>
          </Card>

          {/* Skipped */}
          <Card style={styles.summaryCard}>
            <View style={[styles.summaryIconCircle, { backgroundColor: COLORS.textSecondary }]}>
              <Ionicons name="remove" size={24} color={COLORS.white} />
            </View>
            <Text style={styles.summaryValue}>{skipped}</Text>
            <Text style={styles.summaryLabel}>Skipped</Text>
          </Card>

          {/* Accuracy */}
          <Card style={styles.summaryCard}>
            <View style={styles.summaryIconContainer}>
              <Ionicons name="stats-chart" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.summaryValue}>{accuracy.toFixed(1)}%</Text>
            <Text style={styles.summaryLabel}>Accuracy</Text>
          </Card>
        </View>

        {/* Time Taken */}
        <Card style={styles.timeCard}>
          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={24} color={COLORS.primary} />
            <View style={styles.timeInfo}>
              <Text style={styles.timeLabel}>Time Taken</Text>
              <Text style={styles.timeValue}>{formatTime(attempt.timeTaken)}</Text>
            </View>
          </View>
        </Card>

        {/* Leaderboard Section */}
        <View style={styles.leaderboardSection}>
          <View style={styles.leaderboardHeader}>
            <Ionicons name="trophy" size={24} color={COLORS.accent} />
            <Text style={styles.leaderboardTitle}>Leaderboard</Text>
          </View>

          {leaderboard.length === 0 ? (
            <Card style={styles.emptyLeaderboardCard}>
              <Text style={styles.emptyLeaderboardText}>No leaderboard data available</Text>
            </Card>
          ) : (
            leaderboard.map((entry, index) => {
              let entryUserId: string | null = null;
              if (entry.userId) {
                entryUserId = typeof entry.userId === 'string' 
                  ? entry.userId 
                  : (entry.userId && typeof entry.userId === 'object' && entry.userId._id
                      ? (typeof entry.userId._id === 'string' ? entry.userId._id : entry.userId._id.toString())
                      : null);
              }
              const userFromEntry = entry.user?._id || null;
              const isCurrentUser = (entryUserId !== null && entryUserId === user?._id) || (userFromEntry !== null && userFromEntry === user?._id);
              const avatarColor = isCurrentUser ? COLORS.accent : COLORS.textSecondary;
              const userName = entry.user?.name || 
                             (typeof entry.userId === 'object' ? entry.userId?.name : null) || 
                             'Unknown User';
              const userProfilePicture = entry.user?.profilePicture || 
                                        (typeof entry.userId === 'object' ? entry.userId?.profilePicture : null);
              const correctAnswers = entry.correctAnswers || 0;
              const wrongAnswers = entry.wrongAnswers || 0;
              
              return (
                <Card
                  key={entry.rank || index}
                  style={[
                    styles.leaderboardCard,
                    isCurrentUser && styles.currentUserCard,
                  ]}
                >
                  <View style={styles.leaderboardRow}>
                    <View style={styles.leaderboardLeft}>
                      <View style={[styles.avatarContainer, { backgroundColor: `${avatarColor}20` }]}>
                        {userProfilePicture ? (
                          <Image
                            source={{ uri: userProfilePicture }}
                            style={styles.avatar}
                          />
                        ) : (
                          <View style={[styles.avatarPlaceholder, { backgroundColor: avatarColor }]}>
                            <Ionicons name="trophy" size={20} color={COLORS.white} />
                          </View>
                        )}
                      </View>
                      <View style={styles.userInfo}>
                        <Text style={styles.userName}>{userName}</Text>
                        <View style={styles.userStats}>
                          <View style={styles.statItem}>
                            <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                            <Text style={styles.statText}>{correctAnswers}</Text>
                          </View>
                          <View style={styles.statItem}>
                            <Ionicons name="close-circle" size={14} color={COLORS.error} />
                            <Text style={styles.statText}>{wrongAnswers}</Text>
                          </View>
                          <View style={styles.statItem}>
                            <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                            <Text style={styles.statText}>{formatTime(entry.timeTaken)}</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    <View style={styles.scoreContainer}>
                      <Text style={styles.scoreValue}>{entry.score.toFixed(2)}</Text>
                      <Text style={styles.scoreLabel}>pts</Text>
                    </View>
                  </View>
                </Card>
              );
            })
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <Button
            title="Back to Home"
            onPress={() => navigation.navigate('Home')}
            style={styles.homeButton}
            icon={<Ionicons name="home" size={20} color={COLORS.white} />}
          />
          <TouchableOpacity
            style={styles.shareButton}
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={20} color={COLORS.text} />
            <Text style={styles.shareButtonText}>Share Results</Text>
          </TouchableOpacity>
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
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  mainScoreCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: SPACING.xl,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    alignItems: 'center',
  },
  mainScoreLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
    marginBottom: SPACING.sm,
    opacity: 0.9,
  },
  mainScoreValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  percentageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  percentageText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.accent,
  },
  summaryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  summaryCard: {
    width: '47%',
    padding: SPACING.md,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
  },
  summaryIconContainer: {
    marginBottom: SPACING.sm,
  },
  summaryIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  summaryValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  timeCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    padding: SPACING.md,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  timeInfo: {
    flex: 1,
  },
  timeLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  timeValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  leaderboardSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  leaderboardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  leaderboardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  emptyLeaderboardCard: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyLeaderboardText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  leaderboardCard: {
    marginBottom: SPACING.sm,
    padding: SPACING.md,
  },
  currentUserCard: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  leaderboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leaderboardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.md,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
  userStats: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  scoreContainer: {
    alignItems: 'flex-end',
  },
  scoreValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  scoreLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  actionsContainer: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  homeButton: {
    marginBottom: 0,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: SPACING.sm,
  },
  shareButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
});
