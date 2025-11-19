import { create } from 'zustand';

export interface Message {
  _id: string;
  conversationId: string;
  senderId: {
    _id: string;
    username: string;
    avatar?: string;
  } | string; // Can be object (populated) or string (id only)
  content: string;
  type: 'text' | 'image' | 'video' | 'file' | 'audio';
  fileUrl?: string;
  status: 'sending' | 'sent' | 'delivered' | 'seen';
  readBy: string[];
  createdAt: string;
  updatedAt: string;
  tempId?: string; // For optimistic UI - temporary ID before server response
}

export interface Conversation {
  _id: string;
  isGroup: boolean;
  members: Array<{
    _id: string;
    username: string;
    email: string;
    avatar?: string;
    online?: boolean;
    lastSeen?: string;
  }>;
  groupName?: string;
  groupAvatar?: string;
  lastMessageId?: Message;
  createdAt: string;
  updatedAt: string;
}

interface ChatState {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, Set<string>>;
  onlineUsers: Set<string>;
  setConversations: (conversations: Conversation[]) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (conversationId: string, updates: Partial<Conversation>) => void;
  setCurrentConversation: (conversation: Conversation | null) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  addMessage: (conversationId: string, message: Message) => void;
  addTempMessage: (conversationId: string, message: Omit<Message, '_id' | 'createdAt' | 'updatedAt'> & { tempId: string; createdAt: string }) => void;
  replaceTempMessage: (conversationId: string, tempId: string, realMessage: Message) => void;
  updateMessageStatus: (conversationId: string, messageId: string, status: Message['status']) => void;
  setTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
  setUserOnline: (userId: string, isOnline: boolean) => void;
  clearChat: () => void;
  createConversation: (targetUserId: string) => Promise<Conversation>;
}

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  currentConversation: null,
  messages: {},
  typingUsers: {},
  onlineUsers: new Set(),
  setConversations: (conversations) => set({ conversations }),
  addConversation: (conversation) =>
    set((state) => ({
      conversations: [conversation, ...state.conversations.filter((c) => c._id !== conversation._id)],
    })),
  updateConversation: (conversationId, updates) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c._id === conversationId ? { ...c, ...updates } : c
      ),
      currentConversation:
        state.currentConversation?._id === conversationId
          ? { ...state.currentConversation, ...updates }
          : state.currentConversation,
    })),
  setCurrentConversation: (conversation) => set({ currentConversation: conversation }),
  setMessages: (conversationId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [conversationId]: messages },
    })),
  addMessage: (conversationId, message) =>
    set((state) => {
      const existingMessages = state.messages[conversationId] || [];
      // Check if message already exists (avoid duplicates)
      const exists = existingMessages.some(
        (m) => m._id === message._id || (m as any).tempId === (message as any).tempId
      );
      if (exists) {
        return state;
      }
      return {
        messages: {
          ...state.messages,
          [conversationId]: [...existingMessages, message],
        },
      };
    }),
  addTempMessage: (conversationId, tempMessage) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: [...(state.messages[conversationId] || []), tempMessage as Message],
      },
    })),
  replaceTempMessage: (conversationId, tempId, realMessage) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: (state.messages[conversationId] || []).map((m) =>
          (m as any).tempId === tempId ? realMessage : m
        ),
      },
    })),
  updateMessageStatus: (conversationId, messageId, status) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: (state.messages[conversationId] || []).map((m) =>
          m._id === messageId || (m as any).tempId === messageId ? { ...m, status } : m
        ),
      },
    })),
  setTyping: (conversationId, userId, isTyping) =>
    set((state) => {
      const typingUsers = { ...state.typingUsers };
      if (!typingUsers[conversationId]) {
        typingUsers[conversationId] = new Set();
      }
      if (isTyping) {
        typingUsers[conversationId].add(userId);
      } else {
        typingUsers[conversationId].delete(userId);
      }
      return { typingUsers };
    }),
  setUserOnline: (userId, isOnline) =>
    set((state) => {
      const onlineUsers = new Set(state.onlineUsers);
      if (isOnline) {
        onlineUsers.add(userId);
      } else {
        onlineUsers.delete(userId);
      }
      return { onlineUsers };
    }),
  clearChat: () =>
    set({
      conversations: [],
      currentConversation: null,
      messages: {},
      typingUsers: {},
      onlineUsers: new Set(),
    }),
  createConversation: async (targetUserId: string) => {
    const { chatService } = await import('../services/chatService');
    const { getSocket } = await import('../lib/socket');
    
    const response = await chatService.createConversation({ targetUserId });
    const conversation = response.conversation;
    
    // Add conversation to store
    set((state) => {
      // Check if conversation already exists
      const exists = state.conversations.some((c) => c._id === conversation._id);
      if (exists) {
        return state;
      }
      
      // Sort conversations by updatedAt or createdAt
      const updatedConversations = [conversation, ...state.conversations].sort((a, b) => {
        const aTime = a.lastMessageId?.createdAt 
          ? new Date(a.lastMessageId.createdAt).getTime() 
          : new Date(a.createdAt).getTime();
        const bTime = b.lastMessageId?.createdAt 
          ? new Date(b.lastMessageId.createdAt).getTime() 
          : new Date(b.createdAt).getTime();
        return bTime - aTime;
      });
      
      return {
        conversations: updatedConversations,
        currentConversation: conversation,
      };
    });
    
    // Join conversation room via socket
    const socket = getSocket();
    if (socket) {
      socket.emit('join_conversation', { conversationId: conversation._id });
    }
    
    return conversation;
  },
}));

