import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  StatusBar,
  Image,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { Button } from '../components/Button';
import { StudyStreak } from '../components/StudyStreak';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { useAuth } from '../context/AuthContext';
import { PerformanceSummary, TestAttempt, Exam } from '../types';
import * as userApi from '../api/user';
import * as examApi from '../api/exam';
import * as subscriptionApi from '../api/subscription';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { UserSubscription } from '../types/subscription';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Profile'>;

interface Props {
  navigation: ProfileScreenNavigationProp;
}

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [performance, setPerformance] = useState<PerformanceSummary | null>(null);
  const [recentAttempts, setRecentAttempts] = useState<TestAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [studyStreak, setStudyStreak] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(5);
  const [completedToday, setCompletedToday] = useState(0);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [primaryExam, setPrimaryExam] = useState<string>('');
  const [showExamPreference, setShowExamPreference] = useState(false);
  const [savingPreference, setSavingPreference] = useState(false);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  

  useEffect(() => {
    loadData();
    loadExams();
  }, []);

  useEffect(() => {
    // Load user's exam preferences
    if (user?.examPreference) {
      setSelectedExams(user.examPreference.examIds || []);
      setPrimaryExam(user.examPreference.primaryExamId || '');
    }
  }, [user]);

  const loadData = async () => {
    try {
      const [perfData, attemptsData, streakData, subscriptionData] = await Promise.all([
        userApi.getUserPerformance().catch((err) => {
          console.error('Failed to load performance:', err);
          return null;
        }),
        userApi.getUserTestAttempts({ limit: 5, status: 'completed' }).catch((err) => {
          console.error('Failed to load attempts:', err);
          return { attempts: [], pagination: {} };
        }),
        userApi.getUserStudyStreak().catch((err) => {
          console.error('Failed to load streak:', err);
          return { currentStreak: 0, dailyGoal: 5, completedToday: 0, longestStreak: 0, lastActivityDate: null };
        }),
        subscriptionApi.getCurrentSubscription().catch((err) => {
          console.error('Failed to load subscription:', err);
          return null;
        }),
      ]);
      
      setPerformance(perfData);
      // Backend returns { attempts: TestAttempt[], pagination: {...} }
      const attemptsArray = (attemptsData as any)?.attempts || (attemptsData as any)?.data || [];
      setRecentAttempts(Array.isArray(attemptsArray) ? attemptsArray : []);
      
      // Update streak data
      setStudyStreak(streakData?.currentStreak || 0);
      setDailyGoal(streakData?.dailyGoal || 5);
      setCompletedToday(streakData?.completedToday || 0);
      setSubscription(subscriptionData);
    } catch (error: any) {
      console.error('Failed to load profile data:', error);
      // Set empty arrays on error to prevent crashes
      setPerformance(null);
      setRecentAttempts([]);
      setStudyStreak(0);
      setDailyGoal(5);
      setCompletedToday(0);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const handleViewAttemptHistory = () => {
    navigation.navigate('TestAttemptHistory');
  };

  const loadExams = async () => {
    try {
      const response = await examApi.getExams({ limit: 100 });
      const examsData = (response as any)?.exams || (response as any)?.data || [];
      setExams(Array.isArray(examsData) ? examsData : []);
    } catch (error: any) {
      console.error('Failed to load exams:', error);
      setExams([]);
    }
  };

  const handleToggleExam = (examId: string) => {
    setSelectedExams((prev) => {
      if (prev.includes(examId)) {
        const newSelected = prev.filter((id) => id !== examId);
        // If primary exam is removed, clear it
        if (primaryExam === examId) {
          setPrimaryExam('');
        }
        return newSelected;
      } else {
        return [...prev, examId];
      }
    });
  };

  const handleSetPrimaryExam = (examId: string) => {
    if (selectedExams.includes(examId)) {
      setPrimaryExam(examId);
    }
  };

  const handleSaveExamPreference = async () => {
    try {
      setSavingPreference(true);
      await userApi.updateProfile({
        examPreference: {
          examIds: selectedExams,
          primaryExamId: primaryExam || undefined,
        },
      });
      Alert.alert('Success', 'Exam preferences saved successfully!');
      setShowExamPreference(false);
      // Reload user data
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save exam preferences');
    } finally {
      setSavingPreference(false);
    }
  };

  if (loading) {
    return <Loading message="Loading profile..." />;
  }

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
    >
      {/* User Info Card */}
      <Card style={styles.userCard}>
        <View style={styles.userHeader}>
          <View style={styles.avatar}>
            {user?.profilePicture ? (
              <Image source={{ uri: user.profilePicture }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={40} color={COLORS.primary} />
            )}
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            {user?.phone && <Text style={styles.userPhone}>{user.phone}</Text>}
          </View>
          <TouchableOpacity
            style={styles.editIconButton}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Ionicons name="pencil" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </Card>

      {/* Subscription Status Card */}
      <Card style={styles.subscriptionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="star-outline" size={24} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Subscription</Text>
        </View>
        {subscription ? (
          <View>
            <View style={styles.subscriptionInfo}>
              <View style={styles.subscriptionDetails}>
                <Text style={styles.subscriptionPlanName}>
                  {subscription.plan?.name || 'Premium Plan'}
                </Text>
                {subscription.isTrial && (
                  <View style={styles.trialBadge}>
                    <Text style={styles.trialBadgeText}>Trial</Text>
                  </View>
                )}
              </View>
              {subscription.endDate && (
                <Text style={styles.subscriptionExpiry}>
                  {subscription.isTrial ? 'Trial ends' : 'Expires'} on{' '}
                  {new Date(subscription.endDate).toLocaleDateString()}
                </Text>
              )}
              {!subscription.endDate && (
                <Text style={styles.subscriptionExpiry}>Lifetime Access</Text>
              )}
            </View>
            {subscription.status === 'active' && (
              <TouchableOpacity
                style={styles.manageButton}
                onPress={() => navigation.navigate('SubscriptionPlans')}
              >
                <Text style={styles.manageButtonText}>Manage Subscription</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View>
            <Text style={styles.noSubscriptionText}>You're on the free plan</Text>
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={() => navigation.navigate('SubscriptionPlans')}
            >
              <Ionicons name="arrow-up-circle" size={20} color={COLORS.white} />
              <Text style={styles.upgradeButtonText}>Upgrade to Premium</Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>

      {/* Exam Preference Card */}
      <Card style={styles.preferenceCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="school-outline" size={24} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Exam Preparation</Text>
        </View>
        <Text style={styles.preferenceDescription}>
          Select exams you're preparing for to get personalized recommendations
        </Text>
        {selectedExams.length > 0 && (
          <View style={styles.selectedExamsContainer}>
            {selectedExams.map((examId) => {
              const exam = exams.find((e) => e._id === examId);
              return exam ? (
                <View key={examId} style={styles.selectedExamChip}>
                  <Text style={styles.selectedExamText}>{exam.title}</Text>
                  {primaryExam === examId && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>Primary</Text>
                    </View>
                  )}
                </View>
              ) : null;
            })}
          </View>
        )}
        <TouchableOpacity
          style={styles.editPreferenceButton}
          onPress={() => setShowExamPreference(true)}
        >
          <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
          <Text style={styles.editPreferenceText}>
            {selectedExams.length > 0 ? 'Edit Preferences' : 'Select Exams'}
          </Text>
        </TouchableOpacity>
      </Card>

      {/* Study Streak */}
      <View style={styles.section}>
        <StudyStreak 
          streak={studyStreak} 
          dailyGoal={dailyGoal} 
          completedToday={completedToday} 
        />
      </View>


      {/* Performance Summary */}
      {performance && (
        <Card style={styles.performanceCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="stats-chart-outline" size={24} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Performance Summary</Text>
          </View>

          <View style={styles.performanceGrid}>
            <View style={styles.performanceItem}>
              <Text style={styles.performanceValue}>{performance.totalTestsCompleted}</Text>
              <Text style={styles.performanceLabel}>Tests Completed</Text>
            </View>
            <View style={styles.performanceItem}>
              <Text style={styles.performanceValue}>{performance.averageScore}</Text>
              <Text style={styles.performanceLabel}>Avg Score</Text>
            </View>
            <View style={styles.performanceItem}>
              <Text style={styles.performanceValue}>{performance.accuracy}%</Text>
              <Text style={styles.performanceLabel}>Accuracy</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
              <Text style={styles.statText}>{performance.totalCorrect} Correct</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="close-circle" size={20} color={COLORS.error} />
              <Text style={styles.statText}>{performance.totalWrong} Wrong</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="remove-circle" size={20} color={COLORS.warning} />
              <Text style={styles.statText}>{performance.totalSkipped} Skipped</Text>
            </View>
          </View>
        </Card>
      )}

      {/* Recent Attempts */}
      <Card style={styles.attemptsCard}>
        <View style={styles.attemptsHeader}>
          <Text style={styles.sectionTitle}>Recent Attempts</Text>
          <TouchableOpacity onPress={handleViewAttemptHistory}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentAttempts.length > 0 ? (
          recentAttempts.map((attempt) => {
            // Handle both test and testId (populated vs non-populated)
            const testName = attempt.test?.testName || 
                           ((attempt.testId as any)?.testName) ||
                           'Test';
            const submittedDate = attempt.submittedAt || attempt.startedAt;
            
            return (
              <TouchableOpacity
                key={attempt._id}
                style={styles.attemptItem}
                onPress={() => {
                  if (attempt.status === 'completed') {
                    navigation.navigate('Result', { attemptId: attempt._id });
                  } else {
                    Alert.alert('Incomplete Test', 'This test is not yet completed.');
                  }
                }}
              >
                <View style={styles.attemptInfo}>
                  <Text style={styles.attemptTestName}>{testName}</Text>
                  <Text style={styles.attemptDate}>
                    {submittedDate ? new Date(submittedDate).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
                <View style={styles.attemptScore}>
                  <Text style={styles.attemptScoreText}>
                    {attempt.score || 0}/{attempt.totalMarks || 0}
                  </Text>
                  <Text style={styles.attemptAccuracy}>
                    {attempt.accuracy ? `${attempt.accuracy}%` : 'N/A'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <Text style={styles.noAttemptsText}>No attempts yet</Text>
        )}
      </Card>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        <Button
          title="Logout"
          onPress={handleLogout}
          variant="danger"
          style={styles.actionButton}
        />
      </View>

      {/* Exam Preference Modal */}
      <Modal
        visible={showExamPreference}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExamPreference(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Exam Preferences</Text>
              <TouchableOpacity onPress={() => setShowExamPreference(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Select the exams you're preparing for. You can set one as primary.
            </Text>

            <ScrollView style={styles.examList} showsVerticalScrollIndicator={false}>
              {exams.length > 0 ? (
                exams.map((exam) => {
                  const isSelected = selectedExams.includes(exam._id);
                  const isPrimary = primaryExam === exam._id;
                  
                  return (
                    <TouchableOpacity
                      key={exam._id}
                      style={[
                        styles.examItem,
                        isSelected && styles.examItemSelected,
                      ]}
                      onPress={() => handleToggleExam(exam._id)}
                    >
                      <View style={styles.examItemContent}>
                        <Ionicons
                          name={isSelected ? 'checkbox' : 'checkbox-outline'}
                          size={24}
                          color={isSelected ? COLORS.primary : COLORS.textSecondary}
                        />
                        <View style={styles.examItemInfo}>
                          <Text style={styles.examItemTitle}>{exam.title}</Text>
                          {exam.category && (
                            <Text style={styles.examItemCategory}>{exam.category}</Text>
                          )}
                        </View>
                        {isSelected && (
                          <TouchableOpacity
                            onPress={() => handleSetPrimaryExam(exam._id)}
                            style={styles.primaryButton}
                          >
                            <Text style={[
                              styles.primaryButtonText,
                              isPrimary && styles.primaryButtonTextActive
                            ]}>
                              {isPrimary ? 'Primary' : 'Set Primary'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <Text style={styles.noExamsText}>No exams available</Text>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setShowExamPreference(false)}
                variant="outline"
                style={styles.modalButton}
              />
              <Button
                title="Save"
                onPress={handleSaveExamPreference}
                loading={savingPreference}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  section: {
    paddingHorizontal: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  userCard: {
    margin: SPACING.lg,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  editIconButton: {
    padding: SPACING.xs,
    marginLeft: 'auto',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  userEmail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  userPhone: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  performanceCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  performanceGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
  },
  performanceItem: {
    alignItems: 'center',
  },
  performanceValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  performanceLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  attemptsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  attemptsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  viewAllText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  attemptItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  attemptInfo: {
    flex: 1,
  },
  attemptTestName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  attemptDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  attemptScore: {
    alignItems: 'flex-end',
  },
  attemptScoreText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  attemptAccuracy: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  noAttemptsText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    padding: SPACING.lg,
  },
  actionsContainer: {
    padding: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  actionButton: {
    marginBottom: 0,
  },
  preferenceCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  preferenceDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  selectedExamsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  selectedExamChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '20',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
    gap: SPACING.xs,
  },
  selectedExamText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  primaryBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 10,
  },
  primaryBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.white,
    fontWeight: '600',
  },
  editPreferenceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 8,
  },
  editPreferenceText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
  },
  subscriptionCard: {
    marginBottom: SPACING.md,
  },
  subscriptionInfo: {
    marginBottom: SPACING.md,
  },
  subscriptionDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  subscriptionPlanName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  trialBadge: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
  },
  trialBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.success,
    fontWeight: '600',
  },
  subscriptionExpiry: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  noSubscriptionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: 8,
  },
  upgradeButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    fontWeight: '600',
  },
  manageButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: SPACING.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  manageButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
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
  modalDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  examList: {
    maxHeight: 400,
    marginBottom: SPACING.lg,
  },
  examItem: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  examItemSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  examItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  examItemInfo: {
    flex: 1,
  },
  examItemTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  examItemCategory: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  primaryButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  primaryButtonText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.secondary,
    fontWeight: '600',
  },
  primaryButtonTextActive: {
    backgroundColor: COLORS.secondary,
    color: COLORS.white,
  },
  noExamsText: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    padding: SPACING.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  modalButton: {
    flex: 1,
  },
});

