import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { formatDistanceToNow } from 'date-fns';

export default function StoryViewer({ stories, initialIndex = 0, onClose }) {
  const [currentStoryIndex, setCurrentStoryIndex] = useState(initialIndex);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const { user } = useSelector((state) => state.auth);

  const currentStory = stories[currentStoryIndex];
  const currentSlide = currentStory?.slides?.[currentSlideIndex];
  const isOwn = currentStory?.user._id === user._id;

  const STORY_DURATION = 5000; // 5 seconds per slide

  useEffect(() => {
    if (!currentSlide || isPaused) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + (100 / (STORY_DURATION / 100));
      });
    }, 100);

    return () => clearInterval(interval);
  }, [currentSlide, isPaused]);

  const handleNext = () => {
    if (currentSlideIndex < currentStory.slides.length - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
      setProgress(0);
    } else if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
      setCurrentSlideIndex(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrevious = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
      setProgress(0);
    } else if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
      setCurrentSlideIndex(stories[currentStoryIndex - 1].slides.length - 1);
      setProgress(0);
    }
  };

  const handleClickLeft = () => {
    handlePrevious();
  };

  const handleClickRight = () => {
    handleNext();
  };

  if (!currentStory || !currentSlide) return null;

  return (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 text-white hover:bg-white/20 rounded-full p-2"
      >
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Progress Bars */}
      <div className="absolute top-0 left-0 right-0 z-40 flex space-x-1 p-2">
        {currentStory.slides.map((_, index) => (
          <div key={index} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-100"
              style={{
                width: index < currentSlideIndex ? '100%' : index === currentSlideIndex ? `${progress}%` : '0%'
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-6 left-0 right-0 z-40 flex items-center justify-between px-4">
        <div className="flex items-center space-x-3">
          <img
            src={currentStory.user.avatar || '/default-avatar.png'}
            alt={currentStory.user.name}
            className="w-10 h-10 rounded-full object-cover border-2 border-white"
          />
          <div>
            <p className="text-white font-semibold">{currentStory.user.name}</p>
            <p className="text-white/80 text-sm">
              {formatDistanceToNow(new Date(currentSlide.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>

        {/* More Options */}
        <button className="text-white hover:bg-white/20 rounded-full p-2">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
          </svg>
        </button>
      </div>

      {/* Story Content */}
      <div
        className="relative w-full h-full max-w-lg flex items-center justify-center"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Navigation Areas */}
        <div className="absolute inset-0 flex z-30">
          <div className="w-1/3 h-full cursor-pointer" onClick={handleClickLeft} />
          <div className="w-1/3 h-full" />
          <div className="w-1/3 h-full cursor-pointer" onClick={handleClickRight} />
        </div>

        {/* Content */}
        {currentSlide.mediaType === 'image' ? (
          <img
            src={currentSlide.media}
            alt="Story"
            className="max-h-full max-w-full object-contain"
          />
        ) : currentSlide.mediaType === 'video' ? (
          <video
            src={currentSlide.media}
            className="max-h-full max-w-full object-contain"
            autoPlay
            loop={false}
            onEnded={handleNext}
          />
        ) : null}

        {/* Text Overlay */}
        {currentSlide.text && (
          <div className="absolute bottom-20 left-0 right-0 px-6">
            <p
              className="text-white text-center text-lg font-medium drop-shadow-lg"
              style={{
                textShadow: '0 0 10px rgba(0,0,0,0.5), 0 0 20px rgba(0,0,0,0.3)'
              }}
            >
              {currentSlide.text}
            </p>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="absolute bottom-0 left-0 right-0 z-40 p-4">
        <div className="max-w-lg mx-auto flex items-center space-x-3">
          {/* Reply Input */}
          <input
            type="text"
            placeholder="Reply to story..."
            className="flex-1 px-4 py-3 bg-transparent border border-white/50 rounded-full text-white placeholder-white/70 focus:outline-none focus:border-white"
          />

          {/* Like Button */}
          <button className="text-white hover:scale-110 transition-transform">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>

          {/* Share Button */}
          <button className="text-white hover:scale-110 transition-transform">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          </button>
        </div>
      </div>

      {/* View Count (for own stories) */}
      {isOwn && currentSlide.viewCount > 0 && (
        <div className="absolute bottom-20 right-4 z-40">
          <div className="bg-black/50 rounded-full px-3 py-1 flex items-center space-x-1 text-white text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>{currentSlide.viewCount}</span>
          </div>
        </div>
      )}
    </div>
  );
}
