import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  StatusBar,
} from 'react-native';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Loading } from '../components/Loading';
import { Logo } from '../components/Logo';
import { StudyStreak } from '../components/StudyStreak';
import { COLORS, FONT_SIZES, SPACING, DUMMY_EXAMS } from '../constants';
import { Exam } from '../types';
import * as examApi from '../api/exam';
import * as categoryApi from '../api/category';
import * as userApi from '../api/user';
import { Category } from '../api/category';
import { RootStackParamList, MainTabParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type HomeScreenNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  StackNavigationProp<RootStackParamList>
>;

interface Props {
  navigation: HomeScreenNavigationProp;
}

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [studyStreak, setStudyStreak] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(5);
  const [completedToday, setCompletedToday] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([loadExams(), loadCategories(), loadStudyStreak()]);
  };

  const loadStudyStreak = async () => {
    try {
      const streakData = await userApi.getUserStudyStreak();
      setStudyStreak(streakData.currentStreak || 0);
      setDailyGoal(streakData.dailyGoal || 5);
      setCompletedToday(streakData.completedToday || 0);
    } catch (error: any) {
      console.error('Failed to load study streak:', error);
      // Keep default values on error - don't show error to user
      setStudyStreak(0);
      setDailyGoal(5);
      setCompletedToday(0);
    }
  };

  const loadExams = async () => {
    try {
      const response = await examApi.getExams({ limit: 10 });
      // Backend returns { exams: Exam[], pagination: {...} }
      const examsData = response?.exams || [];
      setExams(Array.isArray(examsData) ? examsData : []);
    } catch (error: any) {
      console.error('Failed to load exams:', error);
      // Fallback to dummy data only if network error
      if (error.message && error.message.includes('Network error')) {
        setExams(DUMMY_EXAMS as Exam[]);
      } else {
        setExams([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const categoriesData = await categoryApi.getCategories({ isActive: true });
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (error: any) {
      console.error('Failed to load categories:', error);
      // Set empty array on error - don't crash
      setCategories([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleCategoryPress = (category: string) => {
    navigation.navigate('ExamList', { category });
  };

  const handleExamPress = (exam: Exam) => {
    navigation.navigate('TestList', { examId: exam._id, examTitle: exam.title });
  };

  if (loading) {
    return <Loading message="Loading exams..." />;
  }

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Logo size="medium" showText={true} />
        </View>
        <Text style={styles.subtitle}>Practice and excel in your exams</Text>
      </View>

      {/* Study Streak Section */}
      <View style={styles.section}>
        <StudyStreak 
          streak={studyStreak} 
          dailyGoal={dailyGoal} 
          completedToday={completedToday} 
        />
      </View>

      {/* Categories Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="grid-outline" size={24} color={COLORS.primary} />
          <Text style={styles.sectionTitle}>Exam Categories</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Categories')}
            style={styles.seeAllButton}
          >
            <Text style={styles.seeAllText}>See All</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.categories}
          contentContainerStyle={styles.categoriesContent}
        >
          {categories.length > 0 ? (
            categories.map((category) => (
              <TouchableOpacity
                key={category._id}
                style={styles.categoryCard}
                onPress={() => handleCategoryPress(category.name)}
                activeOpacity={0.7}
              >
                {category.icon ? (
                  <Image
                    source={{ uri: category.icon }}
                    style={styles.categoryIcon}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={[styles.categoryIconPlaceholder, { backgroundColor: category.color || COLORS.primary }]}>
                    <Text style={styles.categoryIconText}>{category.name.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
                <Text style={styles.categoryText}>{category.name}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>No categories available</Text>
          )}
        </ScrollView>
      </View>

      {/* Featured Tests */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="star-outline" size={24} color={COLORS.accent} />
          <Text style={styles.sectionTitle}>Featured Test Series</Text>
        </View>
        {exams && exams.length > 0 ? exams.map((exam) => (
          <Card
            key={exam._id}
            onPress={() => handleExamPress(exam)}
            style={styles.examCard}
          >
            <View style={styles.examHeader}>
              <View style={styles.examTitleContainer}>
                <Ionicons name="book-outline" size={20} color={COLORS.primary} />
                <Text style={styles.examTitle}>{exam.title}</Text>
              </View>
              <Badge
                label={exam.category}
                variant="info"
              />
            </View>
            {exam.description && (
              <Text style={styles.examDescription} numberOfLines={2}>
                {exam.description}
              </Text>
            )}
            <View style={styles.examInfo}>
              <View style={styles.examInfoItem}>
                <Ionicons name="document-text-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.examInfoText}>{exam.totalTests} Tests</Text>
              </View>
              <View style={styles.examInfoItem}>
                <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.examInfoText}>{exam.duration} min</Text>
              </View>
              <View style={styles.examInfoItem}>
                <Ionicons name="trophy-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.examInfoText}>{exam.totalMarks} Marks</Text>
              </View>
            </View>
          </Card>
        )) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="book-outline" size={48} color={COLORS.textLight} />
            <Text style={styles.emptyText}>No exams available</Text>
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
    backgroundColor: COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    padding: SPACING.lg,
    paddingTop: SPACING.lg,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTop: {
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    fontStyle: 'italic',
  },
  section: {
    padding: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeAllText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  categories: {
    marginHorizontal: -SPACING.lg,
  },
  categoriesContent: {
    paddingHorizontal: SPACING.lg,
  },
  categoryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginRight: SPACING.md,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    width: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryIcon: {
    width: 60,
    height: 60,
    marginBottom: SPACING.xs,
  },
  categoryIconPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  categoryIconText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
  },
  categoryText: {
    color: COLORS.text,
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    textAlign: 'center',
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
  examTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.xs,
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
    lineHeight: 20,
  },
  examInfo: {
    flexDirection: 'row',
    gap: SPACING.lg,
    flexWrap: 'wrap',
  },
  examInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  examInfoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
});

