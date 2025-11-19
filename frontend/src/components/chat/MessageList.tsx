/**
 * MessageList component - Displays messages with auto-scroll and date separators
 * Updated: Uses ChatMessage component, smart auto-scroll, proper sorting
 */

import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { chatService } from '../../services/chatService';
import ChatMessage from './ChatMessage';
import { format } from 'date-fns';

const MessageList = ({ conversationId }: { conversationId: string }) => {
  const { messages, typingUsers, currentConversation } = useChatStore();
  const { user } = useAuthStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const conversationMessages = messages[conversationId] || [];

  // Fetch messages on mount
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const data = await chatService.getMessages(conversationId);
        // Sort messages by createdAt ascending
        const sortedMessages = [...data.messages].sort((a, b) => {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        });
        useChatStore.getState().setMessages(conversationId, sortedMessages);
      } catch (error) {
        console.error('Failed to fetch messages:', error);
      }
    };

    if (conversationId) {
      fetchMessages();
    }
  }, [conversationId]);

  // Check if user is near bottom of scroll
  const checkScrollPosition = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const threshold = 100; // pixels from bottom
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setIsNearBottom(distanceFromBottom < threshold);
  };

  // Auto-scroll to bottom when new messages arrive (only if user is near bottom)
  useEffect(() => {
    if (isNearBottom && conversationMessages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [conversationMessages.length, isNearBottom]);

  // Scroll to bottom on initial load
  useEffect(() => {
    if (conversationMessages.length > 0) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
        setIsNearBottom(true);
      }, 100);
    }
  }, [conversationId]);

  // Handle scroll events
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    container.addEventListener('scroll', checkScrollPosition);
    return () => {
      container.removeEventListener('scroll', checkScrollPosition);
    };
  }, []);

  const getTypingUsers = () => {
    const typing = typingUsers[conversationId];
    if (!typing || typing.size === 0) return null;

    const typingUserIds = Array.from(typing);
    const typingUserNames = typingUserIds
      .map((userId) => {
        const member = currentConversation?.members.find((m) => m._id === userId);
        return member?.username;
      })
      .filter(Boolean);

    if (typingUserNames.length === 0) return null;

    return typingUserNames.join(', ') + (typingUserNames.length === 1 ? ' is' : ' are') + ' typing...';
  };

  // Sort messages by createdAt ascending (ensure stable order)
  const sortedMessages = [...conversationMessages].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (timeA !== timeB) return timeA - timeB;
    // If timestamps are equal, use _id or tempId for stable sort
    const idA = (a as any).tempId || a._id;
    const idB = (b as any).tempId || b._id;
    return idA.localeCompare(idB);
  });

  return (
    <div
      ref={messagesContainerRef}
      className="flex-1 overflow-y-auto p-6 space-y-1 scrollbar-hide bg-slate-900/20"
      onScroll={checkScrollPosition}
    >
      {sortedMessages.map((message, index) => {
        const senderId =
          typeof message.senderId === 'object'
            ? message.senderId._id
            : message.senderId;
        const isOwn = senderId === user?.id;

        // Show avatar if this is the first message or previous message is from different sender
        const prevMessage = index > 0 ? sortedMessages[index - 1] : null;
        const prevSenderId =
          prevMessage && typeof prevMessage.senderId === 'object'
            ? prevMessage.senderId._id
            : prevMessage?.senderId;
        const showAvatar = !isOwn && (index === 0 || prevSenderId !== senderId);

        // Show date separator if this is the first message or date changed
        const showDate =
          index === 0 ||
          new Date(message.createdAt).toDateString() !==
            new Date(sortedMessages[index - 1].createdAt).toDateString();

        return (
          <div key={(message as any).tempId || message._id}>
            {showDate && (
              <div className="text-center text-xs text-slate-400 my-6">
                <span className="px-3 py-1 rounded-full bg-white/5 backdrop-blur border border-white/10">
                  {format(new Date(message.createdAt), 'MMMM d, yyyy')}
                </span>
              </div>
            )}
            <ChatMessage
              message={message}
              isOwn={isOwn}
              showAvatar={showAvatar}
              currentUserId={user?.id || ''}
            />
          </div>
        );
      })}

      {getTypingUsers() && (
        <div className="flex items-center space-x-2 text-sm text-slate-400 italic mt-2">
          <div className="flex space-x-1">
            <div
              className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
              style={{ animationDelay: '0ms' }}
            />
            <div
              className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
              style={{ animationDelay: '150ms' }}
            />
            <div
              className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
              style={{ animationDelay: '300ms' }}
            />
          </div>
          <span>{getTypingUsers()}</span>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
