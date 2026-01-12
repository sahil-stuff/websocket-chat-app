import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchStories } from '../store/slices/storySlice';
import StoryRing from '../components/stories/StoryRing';
import StoryViewer from '../components/stories/StoryViewer';
import StoryCreator from '../components/stories/StoryCreator';

export default function Stories() {
  const dispatch = useDispatch();
  const { stories, loading, error } = useSelector((state) => state.story);
  const { user } = useSelector((state) => state.auth);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0);

  useEffect(() => {
    // Fetch stories on mount
    dispatch(fetchStories());
  }, [dispatch]);

  // Add user's create story placeholder if they don't have one
  const displayStories = [
    {
      _id: 'create',
      user: {
        _id: user?._id,
        name: user?.name,
        avatar: user?.avatar,
      },
      slides: [],
      isFirst: true,
      createdAt: new Date(),
    },
    ...(stories || []),
  ];

  const handleStoryClick = (index) => {
    if (index === 0) {
      // First story is always the create button
      setCreatorOpen(true);
    } else {
      setSelectedStoryIndex(index);
      setViewerOpen(true);
    }
  };

  const handleCreateStory = (newStory) => {
    // Story already dispatched in StoryCreator, just close modal
    setCreatorOpen(false);
    // Refresh stories
    dispatch(fetchStories());
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button onClick={() => dispatch(fetchStories())} className="btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Stories</h1>
        <button
          onClick={() => setCreatorOpen(true)}
          className="btn-primary flex items-center"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create Story
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
          {displayStories.map((story, index) => (
            <StoryRing
              key={story._id}
              story={story}
              onClick={() => handleStoryClick(index)}
            />
          ))}
        </div>
      )}

      {viewerOpen && (
        <StoryViewer
          stories={displayStories.filter(s => s.slides?.length > 0)}
          initialIndex={selectedStoryIndex}
          onClose={() => setViewerOpen(false)}
        />
      )}

      {creatorOpen && (
        <StoryCreator
          onClose={() => setCreatorOpen(false)}
          onCreate={handleCreateStory}
        />
      )}
    </div>
  );
}
