import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { Loading } from '../components/Loading';
import { RootStackParamList, MainTabParamList } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';

// Auth Screens
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { EmailVerificationScreen } from '../screens/EmailVerificationScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';

// Main Screens
import { HomeScreen } from '../screens/HomeScreen';
import { CategoriesScreen } from '../screens/CategoriesScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { QuizScreen } from '../screens/QuizScreen';
import { ExamListScreen } from '../screens/ExamListScreen';
import { TestListScreen } from '../screens/TestListScreen';
import { TestInstructionScreen } from '../screens/TestInstructionScreen';
import { TestPlayerScreen } from '../screens/TestPlayerScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { TestAttemptHistoryScreen } from '../screens/TestAttemptHistoryScreen';
import { SubscriptionPlansScreen } from '../screens/SubscriptionPlansScreen';
import { PaymentScreen } from '../screens/PaymentScreen';
import { QuizRoomDetailsScreen } from '../screens/QuizRoomDetailsScreen';
import { QuizRoomPlayerScreen } from '../screens/QuizRoomPlayerScreen';
import { QuizResultScreen } from '../screens/QuizResultScreen';
import { LeaderboardScreen } from '../screens/LeaderboardScreen';
import { CreateQuizRoomScreen } from '../screens/CreateQuizRoomScreen';
import { TestSelectionScreen } from '../screens/TestSelectionScreen';
import { DateTimeSelectionScreen } from '../screens/DateTimeSelectionScreen';
import { TransactionHistoryScreen } from '../screens/TransactionHistoryScreen';
import { AchievementsScreen } from '../screens/AchievementsScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { PaymentSuccessScreen } from '../screens/PaymentSuccessScreen';
import { PaymentFailureScreen } from '../screens/PaymentFailureScreen';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        headerShown: false,
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid" size={size} color={color} />
          ),
          tabBarLabel: 'Categories',
        }}
      />
      <Tab.Screen
        name="Performance"
        component={ProgressScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart" size={size} color={color} />
          ),
          tabBarLabel: 'Performance',
        }}
      />
      <Tab.Screen
        name="Quiz"
        component={QuizScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" size={size} color={color} />
          ),
          tabBarLabel: 'Quiz',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
};

const AuthStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
};

const MainStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: COLORS.white,
        },
        headerTintColor: COLORS.text,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen
        name="Main"
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EmailVerification"
        component={EmailVerificationScreen}
        options={{ title: 'Verify Email', headerShown: true }}
      />
      <Stack.Screen
        name="ExamList"
        component={ExamListScreen}
        options={{ title: 'Exams' }}
      />
      <Stack.Screen
        name="TestList"
        component={TestListScreen}
        options={{ title: 'Tests' }}
      />
      <Stack.Screen
        name="TestInstruction"
        component={TestInstructionScreen}
        options={{ title: 'Test Instructions' }}
      />
      <Stack.Screen
        name="TestPlayer"
        component={TestPlayerScreen}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="Result"
        component={ResultScreen}
        options={{ title: 'Test Results', headerLeft: () => null }}
      />
      <Stack.Screen
        name="TestAttemptHistory"
        component={TestAttemptHistoryScreen}
        options={{ title: 'Attempt History' }}
      />
      <Stack.Screen
        name="TransactionHistory"
        component={TransactionHistoryScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SubscriptionPlans"
        component={SubscriptionPlansScreen}
        options={{ title: 'Subscription Plans' }}
      />
      <Stack.Screen
        name="Payment"
        component={PaymentScreen}
        options={{ title: 'Payment' }}
      />
      <Stack.Screen
        name="PaymentSuccess"
        component={PaymentSuccessScreen}
        options={{ 
          title: 'Payment Success',
          headerLeft: () => null,
        }}
      />
      <Stack.Screen
        name="PaymentFailure"
        component={PaymentFailureScreen}
        options={{ 
          title: 'Payment Failed',
        }}
      />
      <Stack.Screen
        name="CreateQuizRoom"
        component={CreateQuizRoomScreen}
        options={{ title: 'Create Quiz Room' }}
      />
      <Stack.Screen
        name="TestSelection"
        component={TestSelectionScreen}
        options={{ title: 'Select Test' }}
      />
      <Stack.Screen
        name="DateTimeSelection"
        component={DateTimeSelectionScreen}
        options={{ title: 'Select Date & Time' }}
      />
      <Stack.Screen
        name="QuizRoomDetails"
        component={QuizRoomDetailsScreen}
        options={{ title: 'Quiz Room' }}
      />
      <Stack.Screen
        name="QuizRoomPlayer"
        component={QuizRoomPlayerScreen}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="QuizResult"
        component={QuizResultScreen}
        options={{ title: 'Quiz Results', headerLeft: () => null }}
      />
      <Stack.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{ 
          title: 'Leaderboard',
          headerShown: true,
          headerBackTitleVisible: false,
        }}
      />
      <Stack.Screen
        name="Achievements"
        component={AchievementsScreen}
        options={{ 
          title: 'Achievements',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{ 
          title: 'Analytics',
          headerShown: true,
        }}
      />
    </Stack.Navigator>
  );
};

export const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  // Temporarily disabled notifications to fix app loading
  // useEffect(() => {
  //   // Request notification permissions on app start (non-blocking)
  //   requestNotificationPermissions().catch((error) => {
  //     console.warn('Failed to request notification permissions:', error);
  //   });
  // }, []);

  if (loading) {
    return <Loading message="Loading..." />;
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

