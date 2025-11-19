import { motion } from 'framer-motion';

interface WaveformProps {
  data: number[];
  isRecording?: boolean;
  className?: string;
}

/**
 * Waveform visualization component
 * Displays live audio waveform during recording
 */
const Waveform = ({ data, isRecording = false, className = '' }: WaveformProps) => {
  // Ensure we have data, pad with zeros if needed
  const waveformData = data.length > 0 ? data : Array(20).fill(0);

  return (
    <div className={`flex items-center justify-center gap-1 h-12 ${className}`}>
      {waveformData.map((value, index) => {
        const height = Math.max(value * 40, 4); // Minimum height of 4px
        return (
          <motion.div
            key={index}
            className="w-1 bg-cyan-400 rounded-full"
            style={{
              height: `${height}px`,
            }}
            animate={
              isRecording
                ? {
                    height: `${height}px`,
                    opacity: [0.5, 1, 0.5],
                  }
                : {
                    height: `${height}px`,
                  }
            }
            transition={{
              duration: 0.3,
              repeat: isRecording ? Infinity : 0,
              ease: 'easeInOut',
            }}
          />
        );
      })}
    </div>
  );
};

export default Waveform;



