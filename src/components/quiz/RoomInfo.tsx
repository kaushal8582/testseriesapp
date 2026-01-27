import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Share, Alert } from 'react-native';
import { QuizRoom } from '../../types';

interface RoomInfoProps {
  room: QuizRoom;
  onShare: () => void;
}

export const RoomInfo: React.FC<RoomInfoProps> = ({ room, onShare }) => {
  const handleCopyCode = async () => {
    try {
      await Clipboard.setStringAsync(room.roomCode);
      Alert.alert('Copied!', 'Room code copied to clipboard');
    } catch (error) {
      console.error('Failed to copy code:', error);
      Alert.alert('Error', 'Failed to copy room code');
    }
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

  return (
    <View style={styles.container}>
      <View style={styles.roomCodeContainer}>
        <View style={styles.roomCodeLabelContainer}>
          <Ionicons name="key-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.roomCodeLabel}>Room Code</Text>
        </View>
        <View style={styles.roomCodeDisplay}>
          <Text style={styles.roomCodeText}>{room.roomCode}</Text>
          <TouchableOpacity style={styles.copyButton} onPress={handleCopyCode}>
            <Ionicons name="copy-outline" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="calendar-outline" size={16} color={COLORS.textSecondary} />
        <Text style={styles.infoText}>
          Start: {formatDateTime(room.startTime)}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
        <Text style={styles.infoText}>
          Duration: {room.duration} minutes
        </Text>
      </View>

      <TouchableOpacity style={styles.shareButton} onPress={onShare}>
        <Ionicons name="share-social-outline" size={18} color={COLORS.white} />
        <Text style={styles.shareButtonText}>Share Room</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  roomCodeContainer: {
    marginBottom: SPACING.md,
  },
  roomCodeLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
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
    padding: SPACING.sm,
    borderRadius: 8,
  },
  roomCodeText: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 2,
  },
  copyButton: {
    padding: SPACING.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  infoText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.text,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    padding: SPACING.sm,
    borderRadius: 8,
    marginTop: SPACING.xs,
  },
  shareButtonText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.white,
  },
});
