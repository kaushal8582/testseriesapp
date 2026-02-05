import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StatusBar,
  Image,
  Modal,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { useAuth } from '../context/AuthContext';
import { PerformanceSummary } from '../types';
import * as userApi from '../api/user';
import * as subscriptionApi from '../api/subscription';
import * as examApi from '../api/exam';
import { Exam } from '../types';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { UserSubscription } from '../types/subscription';
import { ExamPreferenceModal } from './ExamPreferenceModal';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Profile'>;

interface Props {
  navigation: ProfileScreenNavigationProp;
}

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [performance, setPerformance] = useState<PerformanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [gamification, setGamification] = useState<{
    level: number;
    coins: number;
    totalXP: number;
  } | null>(null);
  const [examPreferences, setExamPreferences] = useState<{
    examIds: string[];
    primaryExamId?: string;
  } | null>(null);
  const [selectedExams, setSelectedExams] = useState<Exam[]>([]);
  const [showExamModal, setShowExamModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [perfData, subscriptionData, userProfile] = await Promise.all([
        userApi.getUserPerformance().catch((err) => {
          console.error('Failed to load performance:', err);
          return null;
        }),
        subscriptionApi.getCurrentSubscription().catch((err) => {
          console.error('Failed to load subscription:', err);
          return null;
        }),
        userApi.getUserProfile().catch((err) => {
          console.error('Failed to load user profile:', err);
          return null;
        }),
      ]);
      
      setPerformance(perfData);
      setSubscription(subscriptionData);
      
      // Extract gamification data from user profile
      if (userProfile && (userProfile as any).gamification) {
        const gam = (userProfile as any).gamification;
        setGamification({
          level: gam.level || 1,
          coins: gam.coins || 0,
          totalXP: gam.totalXP || 0,
        });
      } else {
        // Default values if gamification data not available
        setGamification({
          level: 1,
          coins: 0,
          totalXP: 0,
        });
      }

      // Extract exam preferences from user profile
      if (userProfile && userProfile.examPreference) {
        setExamPreferences({
          examIds: userProfile.examPreference.examIds || [],
          primaryExamId: userProfile.examPreference.primaryExamId,
        });
        // Load selected exam details
        if (userProfile.examPreference.examIds && userProfile.examPreference.examIds.length > 0) {
          loadSelectedExams(userProfile.examPreference.examIds);
        }
      }
    } catch (error: any) {
      console.error('Failed to load profile data:', error);
      setPerformance(null);
      setGamification({ level: 1, coins: 0, totalXP: 0 });
    } finally {
      setLoading(false);
    }
  };

  const loadSelectedExams = async (examIds: string[]) => {
    try {
      const examPromises = examIds.map(id => examApi.getExamById(id).catch(() => null));
      const exams = await Promise.all(examPromises);
      setSelectedExams(exams.filter(exam => exam !== null) as Exam[]);
    } catch (error) {
      console.error('Failed to load selected exams:', error);
      setSelectedExams([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleExamPreferencesSaved = async () => {
    setShowExamModal(false);
    await loadData(); // Reload to get updated preferences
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

  if (loading) {
    return <Loading message="Loading profile..." />;
  }

  const level = gamification?.level || 1;
  const coins = gamification?.coins || 0;
  const totalXP = gamification?.totalXP || 0;
  const accuracy = performance?.accuracy 
    ? (typeof performance.accuracy === 'string' 
        ? parseFloat(performance.accuracy.replace('%', '')) 
        : performance.accuracy)
    : 0;

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} translucent={false} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Purple Header Section */}
        <View style={styles.headerSection}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Ionicons name="pencil" size={24} color={COLORS.white} />
          </TouchableOpacity>

          <View style={styles.profileContainer}>
            <View style={styles.avatarContainer}>
              {user?.profilePicture ? (
                <Image
                  source={{ uri: user.profilePicture }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={50} color={COLORS.white} />
                </View>
              )}
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark" size={16} color={COLORS.white} />
              </View>
            </View>

            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            
            {user?.phone && (
              <View style={styles.phoneContainer}>
                <Ionicons name="call-outline" size={16} color={COLORS.white} />
                <Text style={styles.userPhone}>{user.phone}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <Card style={styles.statCard}>
            <Ionicons name="trophy" size={32} color={COLORS.accent} />
            <Text style={styles.statValue}>Lv.{level}</Text>
            <Text style={styles.statLabel}>Level</Text>
          </Card>

          <TouchableOpacity
            onPress={() => navigation.navigate('TransactionHistory', { type: 'coins' })}
            activeOpacity={0.7}
            style={{ flex: 1 }}
          >
            <Card style={styles.statCard}>
              <Ionicons name="star" size={32} color={COLORS.accent} />
              <Text style={styles.statValue}>{coins}</Text>
              <Text style={styles.statLabel}>Coins</Text>
            </Card>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('TransactionHistory', { type: 'xp' })}
            activeOpacity={0.7}
            style={{ flex: 1 }}
          >
            <Card style={styles.statCard}>
              <Ionicons name="trending-up" size={32} color={COLORS.secondary} />
              <Text style={styles.statValue}>{totalXP}</Text>
              <Text style={styles.statLabel}>Total XP</Text>
            </Card>
          </TouchableOpacity>
        </View>

        {/* Subscription Card */}
        <Card style={styles.subscriptionCard}>
          <View style={styles.subscriptionContent}>
            <View style={styles.subscriptionLeft}>
              <Ionicons name="star" size={24} color={COLORS.accent} />
              <View style={styles.subscriptionTextContainer}>
                <Text style={styles.subscriptionTitle}>Subscription</Text>
                <Text style={styles.subscriptionPlan}>
                  {subscription?.plan?.name || 'Free Plan'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={() => navigation.navigate('SubscriptionPlans')}
            >
              <Text style={styles.upgradeButtonText}>Upgrade</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Performance Card */}
        <Card style={styles.performanceCard}>
          <View style={styles.performanceHeader}>
            <Ionicons name="stats-chart" size={24} color={COLORS.primary} />
            <Text style={styles.performanceTitle}>Performance</Text>
          </View>

          <View style={styles.performanceMetrics}>
            <View style={styles.performanceMetric}>
              <Text style={styles.performanceMetricValue}>
                {performance?.totalTestsCompleted || 0}
              </Text>
              <Text style={styles.performanceMetricLabel}>Tests</Text>
            </View>
            <View style={styles.performanceMetric}>
              <Text style={styles.performanceMetricValue}>
                {performance?.averageScore?.toFixed(0) || 0}
              </Text>
              <Text style={styles.performanceMetricLabel}>Avg Score</Text>
            </View>
            <View style={styles.performanceMetric}>
              <Text style={styles.performanceMetricValue}>
                {accuracy.toFixed(2)}%
              </Text>
              <Text style={styles.performanceMetricLabel}>Accuracy</Text>
            </View>
          </View>

          <View style={styles.performanceBreakdown}>
            <View style={styles.breakdownItem}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
              <Text style={styles.breakdownText}>
                {performance?.totalCorrect || 0} Correct
              </Text>
            </View>
            <View style={styles.breakdownItem}>
              <Ionicons name="close-circle" size={20} color={COLORS.error} />
              <Text style={styles.breakdownText}>
                {performance?.totalWrong || 0} Wrong
              </Text>
            </View>
            <View style={styles.breakdownItem}>
              <Ionicons name="remove-circle" size={20} color={COLORS.warning} />
              <Text style={styles.breakdownText}>
                {performance?.totalSkipped || 0} Skipped
              </Text>
            </View>
          </View>
        </Card>

        {/* Exam Preparation Card */}
        <Card style={styles.examPreparationCard}>
          <View style={styles.examPreparationHeader}>
            <View style={styles.examPreparationLeft}>
              <Ionicons name="school" size={24} color={COLORS.primary} />
              <View style={styles.examPreparationTextContainer}>
                <Text style={styles.examPreparationTitle}>Exam Preparation</Text>
                <Text style={styles.examPreparationSubtitle}>
                  {examPreferences?.examIds?.length || 0} exam(s) selected
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => setShowExamModal(true)}
              style={styles.examEditButton}
            >
              <Ionicons name="pencil" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          {selectedExams.length > 0 && (
            <View style={styles.examPillsContainer}>
              {selectedExams.map((exam) => (
                <View
                  key={exam._id}
                  style={[
                    styles.examPill,
                    examPreferences?.primaryExamId === exam._id && styles.examPillPrimary,
                  ]}
                >
                  <Text
                    style={[
                      styles.examPillText,
                      examPreferences?.primaryExamId === exam._id && styles.examPillTextPrimary,
                    ]}
                  >
                    {exam.title}
                  </Text>
                  {examPreferences?.primaryExamId === exam._id && (
                    <Ionicons name="star" size={12} color={COLORS.accent} style={{ marginLeft: 4 }} />
                  )}
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Logout Button */}
        <View style={styles.logoutContainer}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Exam Preference Modal */}
      {showExamModal && (
        <ExamPreferenceModal
          visible={showExamModal}
          onClose={() => setShowExamModal(false)}
          onSave={handleExamPreferencesSaved}
          currentPreferences={examPreferences}
        />
      )}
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
    backgroundColor: COLORS.primary,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    position: 'relative',
  },
  editButton: {
    position: 'absolute',
    top: SPACING.xl,
    right: SPACING.lg,
    zIndex: 1,
    padding: SPACING.xs,
  },
  profileContainer: {
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.white + '30',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  userName: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  userEmail: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.9,
    marginBottom: SPACING.xs,
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  userPhone: {
    fontSize: FONT_SIZES.md,
    color: COLORS.white,
    opacity: 0.9,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    marginBottom: 0,
  },
  statValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  subscriptionCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  subscriptionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subscriptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  subscriptionTextContainer: {
    flex: 1,
  },
  subscriptionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subscriptionPlan: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  upgradeButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  upgradeButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
  performanceCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  performanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  performanceTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  performanceMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  performanceMetric: {
    alignItems: 'center',
  },
  performanceMetricValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  performanceMetricLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  performanceBreakdown: {
    gap: SPACING.sm,
  },
  breakdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  breakdownText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  logoutContainer: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.error + '10',
    padding: SPACING.md,
    borderRadius: 12,
    gap: SPACING.sm,
  },
  logoutButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.error,
  },
  examPreparationCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  examPreparationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  examPreparationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  examPreparationTextContainer: {
    flex: 1,
  },
  examPreparationTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  examPreparationSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  examEditButton: {
    padding: SPACING.xs,
  },
  examPillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  examPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  examPillPrimary: {
    backgroundColor: COLORS.accent + '20',
    borderColor: COLORS.accent,
  },
  examPillText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '500',
  },
  examPillTextPrimary: {
    color: COLORS.accent,
    fontWeight: '600',
  },
});
