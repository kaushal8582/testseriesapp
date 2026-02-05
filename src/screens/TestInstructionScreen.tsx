import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Test } from '../types';
import * as testAttemptApi from '../api/testAttempt';
import { useAuth } from '../context/AuthContext';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type TestInstructionScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'TestInstruction'
>;
type TestInstructionScreenRouteProp = RouteProp<RootStackParamList, 'TestInstruction'>;

interface Props {
  navigation: TestInstructionScreenNavigationProp;
  route: TestInstructionScreenRouteProp;
}

export const TestInstructionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { test, dailyChallengeId } = route.params;
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completedAttempt, setCompletedAttempt] = useState<any>(null);
  const [quizAttempt, setQuizAttempt] = useState<any>(null);
  const [checkingCompletion, setCheckingCompletion] = useState(true);

  useEffect(() => {
    checkCompletionStatus();
  }, [test._id]);

  const checkCompletionStatus = async () => {
    if (!user) {
      setCheckingCompletion(false);
      return;
    }
    try {
      // For daily challenges, we don't check normal completion (allow retaking)
      // Only check normal completion if this is NOT a daily challenge
      if (dailyChallengeId) {
        // For daily challenge, allow starting even if test was completed normally
        setIsCompleted(false);
        setCompletedAttempt(null);
        setQuizAttempt(null);
      } else {
        // Check both normal and quiz attempts for regular tests
        const [normalResult, quizResult] = await Promise.all([
          testAttemptApi.checkTestCompletion(test._id, 'normal'),
          testAttemptApi.checkTestCompletion(test._id, 'quiz'),
        ]);
        
        setIsCompleted(normalResult.isCompleted);
        setCompletedAttempt(normalResult.attempt);
        setQuizAttempt(quizResult.attempt);
      }
    } catch (error) {
      console.error('Failed to check completion status:', error);
      setIsCompleted(false);
    } finally {
      setCheckingCompletion(false);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ${mins} minute${mins > 1 ? 's' : ''}`;
    }
    return `${mins} minute${mins > 1 ? 's' : ''}`;
  };

  const handleStartTest = async () => {
    // For daily challenges, always allow starting (even if normal test is completed)
    // Daily challenges are separate attempts with separate leaderboards
    if (isCompleted && !dailyChallengeId) {
      // Navigate to result screen if test is already completed (only for normal tests)
      if (completedAttempt) {
        navigation.navigate('Result', { attemptId: completedAttempt._id });
      }
      return;
    }

    if (!test.isFree) {
      Alert.alert(
        'Test Locked',
        'This test requires a subscription. Upgrade to access premium tests.',
        [{ text: 'OK' }]
      );
      return;
    }

    setLoading(true);
    try {
      // Pass dailyChallengeId if this is a daily challenge
      // Backend will allow this even if user completed test normally
      const attempt = await testAttemptApi.startTest(test._id, dailyChallengeId);
      navigation.navigate('TestPlayer', { attemptId: attempt._id, testId: test._id });
    } catch (error: any) {
      // Handle different error types with specific messages
      if (error.message?.includes('already completed')) {
        if (dailyChallengeId) {
          // User already completed THIS specific daily challenge
          Alert.alert(
            'Daily Challenge Completed',
            'You have already completed today\'s daily challenge for this test. Your results are saved separately from your normal test attempts.',
            [
              {
                text: 'View Results',
                onPress: async () => {
                  // Try to find the daily challenge attempt
                  await checkCompletionStatus();
                  if (completedAttempt) {
                    navigation.navigate('Result', { attemptId: completedAttempt._id });
                  }
                },
              },
              { text: 'OK' },
            ]
          );
        } else {
          // Normal test already completed
          await checkCompletionStatus();
          Alert.alert('Already Completed', 'You have already completed this test.', [
            {
              text: 'View Results',
              onPress: () => {
                if (completedAttempt) {
                  navigation.navigate('Result', { attemptId: completedAttempt._id });
                }
              },
            },
            { text: 'OK' },
          ]);
        }
      } else if (error.message?.includes('expired') || error.message?.includes('no longer active')) {
        Alert.alert(
          'Challenge Expired',
          error.message || 'This daily challenge is no longer available. New challenges are available daily.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', error.message || 'Failed to start test');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewResults = () => {
    if (completedAttempt) {
      navigation.navigate('Result', { attemptId: completedAttempt._id });
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{test.testName}</Text>
        {test.isFree ? (
          <View style={styles.freeBadge}>
            <Text style={styles.freeText}>FREE</Text>
          </View>
        ) : (
          <View style={styles.lockedBadge}>
            <Ionicons name="lock-closed" size={16} color={COLORS.white} />
            <Text style={styles.lockedText}>LOCKED</Text>
          </View>
        )}
      </View>

      {dailyChallengeId && (
        <Card style={styles.dailyChallengeBanner}>
          <View style={styles.dailyChallengeContent}>
            <Ionicons name="calendar" size={24} color={COLORS.accent} />
            <View style={styles.dailyChallengeInfo}>
              <Text style={styles.dailyChallengeTitle}>Daily Challenge</Text>
              <Text style={styles.dailyChallengeSubtitle}>
                Complete this test to earn bonus rewards!
              </Text>
              <View style={styles.dailyChallengeNote}>
                <Ionicons name="information-circle" size={14} color={COLORS.textSecondary} />
                <Text style={styles.dailyChallengeNoteText}>
                  This is a separate attempt. You can retake even if you completed this test before.
                </Text>
              </View>
            </View>
          </View>
        </Card>
      )}

      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="help-circle" size={24} color={COLORS.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Total Questions</Text>
            <Text style={styles.infoValue}>{test.totalQuestions}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="time" size={24} color={COLORS.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Duration</Text>
            <Text style={styles.infoValue}>{formatDuration(test.duration)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="trophy" size={24} color={COLORS.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Total Marks</Text>
            <Text style={styles.infoValue}>{test.totalMarks}</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.instructionsCard}>
        <Text style={styles.sectionTitle}>Instructions</Text>
        <View style={styles.instructionItem}>
          <Text style={styles.instructionText}>
            • Read each question carefully before selecting your answer
          </Text>
        </View>
        <View style={styles.instructionItem}>
          <Text style={styles.instructionText}>
            • You can navigate between questions using the navigation buttons
          </Text>
        </View>
        <View style={styles.instructionItem}>
          <Text style={styles.instructionText}>
            • You can save your answer and come back to it later
          </Text>
        </View>
        <View style={styles.instructionItem}>
          <Text style={styles.instructionText}>
            • Make sure to submit the test before the time runs out
          </Text>
        </View>
        <View style={styles.instructionItem}>
          <Text style={styles.instructionText}>
            • Each correct answer will be awarded marks as specified
          </Text>
        </View>
        {test.instructions && (
          <View style={styles.instructionItem}>
            <Text style={styles.instructionText}>• {test.instructions}</Text>
          </View>
        )}
      </Card>

      <Card style={styles.marksCard}>
        <Text style={styles.sectionTitle}>Marking Scheme</Text>
        <View style={styles.marksRow}>
          <View style={styles.marksLabelContainer}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
            <Text style={styles.marksLabel}>Correct Answer:</Text>
          </View>
          <Text style={[styles.marksValue, styles.marksValuePositive]}>
            +{test.correctMark !== undefined ? test.correctMark : (test.totalMarks / test.totalQuestions).toFixed(1)} marks
          </Text>
        </View>
        <View style={styles.marksRow}>
          <View style={styles.marksLabelContainer}>
            <Ionicons name="close-circle" size={18} color={COLORS.error} />
            <Text style={styles.marksLabel}>Wrong Answer:</Text>
          </View>
          <Text style={[styles.marksValue, test.negativeMark && test.negativeMark > 0 ? styles.marksValueNegative : styles.marksValueNeutral]}>
            {test.negativeMark !== undefined && test.negativeMark > 0 
              ? `-${test.negativeMark} marks` 
              : 'No negative marking'}
          </Text>
        </View>
        <View style={styles.marksRow}>
          <View style={styles.marksLabelContainer}>
            <Ionicons name="remove-circle" size={18} color={COLORS.textSecondary} />
            <Text style={styles.marksLabel}>Unanswered:</Text>
          </View>
          <Text style={styles.marksValue}>0 marks</Text>
        </View>
      </Card>

      <View style={styles.buttonContainer}>
        {checkingCompletion ? (
          <Button
            title="Loading..."
            loading={true}
            disabled={true}
          />
        ) : isCompleted || quizAttempt ? (
          <>
            <View style={styles.completedInfo}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
              <Text style={styles.completedText}>
                {isCompleted && quizAttempt ? 'Test Completed in Both Modes' : 'Test Already Completed'}
              </Text>
            </View>
            
            {completedAttempt && (
              <Card style={styles.attemptCard}>
                <View style={styles.attemptHeader}>
                  <Ionicons name="document-text" size={20} color={COLORS.primary} />
                  <Text style={styles.attemptTypeText}>Normal Mode</Text>
                </View>
                <View style={styles.scoreInfo}>
                  <Text style={styles.scoreText}>
                    Score: {completedAttempt.score}/{completedAttempt.totalMarks}
                  </Text>
                  <Text style={styles.accuracyText}>
                    Accuracy: {completedAttempt.accuracy}%
                  </Text>
                  {completedAttempt.rank && (
                    <Text style={styles.rankText}>Rank: #{completedAttempt.rank}</Text>
                  )}
                </View>
                <Button
                  title="View Normal Results"
                  onPress={() => navigation.navigate('Result', { attemptId: completedAttempt._id })}
                  variant="primary"
                  style={styles.viewResultsButton}
                />
              </Card>
            )}
            
            {quizAttempt && (
              <Card style={styles.attemptCard}>
                <View style={styles.attemptHeader}>
                  <Ionicons name="people" size={20} color={COLORS.accent} />
                  <Text style={styles.attemptTypeText}>Quiz Mode</Text>
                </View>
                <View style={styles.scoreInfo}>
                  <Text style={styles.scoreText}>
                    Score: {quizAttempt.score}/{quizAttempt.totalMarks}
                  </Text>
                  <Text style={styles.accuracyText}>
                    Accuracy: {quizAttempt.accuracy}%
                  </Text>
                  {quizAttempt.rank && (
                    <Text style={styles.rankText}>Rank: #{quizAttempt.rank}</Text>
                  )}
                </View>
                <Button
                  title="View Quiz Results"
                  onPress={() => navigation.navigate('Result', { attemptId: quizAttempt._id })}
                  variant="outline"
                  style={styles.viewResultsButton}
                />
              </Card>
            )}
            
            {!isCompleted && !quizAttempt && (
              <Button
                title={test.isFree ? 'Start Test' : 'Upgrade to Unlock'}
                onPress={handleStartTest}
                loading={loading}
                variant={test.isFree ? 'primary' : 'outline'}
                disabled={!test.isFree}
              />
            )}
          </>
        ) : (
          <Button
            title={test.isFree ? 'Start Test' : 'Upgrade to Unlock'}
            onPress={handleStartTest}
            loading={loading}
            variant={test.isFree ? 'primary' : 'outline'}
            disabled={!test.isFree}
          />
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    flex: 1,
  },
  freeBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
  },
  freeText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  lockedBadge: {
    backgroundColor: COLORS.locked,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  lockedText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  infoCard: {
    margin: SPACING.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  instructionsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  instructionItem: {
    marginBottom: SPACING.sm,
  },
  instructionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    lineHeight: 24,
  },
  marksCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  marksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  marksLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flex: 1,
  },
  marksLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  marksValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  marksValuePositive: {
    color: COLORS.success,
  },
  marksValueNegative: {
    color: COLORS.error,
  },
  marksValueNeutral: {
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  completedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.success + '20',
    borderRadius: 8,
    gap: SPACING.sm,
  },
  completedText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.success,
  },
  attemptCard: {
    marginBottom: SPACING.md,
  },
  normalAttemptCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  quizAttemptCard: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  attemptHeader: {
    marginBottom: SPACING.md,
  },
  attemptTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.primary + '15',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  quizBadge: {
    backgroundColor: COLORS.accent + '15',
  },
  attemptTypeText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  quizAttemptTypeText: {
    color: COLORS.accent,
  },
  scoreInfo: {
    alignItems: 'center',
    marginBottom: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: 8,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  scoreText: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  quizScoreText: {
    color: COLORS.accent,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.lg,
    width: '100%',
  },
  metricItem: {
    alignItems: 'center',
    gap: SPACING.xs / 2,
  },
  metricText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  metricLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  accuracyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  rankText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  viewResultsButton: {
    marginTop: SPACING.sm,
  },
  dailyChallengeBanner: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.accent + '15',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  dailyChallengeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
  },
  dailyChallengeInfo: {
    flex: 1,
  },
  dailyChallengeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: SPACING.xs / 2,
  },
  dailyChallengeSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  dailyChallengeNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.xs / 2,
    marginTop: SPACING.xs,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  dailyChallengeNoteText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
});

