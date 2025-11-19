import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mic, Square, Play, Pause, Download, X } from 'lucide-react';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import Waveform from './Waveform';

interface VoiceRecorderProps {
  onSend: (audioBlob: Blob) => void;
  onCancel: () => void;
}

/**
 * Voice recorder component with recording controls and preview
 */
const VoiceRecorder = ({ onSend, onCancel }: VoiceRecorderProps) => {
  const { isRecording, audioBlob, audioUrl, duration, startRecording, stopRecording, clearRecording, audioData } =
    useVoiceRecorder();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasStartedRef = useRef(false);

  // Auto-start recording when component mounts
  useEffect(() => {
    if (!hasStartedRef.current && !isRecording && !audioBlob) {
      hasStartedRef.current = true;
      startRecording().catch((error) => {
        console.error('Failed to start recording:', error);
        onCancel();
      });
    }
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (audioUrl && !audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.addEventListener('ended', () => setIsPlaying(false));
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  const handlePlayPause = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleDownload = () => {
    if (!audioBlob) return;

    const url = URL.createObjectURL(audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-message-${Date.now()}.${audioBlob.type.includes('webm') ? 'webm' : 'mp4'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSend = () => {
    if (audioBlob) {
      onSend(audioBlob);
      clearRecording();
    }
  };

  const handleCancel = () => {
    clearRecording();
    onCancel();
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur">
      {!audioBlob ? (
        // Recording state
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.button
                onClick={stopRecording}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-3 rounded-full bg-red-500/90 text-white shadow-lg shadow-red-500/40 hover:bg-red-400 transition-colors"
                aria-label="Stop recording"
              >
                <Square className="h-5 w-5 fill-white" />
              </motion.button>
              <div>
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="w-2 h-2 rounded-full bg-red-500"
                  />
                  <span className="text-sm font-medium text-slate-200">Recording</span>
                </div>
                <span className="text-xs text-slate-400">{formatDuration(duration)}</span>
              </div>
            </div>
            <button
              onClick={handleCancel}
              className="p-2 rounded-xl hover:bg-white/10 transition-colors"
              aria-label="Cancel recording"
            >
              <X className="h-5 w-5 text-slate-300" />
            </button>
          </div>
          <Waveform data={audioData} isRecording={isRecording} />
        </div>
      ) : (
        // Preview state
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.button
                onClick={handlePlayPause}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-3 rounded-full bg-cyan-400/90 text-slate-900 shadow-lg shadow-cyan-500/40 hover:bg-cyan-300 transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              </motion.button>
              <div>
                <span className="text-sm font-medium text-slate-200">Voice message</span>
                <div className="text-xs text-slate-400">{formatDuration(duration)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <motion.button
                onClick={handleDownload}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors"
                aria-label="Download recording"
              >
                <Download className="h-5 w-5 text-slate-300" />
              </motion.button>
              <button
                onClick={handleCancel}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors"
                aria-label="Cancel"
              >
                <X className="h-5 w-5 text-slate-300" />
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <motion.button
              onClick={handleSend}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 rounded-full bg-cyan-400/90 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/40 hover:bg-cyan-300 transition-colors"
            >
              Send
            </motion.button>
            <motion.button
              onClick={() => {
                clearRecording();
                startRecording();
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-4 py-2 rounded-full border border-white/20 text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors"
            >
              Record again
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceRecorder;

