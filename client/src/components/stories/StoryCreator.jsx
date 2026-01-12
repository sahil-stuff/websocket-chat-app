import { useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import storyService from '../../services/storyService';

export default function StoryCreator({ onClose, onCreate }) {
  const { user } = useSelector((state) => state.auth);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [text, setText] = useState('');
  const [textPosition, setTextPosition] = useState({ x: 50, y: 50 });
  const [backgroundColor, setBackgroundColor] = useState('#000000');
  const [isTextMode, setIsTextMode] = useState(false);
  const [privacy, setPrivacy] = useState('public');
  const [isCreating, setIsCreating] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setMediaFile(file);
    const reader = new FileReader();

    reader.onloadend = () => {
      setMediaPreview(reader.result);
      if (file.type.startsWith('image/')) {
        setMediaType('image');
      } else if (file.type.startsWith('video/')) {
        setMediaType('video');
      }
    };

    reader.readAsDataURL(file);
  };

  const handleCreate = async () => {
    try {
      setIsCreating(true);
      
      const formData = new FormData();
      
      // Add media file if not text mode
      if (!isTextMode && mediaFile) {
        formData.append('media', mediaFile);
        formData.append('type', mediaType);
      } else {
        formData.append('type', 'text');
      }

      // Add content/caption
      if (text) {
        formData.append('content', text);
      }

      // Add privacy
      formData.append('privacy', privacy);

      // Add background color for text mode
      if (isTextMode) {
        formData.append('backgroundColor', backgroundColor);
      }

      // Create story via service
      const response = await storyService.createStory(formData);
      
      if (response.data.success && onCreate) {
        onCreate(response.data.story);
      }
      
      onClose();
    } catch (error) {
      console.error('Failed to create story:', error);
      alert(error.response?.data?.message || 'Failed to create story');
    } finally {
      setIsCreating(false);
    }
  };

  const bgColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
    '#F7B731', '#5F27CD', '#00D2D3', '#FF6348', '#1DD1A1',
    '#EE5A6F', '#C44569', '#FC427B', '#FC5C65', '#6A89CC',
  ];

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 text-white">
        <button
          onClick={onClose}
          className="hover:bg-white/20 rounded-full p-2"
          disabled={isCreating}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-lg font-semibold">Create Story</h2>
        <button
          onClick={handleCreate}
          disabled={(!mediaPreview && !isTextMode) || isCreating}
          className={`px-4 py-2 rounded-full font-medium ${
            (mediaPreview || isTextMode) && !isCreating
              ? 'bg-primary-600 hover:bg-primary-700'
              : 'bg-gray-600 cursor-not-allowed'
          }`}
        >
          {isCreating ? 'Creating...' : 'Share'}
        </button>
      </div>

      {/* Mode Selector */}
      <div className="flex justify-center space-x-4 p-4">
        <button
          onClick={() => setIsTextMode(false)}
          className={`px-4 py-2 rounded-full ${
            !isTextMode ? 'bg-white text-black' : 'bg-white/20 text-white'
          }`}
        >
          Media
        </button>
        <button
          onClick={() => setIsTextMode(true)}
          className={`px-4 py-2 rounded-full ${
            isTextMode ? 'bg-white text-black' : 'bg-white/20 text-white'
          }`}
        >
          Text
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex items-center justify-center p-4">
        {isTextMode ? (
          /* Text Mode */
          <div
            className="relative w-full max-w-lg aspect-[9/16] rounded-lg overflow-hidden"
            style={{ backgroundColor }}
          >
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your story..."
              className="w-full h-full p-8 bg-transparent text-white text-center text-2xl font-medium resize-none focus:outline-none"
              style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}
            />
          </div>
        ) : mediaPreview ? (
          /* Media Preview */
          <div className="relative w-full max-w-lg aspect-[9/16] bg-gray-900 rounded-lg overflow-hidden">
            {mediaType === 'image' ? (
              <img
                src={mediaPreview}
                alt="Story preview"
                className="w-full h-full object-contain"
              />
            ) : mediaType === 'video' ? (
              <video
                src={mediaPreview}
                className="w-full h-full object-contain"
                controls
              />
            ) : null}

            {/* Text Overlay */}
            {text && (
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{ top: `${textPosition.y}%`, transform: 'translateY(-50%)' }}
              >
                <p
                  className="text-white text-xl font-medium px-4 text-center"
                  style={{ textShadow: '0 0 10px rgba(0,0,0,0.8)' }}
                >
                  {text}
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Upload Prompt */
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-full max-w-lg aspect-[9/16] border-2 border-dashed border-white/50 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-white transition-colors"
          >
            <svg className="w-16 h-16 text-white mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <p className="text-white text-lg font-medium">Add Photo or Video</p>
            <p className="text-white/60 text-sm mt-2">Click to upload</p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Tools */}
      <div className="p-4 space-y-4">
        {/* Background Color Picker (Text Mode) */}
        {isTextMode && (
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {bgColors.map((color) => (
              <button
                key={color}
                onClick={() => setBackgroundColor(color)}
                className={`w-10 h-10 rounded-full flex-shrink-0 ${
                  backgroundColor === color ? 'ring-4 ring-white' : ''
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        )}

        {/* Text Input */}
        {!isTextMode && (
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add text..."
            className="w-full px-4 py-3 bg-white/20 text-white placeholder-white/60 rounded-full focus:outline-none focus:bg-white/30"
          />
        )}

        {/* Privacy Selector */}
        <div className="flex items-center justify-between bg-white/10 rounded-lg p-3">
          <span className="text-white font-medium">Story visible to</span>
          <select
            value={privacy}
            onChange={(e) => setPrivacy(e.target.value)}
            className="bg-white/20 text-white px-4 py-2 rounded-full focus:outline-none"
          >
            <option value="public" className="text-black">Public</option>
            <option value="friends" className="text-black">Friends</option>
            <option value="close_friends" className="text-black">Close Friends</option>
          </select>
        </div>
      </div>
    </div>
  );
}
