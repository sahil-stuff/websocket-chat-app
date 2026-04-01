const { Question, VoiceChannel } = require('../models');
const logger = require('../utils/logger');

/**
 * Question Service
 * Handles Q&A functionality for meetings
 */
class QuestionService {
  /**
   * Submit a question
   */
  async submitQuestion(meetingId, userId, questionText) {
    try {
      // Verify meeting exists
      const meeting = await VoiceChannel.findById(meetingId);
      if (!meeting) {
        throw new Error('Meeting not found');
      }

      // Verify user is participant
      const isParticipant = meeting.participants.some(
        p => p.user && (p.user._id || p.user).toString() === userId.toString()
      );
      
      // Also allow meeting creator
      const isCreator = meeting.creator && meeting.creator.toString() === userId.toString();
      
      if (!isParticipant && !isCreator) {
        throw new Error('Only participants can submit questions');
      }

      // Create question
      const question = new Question({
        meetingId,
        askedBy: userId,
        question: questionText
      });

      await question.save();
      await question.populate('askedBy', 'username avatar');

      logger.info('Question submitted', { questionId: question._id, meetingId, userId });
      return question;
    } catch (error) {
      logger.error('Error submitting question', { error: error.message, meetingId, userId });
      throw error;
    }
  }

  /**
   * Get questions for a meeting
   */
  async getQuestions(meetingId, filter = 'all') {
    try {
      const query = { meetingId };

      // Apply filter
      if (filter === 'answered') {
        query.isAnswered = true;
      } else if (filter === 'unanswered') {
        query.isAnswered = false;
      }

      const questions = await Question.find(query)
        .populate('askedBy', 'username avatar')
        .populate('answeredBy', 'username avatar')
        .sort({ isPinned: -1, createdAt: -1 });

      // Sort by vote score within pinned/unpinned groups
      const sortedQuestions = questions.sort((a, b) => {
        if (a.isPinned !== b.isPinned) {
          return b.isPinned - a.isPinned;
        }
        return b.voteScore - a.voteScore;
      });

      return sortedQuestions;
    } catch (error) {
      logger.error('Error fetching questions', { error: error.message, meetingId });
      throw error;
    }
  }

  /**
   * Upvote a question
   */
  async upvoteQuestion(questionId, userId) {
    try {
      const question = await Question.findById(questionId);
      if (!question) {
        throw new Error('Question not found');
      }

      // Remove from downvotes if present
      question.downvotes = question.downvotes.filter(
        id => id.toString() !== userId.toString()
      );

      // Toggle upvote
      if (question.hasUserUpvoted(userId)) {
        question.upvotes = question.upvotes.filter(
          id => id.toString() !== userId.toString()
        );
      } else {
        question.upvotes.push(userId);
      }

      await question.save();
      await question.populate('askedBy', 'username avatar');

      logger.info('Question upvoted', { questionId, userId });
      return question;
    } catch (error) {
      logger.error('Error upvoting question', { error: error.message, questionId, userId });
      throw error;
    }
  }

  /**
   * Downvote a question
   */
  async downvoteQuestion(questionId, userId) {
    try {
      const question = await Question.findById(questionId);
      if (!question) {
        throw new Error('Question not found');
      }

      // Remove from upvotes if present
      question.upvotes = question.upvotes.filter(
        id => id.toString() !== userId.toString()
      );

      // Toggle downvote
      if (question.hasUserDownvoted(userId)) {
        question.downvotes = question.downvotes.filter(
          id => id.toString() !== userId.toString()
        );
      } else {
        question.downvotes.push(userId);
      }

      await question.save();
      await question.populate('askedBy', 'username avatar');

      logger.info('Question downvoted', { questionId, userId });
      return question;
    } catch (error) {
      logger.error('Error downvoting question', { error: error.message, questionId, userId });
      throw error;
    }
  }

  /**
   * Answer a question
   */
  async answerQuestion(questionId, userId, answerText) {
    try {
      const question = await Question.findById(questionId).populate('meetingId');
      if (!question) {
        throw new Error('Question not found');
      }

      // Verify user is host or co-host
      const meeting = question.meetingId;
      const participant = meeting.participants.find(
        p => p.user && (p.user._id || p.user).toString() === userId.toString()
      );

      const isHost = participant && ['owner', 'moderator'].includes(participant.role);
      const isCreator = meeting.creator && meeting.creator.toString() === userId.toString();

      if (!isHost && !isCreator) {
        throw new Error('Only hosts can answer questions');
      }

      question.answer = answerText;
      question.answeredBy = userId;
      question.answeredAt = new Date();
      question.isAnswered = true;

      await question.save();
      await question.populate('askedBy', 'username avatar');
      await question.populate('answeredBy', 'username avatar');

      logger.info('Question answered', { questionId, userId });
      return question;
    } catch (error) {
      logger.error('Error answering question', { error: error.message, questionId, userId });
      throw error;
    }
  }

  /**
   * Pin/unpin a question
   */
  async pinQuestion(questionId, userId) {
    try {
      const question = await Question.findById(questionId).populate('meetingId');
      if (!question) {
        throw new Error('Question not found');
      }

      // Verify user is host or co-host
      const meeting = question.meetingId;
      const participant = meeting.participants.find(
        p => p.user && (p.user._id || p.user).toString() === userId.toString()
      );

      const isHost = participant && ['owner', 'moderator'].includes(participant.role);
      const isCreator = meeting.creator && meeting.creator.toString() === userId.toString();

      if (!isHost && !isCreator) {
        throw new Error('Only hosts can pin questions');
      }

      question.isPinned = !question.isPinned;
      await question.save();
      await question.populate('askedBy', 'username avatar');

      logger.info('Question pin toggled', { questionId, userId, isPinned: question.isPinned });
      return question;
    } catch (error) {
      logger.error('Error pinning question', { error: error.message, questionId, userId });
      throw error;
    }
  }

  /**
   * Delete a question
   */
  async deleteQuestion(questionId, userId) {
    try {
      const question = await Question.findById(questionId).populate('meetingId');
      if (!question) {
        throw new Error('Question not found');
      }

      // Verify user is host or question asker
      const meeting = question.meetingId;
      const participant = meeting.participants.find(
        p => p.user && (p.user._id || p.user).toString() === userId.toString()
      );
      
      const isHost = participant && ['owner', 'moderator'].includes(participant.role);
      const isCreator = meeting.creator && meeting.creator.toString() === userId.toString();
      const isAsker = question.askedBy.toString() === userId.toString();

      if (!isHost && !isCreator && !isAsker) {
        throw new Error('Only hosts or question asker can delete questions');
      }

      await Question.findByIdAndDelete(questionId);

      logger.info('Question deleted', { questionId, userId });
      return { success: true };
    } catch (error) {
      logger.error('Error deleting question', { error: error.message, questionId, userId });
      throw error;
    }
  }
}

module.exports = new QuestionService();
