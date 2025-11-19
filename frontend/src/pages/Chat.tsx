import { useEffect } from 'react';
import { useChatStore } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';
import { useSocket } from '../hooks/useSocket';
import { usePresence } from '../hooks/usePresence';
import ConversationList from '../components/chat/ConversationList';
import ChatHeader from '../components/chat/ChatHeader';
import MessageList from '../components/chat/MessageList';
import MessageInput from '../components/chat/MessageInput';
import { useThemeStore } from '../store/themeStore';
import { Moon, Sun, LogOut, Waves } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { motion } from 'framer-motion';

const Chat = () => {
  const { currentConversation } = useChatStore();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  useSocket();
  usePresence();

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleLogout = async () => {
    try {
      await authService.logout();
      logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-white overflow-hidden">
      <div className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-xl flex items-center justify-between px-6 z-10">
        <div className="flex items-center space-x-3">
          <div className="rounded-xl bg-white/10 p-1.5 shadow-lg shadow-cyan-500/30 backdrop-blur">
            <Waves className="h-5 w-5 text-cyan-300" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white">Wee</h1>
        </div>
        <div className="flex items-center space-x-2">
          <motion.button
            onClick={toggleTheme}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 text-slate-300" />
            ) : (
              <Moon className="h-5 w-5 text-slate-300" />
            )}
          </motion.button>
          <motion.button
            onClick={handleLogout}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <LogOut className="h-5 w-5 text-slate-300" />
          </motion.button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-80 flex-shrink-0 border-r border-white/10 bg-slate-900/30 backdrop-blur-xl">
          <ConversationList
            onSelectConversation={(id) => {
              // Conversation selection is handled by the store
            }}
          />
        </div>

        <div className="flex-1 flex flex-col bg-slate-900/20 backdrop-blur-xl">
          {currentConversation ? (
            <>
              <ChatHeader />
              <MessageList conversationId={currentConversation._id} />
              <MessageInput conversationId={currentConversation._id} />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center space-y-4"
              >
                <div className="inline-flex items-center justify-center rounded-2xl bg-white/10 p-4 shadow-2xl shadow-cyan-500/30 backdrop-blur">
                  <Waves className="h-12 w-12 text-cyan-300" />
                </div>
                <h2 className="text-2xl font-semibold text-white">
                  Welcome to Wee
                </h2>
                <p className="text-slate-400 max-w-md">
                  Select a conversation from the sidebar to start chatting
                </p>
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
