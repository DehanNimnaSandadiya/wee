import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import User from '../models/User';
import Conversation from '../models/Conversation';
import Message from '../models/Message';
import { sendPushNotification } from '../services/notificationService';
import {
  markUserOnline,
  markUserOffline,
  handlePresenceHeartbeat,
  initializePresenceChecker,
} from './presence';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

export const initializeSocket = (io: Server): void => {
  // Initialize presence checker
  initializePresenceChecker(io);

  // Authentication middleware for Socket.IO
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.substring(7);

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = verifyAccessToken(token);
      socket.userId = decoded.userId;

      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', async (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    console.log(`✅ User connected: ${userId}`);

    // Mark user as online
    await markUserOnline(io, socket, userId);

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Get user's conversations
    const userConversations = await Conversation.find({ members: userId });

    // Join all conversation rooms for this user
    userConversations.forEach((conv) => {
      socket.join(`conversation:${conv.id}`);
    });

    // Handle presence heartbeat
    socket.on('presence:online', async () => {
      await handlePresenceHeartbeat(io, socket, userId);
    });

    // Handle presence offline
    socket.on('presence:offline', async () => {
      await markUserOffline(io, userId);
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${userId}`);
      await markUserOffline(io, userId);
    });

    // Handle typing start
    socket.on('typing_start', async ({ conversationId }) => {
      const conversation = await Conversation.findOne({
        id: conversationId,
        members: userId,
      });

      if (conversation) {
        socket.to(`conversation:${conversationId}`).emit('typing_start', {
          conversationId,
          userId,
        });
      }
    });

    // Handle typing stop
    socket.on('typing_stop', async ({ conversationId }) => {
      const conversation = await Conversation.findOne({
        id: conversationId,
        members: userId,
      });

      if (conversation) {
        socket.to(`conversation:${conversationId}`).emit('typing_stop', {
          conversationId,
          userId,
        });
      }
    });

    // Handle message send (real-time)
    socket.on('message_send', async ({ conversationId, content, type, fileUrl }) => {
      try {
        const conversation = await Conversation.findOne({
          id: conversationId,
          members: userId,
        });

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        // Create message
        const message = await Message.create({
          conversationId,
          senderId: userId,
          content: content || '',
          type: type || 'text',
          fileUrl: fileUrl || '',
          status: 'sent',
        });

        // Update conversation's last message
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessageId: message.id,
        });

        const populatedMessage = await Message.populateSender(message);

        // Transform to frontend format with ISO timestamps
        const messageData = {
          ...populatedMessage,
          _id: populatedMessage.id,
          createdAt: new Date(populatedMessage.createdAt).toISOString(),
          updatedAt: new Date(populatedMessage.updatedAt).toISOString(),
          senderId: populatedMessage.senderId && typeof populatedMessage.senderId === 'object' ? {
            ...populatedMessage.senderId,
            _id: (populatedMessage.senderId as any).id || (populatedMessage.senderId as any)._id,
          } : populatedMessage.senderId,
        };

        // Emit to all members of the conversation
        io.to(`conversation:${conversationId}`).emit('message_receive', {
          message: messageData,
        });

        // Send push notifications to other members
        const otherMembers = conversation.members.filter(
          (memberId) => memberId !== userId
        );

        for (const memberId of otherMembers) {
          const member = await User.findById(memberId);
          if (member) {
            const sender = await User.findById(userId);
            await sendPushNotification(memberId, {
              title: conversation.isGroup
                ? `${sender?.username || 'Someone'} in ${conversation.groupName || 'Group'}`
                : sender?.username || 'New message',
              body: type === 'text' ? content : `${type} message`,
              data: {
                conversationId: conversationId,
                messageId: message.id,
                type: 'new_message',
              },
            });
          }
        }
      } catch (error) {
        console.error('Message send error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle message read
    socket.on('message_read', async ({ messageId, conversationId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) {
          return;
        }

        const conversation = await Conversation.findOne({
          id: conversationId,
          members: userId,
        });

        if (!conversation) {
          return;
        }

        // Add user to readBy if not already present
        if (!message.readBy.includes(userId)) {
          await Message.addReadBy(messageId, userId);
          await Message.findByIdAndUpdate(messageId, {
            status: 'seen',
          });

          // Emit read receipt
          io.to(`conversation:${conversationId}`).emit('message_read', {
            messageId,
            userId,
            conversationId,
          });
        }
      } catch (error) {
        console.error('Message read error:', error);
      }
    });

    // Handle new conversation created
    socket.on('group_created', async ({ conversationId }) => {
      const conversation = await Conversation.findById(conversationId);
      if (conversation && conversation.members.includes(userId)) {
        // Join the new conversation room
        socket.join(`conversation:${conversationId}`);

        // Notify all members
        const populatedConv = await Conversation.populateMembers(conversation);
        const lastMessage = conversation.lastMessageId
          ? await Message.findById(conversation.lastMessageId)
          : null;

        io.to(`conversation:${conversationId}`).emit('group_created', {
          conversation: {
            ...populatedConv,
            lastMessageId: lastMessage,
          },
        });
      }
    });

    // Handle joining a conversation room
    socket.on('join_conversation', async ({ conversationId }) => {
      const conversation = await Conversation.findOne({
        id: conversationId,
        members: userId,
      });

      if (conversation) {
        socket.join(`conversation:${conversationId}`);
      }
    });
  });
};
