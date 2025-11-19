import api from '../lib/api';
import { Conversation, Message } from '../store/chatStore';

export const chatService = {
  getConversations: async (): Promise<{ conversations: Conversation[] }> => {
    const response = await api.get('/chat/conversations');
    return response.data;
  },

  getConversation: async (conversationId: string): Promise<{ conversation: Conversation }> => {
    const response = await api.get(`/chat/conversations/${conversationId}`);
    return response.data;
  },

  createConversation: async (data: {
    members?: string[];
    targetUserId?: string;
    isGroup?: boolean;
    groupName?: string;
    groupAvatar?: string;
  }): Promise<{ conversation: Conversation }> => {
    const response = await api.post('/chat/conversations', data);
    return response.data;
  },

  getMessages: async (
    conversationId: string,
    page = 1,
    limit = 50
  ): Promise<{ messages: Message[]; pagination: any }> => {
    const response = await api.get(`/chat/conversations/${conversationId}/messages`, {
      params: { page, limit },
    });
    return response.data;
  },

  sendMessage: async (data: {
    conversationId: string;
    content?: string;
    type?: 'text' | 'image' | 'video' | 'file' | 'audio';
    fileUrl?: string;
  }): Promise<{ messageData: Message }> => {
    const response = await api.post(`/chat/conversations/${data.conversationId}/messages`, data);
    return response.data;
  },

  markMessageAsRead: async (messageId: string): Promise<void> => {
    await api.post(`/chat/messages/${messageId}/read`);
  },

  uploadFile: async (file: File | Blob): Promise<{ fileUrl: string; filename: string }> => {
    const formData = new FormData();
    // Convert Blob to File if needed
    const fileToUpload = file instanceof File 
      ? file 
      : new File([file], `audio-${Date.now()}.${file.type.includes('webm') ? 'webm' : 'mp4'}`, { type: file.type });
    formData.append('file', fileToUpload);
    const response = await api.post('/chat/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

