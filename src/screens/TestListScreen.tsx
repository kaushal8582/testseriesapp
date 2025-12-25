import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING, DUMMY_TESTS } from '../constants';
import { Test } from '../types';
import * as testApi from '../api/test';
import * as testAttemptApi from '../api/testAttempt';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type TestListScreenNavigationProp = StackNavigationProp<RootStackParamList, 'TestList'>;
type TestListScreenRouteProp = RouteProp<RootStackParamList, 'TestList'>;

interface Props {
  navigation: TestListScreenNavigationProp;
  route: TestListScreenRouteProp;
}

export const TestListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { examId, examTitle } = route.params;
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [completedTests, setCompletedTests] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTests();
  }, [examId]);

  useEffect(() => {
    if (tests.length > 0) {
      checkCompletedTests();
    }
  }, [tests]);

  const loadTests = async () => {
    try {
      const response = await testApi.getTests(examId);
      // Backend returns { tests: Test[], pagination: {...} }
      const testsData = response?.tests || response?.data || [];
      setTests(Array.isArray(testsData) ? testsData : []);
    } catch (error: any) {
      console.error('Failed to load tests:', error);
      // Fallback to dummy data only if network error
      if (error.message && error.message.includes('Network error')) {
        setTests(DUMMY_TESTS as Test[]);
      } else {
        setTests([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const checkCompletedTests = async () => {
    const completedSet = new Set<string>();
    await Promise.all(
      tests.map(async (test) => {
        try {
          const result = await testAttemptApi.checkTestCompletion(test._id);
          if (result && result.isCompleted) {
            completedSet.add(test._id);
          }
        } catch (error: any) {
          // Silently fail - test might not be completed or network error
          console.error(`Failed to check completion for test ${test._id}:`, error);
        }
      })
    );
    setCompletedTests(completedSet);
  };

  const handleTestPress = (test: Test) => {
    navigation.navigate('TestInstruction', { testId: test._id, test });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (loading) {
    return <Loading message="Loading tests..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{examTitle}</Text>
        <Text style={styles.subtitle}>{tests.length} Tests Available</Text>
      </View>

      <FlatList
        data={tests || []}
        keyExtractor={(item) => item?._id || Math.random().toString()}
        renderItem={({ item }) => (
          item ? (
          <Card
            onPress={() => handleTestPress(item)}
            style={[styles.testCard, !item.isFree && styles.lockedCard]}
          >
            <View style={styles.testHeader}>
              <View style={styles.testHeaderLeft}>
                <Text style={styles.testName}>{item.testName}</Text>
                <View style={styles.badgeContainer}>
                  {completedTests.has(item._id) && (
                    <Badge label="COMPLETED" variant="success" style={styles.badge} />
                  )}
                  {item.isFree ? (
                    <Badge label="FREE" variant="success" style={styles.badge} />
                  ) : (
                    <Badge label="LOCKED" variant="warning" style={styles.badge} />
                  )}
                </View>
              </View>
              {!item.isFree && (
                <Ionicons name="lock-closed" size={20} color={COLORS.locked} />
              )}
              {completedTests.has(item._id) && (
                <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
              )}
            </View>

            <View style={styles.testInfo}>
              <View style={styles.infoItem}>
                <Ionicons name="help-circle-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.infoText}>{item.totalQuestions} Questions</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.infoText}>{formatDuration(item.duration)}</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="trophy-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.infoText}>{item.totalMarks} Marks</Text>
              </View>
            </View>

            {item.description && (
              <Text style={styles.testDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
          </Card>
          ) : null
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No tests available</Text>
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
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: SPACING.lg,
  },
  testCard: {
    marginBottom: SPACING.md,
  },
  lockedCard: {
    opacity: 0.7,
  },
  testHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  testHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  testName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginRight: SPACING.sm,
  },
  badgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  badge: {
    marginTop: 0,
  },
  testInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.sm,
    gap: SPACING.md,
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
  testDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  emptyContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
});

