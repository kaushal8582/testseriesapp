import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { Ionicons } from '@expo/vector-icons';

interface QuestionNavigationProps {
  questions: Array<{ _id: string }>;
  currentIndex: number;
  answers: Map<string, { selectedOption: string | null }>;
  onNavigate: (index: number) => void;
  visible: boolean;
  onToggle: () => void;
}

export const QuestionNavigation: React.FC<QuestionNavigationProps> = ({
  questions,
  currentIndex,
  answers,
  onNavigate,
  visible,
  onToggle,
}) => {
  const getAnswerStatus = (questionId: string): 'answered' | 'unanswered' => {
    const answer = answers.get(questionId);
    return answer?.selectedOption ? 'answered' : 'unanswered';
  };

  return (
    <>
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={styles.toggleButton}
          onPress={onToggle}
          activeOpacity={0.7}
        >
          <Ionicons 
            name={visible ? "close" : "grid-outline"} 
            size={18} 
            color={COLORS.primary} 
          />
          <Text style={styles.toggleText}>
            {visible ? 'Hide' : 'Questions'} ({questions.length})
          </Text>
        </TouchableOpacity>
      </View>

      {visible && (
        <View style={styles.container}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            {questions.map((q, index) => {
              const status = getAnswerStatus(q._id);
              const isCurrent = index === currentIndex;
              return (
                <TouchableOpacity
                  key={q._id}
                  style={[
                    styles.item,
                    isCurrent && styles.itemActive,
                    status === 'answered' && styles.itemAnswered,
                  ]}
                  onPress={() => onNavigate(index)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.itemText,
                      isCurrent && styles.itemTextActive,
                      status === 'answered' && styles.itemTextAnswered,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  toggleContainer: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: 8,
    backgroundColor: COLORS.primary + '10',
    alignSelf: 'flex-start',
  },
  toggleText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  container: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    maxHeight: 80,
    paddingVertical: SPACING.sm,
  },
  content: {
    paddingHorizontal: SPACING.sm,
    gap: SPACING.xs,
  },
  item: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  itemActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '20',
  },
  itemAnswered: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.success + '20',
  },
  itemText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemTextActive: {
    color: COLORS.primary,
  },
  itemTextAnswered: {
    color: COLORS.success,
  },
});
