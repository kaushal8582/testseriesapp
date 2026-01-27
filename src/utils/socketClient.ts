/**
 * Socket.IO client for real-time quiz room updates
 * Replaces polling with WebSocket connections for better performance
 */

import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../constants';
import { getAuthToken } from './storage';

let socketInstance: Socket | null = null;

/**
 * Initialize socket connection
 */
export const initSocket = async (): Promise<Socket | null> => {
  try {
    // Get auth token for authentication
    const token = await getAuthToken();
    
    if (!token) {
      console.warn('No auth token found, socket connection may fail');
      return null;
    }

    // Close existing connection if any
    if (socketInstance && socketInstance.connected) {
      socketInstance.disconnect();
    }

    // Extract base URL (remove /api if present)
    const baseUrl = API_BASE_URL.replace(/\/api$/, '');
    
    // Create socket connection with auth
    socketInstance = io(baseUrl, {
      auth: {
        token,
      },
      transports: ['websocket', 'polling'], // Fallback to polling if websocket fails
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance?.id);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return socketInstance;
  } catch (error) {
    console.error('Failed to initialize socket:', error);
    return null;
  }
};

/**
 * Get socket instance
 */
export const getSocket = (): Socket | null => {
  return socketInstance;
};

/**
 * Join a quiz room via socket
 */
export const joinQuizRoom = async (roomCode: string, userId: string): Promise<boolean> => {
  try {
    let socket = socketInstance;
    
    // Initialize socket if not already connected
    if (!socket || !socket.connected) {
      socket = await initSocket();
      if (!socket) {
        return false;
      }
    }

    socket.emit('join-quiz-room', { roomCode, userId });
    return true;
  } catch (error) {
    console.error('Failed to join quiz room via socket:', error);
    return false;
  }
};

/**
 * Leave a quiz room via socket
 */
export const leaveQuizRoom = (roomCode: string): void => {
  if (socketInstance && socketInstance.connected) {
    socketInstance.emit('leave-quiz-room', roomCode);
    socketInstance.leave(roomCode);
  }
};

/**
 * Disconnect socket
 */
export const disconnectSocket = (): void => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};

/**
 * Listen to room updates
 */
export const onRoomUpdate = (callback: (data: any) => void): (() => void) => {
  if (!socketInstance) return () => {};
  
  socketInstance.on('room-update', callback);
  
  // Return cleanup function
  return () => {
    if (socketInstance) {
      socketInstance.off('room-update', callback);
    }
  };
};

/**
 * Listen to participant updates
 */
export const onParticipantUpdate = (callback: (data: any) => void): (() => void) => {
  if (!socketInstance) return () => {};
  
  socketInstance.on('participant-update', callback);
  
  // Return cleanup function
  return () => {
    if (socketInstance) {
      socketInstance.off('participant-update', callback);
    }
  };
};

/**
 * Listen to room status changes
 */
export const onRoomStatus = (callback: (data: any) => void): (() => void) => {
  if (!socketInstance) return () => {};
  
  socketInstance.on('room-status', callback);
  
  // Return cleanup function
  return () => {
    if (socketInstance) {
      socketInstance.off('room-status', callback);
    }
  };
};

/**
 * Listen to leaderboard updates
 */
export const onLeaderboardUpdate = (callback: (data: any) => void): (() => void) => {
  if (!socketInstance) return () => {};
  
  socketInstance.on('leaderboard-update', callback);
  
  // Return cleanup function
  return () => {
    if (socketInstance) {
      socketInstance.off('leaderboard-update', callback);
    }
  };
};

/**
 * Request room status
 */
export const requestRoomStatus = (roomCode: string): void => {
  if (socketInstance && socketInstance.connected) {
    socketInstance.emit('request-room-status', { roomCode });
  }
};

/**
 * Request leaderboard
 */
export const requestLeaderboard = (roomCode: string): void => {
  if (socketInstance && socketInstance.connected) {
    socketInstance.emit('request-leaderboard', { roomCode });
  }
};
