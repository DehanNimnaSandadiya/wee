import api from '../lib/api';
import { User } from '../store/authStore';

export const userService = {
  updateProfile: async (data: {
    username?: string;
    bio?: string;
    avatar?: string;
  }): Promise<{ user: User }> => {
    const response = await api.put('/users/profile', data);
    return response.data;
  },

  getUser: async (userId: string): Promise<{ user: User }> => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  searchUsers: async (query: string): Promise<{ users: User[] }> => {
    const response = await api.get('/users/search', { params: { query } });
    return response.data;
  },

  addDeviceToken: async (deviceToken: string): Promise<void> => {
    await api.post('/users/device-token', { deviceToken });
  },

  getAllUsers: async (): Promise<{ users: User[] }> => {
    const response = await api.get('/users/all');
    return response.data;
  },
};

