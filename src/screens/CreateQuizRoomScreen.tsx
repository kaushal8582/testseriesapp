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
// Using React Native's built-in date/time picker approach
// For Expo, we'll use a simpler modal-based approach
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Exam, Test, RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as examApi from '../api/exam';

type CreateQuizRoomScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'CreateQuizRoom'
>;
interface Props {
  navigation: CreateQuizRoomScreenNavigationProp;
  route: RouteProp<RootStackParamList, 'CreateQuizRoom'>;
}

export const CreateQuizRoomScreen: React.FC<Props> = ({ navigation, route }) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      setLoading(true);
      const response = await examApi.getExams({ status: 'published' });
      setExams(response.exams || []);
    } catch (error: any) {
      console.error('Failed to load exams:', error);
      Alert.alert('Error', 'Failed to load exams. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExamSelect = (exam: Exam) => {
    navigation.navigate('TestSelection', { exam });
  };

  if (loading) {
    return <Loading message="Loading exams..." />;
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
        <Text style={styles.headerTitle}>Create Quiz Room</Text>
        <View style={styles.placeholder} />
      </View> */}

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Exam Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Exam</Text>
          {/* <Text style={styles.sectionSubtitle}>Choose the exam category</Text> */}
          
          {exams.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="alert-circle-outline" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyText}>No exams available</Text>
            </Card>
          ) : (
            <View style={styles.optionsContainer}>
              {exams.map((exam) => (
                <TouchableOpacity
                  key={exam._id}
                    style={styles.optionCard}
                  onPress={() => handleExamSelect(exam)}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionContent}>
                    <View style={styles.optionLeft}>
                      <View style={styles.optionIcon}>
                        <Ionicons
                          name="school"
                          size={24}
                          color={COLORS.primary}
                        />
                      </View>
                      <View style={styles.optionTextContainer}>
                        <Text style={styles.optionTitle}>
                          {exam.title}
                        </Text>
                        {exam.description && (
                          <Text style={styles.optionSubtitle} numberOfLines={1}>
                            {exam.description}
                          </Text>
                        )}
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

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
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  sectionSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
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
    backgroundColor: COLORS.primary + '20',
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
  optionSubtitle: {
    fontSize: FONT_SIZES.sm,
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
