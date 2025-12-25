import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { TestAttempt } from '../types';
import * as userApi from '../api/user';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';

type TestAttemptHistoryScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'TestAttemptHistory'
>;

interface Props {
  navigation: TestAttemptHistoryScreenNavigationProp;
}

export const TestAttemptHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadAttempts();
  }, []);

  const loadAttempts = async () => {
    try {
      const response = await userApi.getUserTestAttempts({ page, limit: 20 });
      // Backend returns { attempts: TestAttempt[], pagination: {...} }
      const attemptsData = response?.attempts || response?.data || [];
      setAttempts(Array.isArray(attemptsData) ? attemptsData : []);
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Test Attempt History</Text>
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
              <Text style={styles.attemptTestName}>
                {item.test?.testName || 
                 (typeof item.testId === 'object' ? item.testId?.testName : null) ||
                 'Test'}
              </Text>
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
});

