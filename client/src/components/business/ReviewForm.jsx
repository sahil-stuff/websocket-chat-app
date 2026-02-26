import { useState } from 'react';
import toast from 'react-hot-toast';

export default function ReviewForm({ onSubmit, onCancel }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length + photos.length > 5) {
      toast.error('Maximum 5 photos allowed');
      return;
    }

    setUploading(true);
    
    try {
      // Convert to base64 for preview (in production, upload to server)
      const photoPromises = files.map(file => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(file);
        });
      });

      const photoUrls = await Promise.all(photoPromises);
      setPhotos([...photos, ...photoUrls]);
      toast.success('Photos added');
    } catch (error) {
      console.error('Failed to upload photos:', error);
      toast.error('Failed to upload photos');
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    if (review.trim().length < 10) {
      toast.error('Review must be at least 10 characters');
      return;
    }

    setSubmitting(true);

    try {
      await onSubmit({
        rating,
        review: review.trim(),
        photos
      });
    } catch (error) {
      console.error('Failed to submit review:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    const stars = [];
    const displayRating = hoverRating || rating;

    for (let i = 1; i <= 5; i++) {
      stars.push(
        <button
          key={i}
          type="button"
          onClick={() => setRating(i)}
          onMouseEnter={() => setHoverRating(i)}
          onMouseLeave={() => setHoverRating(0)}
          className="transition-transform hover:scale-110"
        >
          <span
            className={`material-symbols-outlined text-4xl ${
              i <= displayRating ? 'text-yellow-500' : 'text-slate-300 dark:text-slate-600'
            }`}
          >
            star
          </span>
        </button>
      );
    }
    return stars;
  };

  const getRatingLabel = () => {
    const labels = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
    return labels[rating] || 'Select a rating';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Rating */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-3">
          Your Rating
        </label>
        <div className="flex items-center gap-2 mb-2">
          {renderStars()}
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {getRatingLabel()}
        </p>
      </div>

      {/* Review Text */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Your Review
        </label>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder="Share your experience with this business..."
          rows={6}
          className="w-full px-4 py-3 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0d59f2] resize-none"
          required
        />
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Minimum 10 characters ({review.length}/10)
        </p>
      </div>

      {/* Photo Upload */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
          Add Photos (Optional)
        </label>
        
        {/* Photo Grid */}
        {photos.length > 0 && (
          <div className="grid grid-cols-5 gap-2 mb-3">
            {photos.map((photo, index) => (
              <div key={index} className="relative group">
                <img
                  src={photo}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-20 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload Button */}
        {photos.length < 5 && (
          <label className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
              {uploading ? 'hourglass_empty' : 'add_photo_alternate'}
            </span>
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
              {uploading ? 'Uploading...' : 'Add Photos'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Maximum 5 photos ({photos.length}/5)
        </p>
      </div>

      {/* Tips */}
      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
        <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-lg">lightbulb</span>
          Tips for a great review
        </h4>
        <ul className="text-xs text-blue-800 dark:text-blue-400 space-y-1">
          <li>• Be specific about what you liked or didn't like</li>
          <li>• Mention the service, quality, and atmosphere</li>
          <li>• Be honest and constructive</li>
          <li>• Add photos to help others</li>
        </ul>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || rating === 0 || review.trim().length < 10}
          className="flex-1 px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <span className="material-symbols-outlined animate-spin">refresh</span>
              Submitting...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined">send</span>
              Submit Review
            </>
          )}
        </button>
      </div>
    </form>
  );
}
