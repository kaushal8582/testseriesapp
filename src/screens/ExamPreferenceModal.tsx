import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Card } from '../components/Card';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Exam } from '../types';
import * as examApi from '../api/exam';
import * as userApi from '../api/user';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/Button';

interface ExamPreferenceModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: () => void;
  currentPreferences?: {
    examIds?: string[];
    primaryExamId?: string;
  } | null;
}

export const ExamPreferenceModal: React.FC<ExamPreferenceModalProps> = ({
  visible,
  onClose,
  onSave,
  currentPreferences,
}) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [primaryExamId, setPrimaryExamId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (visible) {
      loadExams();
      // Initialize with current preferences
      if (currentPreferences) {
        setSelectedExamIds(currentPreferences.examIds || []);
        setPrimaryExamId(currentPreferences.primaryExamId);
      } else {
        setSelectedExamIds([]);
        setPrimaryExamId(undefined);
      }
    }
  }, [visible, currentPreferences]);

  const loadExams = async () => {
    try {
      setLoading(true);
      // Request all published exams with a high limit
      const response = await examApi.getExams({ 
        status: 'published',
        limit: 1000, // Get all exams
        page: 1
      });
      
      console.log('📚 [ExamPreferenceModal] Full API Response:', JSON.stringify(response, null, 2));
      
      // Handle different possible response structures
      let examsList: Exam[] = [];
      if (response && typeof response === 'object') {
        if (Array.isArray(response)) {
          // If response is directly an array
          examsList = response;
        } else if (response.exams && Array.isArray(response.exams)) {
          // If response has exams property
          examsList = response.exams;
        } else if (response.data && Array.isArray(response.data)) {
          // If response has data property with array
          examsList = response.data;
        }
      }
      
      console.log('📚 [ExamPreferenceModal] Exams loaded:', examsList.length);
      console.log('📚 [ExamPreferenceModal] First exam:', examsList[0]);
      
      setExams(examsList);
      
      if (examsList.length === 0) {
        console.warn('⚠️ [ExamPreferenceModal] No exams found. Full response:', response);
      }
    } catch (error: any) {
      console.error('❌ [ExamPreferenceModal] Failed to load exams:', error);
      console.error('❌ [ExamPreferenceModal] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      Alert.alert(
        'Error',
        error.message || 'Failed to load exams. Please check your connection and try again.'
      );
      setExams([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleExamSelection = (examId: string) => {
    setSelectedExamIds(prev => {
      if (prev.includes(examId)) {
        // If deselecting, also remove as primary if it was primary
        if (primaryExamId === examId) {
          setPrimaryExamId(undefined);
        }
        return prev.filter(id => id !== examId);
      } else {
        return [...prev, examId];
      }
    });
  };

  const setAsPrimary = (examId: string) => {
    if (selectedExamIds.includes(examId)) {
      setPrimaryExamId(examId);
    }
  };

  const handleSave = async () => {
    if (selectedExamIds.length === 0) {
      Alert.alert('Error', 'Please select at least one exam');
      return;
    }

    // If primary exam is not in selected exams, clear it
    if (primaryExamId && !selectedExamIds.includes(primaryExamId)) {
      setPrimaryExamId(undefined);
    }

    setSaving(true);
    try {
      await userApi.updateProfile({
        examPreference: {
          examIds: selectedExamIds,
          primaryExamId: primaryExamId || undefined,
        },
      });
      Alert.alert('Success', 'Exam preferences saved successfully');
      onSave();
    } catch (error: any) {
      console.error('Failed to save exam preferences:', error);
      Alert.alert('Error', error.message || 'Failed to save exam preferences');
    } finally {
      setSaving(false);
    }
  };

  const isSelected = (examId: string) => selectedExamIds.includes(examId);
  const isPrimary = (examId: string) => primaryExamId === examId;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Exam Preferences</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {/* Instruction */}
          <Text style={styles.instructionText}>
            Select the exams you're preparing for. You can set one as primary.
          </Text>

          {/* Exams List Container */}
          <View style={styles.examsListContainer}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading exams...</Text>
              </View>
            ) : exams.length > 0 ? (
              <ScrollView 
                style={styles.examsList} 
                contentContainerStyle={styles.examsListContent}
                showsVerticalScrollIndicator={false}
              >
              {exams.map((exam) => {
                const selected = isSelected(exam._id);
                const primary = isPrimary(exam._id);

                return (
                  <Card key={exam._id} style={[styles.examCard, primary && styles.examCardPrimary]}>
                    <TouchableOpacity
                      onPress={() => toggleExamSelection(exam._id)}
                      style={styles.examCardContent}
                    >
                      <View style={styles.examCardLeft}>
                        <View
                          style={[
                            styles.checkbox,
                            selected && styles.checkboxSelected,
                            primary && styles.checkboxPrimary,
                          ]}
                        >
                          {selected && (
                            <Ionicons
                              name="checkmark"
                              size={16}
                              color={primary ? COLORS.white : COLORS.white}
                            />
                          )}
                        </View>
                        <View style={styles.examInfo}>
                          <Text style={[styles.examName, primary && styles.examNamePrimary]}>
                            {exam.title}
                          </Text>
                          <Text style={styles.examCategory}>{exam.category}</Text>
                        </View>
                      </View>
                      {selected && !primary && (
                        <TouchableOpacity
                          onPress={() => setAsPrimary(exam._id)}
                          style={styles.setPrimaryButton}
                        >
                          <Text style={styles.setPrimaryButtonText}>Set Primary</Text>
                        </TouchableOpacity>
                      )}
                      {primary && (
                        <View style={styles.primaryBadge}>
                          <Ionicons name="star" size={16} color={COLORS.secondary} />
                          <Text style={styles.primaryBadgeText}>Primary</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </Card>
                );
              })}
              </ScrollView>
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>No exams available</Text>
                <Text style={styles.emptySubtext}>
                  Please contact support if you believe this is an error.
                </Text>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.cancelButton}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <Button
              title={saving ? 'Saving...' : 'Save'}
              onPress={handleSave}
              disabled={saving}
              style={styles.saveButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#F5F5F5', // Light grey background
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    height: '90%',
    paddingTop: SPACING.lg,
  },
  examsListContainer: {
    flex: 1,
    minHeight: 200,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    marginBottom: SPACING.sm,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: '#1E293B', // Dark grey text
  },
  closeButton: {
    padding: SPACING.xs,
  },
  instructionText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.lg,
    paddingTop: 0,
    paddingBottom: SPACING.md,
    lineHeight: 20,
  },
  loadingContainer: {
    padding: SPACING.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  examsList: {
    flex: 1,
  },
  examsListContent: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  examCard: {
    marginBottom: SPACING.sm,
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
  },
  examCardPrimary: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  examCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  examCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  checkboxSelected: {
    borderColor: COLORS.primary, // Purple/Indigo
    backgroundColor: COLORS.primary, // Solid purple when selected
  },
  checkboxPrimary: {
    borderColor: '#94A3B8', // Grey for primary
    backgroundColor: '#94A3B8', // Grey background
  },
  examInfo: {
    flex: 1,
  },
  examName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs / 2,
  },
  examNamePrimary: {
    color: COLORS.text, // Keep same color for primary
  },
  examCategory: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  setPrimaryButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.secondary, // Green outline
    backgroundColor: COLORS.white,
  },
  setPrimaryButtonText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.secondary, // Green text
    fontWeight: '600',
  },
  primaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    backgroundColor: COLORS.secondary + '15',
  },
  primaryBadgeText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.secondary, // Green for primary
    fontWeight: '600',
  },
  emptyContainer: {
    padding: SPACING.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.primary, // Purple outline
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary, // Purple text
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary, // Solid purple
  },
});
