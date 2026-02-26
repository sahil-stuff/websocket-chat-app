/**
 * Audio Level Indicator Component
 * 
 * Visual indicator showing audio/speaking activity
 */

const AudioLevelIndicator = ({ isSpeaking, isMuted, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-1 h-2',
    md: 'w-1.5 h-3',
    lg: 'w-2 h-4'
  };

  const barClass = sizeClasses[size] || sizeClasses.md;

  if (isMuted) {
    return (
      <div className="flex items-center gap-0.5">
        <div className={`${barClass} bg-slate-600 rounded-full`}></div>
        <div className={`${barClass} bg-slate-600 rounded-full`}></div>
        <div className={`${barClass} bg-slate-600 rounded-full`}></div>
      </div>
    );
  }

  if (isSpeaking) {
    return (
      <div className="flex items-center gap-0.5">
        <div className={`${barClass} bg-green-500 rounded-full animate-pulse`}></div>
        <div className={`${barClass} bg-green-500 rounded-full animate-pulse`} style={{ animationDelay: '0.1s' }}></div>
        <div className={`${barClass} bg-green-500 rounded-full animate-pulse`} style={{ animationDelay: '0.2s' }}></div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      <div className={`${barClass} bg-slate-500 rounded-full`}></div>
      <div className={`${barClass} bg-slate-500 rounded-full`}></div>
      <div className={`${barClass} bg-slate-500 rounded-full`}></div>
    </div>
  );
};

export default AudioLevelIndicator;
