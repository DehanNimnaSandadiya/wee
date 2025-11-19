/**
 * ChatMessage component - Individual message bubble with proper alignment, animations, and status indicators
 * Fixes: Consistent alignment, send animations, proper timestamps, status ticks
 */

import { motion } from 'framer-motion';
import { Check, CheckCheck, Play, Pause } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { formatMessageTime } from '../../utils/time';
import { Message } from '../../store/chatStore';
import { useState, useRef, useEffect } from 'react';

interface ChatMessageProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  currentUserId: string;
}

/**
 * Audio player component for voice messages
 */
const AudioPlayer = ({ src, isOwn }: { src: string; isOwn: boolean }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(src);
    audioRef.current = audio;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, [src]);

  const togglePlayPause = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-3 min-w-[200px]">
      <motion.button
        onClick={togglePlayPause}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className={`p-2 rounded-full ${
          isOwn ? 'bg-slate-800/50 text-white' : 'bg-white/20 text-white'
        } transition-colors`}
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="h-4 w-4 fill-current" />
        )}
      </motion.button>
      <div className="flex-1">
        <div className="relative h-1 bg-white/20 rounded-full overflow-hidden">
          <motion.div
            className={`absolute h-full ${isOwn ? 'bg-slate-800' : 'bg-white/40'}`}
            style={{ width: `${progress}%` }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.1 }}
          />
        </div>
        <div className="flex justify-between text-xs mt-1 text-slate-300">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Status tick icon component
 */
const StatusTick = ({ status }: { status: 'sending' | 'sent' | 'delivered' | 'seen' }) => {
  if (status === 'sending') {
    return <Check className="h-3.5 w-3.5 text-slate-400 opacity-50" />;
  }
  if (status === 'seen') {
    return <CheckCheck className="h-3.5 w-3.5 text-cyan-400" />;
  }
  if (status === 'delivered') {
    return <CheckCheck className="h-3.5 w-3.5 text-slate-400" />;
  }
  return <Check className="h-3.5 w-3.5 text-slate-400" />;
};

const ChatMessage = ({ message, isOwn, showAvatar, currentUserId }: ChatMessageProps) => {
  const timeInfo = formatMessageTime(message.createdAt);
  const sender = typeof message.senderId === 'object' ? message.senderId : null;
  const senderId = sender?._id || (typeof message.senderId === 'string' ? message.senderId : '');
  const senderUsername = sender?.username || 'Unknown';
  const senderAvatar = sender?.avatar;

  // Determine message status (handle temp messages)
  const messageStatus = message.status || 'sent';
  const isSending = messageStatus === 'sending' || (message as any).tempId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ 
        opacity: 1, 
        y: 0, 
        scale: 1,
        backgroundColor: isSending ? ['rgba(59, 130, 246, 0.1)', 'transparent'] : 'transparent',
      }}
      transition={{ 
        duration: 0.2,
        backgroundColor: { duration: 0.5, delay: 0.2 }
      }}
      className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'} mb-1`}
      role="article"
      aria-label={`Message from ${isOwn ? 'you' : senderUsername} at ${timeInfo.tooltip}`}
    >
      {/* Avatar for received messages */}
      {!isOwn && (
        <div className="flex-shrink-0 w-8 h-8">
          {showAvatar ? (
            <Avatar
              src={senderAvatar}
              alt={senderUsername}
              size="sm"
            />
          ) : (
            <div className="w-8 h-8" /> // Spacer to maintain alignment
          )}
        </div>
      )}

      {/* Message bubble container */}
      <div
        className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[72%] sm:max-w-[60%]`}
      >
        {/* Sender name for received messages */}
        {!isOwn && showAvatar && (
          <span className="text-xs text-slate-400 mb-1 px-2">
            {senderUsername}
          </span>
        )}

        {/* Message bubble */}
        <motion.div
          initial={isSending ? { scale: 0.9 } : false}
          animate={isSending ? { scale: 1 } : {}}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className={`rounded-2xl px-4 py-2.5 break-words whitespace-pre-wrap backdrop-blur ${
            isOwn
              ? 'bg-cyan-400/90 text-slate-900 rounded-br-sm shadow-lg shadow-cyan-500/30'
              : 'bg-white/10 text-white border border-white/10 rounded-bl-sm'
          } ${isSending ? 'opacity-80' : ''}`}
        >
          {/* Text content */}
          {message.type === 'text' && (
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
              {message.content}
            </p>
          )}

          {/* Image content */}
          {message.type === 'image' && message.fileUrl && (
            <img
              src={message.fileUrl}
              alt="Shared image"
              className="max-w-xs rounded-lg mt-1"
              loading="lazy"
            />
          )}

          {/* Video content */}
          {message.type === 'video' && message.fileUrl && (
            <video
              src={message.fileUrl}
              controls
              className="max-w-xs rounded-lg mt-1"
            />
          )}

          {/* File content */}
          {message.type === 'file' && message.fileUrl && (
            <a
              href={message.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm underline flex items-center gap-2"
            >
              <span>📎</span>
              <span>File attachment</span>
            </a>
          )}

          {/* Audio content */}
          {message.type === 'audio' && message.fileUrl && (
            <AudioPlayer src={message.fileUrl} isOwn={isOwn} />
          )}
        </motion.div>

        {/* Timestamp and status */}
        <div
          className={`flex items-center gap-1.5 mt-0.5 px-2 ${
            isOwn ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span
            className="text-xs text-slate-400"
            title={timeInfo.tooltip}
            aria-label={timeInfo.tooltip}
          >
            {timeInfo.short}
          </span>
          {isOwn && (
            <span className="flex-shrink-0" aria-label={`Message status: ${messageStatus}`}>
              <StatusTick status={messageStatus} />
            </span>
          )}
        </div>
      </div>

      {/* Avatar spacer for sent messages (maintains alignment) */}
      {isOwn && <div className="flex-shrink-0 w-8 h-8" />}
    </motion.div>
  );
};

export default ChatMessage;



