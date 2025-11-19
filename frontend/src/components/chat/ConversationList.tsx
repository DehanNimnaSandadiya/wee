import { useEffect, useState } from 'react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { chatService } from '../../services/chatService';
import Avatar from '../ui/Avatar';
import { formatDistanceToNow } from 'date-fns';
import { Search, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import CreateConversationModal from './CreateConversationModal';

const ConversationList = ({ onSelectConversation }: { onSelectConversation: (id: string) => void }) => {
  const { conversations, currentConversation, setCurrentConversation, setConversations } = useChatStore();
  const { user } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const data = await chatService.getConversations();
        setConversations(data.conversations);
      } catch (error) {
        console.error('Failed to fetch conversations:', error);
      }
    };

    fetchConversations();
  }, [setConversations]);

  const getConversationName = (conversation: any) => {
    if (conversation.isGroup) {
      return conversation.groupName || 'Group Chat';
    }
    const otherMember = conversation.members.find((m: any) => m._id !== user?.id);
    return otherMember?.username || 'Unknown';
  };

  const getConversationAvatar = (conversation: any) => {
    if (conversation.isGroup) {
      return conversation.groupAvatar;
    }
    const otherMember = conversation.members.find((m: any) => m._id !== user?.id);
    return otherMember?.avatar;
  };

  const getLastMessage = (conversation: any) => {
    if (!conversation.lastMessageId) return 'No messages yet';
    const message = conversation.lastMessageId;
    if (message.type === 'text') return message.content;
    if (message.type === 'image') return '📷 Image';
    if (message.type === 'video') return '🎥 Video';
    if (message.type === 'audio') return '🎤 Voice message';
    return '📎 File';
  };

  const filteredConversations = conversations.filter((conv) => {
    const name = getConversationName(conv).toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex flex-col h-full bg-slate-900/30 backdrop-blur-xl">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Messages</h2>
          <motion.button
            onClick={() => setIsCreateModalOpen(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 rounded-xl hover:bg-white/10 transition-colors"
            aria-label="Create new conversation"
          >
            <Plus className="h-5 w-5 text-slate-300" />
          </motion.button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder-slate-400 backdrop-blur transition focus:border-cyan-400/50 focus:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            {searchQuery ? 'No conversations found' : 'No conversations yet'}
          </div>
        ) : (
          filteredConversations.map((conversation) => {
            const isActive = currentConversation?._id === conversation._id;
            const otherMember = conversation.members.find((m: any) => m._id !== user?.id);

            return (
              <motion.div
                key={conversation._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => {
                  setCurrentConversation(conversation);
                  onSelectConversation(conversation._id);
                }}
                className={`p-4 cursor-pointer border-b border-white/5 hover:bg-white/5 transition-colors ${
                  isActive ? 'bg-white/10 border-l-4 border-l-cyan-400' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Avatar
                    src={getConversationAvatar(conversation)}
                    alt={getConversationName(conversation)}
                    size="md"
                    online={!conversation.isGroup && otherMember?.online}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {getConversationName(conversation)}
                      </h3>
                      {conversation.lastMessageId && (
                        <span className="text-xs text-slate-400">
                          {formatDistanceToNow(new Date(conversation.lastMessageId.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-400 truncate">
                      {getLastMessage(conversation)}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <CreateConversationModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};

export default ConversationList;
