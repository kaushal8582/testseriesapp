import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, Modal } from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { Button } from '../components/Button';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { TestAttemptDetails } from '../types';
import * as testAttemptApi from '../api/testAttempt';
import * as analyticsApi from '../api/analytics';
import * as leaderboardApi from '../api/leaderboard';
import { LeaderboardEntry } from '../api/analytics';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

type ResultScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Result'>;
type ResultScreenRouteProp = RouteProp<RootStackParamList, 'Result'>;

interface Props {
  navigation: ResultScreenNavigationProp;
  route: ResultScreenRouteProp;
}

const screenWidth = Dimensions.get('window').width;

type SolutionTab = 'all' | 'correct' | 'incorrect' | 'unattempted';

export const ResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const { attemptId } = route.params;
  const [result, setResult] = useState<TestAttemptDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [mainTab, setMainTab] = useState<'results' | 'solutions'>('results');
  const [activeTab, setActiveTab] = useState<SolutionTab>('all');
  const [showSolutions, setShowSolutions] = useState<Map<string, boolean>>(new Map());
  const [language, setLanguage] = useState<'english' | 'hindi'>('english');
  const [showSidebar, setShowSidebar] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [userRankData, setUserRankData] = useState<any>(null);
  const [dailyChallengeId, setDailyChallengeId] = useState<string | null>(null);
  const [dailyChallengeLeaderboard, setDailyChallengeLeaderboard] = useState<any>(null);
  const [dailyChallengeUserRank, setDailyChallengeUserRank] = useState<any>(null);
  const [loadingDailyChallengeLeaderboard, setLoadingDailyChallengeLeaderboard] = useState(false);
  const questionsScrollRef = useRef<ScrollView>(null);
  const questionRefs = useRef<Map<string, number>>(new Map());
  const solutionRefs = useRef<Map<string, any>>(new Map());

  useEffect(() => {
    loadResult();
  }, [attemptId]);

  // Reset current question index when tab changes
  useEffect(() => {
    setCurrentQuestionIndex(0);
  }, [activeTab]);

  const loadResult = async () => {
    try {
      console.log('=== LOADING RESULT ===');
      console.log('AttemptId:', attemptId);
      setLoading(true);
      
      const data = await testAttemptApi.getTestAttemptDetails(attemptId);
      console.log('=== DATA RECEIVED ===');
      console.log('Full data:', JSON.stringify(data, null, 2));
      console.log('Data type:', typeof data);
      console.log('Has attempt?', !!data?.attempt);
      console.log('Has questions?', !!data?.questions);
      
      // Check if data structure is correct
      if (!data) {
        console.error('❌ No data received');
        setLoading(false);
        return;
      }
      
      if (!data.attempt) {
        console.error('❌ No attempt in data:', data);
        setLoading(false);
        return;
      }
      
      if (!data.questions) {
        console.error('❌ No questions in data:', data);
        setLoading(false);
        return;
      }
      
      console.log('✅ Data structure is valid');
      console.log('Attempt:', JSON.stringify(data.attempt, null, 2));
      console.log('Questions count:', data.questions?.length);
      
      setResult(data);
      
      // Extract dailyChallengeId if this is a daily challenge attempt
      let extractedDailyChallengeId: string | null = null;
      if (data?.attempt?.dailyChallengeId) {
        if (typeof data.attempt.dailyChallengeId === 'string') {
          extractedDailyChallengeId = data.attempt.dailyChallengeId;
        } else if (data.attempt.dailyChallengeId._id) {
          extractedDailyChallengeId = data.attempt.dailyChallengeId._id.toString();
        } else if (data.attempt.dailyChallengeId.toString) {
          extractedDailyChallengeId = data.attempt.dailyChallengeId.toString();
        }
      }
      setDailyChallengeId(extractedDailyChallengeId);
      
      // Load daily challenge leaderboard if this is a daily challenge
      if (extractedDailyChallengeId) {
        loadDailyChallengeLeaderboard(extractedDailyChallengeId).catch((error) => {
          console.error('Failed to load daily challenge leaderboard:', error);
        });
      }
      
      // Load leaderboard if testId is available
      // testId can be a string or an object (when populated)
      // For quiz attempts, testId might be null (custom quizzes), so skip leaderboard
      let testId: string | undefined;
      
      // Try multiple ways to extract testId
      if (data?.attempt?.testId) {
        if (typeof data.attempt.testId === 'string' && data.attempt.testId.trim() !== '') {
          testId = data.attempt.testId;
        } else if (data.attempt.testId._id) {
          testId = data.attempt.testId._id.toString();
        } else if (data.attempt.testId.toString && data.attempt.testId.toString().length > 0) {
          testId = data.attempt.testId.toString();
        }
      }
      
      // Fallback: try test object
      if (!testId && data?.attempt?.test?._id) {
        testId = data.attempt.test._id.toString();
      }
      
      // For quiz attempts with null testId (custom quizzes), don't load leaderboard
      // Only load if we have a valid testId
      console.log('TestId extracted:', testId);
      console.log('Is quiz attempt:', data?.attempt?.quizRoomId != null);
      
      if (testId && testId !== 'null' && testId !== 'undefined') {
        // Load leaderboard in background, don't block UI
        loadLeaderboard(testId).catch((error) => {
          // Log error but don't block UI - leaderboard is optional
          console.error('Failed to load leaderboard (non-blocking):', error);
        });
      } else {
        console.log('Skipping leaderboard load: testId not available (may be custom quiz)');
        setLeaderboard([]);
        setTotalAttempts(0);
      }
    } catch (error: any) {
      console.error('❌ FAILED TO LOAD RESULT');
      console.error('Error:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      console.error('Error response:', error.response?.data);
    } finally {
      setLoading(false);
      console.log('=== LOADING COMPLETE ===');
    }
  };

  const loadLeaderboard = async (testId: string) => {
    if (!testId || testId === 'null' || testId === 'undefined') {
      console.log('Invalid testId for leaderboard:', testId);
      setLeaderboard([]);
      setTotalAttempts(0);
      return;
    }
    
    setLoadingLeaderboard(true);
    try {
      console.log('Loading leaderboard for testId:', testId);
      const response = await analyticsApi.getTestLeaderboard(testId, { limit: 50 });
      console.log('Leaderboard response:', response);
      
      // Ensure leaderboard entries have proper user structure
      const validLeaderboard = (response?.leaderboard || []).filter(
        (entry) => {
          // Check if entry has user object with name or email
          if (entry.user && (entry.user.name || entry.user.email)) {
            return true;
          }
          // Fallback: check if entry has name/email directly (backward compatibility)
          if (entry.name || entry.email) {
            return true;
          }
          return false;
        }
      ).map((entry) => {
        // Normalize entry structure - ensure user object exists
        if (!entry.user && (entry.name || entry.email)) {
          return {
            ...entry,
            user: {
              _id: entry.userId || entry.user?._id || '',
              name: entry.name || entry.user?.name || 'Unknown User',
              email: entry.email || entry.user?.email || '',
            },
          };
        }
        return entry;
      });
      
      console.log('Valid leaderboard entries:', validLeaderboard.length);
      setLeaderboard(validLeaderboard);
      setTotalAttempts(response?.pagination?.total || 0);
      
      // Store userRank if available
      if (response?.userRank) {
        setUserRankData(response.userRank);
        console.log('User rank data:', response.userRank);
      } else {
        setUserRankData(null);
      }
    } catch (error: any) {
      console.error('Failed to load leaderboard:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error message:', error.message);
      setLeaderboard([]);
      setTotalAttempts(0);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const loadDailyChallengeLeaderboard = async (challengeId: string) => {
    setLoadingDailyChallengeLeaderboard(true);
    try {
      console.log('Loading daily challenge leaderboard for challengeId:', challengeId);
      const response = await leaderboardApi.getDailyChallengeLeaderboard({
        challengeId,
        limit: 50,
        offset: 0,
      });
      console.log('Daily challenge leaderboard response:', response);
      
      setDailyChallengeLeaderboard(response);
      if (response.userRankData) {
        setDailyChallengeUserRank(response.userRankData);
      }
    } catch (error: any) {
      console.error('Failed to load daily challenge leaderboard:', error);
      setDailyChallengeLeaderboard(null);
      setDailyChallengeUserRank(null);
    } finally {
      setLoadingDailyChallengeLeaderboard(false);
    }
  };

  const handleGoHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  if (loading) {
    return <Loading message="Loading results..." />;
  }

  if (!result) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.container}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>No result data available</Text>
            <Text style={styles.errorText}>AttemptId: {attemptId}</Text>
            <Button title="Go Home" onPress={handleGoHome} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!result.attempt) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.container}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>No attempt data in result</Text>
            <Text style={styles.errorText}>Result keys: {Object.keys(result).join(', ')}</Text>
            <Text style={[styles.errorText, { fontSize: 10 }]}>
              {JSON.stringify(result, null, 2)}
            </Text>
            <Button title="Go Home" onPress={handleGoHome} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const { attempt, questions } = result;
  
  if (!attempt || !questions) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.container}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Invalid result data</Text>
            <Button title="Go Home" onPress={handleGoHome} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Safely extract test name - ensure we never render an object
  const getTestName = () => {
    if (attempt.test?.testName) {
      return attempt.test.testName;
    }
    if (typeof attempt.testId === 'string') {
      return attempt.testId;
    }
    if (attempt.testId?._id) {
      return attempt.testId._id;
    }
    return 'Test';
  };

  const percentage = attempt.totalMarks > 0 
    ? ((attempt.score / attempt.totalMarks) * 100).toFixed(1)
    : '0';

  // Check if this is a quiz attempt
  const isQuizAttempt = attempt.quizRoomId != null;

  // Filter questions based on active tab
  const getFilteredQuestions = () => {
    if (!questions) return [];
    
    switch (activeTab) {
      case 'correct':
        return questions.filter((q) => q.answer.isCorrect);
      case 'incorrect':
        return questions.filter((q) => q.answer.selectedOption && !q.answer.isCorrect);
      case 'unattempted':
        return questions.filter((q) => !q.answer.selectedOption);
      default:
        return questions;
    }
  };

  const filteredQuestions = getFilteredQuestions();

  // Get counts for each tab
  const allCount = questions?.length || 0;
  const correctCount = questions?.filter((q) => q.answer.isCorrect).length || 0;
  const incorrectCount = questions?.filter((q) => q.answer.selectedOption && !q.answer.isCorrect).length || 0;
  const unattemptedCount = questions?.filter((q) => !q.answer.selectedOption).length || 0;

  // Get question status for color coding
  const getQuestionStatus = (questionItem: any) => {
    const answer = questionItem.answer;
    if (answer.isCorrect) return 'correct';
    if (answer.selectedOption && !answer.isCorrect) return 'incorrect';
    return 'unattempted';
  };

  // Navigate to specific question by index
  const navigateToQuestion = (index: number) => {
    if (index >= 0 && index < filteredQuestions.length) {
      setCurrentQuestionIndex(index);
      setShowSidebar(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < filteredQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  // Chart data
  const chartData = [
    {
      name: 'Correct',
      population: attempt.correctAnswers,
      color: COLORS.success,
      legendFontColor: COLORS.text,
    },
    {
      name: 'Wrong',
      population: attempt.wrongAnswers,
      color: COLORS.error,
      legendFontColor: COLORS.text,
    },
    {
      name: 'Skipped',
      population: attempt.skippedAnswers,
      color: COLORS.warning,
      legendFontColor: COLORS.text,
    },
  ];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getOptionColor = (option: string, question: any) => {
    const isCorrect = question.question.correctOption === option;
    const isSelected = question.answer.selectedOption === option;
    
    if (isCorrect) return COLORS.success;
    if (isSelected && !isCorrect) return COLORS.error;
    return COLORS.border;
  };

  const getOptionStyle = (option: string, question: any) => {
    const isCorrect = question.question.correctOption === option;
    const isSelected = question.answer.selectedOption === option;
    
    if (isCorrect) {
      return [styles.optionItem, styles.optionCorrect];
    }
    if (isSelected && !isCorrect) {
      return [styles.optionItem, styles.optionIncorrect];
    }
    return styles.optionItem;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconContainer}>
                <Ionicons name="trophy" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.headerTextContainer}>
                <View style={styles.headerTitleRow}>
                  <Text style={styles.headerLabel}>Test Results</Text>
                  {isQuizAttempt ? (
                    <View style={styles.quizBadge}>
                      <Ionicons name="people" size={14} color={COLORS.accent} />
                      <Text style={styles.quizBadgeText}>Quiz Mode</Text>
                    </View>
                  ) : (
                    <View style={styles.normalBadge}>
                      <Ionicons name="document-text" size={14} color={COLORS.primary} />
                      <Text style={styles.normalBadgeText}>Normal Mode</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {getTestName()}
                </Text>
              </View>
            </View>
            {mainTab === 'solutions' && (
              <TouchableOpacity
                onPress={() => setLanguage(language === 'english' ? 'hindi' : 'english')}
                style={[
                  styles.languageButton,
                  language === 'hindi' && styles.languageButtonActive
                ]}
              >
                <Ionicons 
                  name="language" 
                  size={18} 
                  color={language === 'hindi' ? COLORS.white : COLORS.primary} 
                />
                <Text style={[
                  styles.languageButtonText,
                  language === 'hindi' && styles.languageButtonTextActive
                ]}>
                  {language === 'english' ? 'EN' : 'HI'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Main Tabs */}
        <View style={styles.mainTabsContainer}>
          <TouchableOpacity
            style={[styles.mainTab, mainTab === 'results' && styles.mainTabActive]}
            onPress={() => setMainTab('results')}
          >
            <Ionicons 
              name="stats-chart" 
              size={20} 
              color={mainTab === 'results' ? COLORS.primary : COLORS.textSecondary} 
            />
            <Text style={[
              styles.mainTabText,
              mainTab === 'results' && styles.mainTabTextActive
            ]}>
              Results
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.mainTab, mainTab === 'solutions' && styles.mainTabActive]}
            onPress={() => setMainTab('solutions')}
          >
            <Ionicons 
              name="document-text" 
              size={20} 
              color={mainTab === 'solutions' ? COLORS.primary : COLORS.textSecondary} 
            />
            <Text style={[
              styles.mainTabText,
              mainTab === 'solutions' && styles.mainTabTextActive
            ]}>
              Solutions
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.contentScroll} showsVerticalScrollIndicator={true}>
          {mainTab === 'results' ? (
            <>
              {/* Daily Challenge Badge */}
              {dailyChallengeId && (
                <Card style={styles.dailyChallengeBadge}>
                  <View style={styles.dailyChallengeBadgeContent}>
                    <Ionicons name="calendar" size={28} color={COLORS.accent} />
                    <View style={styles.dailyChallengeBadgeInfo}>
                      <Text style={styles.dailyChallengeBadgeTitle}>Daily Challenge</Text>
                      <Text style={styles.dailyChallengeBadgeSubtitle}>
                        You completed today's challenge!
                      </Text>
                    </View>
                  </View>
                </Card>
              )}

              {/* Score Card */}
      <Card style={styles.scoreCard}>
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>Your Score</Text>
          <Text style={styles.scoreValue}>
            {attempt.score} / {attempt.totalMarks}
          </Text>
          <Text style={styles.scorePercentage}>{percentage}%</Text>
        </View>

        {attempt.rank && (
          <View style={styles.rankContainer}>
            <Ionicons name="trophy" size={24} color={COLORS.warning} />
            <Text style={styles.rankText}>Rank: #{attempt.rank}</Text>
          </View>
        )}
      </Card>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Ionicons name="checkmark-circle" size={32} color={COLORS.success} />
          <Text style={styles.statValue}>{attempt.correctAnswers}</Text>
          <Text style={styles.statLabel}>Correct</Text>
        </Card>

        <Card style={styles.statCard}>
          <Ionicons name="close-circle" size={32} color={COLORS.error} />
          <Text style={styles.statValue}>{attempt.wrongAnswers}</Text>
          <Text style={styles.statLabel}>Wrong</Text>
        </Card>

        <Card style={styles.statCard}>
          <Ionicons name="remove-circle" size={32} color={COLORS.warning} />
          <Text style={styles.statValue}>{attempt.skippedAnswers}</Text>
          <Text style={styles.statLabel}>Skipped</Text>
        </Card>
      </View>

      {/* Performance Metrics */}
      <Card style={styles.metricsCard}>
        <Text style={styles.sectionTitle}>Performance Metrics</Text>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Accuracy</Text>
          <Text style={styles.metricValue}>{attempt.accuracy}%</Text>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Time Taken</Text>
          <Text style={styles.metricValue}>{formatTime(attempt.timeTaken)}</Text>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Questions</Text>
          <Text style={styles.metricValue}>
            {attempt.correctAnswers + attempt.wrongAnswers + attempt.skippedAnswers}
          </Text>
        </View>
      </Card>

      {/* Chart */}
      <Card style={styles.chartCard}>
        <Text style={styles.sectionTitle}>Answer Distribution</Text>
        <PieChart
          data={chartData}
          width={screenWidth - SPACING.xl * 2}
          height={220}
          chartConfig={{
            color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
          }}
          accessor="population"
          backgroundColor="transparent"
          paddingLeft="15"
          absolute
        />
      </Card>

      {/* Daily Challenge Rank Card */}
      {dailyChallengeId && dailyChallengeUserRank && (
        <Card style={styles.dailyChallengeRankCard}>
          <View style={styles.dailyChallengeRankHeader}>
            <Ionicons name="calendar" size={24} color={COLORS.accent} />
            <Text style={styles.dailyChallengeRankTitle}>Daily Challenge Rank</Text>
          </View>
          <View style={styles.dailyChallengeRankContent}>
            <View style={styles.dailyChallengeRankMain}>
              <Text style={styles.dailyChallengeRankNumber}>#{dailyChallengeUserRank.rank}</Text>
              <Text style={styles.dailyChallengeRankOutOf}>
                out of {dailyChallengeUserRank.totalParticipants} participants
              </Text>
            </View>
            <View style={styles.dailyChallengeRankStats}>
              <View style={styles.dailyChallengeRankStatItem}>
                <Ionicons name="stats-chart" size={18} color={COLORS.primary} />
                <Text style={styles.dailyChallengeRankStatValue}>Top {dailyChallengeUserRank.percentile}%</Text>
                <Text style={styles.dailyChallengeRankStatLabel}>Percentile</Text>
              </View>
              <View style={styles.dailyChallengeRankStatItem}>
                <Ionicons name="trophy" size={18} color={COLORS.accent} />
                <Text style={styles.dailyChallengeRankStatValue}>
                  {dailyChallengeUserRank.score}/{dailyChallengeUserRank.totalMarks}
                </Text>
                <Text style={styles.dailyChallengeRankStatLabel}>Score</Text>
              </View>
              <View style={styles.dailyChallengeRankStatItem}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                <Text style={styles.dailyChallengeRankStatValue}>{dailyChallengeUserRank.accuracy}%</Text>
                <Text style={styles.dailyChallengeRankStatLabel}>Accuracy</Text>
              </View>
            </View>
          </View>
        </Card>
      )}

      {/* Daily Challenge Rewards */}
      {dailyChallengeId && (
        <Card style={styles.dailyChallengeRewardsCard}>
          <View style={styles.dailyChallengeRewardsHeader}>
            <Ionicons name="gift" size={24} color={COLORS.accent} />
            <Text style={styles.dailyChallengeRewardsTitle}>Challenge Rewards</Text>
          </View>
          <View style={styles.dailyChallengeRewardsContent}>
            <View style={styles.dailyChallengeRewardItem}>
              <Ionicons name="trophy" size={20} color={COLORS.accent} />
              <Text style={styles.dailyChallengeRewardLabel}>XP Earned</Text>
              <Text style={styles.dailyChallengeRewardValue}>+25 XP</Text>
            </View>
            <View style={styles.dailyChallengeRewardItem}>
              <Ionicons name="star" size={20} color={COLORS.warning} />
              <Text style={styles.dailyChallengeRewardLabel}>Coins Earned</Text>
              <Text style={styles.dailyChallengeRewardValue}>+25 Coins</Text>
            </View>
          </View>
        </Card>
      )}

      {/* User's Rank Card */}
      {userRankData && !dailyChallengeId && (
        <Card style={styles.userRankCard}>
          <View style={styles.userRankHeader}>
            <Ionicons name="trophy" size={24} color={COLORS.accent} />
            <Text style={styles.userRankTitle}>Your Rank</Text>
          </View>
          <View style={styles.userRankContent}>
            <View style={styles.userRankMain}>
              <Text style={styles.userRankNumber}>#{userRankData.rank}</Text>
              <Text style={styles.userRankOutOf}>
                out of {userRankData.totalParticipants} participants
              </Text>
            </View>
            <View style={styles.userRankStats}>
              <View style={styles.userRankStatItem}>
                <Ionicons name="stats-chart" size={18} color={COLORS.primary} />
                <Text style={styles.userRankStatValue}>Top {userRankData.percentile}%</Text>
                <Text style={styles.userRankStatLabel}>Percentile</Text>
              </View>
              <View style={styles.userRankStatItem}>
                <Ionicons name="trophy" size={18} color={COLORS.accent} />
                <Text style={styles.userRankStatValue}>
                  {userRankData.score}/{userRankData.totalMarks}
                </Text>
                <Text style={styles.userRankStatLabel}>Score</Text>
              </View>
              <View style={styles.userRankStatItem}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                <Text style={styles.userRankStatValue}>{userRankData.accuracy}%</Text>
                <Text style={styles.userRankStatLabel}>Accuracy</Text>
              </View>
            </View>
          </View>
        </Card>
      )}

      {/* Leaderboard Section */}
      <Card style={styles.leaderboardCard}>
        <View style={styles.leaderboardHeader}>
          <View>
            <Text style={styles.sectionTitle}>Test Ranking</Text>
            <Text style={styles.leaderboardSubtitle}>
              {totalAttempts > 0 ? `${totalAttempts} students attempted this test` : 'Loading...'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowLeaderboard(!showLeaderboard)}
            style={styles.toggleButton}
          >
            <Ionicons 
              name={showLeaderboard ? 'chevron-up' : 'chevron-down'} 
              size={20} 
              color={COLORS.primary} 
            />
          </TouchableOpacity>
        </View>

        {showLeaderboard && (
          <View style={styles.leaderboardContent}>
            {loadingLeaderboard ? (
              <Text style={styles.loadingText}>Loading leaderboard...</Text>
            ) : leaderboard.length > 0 ? (
              <>
                {/* Top 3 */}
                {leaderboard.slice(0, 3).length > 0 && (
                  <View style={styles.topThreeContainer}>
                    {leaderboard.slice(0, 3).map((entry, index) => {
                      const medalColors = [
                        { bg: '#FFD700', border: '#FFA500' }, // Gold
                        { bg: '#C0C0C0', border: '#808080' }, // Silver
                        { bg: '#CD7F32', border: '#8B4513' }, // Bronze
                      ];
                      const userName = entry.user?.name || entry.user?.email || 'Unknown User';
                      return (
                        <View
                          key={entry.rank}
                          style={[
                            styles.topThreeItem,
                            { backgroundColor: medalColors[index].bg + '20', borderColor: medalColors[index].border },
                          ]}
                        >
                          <View style={[styles.medalIcon, { backgroundColor: medalColors[index].bg }]}>
                            <Ionicons name="trophy" size={20} color={COLORS.white} />
                          </View>
                          <Text style={styles.topThreeRank}>#{entry.rank}</Text>
                          <Text style={styles.topThreeName} numberOfLines={1}>
                            {userName}
                          </Text>
                          <Text style={styles.topThreeScore}>
                            {entry.score}/{entry.totalMarks}
                          </Text>
                          <Text style={styles.topThreeAccuracy}>{entry.accuracy}%</Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Top 40 List */}
                {leaderboard.length > 3 && (
                  <View style={styles.leaderboardList}>
                    <Text style={styles.listHeader}>Top 40</Text>
                    {leaderboard.slice(3, Math.min(43, leaderboard.length)).map((entry) => {
                      const userName = entry.user?.name || entry.user?.email || 'Unknown User';
                      const userEmail = entry.user?.email || '';
                      // Check if this is the current user's entry (compare with userRankData)
                      const isCurrentUser = userRankData && userRankData.rank === entry.rank;
                      return (
                        <View 
                          key={entry.rank} 
                          style={[
                            styles.leaderboardItem,
                            isCurrentUser && styles.currentUserLeaderboardItem
                          ]}
                        >
                          <View style={styles.rankBadge}>
                            {isCurrentUser ? (
                              <Ionicons name="person" size={16} color={COLORS.accent} />
                            ) : null}
                            <Text style={[styles.rankText, isCurrentUser && styles.currentUserRankText]}>
                              #{entry.rank}
                            </Text>
                          </View>
                          <View style={styles.userInfo}>
                            <Text style={[styles.userName, isCurrentUser && styles.currentUserName]} numberOfLines={1}>
                              {userName} {isCurrentUser && <Text style={styles.youBadge}>(You)</Text>}
                            </Text>
                            {userEmail ? (
                              <Text style={styles.userEmail} numberOfLines={1}>
                                {userEmail}
                              </Text>
                            ) : null}
                          </View>
                          <View style={styles.scoreInfo}>
                            <Text style={styles.scoreText}>
                              {entry.score}/{entry.totalMarks}
                            </Text>
                            <Text style={styles.accuracyText}>{entry.accuracy}%</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Show All Attempted Users */}
                {totalAttempts > leaderboard.length && (
                  <TouchableOpacity
                    style={styles.viewAllButton}
                    onPress={() => {
                      // Load more leaderboard entries
                      let testId: string | undefined;
                      if (attempt.testId) {
                        if (typeof attempt.testId === 'string') {
                          testId = attempt.testId;
                        } else if (attempt.testId._id) {
                          testId = attempt.testId._id;
                        }
                      } else if (attempt.test?._id) {
                        testId = attempt.test._id;
                      }
                      if (testId) {
                        loadLeaderboard(testId);
                      }
                    }}
                  >
                    <Text style={styles.viewAllText}>
                      View All {totalAttempts} Attempted Users
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <Text style={styles.emptyText}>No leaderboard data available</Text>
            )}
          </View>
        )}
      </Card>
            </>
          ) : (
            <>
              {/* Solutions Section */}
              <Card style={styles.solutionsCard}>
        <View style={styles.solutionsHeader}>
          <Text style={styles.sectionTitle}>Solutions</Text>
          <TouchableOpacity
            style={styles.sidebarButton}
            onPress={() => setShowSidebar(true)}
          >
            <Ionicons name="list" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'all' && styles.tabActive]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive]}>
              All ({allCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'correct' && styles.tabActive]}
            onPress={() => setActiveTab('correct')}
          >
            <Text style={[styles.tabText, activeTab === 'correct' && styles.tabTextActive]}>
              Correct ({correctCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'incorrect' && styles.tabActive]}
            onPress={() => setActiveTab('incorrect')}
          >
            <Text style={[styles.tabText, activeTab === 'incorrect' && styles.tabTextActive]}>
              Incorrect ({incorrectCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'unattempted' && styles.tabActive]}
            onPress={() => setActiveTab('unattempted')}
          >
            <Text style={[styles.tabText, activeTab === 'unattempted' && styles.tabTextActive]}>
              Unattempted ({unattemptedCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Single Question View */}
        {filteredQuestions.length > 0 ? (
          <View style={styles.singleQuestionContainer}>
            {(() => {
              const currentItem = filteredQuestions[currentQuestionIndex];
              const question = currentItem.question;
              const answer = currentItem.answer;
              const questionNumber = questions.findIndex((q) => q.question._id === question._id) + 1;
              const status = getQuestionStatus(currentItem);

              return (
                <Card style={styles.questionCard}>
                  <View style={styles.questionHeader}>
                    <Text style={styles.questionNumber}>
                      Question {currentQuestionIndex + 1} of {filteredQuestions.length}
                    </Text>
                    <View style={styles.questionMarks}>
                      <Text style={styles.marksText}>
                        Marks: +{question.marks} / -{question.negativeMarks}
                      </Text>
                      {answer.isCorrect ? (
                        <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                      ) : answer.selectedOption ? (
                        <Ionicons name="close-circle" size={20} color={COLORS.error} />
                      ) : (
                        <Ionicons name="remove-circle" size={20} color={COLORS.warning} />
                      )}
                    </View>
                  </View>

                  <Text style={styles.questionText}>
                    {language === 'hindi' && question.questionTextHindi 
                      ? question.questionTextHindi 
                      : question.questionText}
                  </Text>

                  <View style={styles.optionsList}>
                    {(['A', 'B', 'C', 'D'] as const).map((option) => {
                      const isCorrect = question.correctOption === option;
                      const isSelected = answer.selectedOption === option;
                      const optionKey = option as 'A' | 'B' | 'C' | 'D';
                      const hindiOptionKey = `${option}Hindi` as 'AHindi' | 'BHindi' | 'CHindi' | 'DHindi';
                      
                      const optionText = language === 'hindi' && question.options[hindiOptionKey]
                        ? question.options[hindiOptionKey]
                        : question.options[optionKey];
                      
                      return (
                        <View
                          key={option}
                          style={getOptionStyle(option, currentItem)}
                        >
                          <View style={styles.optionHeader}>
                            <Text style={styles.optionLabel}>{option}.</Text>
                            {isCorrect && (
                              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                            )}
                            {isSelected && !isCorrect && (
                              <Ionicons name="close-circle" size={16} color={COLORS.error} />
                            )}
                          </View>
                          <Text style={styles.optionText}>
                            {optionText || question.options[optionKey]}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.answerInfo}>
                    <View style={styles.answerRow}>
                      <Text style={styles.answerLabel}>Your Answer:</Text>
                      <Text style={[
                        styles.answerValue,
                        answer.isCorrect ? styles.answerCorrect : styles.answerIncorrect
                      ]}>
                        {answer.selectedOption || 'Not Attempted'}
                      </Text>
                    </View>
                    <View style={styles.answerRow}>
                      <Text style={styles.answerLabel}>Correct Answer:</Text>
                      <Text style={[styles.answerValue, styles.answerCorrect]}>
                        {question.correctOption}
                      </Text>
                    </View>
                  </View>

                  {/* Solution Button */}
                  <View style={styles.solutionContainer}>
                    {question.solution ? (
                      <>
                        <TouchableOpacity
                          onPress={() => {
                            const isCurrentlyShown = showSolutions.get(question._id);
                            const newMap = new Map(showSolutions);
                            newMap.set(question._id, !isCurrentlyShown);
                            setShowSolutions(newMap);
                          }}
                          style={[
                            styles.solutionButton,
                            showSolutions.get(question._id) && styles.solutionButtonActive
                          ]}
                        >
                          <Ionicons
                            name={showSolutions.get(question._id) ? 'eye-off-outline' : 'eye-outline'}
                            size={18}
                            color={showSolutions.get(question._id) ? COLORS.white : COLORS.primary}
                          />
                          <Text style={[
                            styles.solutionButtonText,
                            showSolutions.get(question._id) && styles.solutionButtonTextActive
                          ]}>
                            {showSolutions.get(question._id) ? 'Hide Solution' : 'See Solution'}
                          </Text>
                        </TouchableOpacity>
                        
                        {showSolutions.get(question._id) && (
                          <View style={styles.solutionContent}>
                            <View style={styles.solutionHeader}>
                              <Ionicons name="bulb-outline" size={20} color={COLORS.secondary} />
                              <Text style={styles.solutionLabel}>Detailed Solution</Text>
                            </View>
                            <View style={styles.solutionTextContainer}>
                              <Text style={styles.solutionText}>
                                {typeof question.solution === 'string'
                                  ? question.solution
                                  : (language === 'hindi' && question.solution.hindi
                                      ? question.solution.hindi
                                      : question.solution.english || question.solution.hindi || 'No solution available')}
                              </Text>
                            </View>
                          </View>
                        )}
                      </>
                    ) : (
                      <View style={styles.noSolutionContainer}>
                        <Text style={styles.noSolutionText}>No solution available for this question</Text>
                      </View>
                    )}
                  </View>
                </Card>
              );
            })()}

            {/* Navigation Buttons */}
            <View style={styles.questionNavigation}>
              <TouchableOpacity
                style={[
                  styles.navButton,
                  currentQuestionIndex === 0 && styles.navButtonDisabled
                ]}
                onPress={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
              >
                <Ionicons 
                  name="chevron-back" 
                  size={20} 
                  color={currentQuestionIndex === 0 ? COLORS.textSecondary : COLORS.primary} 
                />
                <Text style={[
                  styles.navButtonText,
                  currentQuestionIndex === 0 && styles.navButtonTextDisabled
                ]}>
                  Previous
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.navButton,
                  currentQuestionIndex === filteredQuestions.length - 1 && styles.navButtonDisabled
                ]}
                onPress={handleNextQuestion}
                disabled={currentQuestionIndex === filteredQuestions.length - 1}
              >
                <Text style={[
                  styles.navButtonText,
                  currentQuestionIndex === filteredQuestions.length - 1 && styles.navButtonTextDisabled
                ]}>
                  Next
                </Text>
                <Ionicons 
                  name="chevron-forward" 
                  size={20} 
                  color={currentQuestionIndex === filteredQuestions.length - 1 ? COLORS.textSecondary : COLORS.primary} 
                />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No questions found in this category</Text>
          </View>
        )}
      </Card>
            </>
          )}

      {/* Sidebar Modal */}
      <Modal
        visible={showSidebar}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSidebar(false)}
      >
        <View style={styles.sidebarOverlay}>
          <View style={styles.sidebarContent}>
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>Questions</Text>
              <TouchableOpacity
                style={styles.sidebarCloseButton}
                onPress={() => setShowSidebar(false)}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sidebarList}>
              {questions.map((item, index) => {
                const status = getQuestionStatus(item);
                const questionNumber = index + 1;
                const filteredIndex = filteredQuestions.findIndex(
                  (q) => q.question._id === item.question._id
                );
                const isActive = filteredIndex === currentQuestionIndex && 
                                filteredQuestions.length > 0 &&
                                filteredQuestions[filteredIndex]?.question._id === item.question._id;
                
                return (
                  <TouchableOpacity
                    key={item.question._id}
                    style={[
                      styles.sidebarItem,
                      status === 'correct' && styles.sidebarItemCorrect,
                      status === 'incorrect' && styles.sidebarItemIncorrect,
                      status === 'unattempted' && styles.sidebarItemUnattempted,
                      isActive && styles.sidebarItemActive,
                    ]}
                    onPress={() => {
                      if (filteredIndex >= 0) {
                        navigateToQuestion(filteredIndex);
                      } else {
                        // Switch to appropriate tab first
                        if (status === 'correct') setActiveTab('correct');
                        else if (status === 'incorrect') setActiveTab('incorrect');
                        else if (status === 'unattempted') setActiveTab('unattempted');
                        else setActiveTab('all');
                        // After tab change, navigate to question
                        setTimeout(() => {
                          const newFiltered = getFilteredQuestions();
                          const newIndex = newFiltered.findIndex(
                            (q) => q.question._id === item.question._id
                          );
                          if (newIndex >= 0) {
                            navigateToQuestion(newIndex);
                          }
                        }, 100);
                      }
                    }}
                  >
                    <Text style={[
                      styles.sidebarItemText,
                      status === 'correct' && styles.sidebarItemTextCorrect,
                      status === 'incorrect' && styles.sidebarItemTextIncorrect,
                      status === 'unattempted' && styles.sidebarItemTextUnattempted,
                      isActive && styles.sidebarItemTextActive,
                    ]}>
                      Q{questionNumber}
                    </Text>
                    {isActive && (
                      <Ionicons name="checkmark" size={16} color={COLORS.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <Button title="Go to Home" onPress={handleGoHome} style={styles.button} />
          </View>
        </ScrollView>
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
  contentScroll: {
    flex: 1,
  },
  mainTabsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  mainTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  mainTabActive: {
    borderBottomColor: COLORS.primary,
  },
  mainTabText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  mainTabTextActive: {
    color: COLORS.primary,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.md,
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  headerLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  quizBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent + '15',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 8,
    gap: SPACING.xs / 2,
  },
  quizBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.accent,
    fontWeight: '600',
  },
  normalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 8,
    gap: SPACING.xs / 2,
  },
  normalBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
  title: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 20,
    minWidth: 70,
    justifyContent: 'center',
  },
  languageButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  languageButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  languageButtonTextActive: {
    color: COLORS.white,
  },
  scoreCard: {
    margin: SPACING.lg,
    alignItems: 'center',
  },
  scoreContainer: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  scoreLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  scoreValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  scorePercentage: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.textSecondary,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.md,
  },
  rankText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
  },
  statValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  metricsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  metricLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  metricValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  chartCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  solutionsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  solutionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sidebarButton: {
    padding: SPACING.xs,
  },
  singleQuestionContainer: {
    marginTop: SPACING.md,
  },
  questionNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  navButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  navButtonTextDisabled: {
    color: COLORS.textSecondary,
  },
  sidebarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flexDirection: 'row',
  },
  sidebarContent: {
    width: 280,
    backgroundColor: COLORS.white,
    paddingTop: SPACING.xl,
  },
  sidebarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sidebarTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  sidebarCloseButton: {
    padding: SPACING.xs,
  },
  sidebarList: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  sidebarItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  sidebarItemCorrect: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.success + '10',
  },
  sidebarItemIncorrect: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + '10',
  },
  sidebarItemUnattempted: {
    borderColor: COLORS.warning,
    backgroundColor: COLORS.warning + '10',
  },
  sidebarItemActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '20',
    borderWidth: 2,
  },
  sidebarItemText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  sidebarItemTextCorrect: {
    color: COLORS.success,
  },
  sidebarItemTextIncorrect: {
    color: COLORS.error,
  },
  sidebarItemTextUnattempted: {
    color: COLORS.warning,
  },
  sidebarItemTextActive: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  questionNumbersContainer: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  questionNumbersLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  questionNumbersScroll: {
    maxHeight: 60,
  },
  questionNumbersContent: {
    gap: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  questionNumberBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.xs,
    borderWidth: 2,
  },
  questionNumberCorrect: {
    backgroundColor: COLORS.success + '20',
    borderColor: COLORS.success,
  },
  questionNumberIncorrect: {
    backgroundColor: COLORS.error + '20',
    borderColor: COLORS.error,
  },
  questionNumberUnattempted: {
    backgroundColor: COLORS.warning + '20',
    borderColor: COLORS.warning,
  },
  questionNumberText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  questionNumberTextCorrect: {
    color: COLORS.success,
  },
  questionNumberTextIncorrect: {
    color: COLORS.error,
  },
  questionNumberTextUnattempted: {
    color: COLORS.warning,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: SPACING.md,
    marginTop: SPACING.sm,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  legendText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    gap: SPACING.xs,
    flexWrap: 'wrap',
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 100,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  questionsList: {
    flex: 1,
  },
  questionsListContent: {
    paddingBottom: SPACING.xl,
  },
  questionCard: {
    marginBottom: SPACING.md,
    padding: SPACING.md,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  questionNumber: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  questionMarks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  marksText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  questionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginBottom: SPACING.md,
    lineHeight: 22,
  },
  optionsList: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  optionItem: {
    padding: SPACING.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  optionCorrect: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.success + '10',
  },
  optionIncorrect: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + '10',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  optionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  optionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  answerInfo: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.xs,
  },
  answerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  answerLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  answerValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  answerCorrect: {
    color: COLORS.success,
  },
  answerIncorrect: {
    color: COLORS.error,
  },
  explanationContainer: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
  },
  explanationLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  explanationText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    lineHeight: 20,
  },
  solutionContainer: {
    marginTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  solutionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  solutionButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  solutionButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  solutionButtonTextActive: {
    color: COLORS.white,
  },
  solutionContent: {
    marginTop: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.secondary + '10',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
  },
  solutionTextContainer: {
    marginTop: SPACING.sm,
  },
  solutionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  solutionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  solutionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    lineHeight: 22,
    flexShrink: 1,
  },
  noSolutionContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    alignItems: 'center',
  },
  noSolutionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  emptyContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.error,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  buttonContainer: {
    padding: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  button: {
    marginBottom: 0,
  },
  userRankCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.primary + '08',
    borderWidth: 2,
    borderColor: COLORS.accent + '40',
  },
  userRankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  userRankTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  userRankContent: {
    alignItems: 'center',
  },
  userRankMain: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  userRankNumber: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: SPACING.xs,
  },
  userRankOutOf: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  userRankStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  userRankStatItem: {
    alignItems: 'center',
    gap: SPACING.xs / 2,
    flex: 1,
  },
  userRankStatValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.xs / 2,
  },
  userRankStatLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  leaderboardCard: {
    marginBottom: SPACING.md,
  },
  leaderboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  leaderboardSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  toggleButton: {
    padding: SPACING.xs,
  },
  leaderboardContent: {
    marginTop: SPACING.md,
  },
  loadingText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    padding: SPACING.md,
  },
  topThreeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  topThreeItem: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 2,
    minHeight: 140,
  },
  medalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  topThreeRank: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  topThreeName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  topThreeScore: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  topThreeAccuracy: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  leaderboardList: {
    marginTop: SPACING.md,
  },
  listHeader: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    marginBottom: SPACING.xs,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    gap: SPACING.sm,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: SPACING.xs / 2,
  },
  rankText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  currentUserLeaderboardItem: {
    backgroundColor: COLORS.accent + '15',
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  currentUserRankText: {
    color: COLORS.accent,
    fontWeight: 'bold',
  },
  youBadge: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.accent,
    fontWeight: 'bold',
  },
  currentUserName: {
    color: COLORS.accent,
    fontWeight: '600',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  scoreInfo: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 2,
  },
  accuracyText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
    gap: SPACING.xs,
  },
  viewAllText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  dailyChallengeBadge: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.accent + '15',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  dailyChallengeBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
  },
  dailyChallengeBadgeInfo: {
    flex: 1,
  },
  dailyChallengeBadgeTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: SPACING.xs / 2,
  },
  dailyChallengeBadgeSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  dailyChallengeRankCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.accent + '08',
    borderWidth: 2,
    borderColor: COLORS.accent + '40',
  },
  dailyChallengeRankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  dailyChallengeRankTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  dailyChallengeRankContent: {
    alignItems: 'center',
  },
  dailyChallengeRankMain: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  dailyChallengeRankNumber: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: SPACING.xs,
  },
  dailyChallengeRankOutOf: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  dailyChallengeRankStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  dailyChallengeRankStatItem: {
    alignItems: 'center',
    gap: SPACING.xs / 2,
    flex: 1,
  },
  dailyChallengeRankStatValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.xs / 2,
  },
  dailyChallengeRankStatLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  dailyChallengeRewardsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.warning + '10',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  dailyChallengeRewardsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  dailyChallengeRewardsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  dailyChallengeRewardsContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  dailyChallengeRewardItem: {
    alignItems: 'center',
    gap: SPACING.xs / 2,
    flex: 1,
  },
  dailyChallengeRewardLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  dailyChallengeRewardValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginTop: SPACING.xs / 2,
  },
});
