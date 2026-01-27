import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { useAuth } from '../context/AuthContext';
import * as quizRoomApi from '../api/quizRoom';
import { QuizRoom } from '../types';
import { RootStackParamList, MainTabParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type QuizScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Quiz'>,
  StackNavigationProp<RootStackParamList>
>;

interface Props {
  navigation: QuizScreenNavigationProp;
}

type QuizFilter = 'all' | 'scheduled' | 'active' | 'ended';

interface QuizWithUserStatus extends QuizRoom {
  userAttemptStatus?: 'in-progress' | 'completed' | null;
}

export const QuizScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizWithUserStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<QuizFilter>('all');

  const loadQuizzes = async () => {
    try {
      const result = await quizRoomApi.getUserRooms('all', 1, 50);
      const rooms = result.rooms;
      
      // For active quizzes, check if user has completed their attempt
      const quizzesWithStatus = await Promise.all(
        rooms.map(async (room) => {
          const quizWithStatus: QuizWithUserStatus = { ...room };
          
          // Only check attempt status for active quizzes
          if (room.status === 'active') {
            try {
              const attempt = await quizRoomApi.getUserAttempt(room.roomCode);
              if (attempt) {
                quizWithStatus.userAttemptStatus = attempt.status as 'in-progress' | 'completed';
              }
            } catch (error) {
              // If attempt doesn't exist or error, user hasn't started
              quizWithStatus.userAttemptStatus = null;
            }
          }
          
          return quizWithStatus;
        })
      );
      
      setQuizzes(quizzesWithStatus);
    } catch (error: any) {
      console.error('Failed to load quizzes:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadQuizzes();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadQuizzes();
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    };
    return date.toLocaleDateString('en-US', options);
  };

  const getStatusColor = (quiz: QuizWithUserStatus) => {
    // If quiz is active but user completed, show as completed
    if (quiz.status === 'active' && quiz.userAttemptStatus === 'completed') {
      return COLORS.primary;
    }
    
    switch (quiz.status) {
      case 'scheduled':
        return COLORS.warning;
      case 'active':
        return COLORS.success;
      case 'ended':
        return COLORS.textSecondary;
      default:
        return COLORS.textSecondary;
    }
  };

  const getStatusIcon = (quiz: QuizWithUserStatus) => {
    // If quiz is active but user completed, show completed icon
    if (quiz.status === 'active' && quiz.userAttemptStatus === 'completed') {
      return 'checkmark-circle-outline';
    }
    
    switch (quiz.status) {
      case 'scheduled':
        return 'time-outline';
      case 'active':
        return 'play-circle-outline';
      case 'ended':
        return 'checkmark-circle-outline';
      default:
        return 'help-circle-outline';
    }
  };

  const getDisplayStatus = (quiz: QuizWithUserStatus) => {
    // If quiz is active but user completed, show as "Completed"
    if (quiz.status === 'active' && quiz.userAttemptStatus === 'completed') {
      return 'Completed';
    }
    return quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1);
  };

  const isHost = (room: QuizRoom) => {
    if (!user?._id || !room?.hostId) return false;
    const hostIdString = typeof room.hostId === 'string' 
      ? room.hostId 
      : (room.hostId && typeof room.hostId === 'object' && room.hostId._id 
          ? (typeof room.hostId._id === 'string' ? room.hostId._id : room.hostId._id.toString())
          : null);
    return hostIdString === user._id;
  };

  const handleQuizPress = async (quiz: QuizWithUserStatus) => {
    try {
      // Always get fresh room data and attempt status to ensure accuracy
      const freshRoom = await quizRoomApi.getRoomDetails(quiz.roomCode);
      
      // If quiz is ended, always navigate to result page
      if (freshRoom.status === 'ended') {
        navigation.navigate('QuizResult', { roomCode: quiz.roomCode });
        return;
      }

      // If quiz is active (started), check attempt status
      if (freshRoom.status === 'active') {
        try {
          const attempt = await quizRoomApi.getUserAttempt(quiz.roomCode);
          if (attempt && attempt.status === 'completed') {
            // User completed, navigate to result
            navigation.navigate('QuizResult', { roomCode: quiz.roomCode });
            return;
          } else if (attempt && attempt.status === 'in-progress') {
            // User has started but not completed, navigate to quiz player
            navigation.navigate('QuizRoomPlayer', { roomCode: quiz.roomCode });
            return;
          }
        } catch (attemptError) {
          // If attempt check fails, user might not have started yet
          console.log('Attempt check failed, user may not have started:', attemptError);
        }
        
        // User hasn't started but quiz is active, can still join - show questions
        navigation.navigate('QuizRoomPlayer', { roomCode: quiz.roomCode });
        return;
      }

      // For scheduled quizzes (waiting), navigate to waiting lobby
      // User can join anytime before quiz ends
      navigation.navigate('QuizRoomDetails', { roomCode: quiz.roomCode });
    } catch (error) {
      console.error('Failed to handle quiz press:', error);
      // On error, try to navigate based on cached status as fallback
      if (quiz.status === 'active' && quiz.userAttemptStatus === 'completed') {
        navigation.navigate('QuizResult', { roomCode: quiz.roomCode });
      } else if (quiz.status === 'active') {
        navigation.navigate('QuizRoomPlayer', { roomCode: quiz.roomCode });
      } else if (quiz.status === 'ended') {
        navigation.navigate('QuizResult', { roomCode: quiz.roomCode });
      } else {
        navigation.navigate('QuizRoomDetails', { roomCode: quiz.roomCode });
      }
    }
  };

  const filteredQuizzes = quizzes.filter((quiz) => {
    if (activeFilter === 'all') return true;
    // For active filter, include active quizzes that are not completed by user
    if (activeFilter === 'active') {
      return quiz.status === 'active' && quiz.userAttemptStatus !== 'completed';
    }
    // For ended filter, include ended quizzes and completed active quizzes
    if (activeFilter === 'ended') {
      return quiz.status === 'ended' || (quiz.status === 'active' && quiz.userAttemptStatus === 'completed');
    }
    return quiz.status === activeFilter;
  });

  const scheduledQuizzes = quizzes.filter((q) => q.status === 'scheduled');
  const activeQuizzes = quizzes.filter((q) => q.status === 'active' && q.userAttemptStatus !== 'completed');
  const endedQuizzes = quizzes.filter((q) => q.status === 'ended' || (q.status === 'active' && q.userAttemptStatus === 'completed'));

  if (loading) {
    return <Loading message="Loading quizzes..." />;
  }

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Quizzes</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => navigation.navigate('CreateQuizRoom')}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle" size={24} color={COLORS.white} />
          <Text style={styles.createButtonText}>Create</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'all' && styles.filterTabActive]}
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'all' && styles.filterTabTextActive]}>
              All ({quizzes.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'scheduled' && styles.filterTabActive]}
            onPress={() => setActiveFilter('scheduled')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'scheduled' && styles.filterTabTextActive]}>
              Scheduled ({scheduledQuizzes.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'active' && styles.filterTabActive]}
            onPress={() => setActiveFilter('active')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'active' && styles.filterTabTextActive]}>
              Active ({activeQuizzes.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'ended' && styles.filterTabActive]}
            onPress={() => setActiveFilter('ended')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'ended' && styles.filterTabTextActive]}>
              Ended ({endedQuizzes.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Quiz List */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {filteredQuizzes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No quizzes found</Text>
            <Text style={styles.emptySubtext}>
              {activeFilter === 'all'
                ? "You haven't joined or created any quizzes yet"
                : `No ${activeFilter} quizzes`}
            </Text>
          </View>
        ) : (
          filteredQuizzes.map((quiz) => {
            const host = isHost(quiz);
            const statusColor = getStatusColor(quiz);
            const statusIcon = getStatusIcon(quiz);
            const displayStatus = getDisplayStatus(quiz);

            return (
              <TouchableOpacity
                key={quiz._id}
                onPress={() => handleQuizPress(quiz)}
                activeOpacity={0.7}
              >
                <Card style={styles.quizCard}>
                  <View style={styles.quizHeader}>
                    <View style={styles.quizTitleContainer}>
                      <Text style={styles.quizTitle} numberOfLines={2}>
                        {quiz.title}
                      </Text>
                      {host && (
                        <View style={styles.hostBadge}>
                          <Ionicons name="star" size={14} color={COLORS.accent} />
                          <Text style={styles.hostBadgeText}>Host</Text>
                        </View>
                      )}
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}>
                      <Ionicons name={statusIcon} size={16} color={statusColor} />
                      <Text style={[styles.statusText, { color: statusColor }]}>
                        {displayStatus}
                      </Text>
                    </View>
                  </View>

                  {quiz.description && (
                    <Text style={styles.quizDescription} numberOfLines={2}>
                      {quiz.description}
                    </Text>
                  )}

                  <View style={styles.quizInfo}>
                    <View style={styles.infoItem}>
                      <Ionicons name="calendar-outline" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.infoText}>{formatDateTime(quiz.startTime)}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.infoText}>{quiz.duration} min</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Ionicons name="trophy-outline" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.infoText}>{quiz.totalMarks} marks</Text>
                    </View>
                  </View>

                  <View style={styles.quizFooter}>
                    <View style={styles.participantsInfo}>
                      <Ionicons name="people-outline" size={16} color={COLORS.textSecondary} />
                      <Text style={styles.participantsText}>
                        {quiz.stats?.totalJoined || quiz.participants?.length || 0} participants
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  createButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
  filterContainer: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterScrollContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  filterTab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    marginRight: SPACING.sm,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
  },
  filterTabText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl * 2,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  quizCard: {
    marginBottom: SPACING.md,
    padding: SPACING.md,
  },
  quizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  quizTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginRight: SPACING.sm,
  },
  quizTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${COLORS.accent}20`,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
  },
  hostBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.accent,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  quizDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  quizInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.sm,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  infoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  quizFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  participantsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  participantsText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});
