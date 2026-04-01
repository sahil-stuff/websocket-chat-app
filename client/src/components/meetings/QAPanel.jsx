import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import meetingsAPI from '../../services/meetingsAPI';
import socketService from '../../services/socketService';
import toast from 'react-hot-toast';
import GlassModal from '../ui/GlassModal';
import { getAvatarUrl } from '../../utils/avatarUtils';

/**
 * Q&A Panel Component
 * Displays and manages questions in meetings
 */
const QAPanel = ({ meetingId, isHost, onClose }) => {
  const { user } = useSelector((state) => state.auth);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, answered, unanswered
  const [newQuestion, setNewQuestion] = useState('');
  const [answeringQuestion, setAnsweringQuestion] = useState(null);
  const [answerText, setAnswerText] = useState('');

  useEffect(() => {
    fetchQuestions();
    setupWebSocketListeners();

    return () => {
      const socket = socketService.getSocket();
      socket.off('meeting:question-submitted');
      socket.off('meeting:question-upvoted');
      socket.off('meeting:question-downvoted');
      socket.off('meeting:question-answered');
      socket.off('meeting:question-pinned');
    };
  }, [meetingId, filter]);

  const fetchQuestions = async () => {
    try {
      const response = await meetingsAPI.getQuestions(meetingId, filter);
      if (response.data?.success) {
        setQuestions(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
      toast.error('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocketListeners = () => {
    const socket = socketService.getSocket();

    socket.on('meeting:question-submitted', (data) => {
      if (data.meetingId === meetingId) {
        setQuestions(prev => [data.question, ...prev]);
        toast('New question submitted', { icon: '❓' });
      }
    });

    socket.on('meeting:question-upvoted', (data) => {
      updateQuestion(data.questionId, data.question);
    });

    socket.on('meeting:question-downvoted', (data) => {
      updateQuestion(data.questionId, data.question);
    });

    socket.on('meeting:question-answered', (data) => {
      updateQuestion(data.questionId, data.question);
      toast('Question answered', { icon: '✅' });
    });

    socket.on('meeting:question-pinned', (data) => {
      updateQuestion(data.questionId, data.question);
    });
  };

  const updateQuestion = (questionId, updatedQuestion) => {
    setQuestions(prev => prev.map(q => 
      q._id === questionId ? updatedQuestion : q
    ));
  };

  const handleSubmitQuestion = async () => {
    if (!newQuestion.trim()) {
      toast.error('Please enter a question');
      return;
    }

    try {
      const response = await meetingsAPI.submitQuestion(meetingId, newQuestion);
      if (response.data?.success) {
        toast.success('Question submitted');
        setNewQuestion('');
      }
    } catch (error) {
      console.error('Error submitting question:', error);
      toast.error(error.response?.data?.message || 'Failed to submit question');
    }
  };

  const handleUpvote = async (questionId) => {
    try {
      await meetingsAPI.upvoteQuestion(questionId);
    } catch (error) {
      console.error('Error upvoting:', error);
      toast.error('Failed to upvote');
    }
  };

  const handleDownvote = async (questionId) => {
    try {
      await meetingsAPI.downvoteQuestion(questionId);
    } catch (error) {
      console.error('Error downvoting:', error);
      toast.error('Failed to downvote');
    }
  };

  const handleAnswerQuestion = async (questionId) => {
    if (!answerText.trim()) {
      toast.error('Please enter an answer');
      return;
    }

    try {
      const response = await meetingsAPI.answerQuestion(questionId, answerText);
      if (response.data?.success) {
        toast.success('Answer posted');
        setAnsweringQuestion(null);
        setAnswerText('');
      }
    } catch (error) {
      console.error('Error answering question:', error);
      toast.error(error.response?.data?.message || 'Failed to answer');
    }
  };

  const handlePinQuestion = async (questionId) => {
    try {
      await meetingsAPI.pinQuestion(questionId);
    } catch (error) {
      console.error('Error pinning question:', error);
      toast.error('Failed to pin question');
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    try {
      await meetingsAPI.deleteQuestion(questionId);
      setQuestions(prev => prev.filter(q => q._id !== questionId));
      toast.success('Question deleted');
    } catch (error) {
      console.error('Error deleting question:', error);
      toast.error('Failed to delete question');
    }
  };

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      title="Q&A"
      size="lg"
    >
      <div className="space-y-4">
        {/* Submit Question Form */}
        <div className="p-4 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl space-y-3">
          <textarea
            placeholder="Ask a question..."
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            rows={3}
            maxLength={1000}
          />
          <button
            onClick={handleSubmitQuestion}
            className="w-full py-2 px-4 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white rounded-lg font-medium transition-all"
          >
            Submit Question
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2">
          {['all', 'unanswered', 'answered'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                filter === f
                  ? 'bg-purple-500 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Questions List */}
        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading questions...</div>
        ) : questions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            No questions yet. Be the first to ask!
          </div>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto">
            {questions.map((question) => (
              <QuestionCard
                key={question._id}
                question={question}
                userId={user._id}
                isHost={isHost}
                onUpvote={handleUpvote}
                onDownvote={handleDownvote}
                onAnswer={() => {
                  setAnsweringQuestion(question._id);
                  setAnswerText('');
                }}
                onPin={handlePinQuestion}
                onDelete={handleDeleteQuestion}
                isAnswering={answeringQuestion === question._id}
                answerText={answerText}
                setAnswerText={setAnswerText}
                handleSubmitAnswer={() => handleAnswerQuestion(question._id)}
                cancelAnswer={() => setAnsweringQuestion(null)}
              />
            ))}
          </div>
        )}
      </div>
    </GlassModal>
  );
};

/**
 * Question Card Component
 */
const QuestionCard = ({
  question,
  userId,
  isHost,
  onUpvote,
  onDownvote,
  onAnswer,
  onPin,
  onDelete,
  isAnswering,
  answerText,
  setAnswerText,
  handleSubmitAnswer,
  cancelAnswer
}) => {
  const hasUpvoted = question.upvotes.some(id => id.toString() === userId.toString());
  const hasDownvoted = question.downvotes.some(id => id.toString() === userId.toString());
  const voteScore = question.upvotes.length - question.downvotes.length;
  const isAsker = question.askedBy._id === userId;

  return (
    <div className="p-4 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl space-y-3">
      {/* Header */}
      <div className="flex items-start gap-3">
        <img
          src={getAvatarUrl(question.askedBy.avatar)}
          alt={question.askedBy.username}
          className="w-10 h-10 rounded-full"
        />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-white font-medium">{question.askedBy.username}</span>
            {question.isPinned && (
              <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded">
                📌 Pinned
              </span>
            )}
            {question.isAnswered && (
              <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">
                ✓ Answered
              </span>
            )}
          </div>
          <p className="text-white mt-1">{question.question}</p>
        </div>
      </div>

      {/* Answer */}
      {question.isAnswered && question.answer && (
        <div className="ml-13 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-purple-400 text-sm font-medium">
              {question.answeredBy?.username || 'Host'}
            </span>
          </div>
          <p className="text-gray-300 text-sm">{question.answer}</p>
        </div>
      )}

      {/* Answer Form (Host Only) */}
      {isAnswering && (
        <div className="ml-13 space-y-2">
          <textarea
            placeholder="Type your answer..."
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
            rows={3}
            maxLength={2000}
          />
          <div className="flex gap-2">
            <button
              onClick={handleSubmitAnswer}
              className="px-4 py-1.5 bg-purple-500 hover:bg-purple-600 text-white text-sm rounded-lg transition-all"
            >
              Post Answer
            </button>
            <button
              onClick={cancelAnswer}
              className="px-4 py-1.5 bg-white/5 hover:bg-white/10 text-white text-sm rounded-lg transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        {/* Vote Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onUpvote(question._id)}
            className={`p-1.5 rounded-lg transition-all ${
              hasUpvoted
                ? 'bg-purple-500/20 text-purple-400'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            ▲
          </button>
          <span className={`text-sm font-medium ${
            voteScore > 0 ? 'text-purple-400' : voteScore < 0 ? 'text-red-400' : 'text-gray-400'
          }`}>
            {voteScore}
          </span>
          <button
            onClick={() => onDownvote(question._id)}
            className={`p-1.5 rounded-lg transition-all ${
              hasDownvoted
                ? 'bg-red-500/20 text-red-400'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            ▼
          </button>
        </div>

        {/* Host Actions */}
        <div className="flex items-center gap-2">
          {isHost && !question.isAnswered && !isAnswering && (
            <button
              onClick={onAnswer}
              className="px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 text-sm rounded-lg transition-all"
            >
              Answer
            </button>
          )}
          {isHost && (
            <button
              onClick={() => onPin(question._id)}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-400 text-sm rounded-lg transition-all"
            >
              {question.isPinned ? 'Unpin' : 'Pin'}
            </button>
          )}
          {(isHost || isAsker) && (
            <button
              onClick={() => onDelete(question._id)}
              className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm rounded-lg transition-all"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default QAPanel;
