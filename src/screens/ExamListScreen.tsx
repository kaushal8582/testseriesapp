import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING, DUMMY_EXAMS } from '../constants';
import { Exam } from '../types';
import * as examApi from '../api/exam';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';

type ExamListScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ExamList'>;
type ExamListScreenRouteProp = RouteProp<RootStackParamList, 'ExamList'>;

interface Props {
  navigation: ExamListScreenNavigationProp;
  route: ExamListScreenRouteProp;
}

export const ExamListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { category } = route.params || {};
  const [exams, setExams] = useState<Exam[]>([]);
  const [filteredExams, setFilteredExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');

  useEffect(() => {
    loadExams();
  }, [category]);

  useEffect(() => {
    filterExams();
  }, [searchQuery, selectedLanguage, exams]);

  const loadExams = async () => {
    try {
      const response = await examApi.getExams({ category, limit: 50 });
      // Backend returns { exams: Exam[], pagination: {...} }
      const examsData = response?.exams || response?.data || [];
      const examsArray = Array.isArray(examsData) ? examsData : [];
      setExams(examsArray);
      setFilteredExams(examsArray);
    } catch (error: any) {
      console.error('Failed to load exams:', error);
      // Fallback to dummy data only if network error
      if (error.message && error.message.includes('Network error')) {
        const data = category
          ? DUMMY_EXAMS.filter((e) => e.category === category)
          : DUMMY_EXAMS;
        setExams(data as Exam[]);
        setFilteredExams(data as Exam[]);
      } else {
        setExams([]);
        setFilteredExams([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const filterExams = () => {
    if (!exams || !Array.isArray(exams)) {
      setFilteredExams([]);
      return;
    }

    let filtered = [...exams];

    if (searchQuery) {
      filtered = filtered.filter(
        (exam) =>
          exam?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          exam?.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedLanguage) {
      filtered = filtered.filter((exam) => exam?.language === selectedLanguage);
    }

    setFilteredExams(filtered);
  };

  const handleExamPress = (exam: Exam) => {
    navigation.navigate('TestList', { examId: exam._id, examTitle: exam.title });
  };

  if (loading) {
    return <Loading message="Loading exams..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{category || 'All Exams'}</Text>
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search exams..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Language: </Text>
          <TouchableOpacity
            style={[styles.filterChip, selectedLanguage === '' && styles.filterChipActive]}
            onPress={() => setSelectedLanguage('')}
          >
            <Text style={[styles.filterText, selectedLanguage === '' && styles.filterTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, selectedLanguage === 'English' && styles.filterChipActive]}
            onPress={() => setSelectedLanguage('English')}
          >
            <Text
              style={[styles.filterText, selectedLanguage === 'English' && styles.filterTextActive]}
            >
              English
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, selectedLanguage === 'Hindi' && styles.filterChipActive]}
            onPress={() => setSelectedLanguage('Hindi')}
          >
            <Text
              style={[styles.filterText, selectedLanguage === 'Hindi' && styles.filterTextActive]}
            >
              Hindi
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredExams || []}
        keyExtractor={(item) => item?._id || Math.random().toString()}
        renderItem={({ item }) => (
          item ? (
          <Card onPress={() => handleExamPress(item)} style={styles.examCard}>
            <View style={styles.examHeader}>
              <Text style={styles.examTitle}>{item.title}</Text>
              <Badge label={item.category} variant="info" />
            </View>
            {item.description && (
              <Text style={styles.examDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
            <View style={styles.examInfo}>
              <Text style={styles.examInfoText}>{item.totalTests} Tests</Text>
              <Text style={styles.examInfoText}>{item.language}</Text>
              <Text style={styles.examInfoText}>{item.totalMarks} Marks</Text>
            </View>
          </Card>
          ) : null
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No exams found</Text>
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
    marginBottom: SPACING.md,
  },
  searchContainer: {
    marginBottom: SPACING.md,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  filterLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
    marginRight: SPACING.sm,
  },
  filterChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  listContent: {
    padding: SPACING.lg,
  },
  examCard: {
    marginBottom: SPACING.md,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  examTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  examDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  examInfo: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  examInfoText: {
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

