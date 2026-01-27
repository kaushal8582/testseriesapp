import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  Modal,
} from 'react-native';
import { Button } from '../components/Button';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Exam, Test, RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as quizRoomApi from '../api/quizRoom';

type DateTimeSelectionScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'DateTimeSelection'
>;
type DateTimeSelectionScreenRouteProp = RouteProp<RootStackParamList, 'DateTimeSelection'>;

interface Props {
  navigation: DateTimeSelectionScreenNavigationProp;
  route: DateTimeSelectionScreenRouteProp;
}

export const DateTimeSelectionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { exam, test } = route.params;
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    // Default to 1 hour from now
    const date = new Date();
    date.setHours(date.getHours() + 1);
    date.setMinutes(0);
    date.setSeconds(0);
    return date;
  });
  const [selectedHour, setSelectedHour] = useState<number>(() => {
    const date = new Date();
    let hour = date.getHours() + 1;
    if (hour >= 24) hour = hour - 24;
    return hour % 12 || 12;
  });
  const [selectedMinute, setSelectedMinute] = useState<number>(0);
  const [selectedAmPm, setSelectedAmPm] = useState<'AM' | 'PM'>(() => {
    const date = new Date();
    return date.getHours() >= 12 ? 'PM' : 'AM';
  });
  const [creating, setCreating] = useState(false);
  const hourScrollRef = useRef<ScrollView>(null);
  const minuteScrollRef = useRef<ScrollView>(null);

  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const minutes = Array.from({ length: 12 }, (_, i) => i * 5);

  const updateDateFromTime = () => {
    const newDate = new Date(selectedDate);
    let hour24 = selectedHour;
    if (selectedAmPm === 'PM' && selectedHour !== 12) {
      hour24 = selectedHour + 12;
    } else if (selectedAmPm === 'AM' && selectedHour === 12) {
      hour24 = 0;
    }
    newDate.setHours(hour24);
    newDate.setMinutes(selectedMinute);
    newDate.setSeconds(0);
    setSelectedDate(newDate);
  };

  useEffect(() => {
    updateDateFromTime();
  }, [selectedHour, selectedMinute, selectedAmPm]);

  useEffect(() => {
    // Scroll to selected hour
    const hourIndex = hours.indexOf(selectedHour);
    if (hourIndex >= 0 && hourScrollRef.current) {
      setTimeout(() => {
        hourScrollRef.current?.scrollTo({
          y: hourIndex * 68,
          animated: true,
        });
      }, 100);
    }
  }, [selectedHour, hours]);

  useEffect(() => {
    // Scroll to selected minute
    const minuteIndex = minutes.indexOf(selectedMinute);
    if (minuteIndex >= 0 && minuteScrollRef.current) {
      setTimeout(() => {
        minuteScrollRef.current?.scrollTo({
          y: minuteIndex * 68,
          animated: true,
        });
      }, 100);
    }
  }, [selectedMinute, minutes]);

  const getDateOptions = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 2);

    const options = [
      { label: 'Today', date: today },
      { label: 'Tomorrow', date: tomorrow },
      { label: dayAfter.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), date: dayAfter },
    ];

    return options;
  };

  const isDateSelected = (date: Date) => {
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    const compare = new Date(date);
    compare.setHours(0, 0, 0, 0);
    return selected.getTime() === compare.getTime();
  };

  const handleDateSelect = (date: Date) => {
    const newDate = new Date(date);
    newDate.setHours(selectedDate.getHours());
    newDate.setMinutes(selectedDate.getMinutes());
    setSelectedDate(newDate);
  };

  const handleCreateRoom = async () => {
    // Check if selected date/time is in the future
    const now = new Date();
    if (selectedDate <= now) {
      Alert.alert('Invalid Time', 'Please select a future date and time');
      return;
    }

    try {
      setCreating(true);
      const startTime = selectedDate.toISOString();
      
      const room = await quizRoomApi.createRoom({
        roomType: 'platform_test',
        testId: test._id,
        startTime,
      });

      // Navigate to waiting lobby
      navigation.replace('QuizRoomDetails', { roomCode: room.roomCode });
    } catch (error: any) {
      console.error('Failed to create room:', error);
      Alert.alert('Error', error.message || 'Failed to create quiz room. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const formatSelectedDateTime = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    
    let dateLabel = '';
    if (selected.getTime() === today.getTime()) {
      dateLabel = 'Today';
    } else {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      if (selected.getTime() === tomorrow.getTime()) {
        dateLabel = 'Tomorrow';
      } else {
        dateLabel = selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      }
    }

    const timeStr = selectedDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });

    return `${dateLabel} at ${timeStr}`;
  };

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
        <Text style={styles.headerTitle}>Select Date & Time</Text>
        <View style={styles.placeholder} />
      </View> */}

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Date</Text>
          <View style={styles.dateOptionsContainer}>
            {getDateOptions().map((option, index) => {
              const isSelected = isDateSelected(option.date);
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dateOptionButton,
                    isSelected && styles.dateOptionButtonSelected,
                  ]}
                  onPress={() => handleDateSelect(option.date)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dateOptionText,
                      isSelected && styles.dateOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Time Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Time</Text>
          <View style={styles.timePickerContainer}>
            {/* Hour Column */}
            <View style={styles.timeColumn}>
              <Text style={styles.timeColumnLabel}>Hour</Text>
              <ScrollView
                ref={hourScrollRef}
                style={styles.timeScrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.timeScrollContent}
              >
                {hours.map((hour) => {
                  const isSelected = selectedHour === hour;
                  return (
                    <TouchableOpacity
                      key={hour}
                      style={[
                        styles.timeOption,
                        isSelected && styles.timeOptionSelected,
                      ]}
                      onPress={() => setSelectedHour(hour)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.timeOptionText,
                          isSelected && styles.timeOptionTextSelected,
                        ]}
                      >
                        {hour}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Minute Column */}
            <View style={styles.timeColumn}>
              <Text style={styles.timeColumnLabel}>Minute</Text>
              <ScrollView
                ref={minuteScrollRef}
                style={styles.timeScrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.timeScrollContent}
              >
                {minutes.map((minute) => {
                  const isSelected = selectedMinute === minute;
                  return (
                    <TouchableOpacity
                      key={minute}
                      style={[
                        styles.timeOption,
                        isSelected && styles.timeOptionSelected,
                      ]}
                      onPress={() => setSelectedMinute(minute)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.timeOptionText,
                          isSelected && styles.timeOptionTextSelected,
                        ]}
                      >
                        {minute.toString().padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* AM/PM Column */}
            <View style={styles.timeColumn}>
              <Text style={styles.timeColumnLabel}>AM/PM</Text>
              <View style={styles.amPmContainer}>
                <TouchableOpacity
                  style={[
                    styles.amPmOption,
                    selectedAmPm === 'AM' && styles.amPmOptionSelected,
                  ]}
                  onPress={() => setSelectedAmPm('AM')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.amPmText,
                      selectedAmPm === 'AM' && styles.amPmTextSelected,
                    ]}
                  >
                    AM
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.amPmOption,
                    selectedAmPm === 'PM' && styles.amPmOptionSelected,
                  ]}
                  onPress={() => setSelectedAmPm('PM')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.amPmText,
                      selectedAmPm === 'PM' && styles.amPmTextSelected,
                    ]}
                  >
                    PM
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Selected DateTime Display */}
        <View style={styles.selectedDateTimeContainer}>
          <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
          <Text style={styles.selectedDateTimeText}>{formatSelectedDateTime()}</Text>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Button
          title="Cancel"
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.cancelButton}
        />
        <Button
          title="Confirm"
          onPress={handleCreateRoom}
          loading={creating}
          style={styles.confirmButton}
        />
      </View>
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
    marginBottom: SPACING.md,
  },
  dateOptionsContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  dateOptionButton: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
  },
  dateOptionButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  dateOptionText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  dateOptionTextSelected: {
    color: COLORS.white,
  },
  timePickerContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
    height: 300,
  },
  timeColumn: {
    flex: 1,
  },
  timeColumnLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  timeScrollView: {
    flex: 1,
  },
  timeScrollContent: {
    paddingVertical: SPACING.lg,
  },
  timeOption: {
    padding: SPACING.md,
    borderRadius: 8,
    marginBottom: SPACING.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    minHeight: 60,
  },
  timeOptionSelected: {
    backgroundColor: COLORS.primary,
  },
  timeOptionText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  timeOptionTextSelected: {
    color: COLORS.white,
  },
  amPmContainer: {
    flex: 1,
    gap: SPACING.sm,
    paddingTop: SPACING.lg,
  },
  amPmOption: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amPmOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  amPmText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  amPmTextSelected: {
    color: COLORS.white,
  },
  selectedDateTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.primary + '10',
    borderRadius: 8,
    marginTop: SPACING.md,
  },
  selectedDateTimeText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cancelButton: {
    flex: 1,
  },
  confirmButton: {
    flex: 1,
  },
});
