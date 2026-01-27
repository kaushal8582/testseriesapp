import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Image,
} from 'react-native';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { QuestionNavigation } from '../components/quiz/QuestionNavigation';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Question } from '../types';
import * as quizRoomApi from '../api/quizRoom';
import { QuizRoom, QuizRoomAttempt, RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type QuizRoomPlayerScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'QuizRoomPlayer'
>;
type QuizRoomPlayerScreenRouteProp = RouteProp<RootStackParamList, 'QuizRoomPlayer'>;

interface Props {
  navigation: QuizRoomPlayerScreenNavigationProp;
  route: QuizRoomPlayerScreenRouteProp;
}

interface Answer {
  questionId: string;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  timeSpent: number;
}

export const QuizRoomPlayerScreen: React.FC<Props> = ({ navigation, route }) => {
  const { roomCode } = route.params;
  const [room, setRoom] = useState<QuizRoom | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<QuizRoomAttempt | null>(null);
  const [answers, setAnswers] = useState<Map<string, Answer>>(new Map());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0); // in seconds
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showQuestionNav, setShowQuestionNav] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<Map<string, number>>(new Map());
  const [language, setLanguage] = useState<'english' | 'hindi'>('english');
  
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const endTimeRef = useRef<number | null>(null);
  const isLoadingRef = useRef<boolean>(false);
  const handleAutoSubmitRef = useRef<(() => Promise<void>) | undefined>(undefined);

  useEffect(() => {
    if (!isLoadingRef.current) {
      loadRoomData();
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      isLoadingRef.current = false;
    };
  }, []);

  // Initialize and start timer when room and attempt are loaded
  useEffect(() => {
    if (!room || !attempt) return;
    
    // Calculate endTime and store in ref
    const endTimeMs = new Date(room.endTime).getTime();
    
    // Only restart timer if endTime actually changed
    if (endTimeRef.current === endTimeMs && timerIntervalRef.current) {
      return; // Timer already running with correct endTime
    }
    
    endTimeRef.current = endTimeMs;
    
    // Calculate initial time remaining
    const now = new Date().getTime();
    const initialRemaining = Math.max(0, Math.floor((endTimeMs - now) / 1000));
    
    if (initialRemaining <= 0) {
      // Time already ended, auto-submit
      handleAutoSubmit();
      return;
    }
    
    // Clear any existing timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    
    // Set initial time
    setTimeRemaining(initialRemaining);
    
    // Start timer - decrement every second
    timerIntervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Clear interval before auto-submit
          if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
          // Use ref to avoid stale closure
          if (handleAutoSubmitRef.current) {
            handleAutoSubmitRef.current();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [room?._id, attempt?._id]); // Removed handleAutoSubmit from deps to prevent re-runs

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

  const loadRoomData = async () => {
    // Prevent multiple simultaneous calls
    if (isLoadingRef.current) {
      return;
    }
    
    try {
      isLoadingRef.current = true;
      setLoading(true);
      
      // First, get room details to check status
      const roomData = await quizRoomApi.getRoomDetails(roomCode);
      setRoom(roomData);
      
      // Check if room is active
      if (roomData.status !== 'active') {
        Alert.alert(
          'Quiz Not Started',
          roomData.status === 'scheduled' 
            ? 'The quiz has not started yet. Please wait for the scheduled start time.'
            : 'This quiz room has ended.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        return;
      }
      
      // Get or create attempt (silently handle "not found" - it's expected)
      let attemptData = await quizRoomApi.getUserAttempt(roomCode);
      
      if (!attemptData) {
        // Start new attempt
        attemptData = await quizRoomApi.startAttempt(roomCode);
      }
      
      setAttempt(attemptData);
      
      // Load existing answers
      const existingAnswers = new Map<string, Answer>();
      if (attemptData.answers) {
        attemptData.answers.forEach((ans) => {
          existingAnswers.set(ans.questionId, {
            questionId: ans.questionId,
            selectedOption: ans.selectedOption,
            timeSpent: ans.timeSpent || 0,
          });
        });
      }
      setAnswers(existingAnswers);

      // Get questions using roomId
      const questionsData = await quizRoomApi.getRoomQuestions(roomData._id);
      
      if (!questionsData || questionsData.length === 0) {
        Alert.alert(
          'No Questions',
          'This quiz room has no questions available.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        return;
      }
      
      setQuestions(questionsData);

      // Initialize answers for unanswered questions
      const allAnswers = new Map(existingAnswers);
      questionsData.forEach((q: Question) => {
        if (!allAnswers.has(q._id)) {
          allAnswers.set(q._id, {
            questionId: q._id,
            selectedOption: null,
            timeSpent: 0,
          });
        }
      });
      setAnswers(allAnswers);

      // Calculate time remaining from room endTime
      const now = new Date().getTime();
      const endTime = new Date(roomData.endTime).getTime();
      const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
      setTimeRemaining(remaining);
      
      console.log('Quiz loaded successfully:', {
        questionsCount: questionsData.length,
        timeRemaining: remaining,
        attemptStatus: attemptData.status,
      });
    } catch (error: any) {
      console.error('Failed to load quiz data:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to load quiz. Please try again.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
    }
  };

  const handleAnswerSelect = async (option: 'A' | 'B' | 'C' | 'D') => {
    if (!questions[currentIndex] || !attempt) return;

    const question = questions[currentIndex];
    const startTime = questionStartTime.get(question._id) || Date.now();
    const timeSpent = Math.floor((Date.now() - startTime) / 1000);

    // Update local state
    setAnswers((prev) => {
      const newMap = new Map(prev);
      newMap.set(question._id, {
        questionId: question._id,
        selectedOption: option,
        timeSpent,
      });
      return newMap;
    });

    // Submit answer to backend
    try {
      await quizRoomApi.submitAnswer(roomCode, {
        questionId: question._id,
        selectedOption: option,
        timeSpent,
      });
    } catch (error: any) {
      console.error('Failed to submit answer:', error);
      // Don't show error to user, just log it
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNavigateToQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentIndex(index);
      setShowQuestionNav(false);
    }
  };

  const getAnswerStatus = (questionId: string): 'answered' | 'unanswered' => {
    const answer = answers.get(questionId);
    return answer?.selectedOption ? 'answered' : 'unanswered';
  };

  const handleSubmit = async () => {
    if (submitting) return;
    
    try {
      setSubmitting(true);
      const submittedAttempt = await quizRoomApi.submitAttempt(roomCode);
      setAttempt(submittedAttempt);
      
      // Navigate to quiz result screen
      navigation.replace('QuizResult', { roomCode });
    } catch (error: any) {
      console.error('Failed to submit quiz:', error);
      Alert.alert('Error', error.message || 'Failed to submit quiz');
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = useCallback(async () => {
    // Prevent multiple calls
    if (submitting) return;
    
    // Clear timer first
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    
    // Auto-submit without alert when timer ends
    try {
      setSubmitting(true);
      await quizRoomApi.submitAttempt(roomCode);
      // Navigate to result screen
      navigation.replace('QuizResult', { roomCode });
    } catch (error: any) {
      console.error('Auto-submit error:', error);
      // Even if submit fails, try to navigate to result
      navigation.replace('QuizResult', { roomCode });
    } finally {
      setSubmitting(false);
    }
  }, [roomCode, navigation, submitting]);
  
  // Store handleAutoSubmit in ref to avoid dependency issues
  useEffect(() => {
    handleAutoSubmitRef.current = handleAutoSubmit;
    
    // Cleanup on unmount
    return () => {
      handleAutoSubmitRef.current = undefined;
    };
  }, [handleAutoSubmit]);
  
  // Additional cleanup on unmount to ensure all intervals are cleared
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      handleAutoSubmitRef.current = undefined;
    };
  }, []);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <Loading message="Loading quiz..." />;
  }

  if (!room || !attempt || questions.length === 0) {
    return (
      <View style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={COLORS.error} />
          <Text style={styles.emptyText}>Failed to load quiz</Text>
          <Button title="Go Back" onPress={() => navigation.goBack()} />
        </View>
      </View>
    );
  }

  const currentQuestion = questions[currentIndex];
  const currentAnswer = answers.get(currentQuestion._id);
  const answeredCount = Array.from(answers.values()).filter(
    (a) => a.selectedOption !== null
  ).length;

  return (
    <SafeAreaView style={styles.safeArea}>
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
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={styles.submitButtonText}>Submit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Question Navigation Component */}
        <QuestionNavigation
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          onNavigate={handleNavigateToQuestion}
          visible={showQuestionNav}
          onToggle={() => setShowQuestionNav(!showQuestionNav)}
        />

        {/* Question Content */}
        <ScrollView 
          style={styles.content} 
          contentContainerStyle={styles.contentContainer}
          nestedScrollEnabled={true}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.questionContainer}>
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
                
                const isSelected = currentAnswer?.selectedOption === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.option,
                      isSelected && styles.optionSelected,
                    ]}
                    onPress={() => handleAnswerSelect(option)}
                  >
                    <View style={styles.optionContent}>
                      <View
                        style={[
                          styles.optionCircle,
                          isSelected && styles.optionCircleSelected,
                        ]}
                      >
                        {isSelected && (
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
            onPress={handlePrevious}
            disabled={currentIndex === 0 || submitting}
            variant="outline"
            style={styles.navButton}
          />
          {currentIndex === questions.length - 1 ? (
            <Button
              title="Submit"
              onPress={handleSubmit}
              disabled={submitting}
              style={styles.navButton}
            />
          ) : (
            <Button
              title="Next"
              onPress={handleNext}
              disabled={submitting}
              style={styles.navButton}
            />
          )}
        </View>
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    zIndex: 11,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flex: 1,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  languageButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  timer: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  timerWarning: {
    color: COLORS.error,
  },
  navToggleContainer: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  navToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.primary + '10',
    alignSelf: 'flex-start',
  },
  navToggleText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 0,
    paddingBottom: SPACING.xl,
  },
  questionContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    paddingTop: SPACING.sm,
  },
  questionText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    lineHeight: 24,
  },
  questionImageContainer: {
    marginBottom: SPACING.lg,
    alignItems: 'center',
    width: '100%',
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
    gap: SPACING.md,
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
  },
  optionCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  optionCircleInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.white,
  },
  optionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    minWidth: 20,
  },
  optionText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  navButton: {
    flex: 1,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
  },
  submitButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.lg,
    width: '80%',
    maxWidth: 400,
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
    marginBottom: SPACING.sm,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  modalButton: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
});
