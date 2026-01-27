/**
 * Utility functions for quiz-related operations
 * Provides consistent null-safe handling of populated vs ObjectId fields
 */

/**
 * Safely extract user ID from hostId field (can be ObjectId or populated object)
 */
export const getHostId = (hostId: string | { _id: string } | null | undefined): string | null => {
  if (!hostId) return null;
  if (typeof hostId === 'string') return hostId;
  if (typeof hostId === 'object' && hostId !== null && hostId._id) {
    return typeof hostId._id === 'string' ? hostId._id : hostId._id.toString();
  }
  return null;
};

/**
 * Check if user is the host of a quiz room
 */
export const isHost = (
  hostId: string | { _id: string } | null | undefined,
  userId: string | null | undefined
): boolean => {
  if (!userId) return false;
  const hostIdString = getHostId(hostId);
  return hostIdString === userId;
};

/**
 * Safely extract user ID from participant userId field
 */
export const getParticipantUserId = (
  userId: string | { _id: string; name?: string; email?: string; profilePicture?: string } | null | undefined
): string | null => {
  if (!userId) return null;
  if (typeof userId === 'string') return userId;
  if (typeof userId === 'object' && userId !== null && userId._id) {
    return typeof userId._id === 'string' ? userId._id : userId._id.toString();
  }
  return null;
};

/**
 * Safely get participant name
 */
export const getParticipantName = (
  userId: string | { _id: string; name?: string; email?: string } | null | undefined
): string => {
  if (!userId) return 'Unknown User';
  if (typeof userId === 'object' && userId !== null) {
    return userId.name || userId.email || 'Unknown User';
  }
  return 'Unknown User';
};

/**
 * Safely get participant email
 */
export const getParticipantEmail = (
  userId: string | { _id: string; email?: string } | null | undefined
): string | null => {
  if (!userId) return null;
  if (typeof userId === 'object' && userId !== null) {
    return userId.email || null;
  }
  return null;
};

/**
 * Safely get participant profile picture
 */
export const getParticipantProfilePicture = (
  userId: string | { _id: string; profilePicture?: string } | null | undefined
): string | null => {
  if (!userId) return null;
  if (typeof userId === 'object' && userId !== null) {
    return userId.profilePicture || null;
  }
  return null;
};

/**
 * Safely extract test ID from testId field (can be ObjectId or populated object)
 */
export const getTestId = (testId: string | { _id: string } | null | undefined): string | null => {
  if (!testId) return null;
  if (typeof testId === 'string') return testId;
  if (typeof testId === 'object' && testId !== null && testId._id) {
    return typeof testId._id === 'string' ? testId._id : testId._id.toString();
  }
  return null;
};

/**
 * Safely extract exam ID from examId field
 */
export const getExamId = (examId: string | { _id: string } | null | undefined): string | null => {
  if (!examId) return null;
  if (typeof examId === 'string') return examId;
  if (typeof examId === 'object' && examId !== null && examId._id) {
    return typeof examId._id === 'string' ? examId._id : examId._id.toString();
  }
  return null;
};
