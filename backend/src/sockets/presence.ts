/**
 * Presence handler - Manages user online/offline status with heartbeat
 * Fixes: Robust presence tracking with heartbeat, debouncing, efficient DB updates
 */

import { Server, Socket } from 'socket.io';
import User from '../models/User';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

interface PresenceInfo {
  socketId: string;
  userId: string;
  lastPing: number;
}

// In-memory presence map: userId -> PresenceInfo
const presenceMap = new Map<string, PresenceInfo>();

// Batch update queue for lastSeen (update DB at most once per minute per user)
const lastSeenUpdateQueue = new Map<string, NodeJS.Timeout>();

/**
 * Update user's lastSeen in database (batched to avoid spam)
 */
const scheduleLastSeenUpdate = (userId: string): void => {
  // Clear existing timeout if any
  const existingTimeout = lastSeenUpdateQueue.get(userId);
  if (existingTimeout) {
    clearTimeout(existingTimeout);
  }

  // Schedule update in 1 minute (or update immediately if first time)
  const timeout = setTimeout(async () => {
    try {
      await User.findByIdAndUpdate(userId, {
        lastSeen: new Date(),
      });
      lastSeenUpdateQueue.delete(userId);
    } catch (error) {
      console.error(`Failed to update lastSeen for user ${userId}:`, error);
    }
  }, 60000); // 1 minute

  lastSeenUpdateQueue.set(userId, timeout);
};

/**
 * Mark user as online
 */
export const markUserOnline = async (
  io: Server,
  socket: AuthenticatedSocket,
  userId: string
): Promise<void> => {
  const socketId = socket.id;
  const now = Date.now();

  // Update presence map
  presenceMap.set(userId, {
    socketId,
    userId,
    lastPing: now,
  });

  // Update online status in DB immediately
  await User.updateOnlineStatus(userId, true);
  scheduleLastSeenUpdate(userId);

  // Get user's conversations and notify members
  const { Conversation } = await import('../models/Conversation');
  const userConversations = await Conversation.find({ members: userId });

  // Emit to all conversation rooms
  userConversations.forEach((conv) => {
    io.to(`conversation:${conv.id}`).emit('user_online', {
      userId,
      lastSeen: new Date().toISOString(),
    });
  });
};

/**
 * Mark user as offline
 */
export const markUserOffline = async (
  io: Server,
  userId: string
): Promise<void> => {
  // Remove from presence map
  presenceMap.delete(userId);

  // Update online status in DB
  await User.updateOnlineStatus(userId, false);
  
  // Update lastSeen immediately on disconnect
  await User.findByIdAndUpdate(userId, {
    lastSeen: new Date(),
  });

  // Clear any pending lastSeen update
  const timeout = lastSeenUpdateQueue.get(userId);
  if (timeout) {
    clearTimeout(timeout);
    lastSeenUpdateQueue.delete(userId);
  }

  // Get user's conversations and notify members
  const { Conversation } = await import('../models/Conversation');
  const userConversations = await Conversation.find({ members: userId });

  // Emit to all conversation rooms
  userConversations.forEach((conv) => {
    io.to(`conversation:${conv.id}`).emit('user_offline', {
      userId,
      lastSeen: new Date().toISOString(),
    });
  });
};

/**
 * Handle presence heartbeat
 */
export const handlePresenceHeartbeat = async (
  io: Server,
  socket: AuthenticatedSocket,
  userId: string
): Promise<void> => {
  const now = Date.now();
  const presence = presenceMap.get(userId);

  if (presence) {
    // Update last ping time
    presence.lastPing = now;
    presence.socketId = socket.id; // Update socket ID in case of reconnection
    presenceMap.set(userId, presence);

    // Schedule lastSeen update (batched)
    scheduleLastSeenUpdate(userId);
  } else {
    // User not in map, mark as online
    await markUserOnline(io, socket, userId);
  }
};

/**
 * Check for stale presence (users who haven't pinged in 40 seconds)
 * Run this periodically (e.g., every 30 seconds)
 */
export const checkStalePresence = async (io: Server): Promise<void> => {
  const now = Date.now();
  const staleThreshold = 40000; // 40 seconds

  for (const [userId, presence] of presenceMap.entries()) {
    if (now - presence.lastPing > staleThreshold) {
      console.log(`Marking user ${userId} as offline (stale presence)`);
      await markUserOffline(io, userId);
    }
  }
};

/**
 * Initialize presence checking interval
 */
export const initializePresenceChecker = (io: Server): void => {
  // Check for stale presence every 30 seconds
  setInterval(() => {
    checkStalePresence(io).catch((error) => {
      console.error('Error checking stale presence:', error);
    });
  }, 30000);
};

/**
 * Get user's presence status
 */
export const getUserPresence = (userId: string): { isOnline: boolean; lastSeen?: Date } | null => {
  const presence = presenceMap.get(userId);
  if (presence) {
    return { isOnline: true };
  }

  // If not in map, user is offline (lastSeen would be in DB)
  return { isOnline: false };
};





