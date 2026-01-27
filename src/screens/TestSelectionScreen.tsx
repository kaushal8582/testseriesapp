import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Exam, Test, RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as testApi from '../api/test';

type TestSelectionScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'TestSelection'
>;
type TestSelectionScreenRouteProp = RouteProp<RootStackParamList, 'TestSelection'>;

interface Props {
  navigation: TestSelectionScreenNavigationProp;
  route: TestSelectionScreenRouteProp;
}

export const TestSelectionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { exam } = route.params;
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTests();
  }, []);

  const loadTests = async () => {
    try {
      setLoading(true);
      const response = await testApi.getTests(exam._id);
      setTests(response.tests || []);
    } catch (error: any) {
      console.error('Failed to load tests:', error);
      Alert.alert('Error', 'Failed to load tests. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTestSelect = (test: Test) => {
    navigation.navigate('DateTimeSelection', { exam, test });
  };

  if (loading) {
    return <Loading message="Loading tests..." />;
  }

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      
      {/* Header */}
      {/* <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Test</Text>
        <View style={styles.placeholder} />
      </View> */}

      {/* Exam Info */}
      <View style={styles.examInfo}>
        <Ionicons name="school" size={20} color={COLORS.primary} />
        <Text style={styles.examInfoText}>{exam.title}</Text>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {tests.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="document-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No tests available for this exam</Text>
          </Card>
        ) : (
          <View style={styles.optionsContainer}>
            {tests.map((test) => (
              <TouchableOpacity
                key={test._id}
                style={styles.optionCard}
                onPress={() => handleTestSelect(test)}
                activeOpacity={0.7}
              >
                <View style={styles.optionContent}>
                  <View style={styles.optionLeft}>
                    <View style={styles.optionIcon}>
                      <Ionicons
                        name="document-text"
                        size={24}
                        color={COLORS.secondary}
                      />
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>
                        {test.testName}
                      </Text>
                      <View style={styles.testInfo}>
                        <View style={styles.testInfoItem}>
                          <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                          <Text style={styles.testInfoText}>{test.duration} min</Text>
                        </View>
                        <View style={styles.testInfoItem}>
                          <Ionicons name="trophy-outline" size={14} color={COLORS.textSecondary} />
                          <Text style={styles.testInfoText}>{test.totalMarks} marks</Text>
                        </View>
                        {test.totalQuestions && (
                          <View style={styles.testInfoItem}>
                            <Ionicons name="help-circle-outline" size={14} color={COLORS.textSecondary} />
                            <Text style={styles.testInfoText}>{test.totalQuestions} Q</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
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
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  placeholder: {
    width: 32,
  },
  examInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  examInfoText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  optionsContainer: {
    gap: SPACING.md,
  },
  optionCard: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
    backgroundColor: COLORS.white,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.md,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.secondary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  testInfo: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  testInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  testInfoText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  emptyCard: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
});
