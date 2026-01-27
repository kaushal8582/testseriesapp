import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../../constants';
import { Ionicons } from '@expo/vector-icons';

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

interface ParticipantsListProps {
  participants: Participant[];
  currentUserId?: string;
  hostId?: string | null;
}

export const ParticipantsList: React.FC<ParticipantsListProps> = ({ 
  participants, 
  currentUserId,
  hostId 
}) => {
  const getParticipantName = (participant: Participant): string => {
    if (!participant || !participant.userId) return 'Unknown User';
    if (typeof participant.userId === 'object' && participant.userId !== null) {
      return participant.userId.name || participant.userId.email || 'Unknown User';
    }
    return 'Unknown User';
  };

  const getParticipantAvatar = (participant: Participant): string | null => {
    if (!participant || !participant.userId) return null;
    if (typeof participant.userId === 'object' && participant.userId !== null) {
      return participant.userId.profilePicture || null;
    }
    return null;
  };

  const getParticipantInitial = (participant: Participant): string => {
    const name = getParticipantName(participant);
    if (!name || name.length === 0) return '?';
    return name.charAt(0).toUpperCase();
  };

  const getParticipantUserId = (participant: Participant): string | null => {
    if (!participant || !participant.userId) return null;
    if (typeof participant.userId === 'string') return participant.userId;
    if (typeof participant.userId === 'object' && participant.userId !== null && participant.userId._id) {
      const id = participant.userId._id;
      return typeof id === 'string' ? id : String(id);
    }
    return null;
  };

  const isHost = (participant: Participant): boolean => {
    const userId = getParticipantUserId(participant);
    return userId !== null && hostId !== null && userId === hostId;
  };

  const isCurrentUser = (participant: Participant): boolean => {
    const userId = getParticipantUserId(participant);
    return userId !== null && currentUserId !== undefined && userId === currentUserId;
  };

  if (participants.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="people-outline" size={48} color={COLORS.textSecondary} />
        <Text style={styles.emptyText}>No participants yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="people" size={20} color={COLORS.primary} />
        <Text style={styles.headerText}>
          Participants ({participants.length})
        </Text>
      </View>
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {participants.map((participant, index) => {
          const avatar = getParticipantAvatar(participant);
          const name = getParticipantName(participant);
          const initial = getParticipantInitial(participant);
          const participantIsHost = isHost(participant);
          const participantIsCurrentUser = isCurrentUser(participant);

          return (
            <View key={index} style={styles.participantItem}>
              <View style={styles.avatarContainer}>
                {avatar ? (
                  <Image source={{ uri: avatar }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>{initial}</Text>
                  </View>
                )}
                {participantIsHost && (
                  <View style={styles.hostBadge}>
                    <Ionicons name="star" size={12} color={COLORS.white} />
                  </View>
                )}
              </View>
              <View style={styles.participantInfo}>
                <Text style={styles.participantName}>
                  {name}
                  {participantIsCurrentUser && ' (You)'}
                </Text>
                {participantIsHost && (
                  <Text style={styles.hostLabel}>Host</Text>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    maxHeight: 300,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  headerText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  list: {
    maxHeight: 250,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: SPACING.md,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: SPACING.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
  },
  hostBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  hostLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.accent,
    marginTop: 2,
  },
});
