import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { Button } from '../components/Button';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { TestAttemptDetails } from '../types';
import * as testAttemptApi from '../api/testAttempt';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

type ResultScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Result'>;
type ResultScreenRouteProp = RouteProp<RootStackParamList, 'Result'>;

interface Props {
  navigation: ResultScreenNavigationProp;
  route: ResultScreenRouteProp;
}

const screenWidth = Dimensions.get('window').width;

type SolutionTab = 'all' | 'correct' | 'incorrect' | 'unattempted';

export const ResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const { attemptId } = route.params;
  const [result, setResult] = useState<TestAttemptDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<SolutionTab>('all');
  const [showSolutions, setShowSolutions] = useState<Map<string, boolean>>(new Map());
  const questionsScrollRef = useRef<ScrollView>(null);
  const questionRefs = useRef<Map<string, number>>(new Map());
  const solutionRefs = useRef<Map<string, any>>(new Map());

  useEffect(() => {
    loadResult();
  }, [attemptId]);

  const loadResult = async () => {
    try {
      const data = await testAttemptApi.getTestAttemptDetails(attemptId);
      setResult(data);
    } catch (error: any) {
      console.error('Failed to load result:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  if (loading || !result) {
    return <Loading message="Loading results..." />;
  }

  const { attempt, questions } = result;
  const percentage = ((attempt.score / attempt.totalMarks) * 100).toFixed(1);

  // Filter questions based on active tab
  const getFilteredQuestions = () => {
    if (!questions) return [];
    
    switch (activeTab) {
      case 'correct':
        return questions.filter((q) => q.answer.isCorrect);
      case 'incorrect':
        return questions.filter((q) => q.answer.selectedOption && !q.answer.isCorrect);
      case 'unattempted':
        return questions.filter((q) => !q.answer.selectedOption);
      default:
        return questions;
    }
  };

  const filteredQuestions = getFilteredQuestions();

  // Get counts for each tab
  const allCount = questions?.length || 0;
  const correctCount = questions?.filter((q) => q.answer.isCorrect).length || 0;
  const incorrectCount = questions?.filter((q) => q.answer.selectedOption && !q.answer.isCorrect).length || 0;
  const unattemptedCount = questions?.filter((q) => !q.answer.selectedOption).length || 0;

  // Get question status for color coding
  const getQuestionStatus = (questionItem: any) => {
    const answer = questionItem.answer;
    if (answer.isCorrect) return 'correct';
    if (answer.selectedOption && !answer.isCorrect) return 'incorrect';
    return 'unattempted';
  };

  // Navigate to specific question
  const scrollToQuestion = (questionId: string) => {
    // First, ensure the question is visible by setting the correct tab
    const targetQuestion = questions?.find((q) => q.question._id === questionId);
    if (targetQuestion) {
      const status = getQuestionStatus(targetQuestion);
      if (status === 'correct' && activeTab !== 'correct') {
        setActiveTab('correct');
      } else if (status === 'incorrect' && activeTab !== 'incorrect') {
        setActiveTab('incorrect');
      } else if (status === 'unattempted' && activeTab !== 'unattempted') {
        setActiveTab('unattempted');
      } else if (activeTab !== 'all') {
        setActiveTab('all');
      }
    }
    
    // Scroll to question after tab change
    setTimeout(() => {
      const currentFiltered = getFilteredQuestions();
      const questionIndex = currentFiltered.findIndex((q) => q.question._id === questionId);
      if (questionIndex >= 0 && questionsScrollRef.current) {
        // Scroll to the question (approximate position)
        questionsScrollRef.current.scrollTo({
          y: questionIndex * 500, // Approximate height per question
          animated: true,
        });
      }
    }, 300);
  };

  // Chart data
  const chartData = [
    {
      name: 'Correct',
      population: attempt.correctAnswers,
      color: COLORS.success,
      legendFontColor: COLORS.text,
    },
    {
      name: 'Wrong',
      population: attempt.wrongAnswers,
      color: COLORS.error,
      legendFontColor: COLORS.text,
    },
    {
      name: 'Skipped',
      population: attempt.skippedAnswers,
      color: COLORS.warning,
      legendFontColor: COLORS.text,
    },
  ];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getOptionColor = (option: string, question: any) => {
    const isCorrect = question.question.correctOption === option;
    const isSelected = question.answer.selectedOption === option;
    
    if (isCorrect) return COLORS.success;
    if (isSelected && !isCorrect) return COLORS.error;
    return COLORS.border;
  };

  const getOptionStyle = (option: string, question: any) => {
    const isCorrect = question.question.correctOption === option;
    const isSelected = question.answer.selectedOption === option;
    
    if (isCorrect) {
      return [styles.optionItem, styles.optionCorrect];
    }
    if (isSelected && !isCorrect) {
      return [styles.optionItem, styles.optionIncorrect];
    }
    return styles.optionItem;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Test Results</Text>
        <Text style={styles.subtitle}>{attempt.test?.testName || 'Test'}</Text>
      </View>

      {/* Score Card */}
      <Card style={styles.scoreCard}>
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>Your Score</Text>
          <Text style={styles.scoreValue}>
            {attempt.score} / {attempt.totalMarks}
          </Text>
          <Text style={styles.scorePercentage}>{percentage}%</Text>
        </View>

        {attempt.rank && (
          <View style={styles.rankContainer}>
            <Ionicons name="trophy" size={24} color={COLORS.warning} />
            <Text style={styles.rankText}>Rank: #{attempt.rank}</Text>
          </View>
        )}
      </Card>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Ionicons name="checkmark-circle" size={32} color={COLORS.success} />
          <Text style={styles.statValue}>{attempt.correctAnswers}</Text>
          <Text style={styles.statLabel}>Correct</Text>
        </Card>

        <Card style={styles.statCard}>
          <Ionicons name="close-circle" size={32} color={COLORS.error} />
          <Text style={styles.statValue}>{attempt.wrongAnswers}</Text>
          <Text style={styles.statLabel}>Wrong</Text>
        </Card>

        <Card style={styles.statCard}>
          <Ionicons name="remove-circle" size={32} color={COLORS.warning} />
          <Text style={styles.statValue}>{attempt.skippedAnswers}</Text>
          <Text style={styles.statLabel}>Skipped</Text>
        </Card>
      </View>

      {/* Performance Metrics */}
      <Card style={styles.metricsCard}>
        <Text style={styles.sectionTitle}>Performance Metrics</Text>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Accuracy</Text>
          <Text style={styles.metricValue}>{attempt.accuracy}%</Text>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Time Taken</Text>
          <Text style={styles.metricValue}>{formatTime(attempt.timeTaken)}</Text>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Questions</Text>
          <Text style={styles.metricValue}>
            {attempt.correctAnswers + attempt.wrongAnswers + attempt.skippedAnswers}
          </Text>
        </View>
      </Card>

      {/* Chart */}
      <Card style={styles.chartCard}>
        <Text style={styles.sectionTitle}>Answer Distribution</Text>
        <PieChart
          data={chartData}
          width={screenWidth - SPACING.xl * 2}
          height={220}
          chartConfig={{
            color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
          }}
          accessor="population"
          backgroundColor="transparent"
          paddingLeft="15"
          absolute
        />
      </Card>

      {/* Solutions Section */}
      <Card style={styles.solutionsCard}>
        <Text style={styles.sectionTitle}>Solutions</Text>
        
        {/* Question Numbers Navigation */}
        {questions && questions.length > 0 && (
          <View style={styles.questionNumbersContainer}>
            <Text style={styles.questionNumbersLabel}>Question Numbers:</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.questionNumbersScroll}
              contentContainerStyle={styles.questionNumbersContent}
            >
              {questions.map((item, index) => {
                const status = getQuestionStatus(item);
                const questionNumber = index + 1;
                
                return (
                  <TouchableOpacity
                    key={item.question._id}
                    style={[
                      styles.questionNumberBadge,
                      status === 'correct' && styles.questionNumberCorrect,
                      status === 'incorrect' && styles.questionNumberIncorrect,
                      status === 'unattempted' && styles.questionNumberUnattempted,
                    ]}
                    onPress={() => {
                      // Filter to show this question
                      if (status === 'correct') setActiveTab('correct');
                      else if (status === 'incorrect') setActiveTab('incorrect');
                      else if (status === 'unattempted') setActiveTab('unattempted');
                      else setActiveTab('all');
                      
                      // Scroll to question after a short delay
                      setTimeout(() => {
                        scrollToQuestion(item.question._id);
                      }, 100);
                    }}
                  >
                    <Text style={[
                      styles.questionNumberText,
                      status === 'correct' && styles.questionNumberTextCorrect,
                      status === 'incorrect' && styles.questionNumberTextIncorrect,
                      status === 'unattempted' && styles.questionNumberTextUnattempted,
                    ]}>
                      {questionNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.legendContainer}>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: COLORS.success }]} />
                <Text style={styles.legendText}>Correct</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: COLORS.error }]} />
                <Text style={styles.legendText}>Wrong</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: COLORS.warning }]} />
                <Text style={styles.legendText}>Unattempted</Text>
              </View>
            </View>
          </View>
        )}
        
        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'all' && styles.tabActive]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive]}>
              All ({allCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'correct' && styles.tabActive]}
            onPress={() => setActiveTab('correct')}
          >
            <Text style={[styles.tabText, activeTab === 'correct' && styles.tabTextActive]}>
              Correct ({correctCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'incorrect' && styles.tabActive]}
            onPress={() => setActiveTab('incorrect')}
          >
            <Text style={[styles.tabText, activeTab === 'incorrect' && styles.tabTextActive]}>
              Incorrect ({incorrectCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'unattempted' && styles.tabActive]}
            onPress={() => setActiveTab('unattempted')}
          >
            <Text style={[styles.tabText, activeTab === 'unattempted' && styles.tabTextActive]}>
              Unattempted ({unattemptedCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Questions List */}
        <ScrollView 
          ref={questionsScrollRef}
          style={styles.questionsList}
          contentContainerStyle={styles.questionsListContent}
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
        >
          {filteredQuestions.length > 0 ? (
            filteredQuestions.map((item, index) => {
              const question = item.question;
              const answer = item.answer;
              const questionNumber = questions.findIndex((q) => q.question._id === question._id) + 1;

              return (
                <Card 
                  key={question._id} 
                  style={styles.questionCard}
                  onLayout={(event) => {
                    // Store question position for scrolling
                    const { y } = event.nativeEvent.layout;
                    questionRefs.current.set(question._id, y);
                  }}
                >
                  <View style={styles.questionHeader}>
                    <Text style={styles.questionNumber}>Question {questionNumber}</Text>
                    <View style={styles.questionMarks}>
                      <Text style={styles.marksText}>
                        Marks: +{question.marks} / -{question.negativeMarks}
                      </Text>
                      {answer.isCorrect ? (
                        <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                      ) : answer.selectedOption ? (
                        <Ionicons name="close-circle" size={20} color={COLORS.error} />
                      ) : (
                        <Ionicons name="remove-circle" size={20} color={COLORS.warning} />
                      )}
                    </View>
                  </View>

                  <Text style={styles.questionText}>{question.questionText}</Text>

                  <View style={styles.optionsList}>
                    {(['A', 'B', 'C', 'D'] as const).map((option) => {
                      const isCorrect = question.correctOption === option;
                      const isSelected = answer.selectedOption === option;
                      
                      return (
                        <View
                          key={option}
                          style={getOptionStyle(option, item)}
                        >
                          <View style={styles.optionHeader}>
                            <Text style={styles.optionLabel}>{option}.</Text>
                            {isCorrect && (
                              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                            )}
                            {isSelected && !isCorrect && (
                              <Ionicons name="close-circle" size={16} color={COLORS.error} />
                            )}
                          </View>
                          <Text style={styles.optionText}>{question.options[option]}</Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.answerInfo}>
                    <View style={styles.answerRow}>
                      <Text style={styles.answerLabel}>Your Answer:</Text>
                      <Text style={[
                        styles.answerValue,
                        answer.isCorrect ? styles.answerCorrect : styles.answerIncorrect
                      ]}>
                        {answer.selectedOption || 'Not Attempted'}
                      </Text>
                    </View>
                    <View style={styles.answerRow}>
                      <Text style={styles.answerLabel}>Correct Answer:</Text>
                      <Text style={[styles.answerValue, styles.answerCorrect]}>
                        {question.correctOption}
                      </Text>
                    </View>
                    <View style={styles.answerRow}>
                      <Text style={styles.answerLabel}>Marks Obtained:</Text>
                      <Text style={[
                        styles.answerValue,
                        answer.marksObtained > 0 ? styles.answerCorrect : styles.answerIncorrect
                      ]}>
                        {answer.marksObtained > 0 ? '+' : ''}{answer.marksObtained}
                      </Text>
                    </View>
                  </View>

                  {question.explanation && (
                    <View style={styles.explanationContainer}>
                      <Text style={styles.explanationLabel}>Explanation:</Text>
                      <Text style={styles.explanationText}>{question.explanation}</Text>
                    </View>
                  )}
                  
                  {/* Solution Button - Always show */}
                  <View style={styles.solutionContainer}>
                    {question.solution ? (
                      <>
                        <TouchableOpacity
                          onPress={() => {
                            const isCurrentlyShown = showSolutions.get(question._id);
                            const newMap = new Map(showSolutions);
                            newMap.set(question._id, !isCurrentlyShown);
                            setShowSolutions(newMap);
                            
                            // Auto-scroll to show full solution after expanding
                            if (!isCurrentlyShown) {
                              // Wait for solution to render, then scroll
                              setTimeout(() => {
                                const questionIndex = filteredQuestions.findIndex((q) => q.question._id === question._id);
                                if (questionIndex >= 0 && questionsScrollRef.current) {
                                  // Calculate scroll position - each question card is approximately 500-600px
                                  // When solution expands, add extra space
                                  const baseScroll = questionIndex * 550;
                                  questionsScrollRef.current.scrollTo({
                                    y: baseScroll,
                                    animated: true,
                                  });
                                  
                                  // Additional scroll after solution renders to ensure full visibility
                                  setTimeout(() => {
                                    // Scroll to end of solution to ensure it's fully visible
                                    const solutionHeight = solutionRefs.current.get(question._id) || 250;
                                    questionsScrollRef.current?.scrollTo({
                                      y: baseScroll + Math.min(solutionHeight, 200), // Scroll to show solution
                                      animated: true,
                                    });
                                  }, 500);
                                }
                              }, 200);
                            }
                          }}
                          style={[
                            styles.solutionButton,
                            showSolutions.get(question._id) && styles.solutionButtonActive
                          ]}
                        >
                          <Ionicons
                            name={showSolutions.get(question._id) ? 'eye-off-outline' : 'eye-outline'}
                            size={18}
                            color={showSolutions.get(question._id) ? COLORS.white : COLORS.primary}
                          />
                          <Text style={[
                            styles.solutionButtonText,
                            showSolutions.get(question._id) && styles.solutionButtonTextActive
                          ]}>
                            {showSolutions.get(question._id) ? 'Hide Solution' : 'See Solution'}
                          </Text>
                        </TouchableOpacity>
                        
                        {showSolutions.get(question._id) && (
                          <View 
                            style={styles.solutionContent}
                            onLayout={(event) => {
                              // Store solution height for scrolling calculations
                              const { height } = event.nativeEvent.layout;
                              solutionRefs.current.set(question._id, height);
                              
                              // Scroll to ensure solution is fully visible
                              setTimeout(() => {
                                const questionY = questionRefs.current.get(question._id);
                                if (questionY !== undefined && questionsScrollRef.current) {
                                  // Scroll to show solution with proper offset
                                  questionsScrollRef.current.scrollTo({
                                    y: Math.max(0, questionY - 80),
                                    animated: true,
                                  });
                                }
                              }, 150);
                            }}
                          >
                            <View style={styles.solutionHeader}>
                              <Ionicons name="bulb-outline" size={20} color={COLORS.secondary} />
                              <Text style={styles.solutionLabel}>Detailed Solution</Text>
                            </View>
                            <View style={styles.solutionTextContainer}>
                              <Text style={styles.solutionText}>
                                {typeof question.solution === 'string'
                                  ? question.solution
                                  : (question.solution.english || question.solution.hindi || 'No solution available')}
                              </Text>
                            </View>
                          </View>
                        )}
                      </>
                    ) : (
                      <View style={styles.noSolutionContainer}>
                        <Text style={styles.noSolutionText}>No solution available for this question</Text>
                      </View>
                    )}
                  </View>
                </Card>
              );
            })
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No questions found in this category</Text>
            </View>
          )}
        </ScrollView>
      </Card>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <Button title="Go to Home" onPress={handleGoHome} style={styles.button} />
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
    alignItems: 'center',
  },
  title: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  scoreCard: {
    margin: SPACING.lg,
    alignItems: 'center',
  },
  scoreContainer: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  scoreLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  scoreValue: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  scorePercentage: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.textSecondary,
  },
  rankContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.md,
  },
  rankText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
  },
  statValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  metricsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  metricLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  metricValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  chartCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  solutionsCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  questionNumbersContainer: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  questionNumbersLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  questionNumbersScroll: {
    maxHeight: 60,
  },
  questionNumbersContent: {
    gap: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  questionNumberBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.xs,
    borderWidth: 2,
  },
  questionNumberCorrect: {
    backgroundColor: COLORS.success + '20',
    borderColor: COLORS.success,
  },
  questionNumberIncorrect: {
    backgroundColor: COLORS.error + '20',
    borderColor: COLORS.error,
  },
  questionNumberUnattempted: {
    backgroundColor: COLORS.warning + '20',
    borderColor: COLORS.warning,
  },
  questionNumberText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  questionNumberTextCorrect: {
    color: COLORS.success,
  },
  questionNumberTextIncorrect: {
    color: COLORS.error,
  },
  questionNumberTextUnattempted: {
    color: COLORS.warning,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: SPACING.md,
    marginTop: SPACING.sm,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  legendText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    gap: SPACING.xs,
    flexWrap: 'wrap',
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 100,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  questionsList: {
    flex: 1,
  },
  questionsListContent: {
    paddingBottom: SPACING.xl,
  },
  questionCard: {
    marginBottom: SPACING.md,
    padding: SPACING.md,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  questionNumber: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  questionMarks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  marksText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  questionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    marginBottom: SPACING.md,
    lineHeight: 22,
  },
  optionsList: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  optionItem: {
    padding: SPACING.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  optionCorrect: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.success + '10',
  },
  optionIncorrect: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + '10',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  optionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  optionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  answerInfo: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.xs,
  },
  answerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  answerLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  answerValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  answerCorrect: {
    color: COLORS.success,
  },
  answerIncorrect: {
    color: COLORS.error,
  },
  explanationContainer: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
  },
  explanationLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  explanationText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    lineHeight: 20,
  },
  solutionContainer: {
    marginTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  solutionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  solutionButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  solutionButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  solutionButtonTextActive: {
    color: COLORS.white,
  },
  solutionContent: {
    marginTop: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.secondary + '10',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
  },
  solutionTextContainer: {
    marginTop: SPACING.sm,
  },
  solutionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  solutionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  solutionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    lineHeight: 22,
    flexShrink: 1,
  },
  noSolutionContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    alignItems: 'center',
  },
  noSolutionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  emptyContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    padding: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  button: {
    marginBottom: 0,
  },
});
