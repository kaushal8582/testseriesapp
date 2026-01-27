import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  SafeAreaView,
  StatusBar,
  Platform,
  Image,
} from 'react-native';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Question, Answer, Section } from '../types';
import * as questionApi from '../api/question';
import * as testAttemptApi from '../api/testAttempt';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
// import { showNotification } from '../utils/notifications'; // Temporarily disabled

type TestPlayerScreenNavigationProp = StackNavigationProp<RootStackParamList, 'TestPlayer'>;
type TestPlayerScreenRouteProp = RouteProp<RootStackParamList, 'TestPlayer'>;

interface Props {
  navigation: TestPlayerScreenNavigationProp;
  route: TestPlayerScreenRouteProp;
}

export const TestPlayerScreen: React.FC<Props> = ({ navigation, route }) => {
  const { attemptId, testId } = route.params;
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0); // in seconds
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [submitStats, setSubmitStats] = useState<{ total: number; attempted: number; skipped: number } | null>(null);
  const [questionStartTime, setQuestionStartTime] = useState<Map<string, number>>(new Map());
  const [language, setLanguage] = useState<'english' | 'hindi'>('english');
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadQuestions();
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  // Reload questions when language changes (but preserve timer)
  useEffect(() => {
    if (questions.length > 0 && !isInitialLoad) {
      loadQuestions(true); // Pass flag to skip timer reset
    }
  }, [language]);

  // Timer effect - only runs once when component mounts or timeRemaining is set
  useEffect(() => {
    if (timeRemaining > 0 && !timerIntervalRef.current) {
      timerIntervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            // Clear interval before auto-submit
            if (timerIntervalRef.current) {
              clearInterval(timerIntervalRef.current);
              timerIntervalRef.current = null;
            }
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [timeRemaining > 0]); // Only depend on whether timer should be running

  // Track question view time
  useEffect(() => {
    if (questions.length > 0 && currentIndex < questions.length) {
      const currentQuestion = questions[currentIndex];
      if (currentQuestion && !questionStartTime.has(currentQuestion._id)) {
        setQuestionStartTime((prev) => {
          const newMap = new Map(prev);
          newMap.set(currentQuestion._id, Date.now());
          return newMap;
        });
      }
    }
  }, [currentIndex, questions]);

  const loadQuestions = async (skipTimerReset = false) => {
    try {
      const response = await questionApi.getQuestions(testId, { limit: 100, language });
      // Backend returns { questions: Question[], sections: Section[], pagination: {...} }
      const questionsData = response?.questions || response?.data || [];
      const sectionsData = response?.sections || [];
      setQuestions(Array.isArray(questionsData) ? questionsData : []);
      setSections(Array.isArray(sectionsData) ? sectionsData : []);
      
      // Only initialize answers map if it's the first load or answers are empty
      if (!skipTimerReset || answers.size === 0) {
        const initialAnswers = new Map<string, Answer>();
        questionsData.forEach((q: Question) => {
          // Preserve existing answers if available
          const existingAnswer = answers.get(q._id);
          initialAnswers.set(q._id, existingAnswer || {
            questionId: q._id,
            selectedOption: null,
            isCorrect: false,
            marksObtained: 0,
            timeSpent: 0,
          });
        });
        setAnswers(initialAnswers);
      }

      // Only set timer on initial load, not when language changes
      if (!skipTimerReset) {
        // Get test attempt to get duration
        try {
          const attempt = await testAttemptApi.getTestAttempt(attemptId);
          // Try to get duration from test object
          let duration = 60; // Default 60 minutes
          if (attempt.test && typeof attempt.test === 'object') {
            duration = attempt.test.duration || 60;
          } else if (attempt.testId && typeof attempt.testId === 'object') {
            duration = attempt.testId.duration || 60;
          }
          setTimeRemaining(duration * 60); // Convert minutes to seconds
        } catch (error) {
          console.error('Failed to load test attempt:', error);
          // Default to 60 minutes if we can't get the duration
          setTimeRemaining(60 * 60);
        }
      }
      // If skipTimerReset is true, timer remains unchanged
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load questions');
    } finally {
      setLoading(false);
      setIsInitialLoad(false);
    }
  };

  const handleOptionSelect = async (option: 'A' | 'B' | 'C' | 'D') => {
    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) return;

    const startTime = questionStartTime.get(currentQuestion._id) || Date.now();
    const timeSpent = (Date.now() - startTime) / 1000; // Time in seconds

    // Update local state immediately
    const updatedAnswers = new Map(answers);
    const existingAnswer = updatedAnswers.get(currentQuestion._id);
    updatedAnswers.set(currentQuestion._id, {
      questionId: currentQuestion._id,
      selectedOption: option,
      isCorrect: false, // Will be updated on submit
      marksObtained: 0,
      timeSpent: (existingAnswer?.timeSpent || 0) + timeSpent,
    });
    setAnswers(updatedAnswers);

    // Save to backend
    try {
      await testAttemptApi.submitAnswer(attemptId, currentQuestion._id, option, timeSpent);
    } catch (error) {
      console.error('Failed to save answer:', error);
      Alert.alert('Warning', 'Failed to save answer. Please try again.');
    }
  };

  const handleNavigate = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentIndex(index);
    }
  };

  const handleSectionClick = (section: Section) => {
    // Find the first question of this section
    const sectionStartIndex = questions.findIndex((q) => q.order === section.startOrder);
    if (sectionStartIndex >= 0) {
      setCurrentIndex(sectionStartIndex);
    }
  };

  const getCurrentSection = () => {
    if (sections.length === 0) return null;
    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) return null;
    return sections.find(
      (s) => currentQuestion.order >= s.startOrder && currentQuestion.order <= s.endOrder
    ) || sections[0];
  };

  const handleSubmit = async () => {
    // Calculate stats before submitting
    const total = questions.length;
    const attempted = Array.from(answers.values()).filter((a) => a.selectedOption).length;
    const skipped = total - attempted;
    
    setSubmitting(true);
    
    // Clear timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    try {
      const result = await testAttemptApi.submitTest(attemptId);
      // Show stats modal before navigating
      setSubmitStats({ total, attempted, skipped });
      setShowStatsModal(true);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to submit test');
      setSubmitting(false);
    }
  };

  const handleStatsModalOK = () => {
    setShowStatsModal(false);
    navigation.replace('Result', { attemptId });
  };

  const handleAutoSubmit = async () => {
    // Clear timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    // Calculate stats
    const total = questions.length;
    const attempted = Array.from(answers.values()).filter((a) => a.selectedOption).length;
    const skipped = total - attempted;

    setSubmitting(true);
    try {
      await testAttemptApi.submitTest(attemptId);
      // Show stats modal before navigating
      setSubmitStats({ total, attempted, skipped });
      setShowStatsModal(true);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to submit test');
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getAnswerStatus = (questionId: string) => {
    const answer = answers.get(questionId);
    return answer?.selectedOption ? 'answered' : 'unanswered';
  };

  if (loading) {
    return <Loading message="Loading test..." />;
  }

  if (questions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No questions found for this test.</Text>
          <Button
            title="Go Back"
            onPress={() => navigation.goBack()}
            style={styles.errorButton}
          />
        </View>
      </View>
    );
  }

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) {
    return <Loading message="Loading question..." />;
  }

  const currentAnswer = answers.get(currentQuestion._id);
  const isLastQuestion = currentIndex === questions.length - 1;
  const answeredCount = Array.from(answers.values()).filter((a) => a.selectedOption).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.container}>
        {/* Header with Timer */}
        <View style={styles.header}>
          <View style={styles.timerContainer}>
            <Ionicons name="time-outline" size={16} color={COLORS.error} />
            <Text style={[styles.timer, timeRemaining < 300 && styles.timerWarning]}>
              {formatTime(timeRemaining)}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={() => setLanguage(language === 'english' ? 'hindi' : 'english')}
              style={styles.languageButton}
            >
              <Ionicons name="language" size={14} color={COLORS.primary} />
              <Text style={styles.languageButtonText}>
                {language === 'english' ? 'EN' : 'HI'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSubmit} style={styles.submitButton} disabled={submitting}>
              <Text style={styles.submitButtonText}>Submit</Text>
            </TouchableOpacity>
          </View>
        </View>

      {/* Section Tabs */}
      {sections.length > 0 && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.sectionTabs}
          contentContainerStyle={styles.sectionTabsContent}
        >
          {sections.map((section) => {
            const currentSection = getCurrentSection();
            const isActive = currentSection?.name === section.name;
            return (
              <TouchableOpacity
                key={section.name}
                style={[
                  styles.sectionTab,
                  isActive && styles.sectionTabActive,
                ]}
                onPress={() => handleSectionClick(section)}
              >
                <Text style={[styles.sectionTabText, isActive && styles.sectionTabTextActive]}>
                  {section.name} ({section.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Question Navigation */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.navigation}>
        {questions.map((q, index) => {
          const status = getAnswerStatus(q._id);
          return (
            <TouchableOpacity
              key={q._id}
              style={[
                styles.navItem,
                index === currentIndex && styles.navItemActive,
                status === 'answered' && styles.navItemAnswered,
              ]}
              onPress={() => handleNavigate(index)}
            >
              <Text style={styles.navItemText}>{index + 1}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Question Content */}
      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.contentContainer}
        nestedScrollEnabled={true}
      >
        <View style={styles.questionContainer}>
          <Text style={styles.questionNumber}>
            Question {currentIndex + 1} of {questions.length}
          </Text>
          <Text style={styles.questionText}>
            {language === 'english' ? currentQuestion.questionText : (currentQuestion.questionTextHindi || currentQuestion.questionText)}
          </Text>
          
          {/* Question Image */}
          {currentQuestion.questionImage && (
            <View style={styles.questionImageContainer}>
              <Image
                source={{ uri: currentQuestion.questionImage }}
                style={styles.questionImage}
                resizeMode="contain"
              />
            </View>
          )}

          <View style={styles.optionsContainer}>
            {(['A', 'B', 'C', 'D'] as const).map((option) => {
              const optionText = language === 'english' 
                ? currentQuestion.options[option]
                : (currentQuestion.options[`${option}Hindi` as keyof typeof currentQuestion.options] || currentQuestion.options[option]);
              
              const optionImage = language === 'english'
                ? (currentQuestion.optionImages?.[option])
                : (currentQuestion.optionImagesHindi?.[option] || currentQuestion.optionImages?.[option]);
              
              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.option,
                    currentAnswer?.selectedOption === option && styles.optionSelected,
                  ]}
                  onPress={() => handleOptionSelect(option)}
                >
                  <View style={styles.optionContent}>
                    <View
                      style={[
                        styles.optionCircle,
                        currentAnswer?.selectedOption === option && styles.optionCircleSelected,
                      ]}
                    >
                      {currentAnswer?.selectedOption === option && (
                        <View style={styles.optionCircleInner} />
                      )}
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionLabel}>{option}.</Text>
                      <Text style={styles.optionText}>{optionText}</Text>
                    </View>
                  </View>
                  {/* Option Image */}
                  {optionImage && (
                    <View style={styles.optionImageContainer}>
                      <Image
                        source={{ uri: optionImage }}
                        style={styles.optionImage}
                        resizeMode="contain"
                      />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Navigation Buttons */}
      <View style={styles.footer}>
        <Button
          title="Previous"
          onPress={() => handleNavigate(currentIndex - 1)}
          disabled={currentIndex === 0 || submitting}
          variant="outline"
          style={styles.navButton}
        />
        {isLastQuestion ? (
          <Button
            title="Submit"
            onPress={handleSubmit}
            disabled={submitting}
            loading={submitting}
            style={styles.navButton}
          />
        ) : (
          <Button
            title="Next"
            onPress={() => handleNavigate(currentIndex + 1)}
            disabled={submitting}
            style={styles.navButton}
          />
        )}
      </View>

      {/* Stats Modal after Submit */}
      <Modal
        visible={showStatsModal}
        transparent
        animationType="slide"
        onRequestClose={handleStatsModalOK}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Test Submitted!</Text>
            {submitStats && (
              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Total</Text>
                  <Text style={styles.statValue}>{submitStats.total}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Attempt</Text>
                  <Text style={styles.statValue}>{submitStats.attempted}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Skip</Text>
                  <Text style={styles.statValue}>{submitStats.skipped}</Text>
                </View>
              </View>
            )}
            <View style={styles.modalButtons}>
              <Button
                title="OK"
                onPress={handleStatsModalOK}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorText: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  errorButton: {
    marginTop: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
    elevation: 5, // For Android
    minHeight: 50,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flex: 1,
  },
  timer: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  timerWarning: {
    color: COLORS.error,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    zIndex: 11,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    backgroundColor: COLORS.background,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 50,
    justifyContent: 'center',
  },
  languageButtonText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  submitButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    backgroundColor: COLORS.error,
    borderRadius: 6,
    minWidth: 65,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
  sectionTabs: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    maxHeight: 50,
  },
  sectionTabsContent: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    gap: SPACING.xs,
  },
  sectionTab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.xs,
  },
  sectionTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sectionTabText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  sectionTabTextActive: {
    color: COLORS.white,
  },
  navigation: {
    maxHeight: 60,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  navItem: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    margin: SPACING.xs,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  navItemActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '20',
  },
  navItemAnswered: {
    backgroundColor: COLORS.success + '20',
    borderColor: COLORS.success,
  },
  navItemText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: SPACING.lg,
  },
  questionContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.lg,
  },
  questionNumber: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  questionText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
    lineHeight: 24,
  },
  questionImageContainer: {
    marginBottom: SPACING.lg,
    alignItems: 'center',
  },
  questionImage: {
    width: '100%',
    maxWidth: '100%',
    height: 200,
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  optionsContainer: {
    gap: SPACING.md,
  },
  option: {
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
    backgroundColor: COLORS.white,
  },
  optionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '10',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.xs,
  },
  optionImageContainer: {
    marginTop: SPACING.sm,
    width: '100%',
    alignItems: 'center',
  },
  optionImage: {
    width: '100%',
    maxWidth: '100%',
    height: 150,
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  optionCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  optionCircleSelected: {
    borderColor: COLORS.primary,
  },
  optionCircleInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  optionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginRight: SPACING.sm,
    minWidth: 20,
  },
  optionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  navButton: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.lg,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  modalText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  modalButton: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  statItem: {
    alignItems: 'center',
    gap: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  statValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
});
