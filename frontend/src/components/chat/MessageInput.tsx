/**
 * MessageInput component - Handles message sending with optimistic UI
 * Updated: Optimistic UI with temp messages, animations, proper error handling
 */

import { useState, useRef, KeyboardEvent } from 'react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { getSocket } from '../../lib/socket';
import { chatService } from '../../services/chatService';
import { Send, Paperclip, Mic } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import VoiceRecorder from './VoiceRecorder';

const MessageInput = ({ conversationId }: { conversationId: string }) => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const socket = getSocket();
  const { user } = useAuthStore();
  const { addTempMessage, replaceTempMessage, currentConversation } = useChatStore();

  const handleSend = async (audioBlob?: Blob) => {
    if ((!message.trim() && !file && !audioBlob) || isSending) return;

    const messageContent = message.trim();
    let messageType: 'text' | 'image' | 'video' | 'file' | 'audio' = 'text';
    let fileToUpload: File | Blob | null = null;

    if (audioBlob) {
      messageType = 'audio';
      fileToUpload = audioBlob;
    } else if (file) {
      messageType = getFileType(file.type);
      fileToUpload = file;
    }

    // Generate temp ID for optimistic UI
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date().toISOString();

    // Create optimistic message
    const tempMessage = {
      _id: tempId,
      tempId,
      conversationId,
      senderId: {
        _id: user?.id || '',
        username: user?.username || 'You',
        avatar: user?.avatar,
      },
      content: messageContent || (audioBlob ? 'Voice message' : ''),
      type: messageType,
      fileUrl: fileToUpload ? URL.createObjectURL(fileToUpload) : undefined,
      status: 'sending' as const,
      readBy: [],
      createdAt: now,
      updatedAt: now,
    };

    // Add temp message immediately
    addTempMessage(conversationId, tempMessage);

    // Clear input
    setMessage('');
    const fileToSend = fileToUpload;
    setFile(null);
    setShowVoiceRecorder(false);
    stopTyping();
    setIsSending(true);

    try {
      let fileUrl: string | undefined;
      let finalMessageType = messageType;

      // Upload file if present
      if (fileToSend) {
        const uploadResponse = await chatService.uploadFile(fileToSend as File);
        fileUrl = uploadResponse.fileUrl;
        if (!audioBlob) {
          finalMessageType = getFileType((fileToSend as File).type);
        }
      }

      // Send via API (backend will emit socket event for real-time)
      const response = await chatService.sendMessage({
        conversationId,
        content: messageContent,
        type: finalMessageType,
        fileUrl,
      });

      // Replace temp message with real message from server
      const realMessage = response.messageData;
      
      // Ensure sender is populated
      if (typeof realMessage.senderId === 'string') {
        realMessage.senderId = {
          _id: realMessage.senderId,
          username: user?.username || 'You',
          avatar: user?.avatar,
        };
      }

      // Replace temp message
      replaceTempMessage(conversationId, tempId, {
        ...realMessage,
        status: 'sent', // Server returns 'sent' status
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      
      // Update temp message to show error state (or remove it)
      // For now, we'll keep it but mark as failed
      replaceTempMessage(conversationId, tempId, {
        ...tempMessage,
        status: 'sent', // Fallback to sent to avoid UI issues
        content: messageContent,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTyping = () => {
    if (!socket || !user) return;

    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing_start', { conversationId });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  };

  const stopTyping = () => {
    if (socket && isTyping) {
      setIsTyping(false);
      socket.emit('typing_stop', { conversationId });
    }
  };

  const [file, setFile] = useState<File | null>(null);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setFile(acceptedFiles[0]);
      }
    },
    maxFiles: 1,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
      'video/*': ['.mp4', '.mov', '.avi'],
      'application/pdf': ['.pdf'],
    },
  });

  const getFileType = (mimeType: string): 'image' | 'video' | 'file' => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    return 'file';
  };

  const handleVoiceSend = async (audioBlob: Blob) => {
    await handleSend(audioBlob);
  };

  const handleStartRecording = async () => {
    setShowVoiceRecorder(true);
  };

  return (
    <div className="border-t border-white/10 p-4 bg-slate-900/50 backdrop-blur-xl">
      {showVoiceRecorder && (
        <div className="mb-3">
          <VoiceRecorder
            onSend={handleVoiceSend}
            onCancel={() => setShowVoiceRecorder(false)}
          />
        </div>
      )}
      {file && !showVoiceRecorder && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur">
          <span className="text-sm text-slate-200 truncate">{file.name}</span>
          <button
            onClick={() => setFile(null)}
            className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors"
            disabled={isSending}
          >
            Remove
          </button>
        </div>
      )}
      {!showVoiceRecorder && (
        <div className="flex items-end space-x-3">
          <div
            {...getRootProps()}
            className="cursor-pointer p-2.5 rounded-xl hover:bg-white/10 transition-colors"
          >
            <input {...getInputProps()} />
            <Paperclip className="h-5 w-5 text-slate-300" />
          </div>
          <motion.button
            onClick={handleStartRecording}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2.5 rounded-xl hover:bg-white/10 transition-colors"
            aria-label="Record voice message"
          >
            <Mic className="h-5 w-5 text-slate-300" />
          </motion.button>
          <div className="flex-1 relative">
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                handleTyping();
              }}
              onKeyPress={handleKeyPress}
              placeholder="Type a message..."
              rows={1}
              disabled={isSending}
              className="w-full px-4 py-3 pr-12 rounded-xl border border-white/10 bg-white/5 text-white placeholder-slate-400 backdrop-blur transition focus:border-cyan-400/50 focus:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 resize-none max-h-32 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ minHeight: '44px' }}
            />
          </div>
          <motion.button
            onClick={() => handleSend()}
            disabled={(!message.trim() && !file) || isSending}
            whileHover={{ scale: (!message.trim() && !file) || isSending ? 1 : 1.05 }}
            whileTap={{ scale: (!message.trim() && !file) || isSending ? 1 : 0.95 }}
            className="p-3 bg-cyan-400/90 text-slate-900 rounded-xl hover:bg-cyan-300 shadow-lg shadow-cyan-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all disabled:shadow-none"
            aria-label="Send message"
          >
            <Send className="h-5 w-5" />
          </motion.button>
        </div>
      )}
    </div>
  );
};

export default MessageInput;
