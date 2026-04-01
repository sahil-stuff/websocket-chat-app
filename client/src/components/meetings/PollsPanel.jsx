import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import meetingsAPI from '../../services/meetingsAPI';
import socketService from '../../services/socketService';
import toast from 'react-hot-toast';
import GlassModal from '../ui/GlassModal';

/**
 * Polls Panel Component
 * Displays and manages polls in meetings
 */
const PollsPanel = ({ meetingId, isHost, onClose }) => {
  const { user } = useSelector((state) => state.auth);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [newPoll, setNewPoll] = useState({
    question: '',
    options: ['', ''],
    isAnonymous: false
  });

  useEffect(() => {
    fetchPolls();
    setupWebSocketListeners();

    return () => {
      const socket = socketService.getSocket();
      socket.off('meeting:poll-created');
      socket.off('meeting:poll-voted');
      socket.off('meeting:poll-ended');
    };
  }, [meetingId]);

  const fetchPolls = async () => {
    try {
      const response = await meetingsAPI.getPolls(meetingId);
      if (response.data?.success) {
        setPolls(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching polls:', error);
      toast.error('Failed to load polls');
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocketListeners = () => {
    const socket = socketService.getSocket();

    socket.on('meeting:poll-created', (data) => {
      if (data.meetingId === meetingId) {
        setPolls(prev => [data.poll, ...prev]);
        toast('New poll created', { icon: '📊' });
      }
    });

    socket.on('meeting:poll-voted', (data) => {
      if (data.poll.meetingId === meetingId) {
        setPolls(prev => prev.map(p => 
          p._id === data.pollId ? data.poll : p
        ));
      }
    });

    socket.on('meeting:poll-ended', (data) => {
      if (data.poll.meetingId === meetingId) {
        setPolls(prev => prev.map(p => 
          p._id === data.pollId ? data.poll : p
        ));
        toast('Poll ended', { icon: '🏁' });
      }
    });
  };

  const handleCreatePoll = async () => {
    try {
      // Validation
      if (!newPoll.question.trim()) {
        toast.error('Please enter a question');
        return;
      }

      const validOptions = newPoll.options.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        toast.error('Please provide at least 2 options');
        return;
      }

      const response = await meetingsAPI.createPoll(meetingId, {
        question: newPoll.question,
        options: validOptions,
        isAnonymous: newPoll.isAnonymous
      });

      if (response.data?.success) {
        toast.success('Poll created');
        setShowCreatePoll(false);
        setNewPoll({ question: '', options: ['', ''], isAnonymous: false });
      }
    } catch (error) {
      console.error('Error creating poll:', error);
      toast.error(error.response?.data?.message || 'Failed to create poll');
    }
  };

  const handleVote = async (pollId, optionIndex) => {
    try {
      const response = await meetingsAPI.votePoll(pollId, optionIndex);
      if (response.data?.success) {
        toast.success('Vote recorded');
      }
    } catch (error) {
      console.error('Error voting:', error);
      toast.error(error.response?.data?.message || 'Failed to vote');
    }
  };

  const handleEndPoll = async (pollId) => {
    try {
      const response = await meetingsAPI.endPoll(pollId);
      if (response.data?.success) {
        toast.success('Poll ended');
      }
    } catch (error) {
      console.error('Error ending poll:', error);
      toast.error(error.response?.data?.message || 'Failed to end poll');
    }
  };

  const addOption = () => {
    if (newPoll.options.length < 10) {
      setNewPoll(prev => ({
        ...prev,
        options: [...prev.options, '']
      }));
    }
  };

  const removeOption = (index) => {
    if (newPoll.options.length > 2) {
      setNewPoll(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }));
    }
  };

  const updateOption = (index, value) => {
    setNewPoll(prev => ({
      ...prev,
      options: prev.options.map((opt, i) => i === index ? value : opt)
    }));
  };

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      title="Polls"
      size="lg"
    >
      <div className="space-y-4">
        {/* Create Poll Button (Host Only) */}
        {isHost && !showCreatePoll && (
          <button
            onClick={() => setShowCreatePoll(true)}
            className="w-full py-3 px-4 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white rounded-xl font-medium transition-all"
          >
            + Create Poll
          </button>
        )}

        {/* Create Poll Form */}
        {showCreatePoll && (
          <div className="p-4 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl space-y-4">
            <input
              type="text"
              placeholder="Enter your question..."
              value={newPoll.question}
              onChange={(e) => setNewPoll(prev => ({ ...prev, question: e.target.value }))}
              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              maxLength={500}
            />

            <div className="space-y-2">
              {newPoll.options.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    maxLength={200}
                  />
                  {newPoll.options.length > 2 && (
                    <button
                      onClick={() => removeOption(index)}
                      className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            {newPoll.options.length < 10 && (
              <button
                onClick={addOption}
                className="text-purple-400 hover:text-purple-300 text-sm"
              >
                + Add Option
              </button>
            )}

            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={newPoll.isAnonymous}
                onChange={(e) => setNewPoll(prev => ({ ...prev, isAnonymous: e.target.checked }))}
                className="rounded"
              />
              Anonymous voting
            </label>

            <div className="flex gap-2">
              <button
                onClick={handleCreatePoll}
                className="flex-1 py-2 px-4 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-all"
              >
                Create Poll
              </button>
              <button
                onClick={() => {
                  setShowCreatePoll(false);
                  setNewPoll({ question: '', options: ['', ''], isAnonymous: false });
                }}
                className="flex-1 py-2 px-4 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Polls List */}
        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading polls...</div>
        ) : polls.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            No polls yet. {isHost && 'Create one to get started!'}
          </div>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto">
            {polls.map((poll) => (
              <PollCard
                key={poll._id}
                poll={poll}
                userId={user._id}
                isHost={isHost}
                onVote={handleVote}
                onEnd={handleEndPoll}
              />
            ))}
          </div>
        )}
      </div>
    </GlassModal>
  );
};

/**
 * Poll Card Component
 */
const PollCard = ({ poll, userId, isHost, onVote, onEnd }) => {
  const hasVoted = poll.options.some(opt => 
    opt.votes.some(vote => vote.toString() === userId.toString())
  );
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes.length, 0);

  return (
    <div className="p-4 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl space-y-3">
      {/* Question */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-white font-medium">{poll.question}</h3>
        {!poll.isActive && (
          <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded">
            Ended
          </span>
        )}
      </div>

      {/* Options */}
      <div className="space-y-2">
        {poll.options.map((option, index) => {
          const percentage = totalVotes > 0 
            ? Math.round((option.votes.length / totalVotes) * 100) 
            : 0;
          const userVoted = option.votes.some(vote => vote.toString() === userId.toString());

          return (
            <button
              key={index}
              onClick={() => poll.isActive && !hasVoted && onVote(poll._id, index)}
              disabled={!poll.isActive || hasVoted}
              className={`w-full text-left p-3 rounded-lg transition-all relative overflow-hidden ${
                poll.isActive && !hasVoted
                  ? 'hover:bg-white/10 cursor-pointer'
                  : 'cursor-default'
              } ${userVoted ? 'ring-2 ring-purple-500' : ''}`}
            >
              {/* Progress bar */}
              <div
                className="absolute inset-0 bg-purple-500/20"
                style={{ width: `${percentage}%` }}
              />

              {/* Content */}
              <div className="relative flex items-center justify-between">
                <span className="text-white">{option.text}</span>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm">{option.votes.length}</span>
                  <span className="text-gray-400 text-sm font-medium">{percentage}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-sm text-gray-400">
        <span>{totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}</span>
        {isHost && poll.isActive && (
          <button
            onClick={() => onEnd(poll._id)}
            className="text-red-400 hover:text-red-300"
          >
            End Poll
          </button>
        )}
      </div>
    </div>
  );
};

export default PollsPanel;
