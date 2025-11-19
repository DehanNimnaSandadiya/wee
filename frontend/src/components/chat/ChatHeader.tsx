import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import Avatar from '../ui/Avatar';
import { MoreVertical, Users } from 'lucide-react';
import { getPresenceStatus } from '../../hooks/usePresence';
import { motion } from 'framer-motion';

const ChatHeader = () => {
  const { currentConversation } = useChatStore();
  const { user } = useAuthStore();

  if (!currentConversation) {
    return (
      <div className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-xl flex items-center justify-center">
        <p className="text-slate-400">Select a conversation to start chatting</p>
      </div>
    );
  }

  const getConversationName = () => {
    if (currentConversation.isGroup) {
      return currentConversation.groupName || 'Group Chat';
    }
    const otherMember = currentConversation.members.find((m) => m._id !== user?.id);
    return otherMember?.username || 'Unknown';
  };

  const getConversationAvatar = () => {
    if (currentConversation.isGroup) {
      return currentConversation.groupAvatar;
    }
    const otherMember = currentConversation.members.find((m) => m._id !== user?.id);
    return otherMember?.avatar;
  };

  const getOnlineStatus = () => {
    const { onlineUsers } = useChatStore.getState();
    
    if (currentConversation.isGroup) {
      const onlineCount = currentConversation.members.filter(
        (m) => m._id !== user?.id && onlineUsers.has(m._id)
      ).length;
      return `${onlineCount} online`;
    }
    
    const otherMember = currentConversation.members.find((m) => m._id !== user?.id);
    if (!otherMember) return 'Unknown';
    
    const isOnline = onlineUsers.has(otherMember._id);
    const status = getPresenceStatus(isOnline, otherMember.lastSeen);
    return status.text;
  };

  return (
    <div className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-xl flex items-center justify-between px-6">
      <div className="flex items-center space-x-3">
        <Avatar
          src={getConversationAvatar()}
          alt={getConversationName()}
          size="md"
          online={!currentConversation.isGroup && useChatStore.getState().onlineUsers.has(
            currentConversation.members.find((m) => m._id !== user?.id)?._id || ''
          )}
        />
        <div>
          <h3 className="text-sm font-semibold text-white">{getConversationName()}</h3>
          <p className="text-xs text-slate-400">{getOnlineStatus()}</p>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        {currentConversation.isGroup && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <Users className="h-5 w-5 text-slate-300" />
          </motion.button>
        )}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="p-2 rounded-xl hover:bg-white/10 transition-colors"
        >
          <MoreVertical className="h-5 w-5 text-slate-300" />
        </motion.button>
      </div>
    </div>
  );
};

export default ChatHeader;
