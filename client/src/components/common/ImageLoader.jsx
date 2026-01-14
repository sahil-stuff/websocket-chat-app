/**
 * Progressive Image Loader
 * Loads images with blur-up effect and lazy loading
 */

import { useState, useEffect, useRef } from 'react';

export default function ImageLoader({
  src,
  alt = '',
  className = '',
  aspectRatio = 'square', // square, video, wide, tall
  placeholder = null,
  onLoad = null,
  priority = false,
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(priority);
  const imgRef = useRef(null);

  // Lazy loading with Intersection Observer
  useEffect(() => {
    if (priority) return; // Skip lazy loading for priority images

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '50px' }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, [priority]);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const aspectRatioClasses = {
    square: 'aspect-square',
    video: 'aspect-video',
    wide: 'aspect-[21/9]',
    tall: 'aspect-[9/16]',
    auto: '',
  };

  return (
    <div 
      ref={imgRef}
      className={`relative overflow-hidden bg-slate-200 dark:bg-slate-800 ${aspectRatioClasses[aspectRatio]} ${className}`}
    >
      {/* Placeholder */}
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          {placeholder || (
            <div className="w-12 h-12 border-4 border-slate-300 dark:border-slate-700 border-t-purple-500 rounded-full animate-spin" />
          )}
        </div>
      )}

      {/* Main Image */}
      {isInView && src && (
        <img
          src={src}
          alt={alt}
          onLoad={handleLoad}
          className={`
            w-full h-full object-cover transition-all duration-500
            ${isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105 blur-lg'}
          `}
          loading={priority ? 'eager' : 'lazy'}
        />
      )}

      {/* Shimmer effect while loading */}
      {!isLoaded && isInView && (
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      )}
    </div>
  );
}

// Avatar Image Loader (circular)
export const AvatarLoader = ({ 
  src, 
  alt = '', 
  size = 'md', 
  className = '',
  fallback = null 
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
    '2xl': 'w-20 h-20',
    '3xl': 'w-24 h-24',
  };

  const handleLoad = () => setIsLoaded(true);
  const handleError = () => setHasError(true);

  // Fallback to initials or icon
  const getFallback = () => {
    if (fallback) return fallback;
    if (alt) {
      const initials = alt
        .split(' ')
        .map(word => word[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
      return (
        <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 text-white font-semibold">
          {initials}
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center w-full h-full bg-slate-300 dark:bg-slate-700">
        <svg className="w-1/2 h-1/2 text-slate-400 dark:text-slate-500" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
        </svg>
      </div>
    );
  };

  return (
    <div className={`relative rounded-full overflow-hidden ${sizeClasses[size]} ${className}`}>
      {hasError || !src ? (
        getFallback()
      ) : (
        <>
          {!isLoaded && (
            <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 animate-pulse" />
          )}
          <img
            src={src}
            alt={alt}
            onLoad={handleLoad}
            onError={handleError}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}
    </div>
  );
};

// Gallery Image with thumbnail -> full resolution
export const GalleryImage = ({ thumbnail, full, alt = '', className = '' }) => {
  const [useFull, setUseFull] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Preload full image
    const img = new Image();
    img.src = full;
    img.onload = () => setUseFull(true);
  }, [full]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <img
        src={useFull ? full : thumbnail}
        alt={alt}
        onLoad={() => setIsLoaded(true)}
        className={`w-full h-full object-cover transition-all duration-500 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${useFull ? '' : 'blur-sm scale-105'}`}
      />
    </div>
  );
};
