import { useEffect, useRef } from 'react';
import { getSocket, initializeSocket, disconnectSocket } from '../lib/socket';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { chatService } from '../services/chatService';

export const useSocket = () => {
  const { accessToken, user } = useAuthStore();
  const {
    addMessage,
    updateMessageStatus,
    setTyping,
    setUserOnline,
    updateConversation,
    addConversation,
  } = useChatStore();
  const socketRef = useRef<any>(null);

  useEffect(() => {
    if (!accessToken || !user) {
      return;
    }

    const socket = initializeSocket(accessToken);
    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('✅ Socket connected');
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
    });

    // Message events
    socket.on('message_receive', ({ message }) => {
      const { replaceTempMessage } = useChatStore.getState();
      const messageSenderId = typeof message.senderId === 'object' ? message.senderId._id : message.senderId;
      const isFromCurrentUser = messageSenderId === user?.id;
      
      // If message is from current user, check for temp message to replace
      if (isFromCurrentUser) {
        const conversationMessages = useChatStore.getState().messages[message.conversationId] || [];
        // Find temp message with matching content and recent timestamp (within 30 seconds)
        const tempMessage = conversationMessages.find((m) => {
          if (!(m as any).tempId) return false;
          
          const mSenderId = typeof m.senderId === 'object' ? m.senderId._id : m.senderId;
          if (mSenderId !== user?.id) return false;
          
          // Match by content
          if (m.content !== message.content) return false;
          
          // Match by timestamp proximity (within 30 seconds)
          const tempTime = new Date(m.createdAt).getTime();
          const realTime = new Date(message.createdAt).getTime();
          const timeDiff = Math.abs(realTime - tempTime);
          
          return timeDiff < 30000; // 30 seconds
        });

        if (tempMessage && (tempMessage as any).tempId) {
          // Replace temp message with real message
          replaceTempMessage(message.conversationId, (tempMessage as any).tempId, message);
          updateConversation(message.conversationId, {
            lastMessageId: message as any,
          });
          return; // Don't add message again
        }
      }
      
      // Add new message (not from current user or no matching temp)
      addMessage(message.conversationId, message);
      updateConversation(message.conversationId, {
        lastMessageId: message as any,
      });
    });

    socket.on('message_read', ({ messageId, userId, conversationId }) => {
      updateMessageStatus(conversationId, messageId, 'seen');
    });

    // Typing events
    socket.on('typing_start', ({ conversationId, userId }) => {
      if (userId !== user.id) {
        setTyping(conversationId, userId, true);
      }
    });

    socket.on('typing_stop', ({ conversationId, userId }) => {
      setTyping(conversationId, userId, false);
    });

    // Presence events
    socket.on('user_online', ({ userId, lastSeen }) => {
      setUserOnline(userId, true);
      // Update conversation members' online status
      const { conversations, currentConversation, updateConversation } = useChatStore.getState();
      conversations.forEach((conv) => {
        if (conv.members.some((m) => m._id === userId)) {
          updateConversation(conv._id, {
            members: conv.members.map((m) =>
              m._id === userId ? { ...m, online: true, lastSeen } : m
            ),
          });
        }
      });
      if (currentConversation?.members.some((m) => m._id === userId)) {
        updateConversation(currentConversation._id, {
          members: currentConversation.members.map((m) =>
            m._id === userId ? { ...m, online: true, lastSeen } : m
          ),
        });
      }
    });

    socket.on('user_offline', ({ userId, lastSeen }) => {
      setUserOnline(userId, false);
      // Update conversation members' offline status
      const { conversations, currentConversation, updateConversation } = useChatStore.getState();
      conversations.forEach((conv) => {
        if (conv.members.some((m) => m._id === userId)) {
          updateConversation(conv._id, {
            members: conv.members.map((m) =>
              m._id === userId ? { ...m, online: false, lastSeen } : m
            ),
          });
        }
      });
      if (currentConversation?.members.some((m) => m._id === userId)) {
        updateConversation(currentConversation._id, {
          members: currentConversation.members.map((m) =>
            m._id === userId ? { ...m, online: false, lastSeen } : m
          ),
        });
      }
    });

    // Group events
    socket.on('group_created', ({ conversation }) => {
      addConversation(conversation);
    });

    // Conversation created event (for one-on-one chats)
    socket.on('conversation_created', ({ conversation }) => {
      addConversation(conversation);
      // Join the conversation room
      socket.emit('join_conversation', { conversationId: conversation._id });
    });

    // Error handling
    socket.on('error', ({ message }) => {
      console.error('Socket error:', message);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('message_receive');
      socket.off('message_read');
      socket.off('typing_start');
      socket.off('typing_stop');
      socket.off('user_online');
      socket.off('user_offline');
      socket.off('group_created');
      socket.off('conversation_created');
      socket.off('error');
    };
  }, [accessToken, user, addMessage, updateMessageStatus, setTyping, setUserOnline, updateConversation, addConversation]);

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        disconnectSocket();
      }
    };
  }, []);

  return getSocket();
};

