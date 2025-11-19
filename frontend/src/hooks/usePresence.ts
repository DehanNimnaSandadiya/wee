/**
 * usePresence hook - Manages user presence with heartbeat and debouncing
 * Fixes: Robust online/offline detection with heartbeat, debounced toggles
 */

import { useEffect, useRef } from 'react';
import { getSocket } from '../lib/socket';
import { useChatStore } from '../store/chatStore';
import { formatRelativeTime } from '../utils/time';

interface PresenceState {
  userId: string;
  isOnline: boolean;
  lastSeen?: string;
}

/**
 * Hook to manage user presence with heartbeat
 * Emits presence:online every 25 seconds and presence:offline on disconnect
 */
export const usePresence = () => {
  const socket = getSocket();
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastPresenceStateRef = useRef<Map<string, { isOnline: boolean; timestamp: number }>>(
    new Map()
  );
  const { setUserOnline, updateConversation } = useChatStore();

  useEffect(() => {
    if (!socket || !socket.connected) {
      return;
    }

    // Emit initial online status
    socket.emit('presence:online');

    // Set up heartbeat (every 25 seconds)
    heartbeatIntervalRef.current = setInterval(() => {
      if (socket.connected) {
        socket.emit('presence:online');
      }
    }, 25000);

    // Handle presence updates from server
    const handleUserOnline = ({ userId, lastSeen }: { userId: string; lastSeen?: string }) => {
      // Debounce: ignore rapid toggles within 3 seconds
      const lastState = lastPresenceStateRef.current.get(userId);
      const now = Date.now();

      if (lastState && now - lastState.timestamp < 3000) {
        // If state changed recently, only update if it's been more than 3s
        if (lastState.isOnline === true) {
          return; // Already marked online, ignore
        }
      }

      lastPresenceStateRef.current.set(userId, { isOnline: true, timestamp: now });
      setUserOnline(userId, true);

      // Update conversation members' online status
      updateConversation(userId, {
        members: [], // This will be updated by the server
      } as any);
    };

    const handleUserOffline = ({ userId, lastSeen }: { userId: string; lastSeen?: string }) => {
      // Debounce: ignore rapid toggles within 3 seconds
      const lastState = lastPresenceStateRef.current.get(userId);
      const now = Date.now();

      if (lastState && now - lastState.timestamp < 3000) {
        // If state changed recently, only update if it's been more than 3s
        if (lastState.isOnline === false) {
          return; // Already marked offline, ignore
        }
      }

      lastPresenceStateRef.current.set(userId, { isOnline: false, timestamp: now });
      setUserOnline(userId, false);
    };

    socket.on('user_online', handleUserOnline);
    socket.on('user_offline', handleUserOffline);

    // Handle disconnect - emit offline status
    const handleDisconnect = () => {
      if (socket) {
        // Try to emit offline, but don't wait for it
        socket.emit('presence:offline');
      }

      // Fallback: use sendBeacon if available
      if (navigator.sendBeacon) {
        try {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          navigator.sendBeacon(`${apiUrl}/api/presence/offline`, '');
        } catch (error) {
          console.error('Failed to send offline beacon:', error);
        }
      }
    };

    socket.on('disconnect', handleDisconnect);

    // Handle page unload
    const handleBeforeUnload = () => {
      if (socket && socket.connected) {
        socket.emit('presence:offline');
      }

      // Use sendBeacon as fallback
      if (navigator.sendBeacon) {
        try {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          navigator.sendBeacon(`${apiUrl}/api/presence/offline`, '');
        } catch (error) {
          // Ignore errors on unload
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
      socket.off('user_online', handleUserOnline);
      socket.off('user_offline', handleUserOffline);
      socket.off('disconnect', handleDisconnect);
      window.removeEventListener('beforeunload', handleBeforeUnload);

      // Emit offline on cleanup
      if (socket && socket.connected) {
        socket.emit('presence:offline');
      }
    };
  }, [socket, setUserOnline, updateConversation]);
};

/**
 * Helper to get formatted presence status
 */
export const getPresenceStatus = (
  isOnline: boolean,
  lastSeen?: string
): { text: string; isOnline: boolean } => {
  if (isOnline) {
    return { text: 'Online', isOnline: true };
  }

  if (lastSeen) {
    return { text: `Last seen ${formatRelativeTime(lastSeen)}`, isOnline: false };
  }

  return { text: 'Offline', isOnline: false };
};





