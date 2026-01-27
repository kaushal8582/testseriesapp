import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  Image,
  RefreshControl,
  Modal,
  Vibration,
  Platform,
  Share,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { CountdownTimer } from '../components/quiz/CountdownTimer';
import { RoomInfo } from '../components/quiz/RoomInfo';
import { ParticipantsList } from '../components/quiz/ParticipantsList';
import { AlertModal } from '../components/quiz/AlertModal';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import * as quizRoomApi from '../api/quizRoom';
import { QuizRoom, RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import * as socketClient from '../utils/socketClient';

type QuizRoomDetailsScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'QuizRoomDetails'
>;
type QuizRoomDetailsScreenRouteProp = RouteProp<RootStackParamList, 'QuizRoomDetails'>;

interface Props {
  navigation: QuizRoomDetailsScreenNavigationProp;
  route: QuizRoomDetailsScreenRouteProp;
}

interface Participant {
  userId: string | {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  joinedAt: string;
  attemptId?: string;
  score?: number;
  rank?: number;
}

export const QuizRoomDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { roomCode } = route.params;
  const { user } = useAuth();
  const [room, setRoom] = useState<QuizRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [countdown, setCountdown] = useState<{ minutes: number; seconds: number } | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [isAlertActive, setIsAlertActive] = useState(false);
  
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const alertSoundIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const roomStartTimeRef = useRef<number | null>(null);

  const stopAlert = () => {
    setIsAlertActive(false);
    setShowAlertModal(false);
    Vibration.cancel();
    if (alertSoundIntervalRef.current) {
      clearInterval(alertSoundIntervalRef.current);
      alertSoundIntervalRef.current = null;
    }
  };

  const startAlert = () => {
    // Vibrate pattern: vibrate for 200ms, pause for 100ms, repeat
    const vibratePattern = [0, 200, 100, 200];
    
    // Start vibration
    if (Platform.OS === 'ios') {
      // iOS vibration
      Vibration.vibrate(200);
    } else {
      // Android vibration pattern
      Vibration.vibrate(vibratePattern, true);
    }
    
    // Repeat vibration every second
    alertSoundIntervalRef.current = setInterval(() => {
      if (Platform.OS === 'ios') {
        Vibration.vibrate(200);
      } else {
        Vibration.vibrate(vibratePattern, true);
      }
    }, 1000);
  };

  const stopCountdown = () => {
    console.log('[COUNTDOWN DEBUG] stopCountdown called, interval exists:', !!countdownIntervalRef.current);
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
      console.log('[COUNTDOWN DEBUG] Countdown interval cleared');
    }
    stopAlert();
  };

  useFocusEffect(
    React.useCallback(() => {
      // Load room data once on focus
      loadRoomData();
      
      return () => {
        stopCountdown();
        stopAlert();
        stopAutoRefresh();
      };
    }, [roomCode])
  );

  useEffect(() => {
    console.log('[COUNTDOWN DEBUG] useEffect triggered - room:', {
      exists: !!room,
      id: room?._id,
      status: room?.status,
      startTime: room?.startTime,
      intervalRunning: !!countdownIntervalRef.current
    });
    
    if (room && room.status === 'scheduled') {
      // Check if countdown needs to be started or restarted
      const startTimeMs = new Date(room.startTime).getTime();
      const currentStartTime = roomStartTimeRef.current;
      
      // Start countdown if:
      // 1. No interval is running, OR
      // 2. Start time has changed
      if (countdownIntervalRef.current === null || currentStartTime !== startTimeMs) {
        console.log('[COUNTDOWN DEBUG] Starting countdown from useEffect - interval:', !!countdownIntervalRef.current, 'startTimeChanged:', currentStartTime !== startTimeMs);
        startCountdown();
      } else {
        console.log('[COUNTDOWN DEBUG] Countdown already running with same startTime - skipping');
      }
    } else {
      console.log('[COUNTDOWN DEBUG] Not starting countdown - conditions:', {
        hasRoom: !!room,
        isScheduled: room?.status === 'scheduled',
        intervalAlreadyRunning: !!countdownIntervalRef.current
      });
      // Stop countdown if room is not scheduled
      if (countdownIntervalRef.current) {
        stopCountdown();
      }
    }
    
    return () => {
      // Don't stop countdown on cleanup - let it run
      // Only stop alert on cleanup
      stopAlert();
    };
  }, [room?._id, room?.status, room?.startTime]); // Depend on specific room properties

  useEffect(() => {
    return () => {
      stopCountdown();
      stopAutoRefresh();
    };
  }, []);

  const isLoadingDataRef = useRef<boolean>(false);
  
  const loadRoomData = async (skipCountdownStop: boolean = false): Promise<void> => {
    // Prevent multiple simultaneous calls
    if (isLoadingDataRef.current) {
      console.log('[COUNTDOWN DEBUG] loadRoomData - already loading, skipping');
      return; // Already loading, skip this call
    }
    
    try {
      isLoadingDataRef.current = true;
      console.log('[COUNTDOWN DEBUG] loadRoomData - starting, skipCountdownStop:', skipCountdownStop);
      const roomData = await quizRoomApi.getRoomDetails(roomCode);
      
      // Check if room is active FIRST - check if user has completed attempt
      // Do this BEFORE setting any state to avoid showing waiting screen
      if (roomData.status === 'active') {
        stopCountdown();
        stopAlert();
        stopAutoRefresh();
        
        // Check if user has completed their attempt
        try {
          const attempt = await quizRoomApi.getUserAttempt(roomCode);
          if (attempt && attempt.status === 'completed') {
            // User completed, navigate to result page
            navigation.replace('QuizResult', { roomCode });
            isLoadingDataRef.current = false;
            return;
          }
        } catch (error) {
          console.error('Failed to check attempt status:', error);
          // If check fails, proceed to quiz player
        }
        
        // User hasn't completed, navigate to quiz player
        handleAutoStartQuiz();
        isLoadingDataRef.current = false;
        return; // Exit early, don't set state or show waiting screen
      }
      
      // Only set room state if it's not active
      setRoom(roomData);
      
      // Extract participants with proper user data
      if (roomData.participants) {
        setParticipants(roomData.participants);
      }
      
      // Check if room is ended and user has completed attempt, navigate to result
      if (roomData.status === 'ended') {
        stopCountdown();
        stopAlert();
        stopAutoRefresh();
        try {
          const attempt = await quizRoomApi.getUserAttempt(roomCode);
          if (attempt && attempt.status === 'completed') {
            // Navigate to result screen
            navigation.replace('QuizResult', { roomCode });
            return;
          }
        } catch (error) {
          console.error('Failed to check attempt:', error);
        }
      }
      
      // Only for scheduled rooms - start countdown and auto-refresh
      if (roomData.status === 'scheduled') {
        console.log('[COUNTDOWN DEBUG] Room is scheduled - checking if countdown needs restart');
        const wasScheduled = room?.status === 'scheduled';
        const startTimeChanged = room?.startTime !== roomData.startTime;
        
        // Only stop countdown if:
        // 1. Room status changed (wasn't scheduled before), OR
        // 2. StartTime changed, OR
        // 3. We're not skipping the stop (normal refresh)
        if ((!wasScheduled || startTimeChanged) && !skipCountdownStop) {
          console.log('[COUNTDOWN DEBUG] Room status or startTime changed - stopping countdown');
          stopCountdown();
        } else if (skipCountdownStop) {
          console.log('[COUNTDOWN DEBUG] Skipping countdown stop - keeping it running');
        } else {
          console.log('[COUNTDOWN DEBUG] Room still scheduled with same startTime - keeping countdown running');
        }
        
        // Only start refresh if not already running
        if (!refreshIntervalRef.current) {
          startAutoRefresh(); // Start refresh only for scheduled rooms
        }
        // Force start countdown immediately after setting room state
        // Use setTimeout to ensure room state is set first
        setTimeout(() => {
          // Check the current room state (should be updated by now)
          if (roomData.status === 'scheduled') {
            console.log('[COUNTDOWN DEBUG] Force starting countdown after room state set');
            // Directly start countdown with roomData to avoid stale state
            if (!countdownIntervalRef.current) {
              stopCountdown(); // Ensure clean state
              const startTimeMs = new Date(roomData.startTime).getTime();
              roomStartTimeRef.current = startTimeMs;
              
              const now = new Date().getTime();
              const initialSeconds = Math.max(0, Math.floor((startTimeMs - now) / 1000));
              
              const minutes = Math.floor(initialSeconds / 60);
              const seconds = initialSeconds % 60;
              setCountdown({ minutes, seconds });
              
              countdownIntervalRef.current = setInterval(() => {
                const currentTime = new Date().getTime();
                const startTime = roomStartTimeRef.current;
                if (!startTime) return;
                
                let totalSeconds = Math.max(0, Math.floor((startTime - currentTime) / 1000));
                
                if (totalSeconds <= 0) {
                  stopCountdown();
                  stopAlert();
                  // Reload room data - it will auto-navigate if room is active
                  loadRoomData();
                  return;
                }
                
                const mins = Math.floor(totalSeconds / 60);
                const secs = totalSeconds % 60;
                setCountdown({ minutes: mins, seconds: secs });
                
                if (totalSeconds === 15 && !isAlertActive) {
                  setIsAlertActive(true);
                  setShowAlertModal(true);
                  startAlert();
                }
              }, 1000);
              console.log('[COUNTDOWN DEBUG] Countdown interval started directly');
            }
          }
        }, 100);
      } else {
        console.log('[COUNTDOWN DEBUG] Room is not scheduled - status:', roomData.status);
        // Only stop countdown if room was previously scheduled
        if (room?.status === 'scheduled') {
          stopCountdown();
        }
      }
    } catch (error: any) {
      console.error('Failed to load room data:', error);
      if (!room) {
        Alert.alert('Error', error.message || 'Failed to load room details');
      }
    } finally {
      setLoading(false);
      isLoadingDataRef.current = false;
    }
  };

  const startCountdown = () => {
    console.log('[COUNTDOWN DEBUG] startCountdown called');
    console.log('[COUNTDOWN DEBUG] Room check:', {
      hasRoom: !!room,
      roomId: room?._id,
      status: room?.status,
      startTime: room?.startTime,
      expectedStatus: 'scheduled'
    });
    
    if (!room || room.status !== 'scheduled') {
      console.log('[COUNTDOWN DEBUG] Cannot start countdown - room:', room?._id, 'status:', room?.status);
      return;
    }
    
    // Stop any existing countdown first
    stopCountdown();
    
    // Store startTime in a ref to avoid stale closure issues
    const startTimeMs = new Date(room.startTime).getTime();
    roomStartTimeRef.current = startTimeMs;
    
    const now = new Date().getTime();
    const initialSeconds = Math.max(0, Math.floor((startTimeMs - now) / 1000));
    
    console.log('[COUNTDOWN DEBUG] Countdown initialized:', {
      startTime: new Date(startTimeMs).toISOString(),
      now: new Date().toISOString(),
      initialSeconds: initialSeconds,
      initialMinutes: Math.floor(initialSeconds / 60),
      initialSecondsRemainder: initialSeconds % 60
    });
    
    // Calculate and set initial countdown
    const updateCountdown = () => {
      const now = new Date().getTime();
      const startTime = roomStartTimeRef.current;
      
      if (!startTime) {
        console.log('[COUNTDOWN DEBUG] updateCountdown - no startTime in ref');
        return;
      }
      
      let totalSeconds = Math.max(0, Math.floor((startTime - now) / 1000));
      
      console.log('[COUNTDOWN DEBUG] updateCountdown tick:', {
        totalSeconds: totalSeconds,
        minutes: Math.floor(totalSeconds / 60),
        seconds: totalSeconds % 60,
        timeRemaining: `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, '0')}`
      });
      
      if (totalSeconds <= 0) {
        console.log('[COUNTDOWN DEBUG] Countdown reached zero - stopping');
        // Timer ended, auto-start room if host, otherwise check and navigate
        stopCountdown();
        stopAlert();
        const currentRoom = room; // Capture current room
        if (currentRoom && user?._id) {
          const hostIdString = typeof currentRoom.hostId === 'string' 
            ? currentRoom.hostId 
            : (currentRoom.hostId && typeof currentRoom.hostId === 'object' && currentRoom.hostId._id 
                ? (typeof currentRoom.hostId._id === 'string' ? currentRoom.hostId._id : String(currentRoom.hostId._id))
                : null);
          if (hostIdString === user._id) {
            console.log('[COUNTDOWN DEBUG] User is host - calling handleAutoStartRoom');
            handleAutoStartRoom();
          } else {
            console.log('[COUNTDOWN DEBUG] User is not host - reloading room data (will auto-navigate if active)');
            // For non-host users, reload room data - it will auto-navigate if room is active
            loadRoomData();
          }
        } else {
          console.log('[COUNTDOWN DEBUG] No user or room - reloading room data (will auto-navigate if active)');
          // Reload room data - it will auto-navigate if room is active
          loadRoomData();
        }
        return;
      }
      
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      
      console.log('[COUNTDOWN DEBUG] Setting countdown state:', { minutes, seconds });
      setCountdown({ minutes, seconds });
      
      // Show alert modal and start vibration/sound when exactly 15 seconds remaining
      if (totalSeconds === 15 && !isAlertActive) {
        console.log('[COUNTDOWN DEBUG] 15 seconds remaining - showing alert');
        setIsAlertActive(true);
        setShowAlertModal(true);
        startAlert();
      }
      
      // Auto-close modal and stop alert when quiz starts
      if (totalSeconds <= 0 && isAlertActive) {
        console.log('[COUNTDOWN DEBUG] Stopping alert');
        stopAlert();
      }
    };
    
    // Set initial countdown
    console.log('[COUNTDOWN DEBUG] Calling updateCountdown for initial display');
    updateCountdown();
    
    // Update countdown every second - recalculate from actual time to avoid drift
    console.log('[COUNTDOWN DEBUG] Setting up interval');
    countdownIntervalRef.current = setInterval(() => {
      updateCountdown();
    }, 1000);
    
    console.log('[COUNTDOWN DEBUG] Countdown interval set:', !!countdownIntervalRef.current);
  };

  const handleAlertModalOK = () => {
    stopAlert();
    // Modal closes but countdown continues and remains red
    // The countdown will continue showing in red until quiz starts
  };

  const startAutoRefresh = () => {
    // Stop any existing refresh first
    stopAutoRefresh();
    
    // Use socket for real-time updates, fallback to polling every 30 seconds
    // Only refresh if room is still scheduled (not active or ended)
    refreshIntervalRef.current = setInterval(() => {
      // Check current room status before refreshing
      if (room && room.status === 'scheduled' && !isLoadingDataRef.current) {
        // Request room status via socket first
        if (user?._id) {
          socketClient.requestRoomStatus(roomCode);
        }
        // Fallback: Pass skipCountdownStop flag to prevent stopping countdown on refresh
        loadRoomData(true); // Skip stopping countdown on auto-refresh
      } else {
        // Room is no longer scheduled or already loading, stop refreshing
        stopAutoRefresh();
      }
    }, 30000); // Increased to 30 seconds since socket handles real-time updates
  };

  const stopAutoRefresh = () => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
  };

  const handleAutoStartRoom = async () => {
    if (!room || !user?._id) return;
    const hostIdString = getHostId();
    if (hostIdString !== user._id) return;
    
    try {
      const updatedRoom = await quizRoomApi.startRoom(roomCode);
      setRoom(updatedRoom);
      stopCountdown();
      // Room is now active, participants can start quiz
      // Auto-start quiz for all participants after a short delay
      setTimeout(() => {
        handleAutoStartQuiz();
      }, 1000);
    } catch (error: any) {
      console.error('Failed to auto-start room:', error);
    }
  };

  const handleAutoStartQuiz = async () => {
    // Room is active - navigate to quiz player immediately
    // Check if user already has an attempt
    try {
      const existingAttempt = await quizRoomApi.getUserAttempt(roomCode);
      if (existingAttempt && existingAttempt.status === 'in-progress') {
        // User already started, navigate to quiz player
        navigation.replace('QuizRoomPlayer', { roomCode });
        return;
      } else if (existingAttempt && existingAttempt.status === 'completed') {
        // User already completed, navigate to result
        navigation.replace('QuizResult', { roomCode });
        return;
      }
    } catch (attemptError: any) {
      // If getting attempt fails, continue to start new attempt
      console.log('No existing attempt found, will start new one');
    }
    
    // Start new attempt and navigate to quiz player
    try {
      await quizRoomApi.startAttempt(roomCode);
      navigation.replace('QuizRoomPlayer', { roomCode });
    } catch (startError: any) {
      console.error('Failed to start attempt:', startError);
      // Even if start fails, try to navigate (maybe user can still join)
      // The quiz player screen will handle the error
      navigation.replace('QuizRoomPlayer', { roomCode });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRoomData();
    setRefreshing(false);
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    };
    return date.toLocaleDateString('en-US', options);
  };

  const formatCountdown = () => {
    if (!countdown) return '00:00';
    const minutes = countdown.minutes.toString().padStart(2, '0');
    const seconds = countdown.seconds.toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const getTotalSeconds = () => {
    if (!countdown) return 0;
    return countdown.minutes * 60 + countdown.seconds;
  };

  const isCountdownRed = () => {
    return getTotalSeconds() <= 15;
  };

  const getParticipantName = (participant: Participant | null | undefined): string => {
    if (!participant || !participant.userId) return 'Unknown User';
    if (typeof participant.userId === 'object' && participant.userId !== null) {
      return participant.userId.name || participant.userId.email || 'Unknown User';
    }
    return 'Unknown User';
  };

  const getParticipantAvatar = (participant: Participant | null | undefined): string | null => {
    if (!participant || !participant.userId) return null;
    if (typeof participant.userId === 'object' && participant.userId !== null) {
      return participant.userId.profilePicture || null;
    }
    return null;
  };

  const getParticipantInitial = (participant: Participant | null | undefined): string => {
    const name = getParticipantName(participant);
    if (!name || name.length === 0) return '?';
    return name.charAt(0).toUpperCase();
  };

  const getParticipantUserId = (participant: Participant | null | undefined): string | null => {
    if (!participant || !participant.userId) return null;
    if (typeof participant.userId === 'string') return participant.userId;
    if (typeof participant.userId === 'object' && participant.userId !== null && participant.userId._id) {
      const id = participant.userId._id;
      return typeof id === 'string' ? id : String(id);
    }
    return null;
  };

  const getHostId = (): string | null => {
    if (!room || !room.hostId) return null;
    if (typeof room.hostId === 'string') return room.hostId;
    if (typeof room.hostId === 'object' && room.hostId !== null && room.hostId._id) {
      const id = room.hostId._id;
      return typeof id === 'string' ? id : String(id);
    }
    return null;
  };

  const handleShareRoom = async () => {
    if (!room) return;
    
    try {
      const message = `Join my quiz room "${room.title}"!\n\nRoom Code: ${room.roomCode}\n\nStart Time: ${formatDateTime(room.startTime)}\nDuration: ${room.duration} minutes`;
      await Share.share({
        message,
        title: 'Join Quiz Room',
      });
    } catch (error: any) {
      console.error('Error sharing room:', error);
    }
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      // Share the room code as a workaround for clipboard
      await Share.share({
        message: room.roomCode,
        title: 'Room Code',
      });
    } catch (error: any) {
      // If share fails, just show the code
      Alert.alert('Room Code', room.roomCode, [
        { text: 'OK' }
      ]);
    }
  };

  if (loading && !room) {
    return <Loading message="Loading room details..." />;
  }

  if (!room) {
    return (
      <View style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={COLORS.error} />
          <Text style={styles.emptyText}>Room not found</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // If room is active, don't render waiting screen - navigation should happen in loadRoomData
  // But if we're here, it means navigation didn't happen, so show loading
  if (room && room.status === 'active') {
    return <Loading message="Starting quiz..." />;
  }

  const isHost = (() => {
    if (!user?._id || !room?.hostId) return false;
    const hostIdString = getHostId();
    return hostIdString === user._id;
  })();
  const isParticipant = participants && participants.some(p => {
    if (!p) return false;
    const userId = typeof p.userId === 'object' && p.userId !== null ? p.userId._id : p.userId;
    return userId === user?._id;
  });

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        {/* <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quiz Room</Text>
          <View style={styles.placeholder} />
        </View> */}

        {/* Room Info Component */}
        <RoomInfo room={room} onShare={handleShareRoom} />

        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <Card style={styles.summaryCard}>
            <Ionicons name="people" size={28} color={COLORS.primary} />
            <Text style={styles.summaryValue}>{participants.length}</Text>
            <Text style={styles.summaryLabel}>PARTICIPANTS</Text>
          </Card>

          <Card style={styles.summaryCard}>
            <View style={styles.durationIconContainer}>
              <Ionicons name="time" size={28} color={COLORS.secondary} />
            </View>
            <Text style={styles.summaryValue}>{room.duration}</Text>
            <Text style={styles.summaryLabel}>MINUTES</Text>
          </Card>

          <Card style={styles.summaryCard}>
            <Ionicons name="trophy" size={28} color={COLORS.accent} />
            <Text style={styles.summaryValue}>{room.totalMarks}</Text>
            <Text style={styles.summaryLabel}>TOTAL MARKS</Text>
          </Card>
        </View>

        {/* Countdown Card */}
        {room.status === 'scheduled' && countdown && (
          <Card style={styles.countdownCard}>
            <View style={styles.countdownHeader}>
              <Ionicons name="hourglass-outline" size={24} color={COLORS.primary} />
              <Text style={styles.countdownLabel}>Starts In</Text>
            </View>
            <View style={styles.countdownDisplay}>
              <CountdownTimer 
                minutes={countdown.minutes} 
                seconds={countdown.seconds}
                isRed={isCountdownRed()}
              />
            </View>
          </Card>
        )}

        {/* Alert Modal Component */}
        <AlertModal
          visible={showAlertModal && isAlertActive}
          onClose={handleAlertModalOK}
          secondsRemaining={getTotalSeconds()}
        />

        {/* Participants List Component */}
        <ParticipantsList
          participants={participants}
          currentUserId={user?._id}
          hostId={getHostId()}
        />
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
    paddingBottom: SPACING.xl,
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
  roomDetailsCard: {
    margin: SPACING.lg,
    marginBottom: SPACING.md,
  },
  roomDetailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  infoIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  roomDetailsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  dateTimeText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
  },
  roomCodeContainer: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  roomCodeLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  roomCodeLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  roomCodeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  roomCodeText: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  copyButton: {
    padding: SPACING.xs,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  shareButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    marginBottom: 0,
  },
  durationIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.secondary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
  },
  countdownCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    padding: SPACING.lg,
  },
  countdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  countdownLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  countdownDisplay: {
    backgroundColor: COLORS.primary + '15',
    borderRadius: 16,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  countdownTime: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    fontFamily: 'monospace',
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  participantsCard: {
    marginBottom: 0,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  participantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.md,
  },
  participantAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  participantAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  participantAvatarText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  participantStatus: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.success,
    fontWeight: '500',
  },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    gap: SPACING.xs,
  },
  hostBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.accent,
    fontWeight: '600',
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
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  backButtonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: SPACING.md,
  },
  countdownTimeRed: {
    color: COLORS.error,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  alertModalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: SPACING.xl,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  alertModalHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  alertModalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  alertCountdownContainer: {
    backgroundColor: COLORS.error + '20',
    borderRadius: 16,
    padding: SPACING.xl,
    marginVertical: SPACING.lg,
    minWidth: 150,
    alignItems: 'center',
  },
  alertCountdownText: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: 'bold',
    color: COLORS.error,
    fontFamily: 'monospace',
  },
  alertModalMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  alertModalSubMessage: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textLight,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  alertModalButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    minWidth: 120,
    alignItems: 'center',
  },
  alertModalButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
});
