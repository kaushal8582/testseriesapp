import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  StatusBar,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Exam, Test } from '../types';
import { useAuth } from '../context/AuthContext';
import * as examApi from '../api/exam';
import * as categoryApi from '../api/category';
import * as userApi from '../api/user';
import * as testApi from '../api/test';
import * as quizRoomApi from '../api/quizRoom';
import * as leaderboardApi from '../api/leaderboard';
import * as dailyChallengeApi from '../api/dailyChallenge';
import { Category } from '../api/category';
import { DailyChallenge } from '../api/dailyChallenge';
import { RootStackParamList, MainTabParamList, QuizRoom, LeaderboardEntry } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  StackNavigationProp<RootStackParamList>
>;

interface Props {
  navigation: HomeScreenNavigationProp;
}

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [studyStreak, setStudyStreak] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(5);
  const [completedToday, setCompletedToday] = useState(0);
  const [level, setLevel] = useState(1);
  const [currentXP, setCurrentXP] = useState(0);
  const [totalXP, setTotalXP] = useState(0);
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallenge[]>([]);
  const [recentTests, setRecentTests] = useState<Test[]>([]);
  
  // Create Quiz Room Modal
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [selectedTest, setSelectedTest] = useState<Test | null>(null);
  const [tests, setTests] = useState<Test[]>([]);
  const [roomStartTime, setRoomStartTime] = useState('');
  const [showDateTimePicker, setShowDateTimePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<'today' | 'tomorrow' | 'custom'>('today');
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [selectedHour, setSelectedHour] = useState(2);
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [selectedAmPm, setSelectedAmPm] = useState<'AM' | 'PM'>('PM');
  
  // Join Quiz Room Modal
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load all independent data in parallel
      await Promise.all([
        loadExams(), // This will also trigger loadRecentTests internally
        loadCategories(),
        loadStudyStreak(),
        loadGamification(),
        loadDailyChallenges(),
      ]);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Continue even if some data fails to load
    } finally {
      setLoading(false);
    }
  };

  const loadExams = async () => {
    try {
      const response = await examApi.getExams({ limit: 50 });
      const examsData = response?.exams || [];
      const examsArray = Array.isArray(examsData) ? examsData : [];
      setExams(examsArray);
      // Load tests after exams are loaded
      if (examsArray.length > 0) {
        // Use the newly loaded exams array directly
        await loadRecentTests(examsArray);
      }
    } catch (error: any) {
      console.error('Failed to load exams:', error);
      setExams([]);
    }
  };

  const loadStudyStreak = async () => {
    try {
      const streakData = await userApi.getUserStudyStreak();
      setStudyStreak(streakData.currentStreak || 0);
      setDailyGoal(streakData.dailyGoal || 5);
      setCompletedToday(streakData.completedToday || 0);
    } catch (error: any) {
      console.error('Failed to load study streak:', error);
      setStudyStreak(0);
      setDailyGoal(5);
      setCompletedToday(0);
    }
  };

  const loadGamification = async () => {
    try {
      const userProfile = await userApi.getUserProfile();
      if ((userProfile as any).gamification) {
        const gam = (userProfile as any).gamification;
        setLevel(gam.level || 1);
        setTotalXP(gam.totalXP || 0);
        // Calculate current XP for level (assuming 100 XP per level)
        const xpForCurrentLevel = (gam.totalXP || 0) % 100;
        setCurrentXP(xpForCurrentLevel);
      }
    } catch (error: any) {
      console.error('Failed to load gamification:', error);
    }
  };

  const loadRecentTests = async (examsToLoad?: Exam[]) => {
    try {
      // Load tests from all exams in parallel, limit to 10
      const allTests: Test[] = [];
      const examsList = examsToLoad || exams;
      const examsToFetch = examsList.slice(0, 5); // Limit to first 5 exams to avoid too many calls
      
      // Fetch tests from all exams in parallel
      const testPromises = examsToFetch.map(async (exam) => {
        try {
          const response = await testApi.getTests(exam._id, { limit: 10 });
          return response?.tests || [];
        } catch (error) {
          // Return empty array if one exam fails
          console.warn(`Failed to load tests for exam ${exam._id}:`, error);
          return [];
        }
      });
      
      const testResults = await Promise.all(testPromises);
      
      // Flatten and limit to 10 tests
      testResults.forEach((tests) => {
        allTests.push(...tests);
      });
      
      // Sort by creation date (newest first) and limit to 10
      const sortedTests = allTests
        .sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        })
        .slice(0, 10);
      
      setRecentTests(sortedTests);
    } catch (error: any) {
      console.error('Failed to load recent tests:', error);
      setRecentTests([]);
    }
  };

  const loadDailyChallenges = async () => {
    try {
      const challenges = await dailyChallengeApi.getTodayChallenges();
      setDailyChallenges(challenges || []);
    } catch (error: any) {
      console.error('Failed to load daily challenges:', error);
      setDailyChallenges([]);
    }
  };

  const loadCategories = async () => {
    try {
      const categoriesData = await categoryApi.getCategories({ isActive: true });
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (error: any) {
      console.error('Failed to load categories:', error);
      setCategories([]);
      // Error is handled gracefully by showing empty state
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleCategoryPress = (category: string) => {
    navigation.navigate('ExamList', { category });
  };

  const handleCreateRoom = async () => {
    if (!selectedTest) {
      Alert.alert('Error', 'Please select a test');
      return;
    }
    if (!roomStartTime) {
      Alert.alert('Error', 'Please select a start time');
      return;
    }

    try {
      const room = await quizRoomApi.createRoom({
        roomType: 'platform_test',
        testId: selectedTest._id,
        startTime: roomStartTime,
      });
      
      Alert.alert(
        'Room Created!',
        `Room Code: ${room.roomCode}\n\nShare this code with your friends to join!`,
        [
          { text: 'OK', onPress: () => {
            setShowCreateRoom(false);
            setSelectedTest(null);
            setRoomStartTime('');
            setSelectedDate('today');
            setSelectedHour(2);
            setSelectedMinute(0);
            setSelectedAmPm('PM');
            // Navigate to waiting lobby
            navigation.navigate('QuizRoomDetails', { roomCode: room.roomCode });
          }},
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create room');
    }
  };

  const handleJoinRoom = async () => {
    if (!roomCode.trim()) {
      Alert.alert('Error', 'Please enter a room code');
      return;
    }

    setJoiningRoom(true);
    try {
      const result = await quizRoomApi.joinRoom(roomCode.trim());
      setShowJoinRoom(false);
      setRoomCode('');
      navigation.navigate('QuizRoomDetails', { roomCode: result.quizRoom.roomCode });
    } catch (error: any) {
      // Extract more specific error message
      const errorMessage = error.response?.data?.error || error.message || 'Failed to join room';
      Alert.alert('Error', errorMessage);
    } finally {
      setJoiningRoom(false);
    }
  };

  const handleCloseJoinRoom = () => {
    setShowJoinRoom(false);
    setRoomCode('');
    setJoiningRoom(false);
  };

  const loadTestsForExam = async (examId: string) => {
    try {
      const response = await testApi.getTests(examId);
      setTests(response.tests || []);
    } catch (error: any) {
      console.error('Failed to load tests:', error);
      setTests([]);
    }
  };

  const getSelectedDateTime = (): Date => {
    const now = new Date();
    let date = new Date();

    if (selectedDate === 'today') {
      date = new Date(now);
    } else if (selectedDate === 'tomorrow') {
      date = new Date(now);
      date.setDate(date.getDate() + 1);
    } else if (customDate) {
      date = new Date(customDate);
    }

    let hour = selectedHour;
    if (selectedAmPm === 'PM' && hour !== 12) {
      hour += 12;
    } else if (selectedAmPm === 'AM' && hour === 12) {
      hour = 0;
    }

    date.setHours(hour, selectedMinute, 0, 0);
    return date;
  };

  const formatSelectedTime = (): string => {
    let dateStr = '';
    if (selectedDate === 'today') {
      dateStr = 'Today';
    } else if (selectedDate === 'tomorrow') {
      dateStr = 'Tomorrow';
    } else if (customDate) {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      dateStr = `${days[customDate.getDay()]}, ${months[customDate.getMonth()]} ${customDate.getDate()}`;
    } else {
      dateStr = 'Today';
    }

    const hour12 = selectedHour === 0 ? 12 : selectedHour > 12 ? selectedHour - 12 : selectedHour;
    const minuteStr = selectedMinute.toString().padStart(2, '0');
    return `${dateStr} at ${hour12}:${minuteStr} ${selectedAmPm}`;
  };

  const handleConfirmDateTime = () => {
    const dateTime = getSelectedDateTime();
    setRoomStartTime(dateTime.toISOString());
    setShowDateTimePicker(false);
  };

  if (loading) {
    return <Loading message="Loading..." />;
  }

  const xpForNextLevel = 100;
  const xpProgress = currentXP;
  const xpNeeded = xpForNextLevel - xpProgress;

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.welcomeText}>Welcome back,</Text>
              <Text style={styles.userName}>{user?.name || 'User'}</Text>
        </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Profile')}
              style={styles.profileButton}
            >
              {user?.profilePicture ? (
                <Image
                  source={{ uri: user.profilePicture }}
                  style={styles.profileIcon}
                />
              ) : (
                <View style={styles.profileIconPlaceholder}>
                  <Ionicons name="person" size={24} color={COLORS.text} />
                </View>
              )}
            </TouchableOpacity>
          </View>
      </View>

        {/* Quick Actions */}
      <View style={styles.section}>
          <Text style={styles.sectionTitle}></Text>
          <View style={styles.quickActionsContainer}>
            <TouchableOpacity
              style={[styles.quickActionCard, styles.createQuizCard]}
              onPress={() => {
                navigation.navigate('CreateQuizRoom');
              }}
            >
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="add-circle" size={32} color={COLORS.white} />
      </View>
              <Text style={styles.quickActionTitle}>Create Quiz</Text>
              <Text style={styles.quickActionSubtitle}>Start a room</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionCard, styles.joinQuizCard]}
              onPress={() => setShowJoinRoom(true)}
            >
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="people" size={32} color={COLORS.white} />
              </View>
              <Text style={styles.quickActionTitle}>Join Quiz</Text>
              <Text style={styles.quickActionSubtitle}>Enter code</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionCard, styles.leaderboardCard]}
              onPress={() => {
                navigation.navigate('Leaderboard');
              }}
            >
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="trophy" size={32} color={COLORS.white} />
              </View>
              <Text style={styles.quickActionTitle}>Leaderboard</Text>
              <Text style={styles.quickActionSubtitle}>View ranking</Text>
            </TouchableOpacity>
          </View>
      </View>

        {/* Progress/Status Card */}
      <View style={styles.section}>
          <Card style={styles.progressCard}>
            <View style={styles.progressLeft}>
              <View style={styles.progressIconRow}>
                <Ionicons name="trophy" size={24} color={COLORS.accent} />
                <Text style={styles.progressLabel}>Level {level}</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: `${(xpProgress / xpForNextLevel) * 100}%` }]} />
              </View>
              <Text style={styles.progressText}>{xpProgress} / {xpForNextLevel} XP</Text>
            </View>
            <View style={styles.progressRight}>
              <View style={styles.progressIconRow}>
                <Ionicons name="flame" size={24} color={COLORS.error} />
                <Text style={styles.progressLabel}>{studyStreak} Day{studyStreak !== 1 ? 's' : ''}</Text>
              </View>
              <Text style={styles.progressSubtext}>Today: {completedToday}/{dailyGoal}</Text>
              <View style={styles.progressBarContainer}>
                <View 
                  style={[
                    styles.progressBarSmall, 
                    { 
                      width: dailyGoal > 0 
                        ? `${Math.min(100, Math.max(0, (completedToday / dailyGoal) * 100))}%` 
                        : '0%',
                      backgroundColor: COLORS.error 
                    }
                  ]} 
                />
              </View>
            </View>
          </Card>
      </View>

        {/* Daily Challenges */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
              <Ionicons name="calendar" size={20} color={COLORS.text} />
              <Text style={styles.sectionTitle}>Daily Challenges</Text>
            </View>
            {dailyChallenges.length > 0 ? (
              dailyChallenges.map((challenge) => {
                const progress = challenge.progress || 0;
                const target = challenge.target || 1;
                const progressPercentage = Math.min(100, Math.max(0, (progress / target) * 100));
                const isCompleted = challenge.isCompleted || progress >= target;
                
                return (
                  <TouchableOpacity
                    key={challenge._id}
                    onPress={() => {
                      // Navigate to challenge or start challenge
                      if (challenge.challengeType === 'daily_test' && challenge.targetTest) {
                        navigation.navigate('TestInstruction', {
                          testId: challenge.targetTest._id,
                          test: challenge.targetTest as any,
                          dailyChallengeId: challenge._id, // Pass daily challenge ID
                        });
                      } else {
                        Alert.alert('Daily Challenge', challenge.description || challenge.title);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Card style={[styles.challengeCard, isCompleted && styles.challengeCardCompleted]}>
                      <View style={styles.challengeContent}>
                        <View style={[styles.challengeIconContainer, isCompleted && styles.challengeIconContainerCompleted]}>
                          <Ionicons 
                            name={isCompleted ? "checkmark-circle" : "calendar"} 
                            size={28} 
                            color={isCompleted ? COLORS.success : COLORS.accent} 
                          />
                        </View>
                        <View style={styles.challengeInfo}>
                          <View style={styles.challengeHeader}>
                            <Text style={styles.challengeTitle}>{challenge.title}</Text>
                            {isCompleted && (
                              <View style={styles.completedBadge}>
                                <Text style={styles.completedBadgeText}>Completed</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.challengeDescription} numberOfLines={1}>
                            {challenge.description || challenge.title}
                          </Text>
                          <View style={styles.challengeProgress}>
                            {!isCompleted ? (
                              <>
                                <Text style={styles.challengeProgressText}>
                                  {progress}/{target}
                                </Text>
                                <View style={styles.challengeProgressBarContainer}>
                                  <View 
                                    style={[
                                      styles.challengeProgressBar, 
                                      { width: `${progressPercentage}%` }
                                    ]} 
                                  />
                                </View>
                              </>
                            ) : (
                              <Text style={styles.challengeCompletedText}>
                                ✓ Challenge completed!
                              </Text>
                            )}
                          </View>
                          {challenge.participantsCount > 0 && (
                            <View style={styles.challengeStats}>
                              <Ionicons name="people" size={14} color={COLORS.textSecondary} />
                              <Text style={styles.challengeStatsText}>
                                {challenge.participantsCount} participants
                              </Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.challengeRewards}>
                          <View style={styles.rewardItem}>
                            <Ionicons name="trophy" size={18} color={COLORS.accent} />
                            <Text style={styles.rewardText}>{challenge.reward?.xp || 0} XP</Text>
                          </View>
                          <View style={styles.rewardItem}>
                            <Ionicons name="star" size={18} color={COLORS.warning} />
                            <Text style={styles.rewardText}>{challenge.reward?.coins || 0}</Text>
                          </View>
                        </View>
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyChallengeContainer}>
                <Ionicons name="calendar-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.emptyChallengeText}>No daily challenges available</Text>
              </View>
            )}
          </View>

        {/* Exam Categories */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
            <Ionicons name="grid" size={20} color={COLORS.text} />
          <Text style={styles.sectionTitle}>Exam Categories</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Categories')}
            style={styles.seeAllButton}
          >
            <Text style={styles.seeAllText}>See All</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.categories}
          contentContainerStyle={styles.categoriesContent}
        >
          {categories.length > 0 ? (
            categories.map((category) => (
              <TouchableOpacity
                key={category._id}
                style={styles.categoryCard}
                onPress={() => handleCategoryPress(category.name)}
                activeOpacity={0.7}
              >
                {category.icon ? (
                  <Image
                    source={{ uri: category.icon }}
                    style={styles.categoryIcon}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={[styles.categoryIconPlaceholder, { backgroundColor: category.color || COLORS.primary }]}>
                    <Text style={styles.categoryIconText}>{category.name.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
                <Text style={styles.categoryText}>{category.name}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>No categories available</Text>
          )}
        </ScrollView>
      </View>

        {/* Recent Tests */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
              <Ionicons name="document-text" size={20} color={COLORS.text} />
              <Text style={styles.sectionTitle}>Recent Tests</Text>
        </View>
            {recentTests.length > 0 ? (
              recentTests.map((test) => (
                <Card
                  key={test._id}
                  onPress={() => navigation.navigate('TestInstruction', { testId: test._id, test })}
                  style={styles.testCardList}
                >
                  <View style={styles.testCardListHeader}>
                    <Ionicons name="document-text" size={24} color={COLORS.primary} />
                    <View style={styles.testCardListContent}>
                      <Text style={styles.testCardListTitle} numberOfLines={2}>
                        {test.testName}
                      </Text>
                      <View style={styles.testCardListInfo}>
                        <View style={styles.testCardListInfoRow}>
                          <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
                          <Text style={styles.testCardListInfoText}>{test.duration} min</Text>
                        </View>
                        <View style={styles.testCardListInfoRow}>
                          <Ionicons name="trophy-outline" size={16} color={COLORS.textSecondary} />
                          <Text style={styles.testCardListInfoText}>{test.totalMarks} marks</Text>
                        </View>
                        {test.totalQuestions && (
                          <View style={styles.testCardListInfoRow}>
                            <Ionicons name="help-circle-outline" size={16} color={COLORS.textSecondary} />
                            <Text style={styles.testCardListInfoText}>{test.totalQuestions} questions</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                </Card>
              ))
            ) : (
              <View style={styles.emptyTestContainer}>
                <Ionicons name="document-text-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.emptyTestText}>No recent tests available</Text>
              </View>
            )}
          </View>
      </ScrollView>

      {/* Create Quiz Room Modal */}
      <Modal
        visible={showCreateRoom}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateRoom(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Quiz Room</Text>
              <TouchableOpacity onPress={() => setShowCreateRoom(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
        </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>Select Exam</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.examSelector}>
                {exams.length > 0 ? (
                  exams.map((exam) => (
                    <TouchableOpacity
            key={exam._id}
                      style={styles.examOption}
                      onPress={() => loadTestsForExam(exam._id)}
                    >
                      <Text style={styles.examOptionText}>{exam.title}</Text>
                    </TouchableOpacity>
                  ))
                ) : (
            <Text style={styles.emptyText}>No exams available</Text>
                )}
              </ScrollView>

              <Text style={styles.modalLabel}>Select Test</Text>
              {tests.length > 0 ? (
                <View style={styles.testList}>
                  {tests.map((test) => (
                    <TouchableOpacity
                      key={test._id}
                      style={[
                        styles.testOption,
                        selectedTest?._id === test._id && styles.testOptionSelected,
                      ]}
                      onPress={() => setSelectedTest(test)}
                    >
                      <Text style={styles.testOptionText}>{test.testName}</Text>
                      {selectedTest?._id === test._id && (
                        <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
          </View>
              ) : (
                <Text style={styles.emptyText}>No tests available. Select an exam first.</Text>
              )}

              <Text style={styles.modalLabel}>Start Time</Text>
              <TouchableOpacity
                style={styles.timeSelectorButton}
                onPress={() => setShowDateTimePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
                <Text style={styles.timeSelectorText}>
                  {roomStartTime ? formatSelectedTime() : 'Select Date & Time'}
                </Text>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowCreateRoom(false)}
              >
                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handleCreateRoom}
              >
                <Text style={styles.modalButtonTextPrimary}>Create Room</Text>
              </TouchableOpacity>
      </View>
          </View>
        </View>
      </Modal>

      {/* Join Quiz Room Modal */}
      <Modal
        visible={showJoinRoom}
        transparent
        animationType="slide"
        onRequestClose={handleCloseJoinRoom}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Join Quiz Room</Text>
              <TouchableOpacity onPress={handleCloseJoinRoom} disabled={joiningRoom}>
                <Ionicons name="close" size={24} color={joiningRoom ? COLORS.textSecondary : COLORS.text} />
              </TouchableOpacity>
              </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Enter Room Code</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter room code"
                value={roomCode}
                onChangeText={setRoomCode}
                autoCapitalize="characters"
                placeholderTextColor={COLORS.textSecondary}
                editable={!joiningRoom}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel, joiningRoom && styles.modalButtonDisabled]}
                onPress={handleCloseJoinRoom}
                disabled={joiningRoom}
              >
                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary, joiningRoom && styles.modalButtonDisabled]}
                onPress={handleJoinRoom}
                disabled={joiningRoom || !roomCode.trim()}
              >
                <Text style={styles.modalButtonTextPrimary}>
                  {joiningRoom ? 'Joining...' : 'Join'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Date & Time Picker Modal */}
      <Modal
        visible={showDateTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDateTimePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.dateTimeModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date & Time</Text>
              <TouchableOpacity onPress={() => setShowDateTimePicker(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.dateTimeScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.dateTimeLabel}>Date</Text>
              <View style={styles.dateButtonsContainer}>
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    selectedDate === 'today' && styles.dateButtonSelected,
                  ]}
                  onPress={() => setSelectedDate('today')}
                >
                  <Text
                    style={[
                      styles.dateButtonText,
                      selectedDate === 'today' && styles.dateButtonTextSelected,
                    ]}
                  >
                    Today
              </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    selectedDate === 'tomorrow' && styles.dateButtonSelected,
                  ]}
                  onPress={() => setSelectedDate('tomorrow')}
                >
                  <Text
                    style={[
                      styles.dateButtonText,
                      selectedDate === 'tomorrow' && styles.dateButtonTextSelected,
                    ]}
                  >
                    Tomorrow
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    selectedDate === 'custom' && styles.dateButtonSelected,
                  ]}
                  onPress={() => {
                    setSelectedDate('custom');
                    if (!customDate) {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 2);
                      setCustomDate(tomorrow);
                    }
                  }}
                >
                  <Text
                    style={[
                      styles.dateButtonText,
                      selectedDate === 'custom' && styles.dateButtonTextSelected,
                    ]}
                  >
                    {customDate
                      ? customDate.toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Custom'}
              </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.dateTimeLabel}>Time</Text>
              <View style={styles.timePickerContainer}>
                <View style={styles.pickerColumn}>
                  <ScrollView
                    style={styles.pickerScroll}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={50}
                    decelerationRate="fast"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((hour) => (
                      <TouchableOpacity
                        key={hour}
                        style={[
                          styles.pickerItem,
                          selectedHour === hour && styles.pickerItemSelected,
                        ]}
                        onPress={() => setSelectedHour(hour)}
                      >
                        <Text
                          style={[
                            styles.pickerItemText,
                            selectedHour === hour && styles.pickerItemTextSelected,
                          ]}
                        >
                          {hour}
                        </Text>
                      </TouchableOpacity>
                    ))}
      </ScrollView>
              </View>

                <Text style={styles.pickerSeparator}>:</Text>

                <View style={styles.pickerColumn}>
                  <ScrollView
                    style={styles.pickerScroll}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={50}
                    decelerationRate="fast"
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((minute) => (
                      <TouchableOpacity
                        key={minute}
                        style={[
                          styles.pickerItem,
                          selectedMinute === minute && styles.pickerItemSelected,
                        ]}
                        onPress={() => setSelectedMinute(minute)}
                      >
                        <Text
                          style={[
                            styles.pickerItemText,
                            selectedMinute === minute && styles.pickerItemTextSelected,
                          ]}
                        >
                          {minute.toString().padStart(2, '0')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
              </View>

                <View style={styles.pickerColumn}>
                  <ScrollView
                    style={styles.pickerScroll}
                    showsVerticalScrollIndicator={false}
                    snapToInterval={50}
                    decelerationRate="fast"
                  >
                    {(['AM', 'PM'] as const).map((amPm) => (
                      <TouchableOpacity
                        key={amPm}
                        style={[
                          styles.pickerItem,
                          selectedAmPm === amPm && styles.pickerItemSelected,
                        ]}
                        onPress={() => setSelectedAmPm(amPm)}
                      >
                        <Text
                          style={[
                            styles.pickerItemText,
                            selectedAmPm === amPm && styles.pickerItemTextSelected,
                          ]}
                        >
                          {amPm}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
            </View>
          </View>

              <View style={styles.selectedTimeDisplay}>
                <Ionicons name="calendar" size={18} color={COLORS.primary} />
                <Text style={styles.selectedTimeText}>{formatSelectedTime()}</Text>
      </View>
      </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowDateTimePicker(false)}
              >
                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handleConfirmDateTime}
              >
                <Text style={styles.modalButtonTextPrimary}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
      </View>
      </Modal>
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
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: SPACING.xl,
  },
  headerSection: {
    padding: SPACING.lg,
    paddingTop: SPACING.lg + 10,
    backgroundColor: COLORS.white,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  userName: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
  },
  profileIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  profileIconPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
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
    flex: 1,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  quickActionsContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  quickActionCard: {
    flex: 1,
    borderRadius: 16,
    padding: SPACING.md,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
  },
  createQuizCard: {
    backgroundColor: COLORS.primary,
  },
  joinQuizCard: {
    backgroundColor: COLORS.secondary,
  },
  leaderboardCard: {
    backgroundColor: COLORS.accent,
  },
  quickActionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  quickActionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  quickActionSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.white,
    opacity: 0.9,
  },
  progressCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    marginBottom: 0,
  },
  progressLeft: {
    flex: 1,
    marginRight: SPACING.lg,
  },
  progressRight: {
    flex: 1,
    alignItems: 'flex-start',
  },
  progressIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  progressLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  progressSubtext: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  progressBarSmall: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  challengeCard: {
    marginBottom: SPACING.md,
  },
  challengeCardCompleted: {
    backgroundColor: COLORS.success + '10',
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  challengeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  challengeInfo: {
    flex: 1,
  },
  challengeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.accent + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeIconContainerCompleted: {
    backgroundColor: COLORS.success + '15',
  },
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs / 2,
  },
  challengeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  completedBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs / 2,
    borderRadius: 12,
  },
  completedBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.white,
  },
  challengeDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  challengeProgress: {
    flexDirection: 'column',
    gap: SPACING.xs,
  },
  challengeProgressText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  challengeProgressBarContainer: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: SPACING.xs,
  },
  challengeProgressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  challengeCompletedText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.success,
    fontWeight: '600',
  },
  challengeStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs / 2,
    marginTop: SPACING.xs,
  },
  challengeStatsText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  emptyChallengeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyChallengeText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  challengeRewards: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  rewardText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  categories: {
    marginHorizontal: -SPACING.lg,
  },
  categoriesContent: {
    paddingHorizontal: SPACING.lg,
  },
  categoryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginRight: SPACING.md,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    width: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryIcon: {
    width: 60,
    height: 60,
    marginBottom: SPACING.xs,
  },
  categoryIconPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  categoryIconText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
  },
  categoryText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalScroll: {
    maxHeight: 400,
  },
  modalBody: {
    marginBottom: SPACING.md,
  },
  modalLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    marginTop: SPACING.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  examSelector: {
    marginBottom: SPACING.md,
  },
  examOption: {
    padding: SPACING.sm,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 8,
  },
  examOptionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  testList: {
    marginBottom: SPACING.md,
  },
  testOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: SPACING.sm,
  },
  testOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  testOptionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  timeSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  timeSelectorText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  modalButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: COLORS.backgroundSecondary,
  },
  modalButtonPrimary: {
    backgroundColor: COLORS.primary,
  },
  modalButtonTextCancel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  modalButtonTextPrimary: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
  modalButtonDisabled: {
    opacity: 0.5,
  },
  dateTimeModalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    padding: SPACING.lg,
  },
  dateTimeScroll: {
    maxHeight: 500,
  },
  dateTimeLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },
  dateButtonsContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  dateButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
  },
  dateButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  dateButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  dateButtonTextSelected: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  timePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 200,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    paddingVertical: SPACING.md,
  },
  pickerColumn: {
    flex: 1,
    height: '100%',
  },
  pickerScroll: {
    flex: 1,
  },
  pickerItem: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  pickerItemSelected: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    marginHorizontal: SPACING.xs,
  },
  pickerItemText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  pickerItemTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
  pickerSeparator: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginHorizontal: SPACING.xs,
  },
  selectedTimeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '10',
    padding: SPACING.md,
    borderRadius: 12,
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  selectedTimeText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  testCardList: {
    marginBottom: SPACING.md,
  },
  testCardListHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  testCardListContent: {
    flex: 1,
  },
  testCardListTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  testCardListInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  testCardListInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  testCardListInfoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  emptyTestContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyTestText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
});
