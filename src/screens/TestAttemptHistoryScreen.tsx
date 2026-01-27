import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { TestAttempt } from '../types';
import * as userApi from '../api/user';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

type TestAttemptHistoryScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'TestAttemptHistory'
>;

interface Props {
  navigation: TestAttemptHistoryScreenNavigationProp;
}

type AttemptType = 'all' | 'normal' | 'quiz';

export const TestAttemptHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [attemptType, setAttemptType] = useState<AttemptType>('all');

  useEffect(() => {
    setPage(1);
    setAttempts([]);
    loadAttempts();
  }, [attemptType]);

  const loadAttempts = async () => {
    try {
      const params: any = { page, limit: 20 };
      if (attemptType !== 'all') {
        params.attemptType = attemptType;
      }
      const response = await userApi.getUserTestAttempts(params);
      // Backend returns { attempts: TestAttempt[], pagination: {...} }
      const attemptsData = response?.attempts || response?.data || [];
      if (page === 1) {
        setAttempts(Array.isArray(attemptsData) ? attemptsData : []);
      } else {
        setAttempts(prev => [...prev, ...(Array.isArray(attemptsData) ? attemptsData : [])]);
      }
      setHasMore(response?.pagination?.page < response?.pagination?.pages);
    } catch (error) {
      console.error('Failed to load attempts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAttemptPress = (attemptId: string) => {
    navigation.navigate('Result', { attemptId });
  };

  if (loading) {
    return <Loading message="Loading attempts..." />;
  }

  const isQuizAttempt = (attempt: TestAttempt) => {
    return (attempt as any).quizRoomId != null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Test Attempt History</Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, attemptType === 'all' && styles.filterTabActive]}
          onPress={() => setAttemptType('all')}
        >
          <Text style={[styles.filterTabText, attemptType === 'all' && styles.filterTabTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, attemptType === 'normal' && styles.filterTabActive]}
          onPress={() => setAttemptType('normal')}
        >
          <Ionicons 
            name="document-text" 
            size={16} 
            color={attemptType === 'normal' ? COLORS.white : COLORS.textSecondary} 
            style={{ marginRight: SPACING.xs }}
          />
          <Text style={[styles.filterTabText, attemptType === 'normal' && styles.filterTabTextActive]}>
            Normal
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, attemptType === 'quiz' && styles.filterTabActive]}
          onPress={() => setAttemptType('quiz')}
        >
          <Ionicons 
            name="people" 
            size={16} 
            color={attemptType === 'quiz' ? COLORS.white : COLORS.textSecondary} 
            style={{ marginRight: SPACING.xs }}
          />
          <Text style={[styles.filterTabText, attemptType === 'quiz' && styles.filterTabTextActive]}>
            Quiz
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={attempts}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <Card
            style={styles.attemptCard}
            onPress={() => handleAttemptPress(item._id)}
          >
            <View style={styles.attemptHeader}>
              <View style={styles.attemptTitleRow}>
                <Text style={styles.attemptTestName}>
                  {item.test?.testName || 
                   (typeof item.testId === 'object' ? item.testId?.testName : null) ||
                   'Test'}
                </Text>
                {isQuizAttempt(item) ? (
                  <View style={styles.attemptTypeBadgeQuiz}>
                    <Ionicons name="people" size={12} color={COLORS.accent} />
                    <Text style={styles.attemptTypeBadgeTextQuiz}>Quiz</Text>
                  </View>
                ) : (
                  <View style={styles.attemptTypeBadgeNormal}>
                    <Ionicons name="document-text" size={12} color={COLORS.primary} />
                    <Text style={styles.attemptTypeBadgeTextNormal}>Normal</Text>
                  </View>
                )}
              </View>
              <Text style={styles.attemptStatus}>{item.status || 'N/A'}</Text>
            </View>

            <View style={styles.attemptInfo}>
              <View style={styles.attemptInfoItem}>
                <Text style={styles.attemptInfoLabel}>Score</Text>
                <Text style={styles.attemptInfoValue}>
                  {item.score || 0}/{item.totalMarks || 0}
                </Text>
              </View>
              <View style={styles.attemptInfoItem}>
                <Text style={styles.attemptInfoLabel}>Accuracy</Text>
                <Text style={styles.attemptInfoValue}>
                  {item.accuracy ? `${item.accuracy}%` : 'N/A'}
                </Text>
              </View>
              <View style={styles.attemptInfoItem}>
                <Text style={styles.attemptInfoLabel}>Rank</Text>
                <Text style={styles.attemptInfoValue}>
                  {item.rank ? `#${item.rank}` : 'N/A'}
                </Text>
              </View>
            </View>

            <Text style={styles.attemptDate}>
              {new Date(item.submittedAt || item.startedAt).toLocaleString()}
            </Text>
          </Card>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No attempts found</Text>
          </View>
        }
      />
    </View>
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
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  listContent: {
    padding: SPACING.lg,
  },
  attemptCard: {
    marginBottom: SPACING.md,
  },
  attemptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  attemptTestName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  attemptStatus: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textTransform: 'capitalize',
  },
  attemptInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  attemptInfoItem: {
    alignItems: 'center',
  },
  attemptInfoLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  attemptInfoValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  attemptDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  filterTabText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTabTextActive: {
    color: COLORS.white,
  },
  attemptTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flex: 1,
  },
  attemptTypeBadgeQuiz: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent + '15',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 6,
    gap: SPACING.xs / 2,
  },
  attemptTypeBadgeTextQuiz: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.accent,
    fontWeight: '600',
  },
  attemptTypeBadgeNormal: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 6,
    gap: SPACING.xs / 2,
  },
  attemptTypeBadgeTextNormal: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
});

