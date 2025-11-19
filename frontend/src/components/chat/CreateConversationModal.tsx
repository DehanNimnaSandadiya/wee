import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { userService } from '../../services/userService';
import { User } from '../../store/authStore';
import Modal from '../ui/Modal';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Search, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface CreateConversationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateConversationModal = ({ isOpen, onClose }: CreateConversationModalProps) => {
  const { user } = useAuthStore();
  const { createConversation } = useChatStore();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingUsers, setFetchingUsers] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    } else {
      // Reset state when modal closes
      setSearchQuery('');
      setSelectedUserId(null);
      setUsers([]);
      setFilteredUsers([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredUsers(
        users.filter(
          (u) =>
            u.username.toLowerCase().includes(query) ||
            u.email.toLowerCase().includes(query)
        )
      );
    }
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    try {
      setFetchingUsers(true);
      const response = await userService.getAllUsers();
      setUsers(response.users);
      setFilteredUsers(response.users);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setFetchingUsers(false);
    }
  };

  const handleStartChat = async () => {
    if (!selectedUserId) return;

    try {
      setLoading(true);
      await createConversation(selectedUserId);
      onClose();
    } catch (error) {
      console.error('Failed to create conversation:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Start New Conversation" size="md">
      <div className="flex flex-col h-full max-h-[600px]">
        {/* Search Bar */}
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-slate-400 backdrop-blur transition focus:border-cyan-400/50 focus:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto scrollbar-hide min-h-0">
          {fetchingUsers ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              {searchQuery ? 'No users found' : 'No users available'}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredUsers.map((userItem) => (
                <motion.button
                  key={userItem.id}
                  onClick={() => setSelectedUserId(userItem.id)}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className={`w-full p-3 rounded-xl transition-colors text-left flex items-center space-x-3 ${
                    selectedUserId === userItem.id
                      ? 'bg-cyan-400/20 border-2 border-cyan-400/50'
                      : 'hover:bg-white/10 border-2 border-transparent'
                  }`}
                >
                  <Avatar
                    src={userItem.avatar}
                    alt={userItem.username}
                    size="md"
                    online={userItem.online}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {userItem.username}
                    </h3>
                    <p className="text-xs text-slate-400 truncate">
                      {userItem.email}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>

        {/* Start Chat Button */}
        <div className="mt-4 pt-4 border-t border-white/10">
          <motion.button
            onClick={handleStartChat}
            disabled={!selectedUserId || loading}
            whileHover={{ scale: selectedUserId && !loading ? 1.02 : 1 }}
            whileTap={{ scale: selectedUserId && !loading ? 0.98 : 1 }}
            className="w-full rounded-full bg-cyan-400/90 px-6 py-3 text-base font-semibold text-slate-900 shadow-lg shadow-cyan-500/40 transition hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting chat...
              </span>
            ) : (
              'Start Chat'
            )}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
};

export default CreateConversationModal;
