import { useState } from 'react';
import { useSelector } from 'react-redux';
import { getAvatarUrl } from '../../utils/avatarUtils';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ReviewCard({ review, onDelete }) {
  const { user } = useSelector((state) => state.auth);
  const [showFullReview, setShowFullReview] = useState(false);
  const [helpful, setHelpful] = useState(review.helpful || false);
  const [helpfulCount, setHelpfulCount] = useState(review.helpfulCount || 0);

  const isOwnReview = user?._id === review.user?._id;

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 0; i < 5; i++) {
      stars.push(
        <span
          key={i}
          className={`material-symbols-outlined text-lg ${
            i < rating ? 'text-yellow-500' : 'text-slate-300 dark:text-slate-600'
          }`}
        >
          star
        </span>
      );
    }
    return stars;
  };

  const handleHelpful = async () => {
    try {
      const response = await api.post(`/reviews/${review._id}/helpful`);
      
      if (response.success) {
        setHelpful(!helpful);
        setHelpfulCount(helpful ? helpfulCount - 1 : helpfulCount + 1);
      }
    } catch (error) {
      console.error('Failed to mark helpful:', error);
      toast.error('Failed to update');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return;
    }

    try {
      const response = await api.delete(`/reviews/${review._id}`);
      
      if (response.success) {
        toast.success('Review deleted');
        if (onDelete) onDelete(review._id);
      }
    } catch (error) {
      console.error('Failed to delete review:', error);
      toast.error('Failed to delete review');
    }
  };

  const formatDate = (date) => {
    const now = new Date();
    const reviewDate = new Date(date);
    const diffTime = Math.abs(now - reviewDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return reviewDate.toLocaleDateString();
  };

  const reviewText = review.review || review.comment || '';
  const shouldTruncate = reviewText.length > 200;
  const displayText = shouldTruncate && !showFullReview 
    ? reviewText.substring(0, 200) + '...' 
    : reviewText;

  return (
    <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <img
            src={getAvatarUrl(review.user?.avatar)}
            alt={review.user?.name || 'User'}
            className="w-12 h-12 rounded-full object-cover border-2 border-white/50 dark:border-white/10"
          />
          
          {/* User Info */}
          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">
              {review.user?.name || 'Anonymous'}
            </h4>
            <div className="flex items-center gap-2">
              <div className="flex items-center">
                {renderStars(review.rating)}
              </div>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {formatDate(review.createdAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {isOwnReview && (
          <button
            onClick={handleDelete}
            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
            title="Delete review"
          >
            <span className="material-symbols-outlined text-xl">delete</span>
          </button>
        )}
      </div>

      {/* Review Text */}
      <p className="text-slate-700 dark:text-slate-300 mb-4 leading-relaxed">
        {displayText}
      </p>

      {/* Read More/Less */}
      {shouldTruncate && (
        <button
          onClick={() => setShowFullReview(!showFullReview)}
          className="text-[#0d59f2] hover:underline text-sm font-semibold mb-4"
        >
          {showFullReview ? 'Show less' : 'Read more'}
        </button>
      )}

      {/* Photos */}
      {review.photos && review.photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          {review.photos.slice(0, 3).map((photo, index) => (
            <img
              key={index}
              src={photo}
              alt={`Review photo ${index + 1}`}
              className="w-full h-24 object-cover rounded-lg"
            />
          ))}
          {review.photos.length > 3 && (
            <div className="relative">
              <img
                src={review.photos[3]}
                alt="More photos"
                className="w-full h-24 object-cover rounded-lg"
              />
              <div className="absolute inset-0 bg-black/60 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  +{review.photos.length - 3}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200/50 dark:border-white/10">
        {/* Helpful Button */}
        <button
          onClick={handleHelpful}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
            helpful
              ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <span className="material-symbols-outlined text-lg">
            {helpful ? 'thumb_up' : 'thumb_up_off_alt'}
          </span>
          <span className="text-sm font-semibold">
            Helpful {helpfulCount > 0 && `(${helpfulCount})`}
          </span>
        </button>

        {/* Verified Badge */}
        {review.verified && (
          <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
            <span className="material-symbols-outlined text-lg">verified</span>
            <span className="text-sm font-semibold">Verified Visit</span>
          </div>
        )}
      </div>
    </div>
  );
}
