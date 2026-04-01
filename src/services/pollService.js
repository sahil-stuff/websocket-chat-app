const { Poll, VoiceChannel } = require('../models');
const logger = require('../utils/logger');

/**
 * Poll Service
 * Handles poll creation, voting, and results
 */
class PollService {
  /**
   * Create a new poll
   */
  async createPoll(meetingId, userId, pollData) {
    try {
      // Verify meeting exists and populate creator
      const meeting = await VoiceChannel.findById(meetingId).populate('creator', '_id');
      if (!meeting) {
        throw new Error('Meeting not found');
      }

      // Verify user is host/owner or moderator
      const participant = meeting.participants.find(p => {
        if (!p || !p.user) return false;
        const participantUserId = p.user._id || p.user;
        if (!participantUserId) return false;
        try {
          return participantUserId.toString() === userId.toString();
        } catch (err) {
          return false;
        }
      });
      
      // Allow creator to create polls even if not in participants list yet
      const creatorId = meeting.creator?._id || meeting.creator;
      const isCreator = creatorId && creatorId.toString() === userId.toString();
      
      if (!isCreator && (!participant || !['owner', 'moderator'].includes(participant.role))) {
        throw new Error('Only hosts can create polls');
      }

      // Validate options
      if (!pollData.options || pollData.options.length < 2) {
        throw new Error('Poll must have at least 2 options');
      }
      if (pollData.options.length > 10) {
        throw new Error('Poll cannot have more than 10 options');
      }

      // Create poll
      const poll = new Poll({
        meetingId,
        createdBy: userId,
        question: pollData.question,
        options: pollData.options.map(text => ({ text, votes: [] })),
        isAnonymous: pollData.isAnonymous || false
      });

      await poll.save();

      logger.info('Poll created', { pollId: poll._id, meetingId, userId });
      return poll;
    } catch (error) {
      logger.error('Error creating poll', { error: error.message, meetingId, userId });
      throw error;
    }
  }

  /**
   * Get all polls for a meeting
   */
  async getPolls(meetingId, includeInactive = false) {
    try {
      const query = { meetingId };
      if (!includeInactive) {
        query.isActive = true;
      }

      const polls = await Poll.find(query)
        .populate('createdBy', 'username avatar')
        .sort({ createdAt: -1 });

      return polls;
    } catch (error) {
      logger.error('Error fetching polls', { error: error.message, meetingId });
      throw error;
    }
  }

  /**
   * Vote on a poll
   */
  async vote(pollId, userId, optionIndex) {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll) {
        throw new Error('Poll not found');
      }

      if (!poll.isActive) {
        throw new Error('Poll has ended');
      }

      // Check if user already voted
      if (poll.hasUserVoted(userId)) {
        throw new Error('You have already voted on this poll');
      }

      // Validate option index
      if (optionIndex < 0 || optionIndex >= poll.options.length) {
        throw new Error('Invalid option');
      }

      // Add vote
      poll.options[optionIndex].votes.push(userId);
      await poll.save();

      logger.info('Poll vote recorded', { pollId, userId, optionIndex });
      return poll;
    } catch (error) {
      logger.error('Error voting on poll', { error: error.message, pollId, userId });
      throw error;
    }
  }

  /**
   * End a poll
   */
  async endPoll(pollId, userId) {
    try {
      const poll = await Poll.findById(pollId).populate('meetingId');
      if (!poll) {
        throw new Error('Poll not found');
      }

      // Verify user is host or poll creator
      const meeting = poll.meetingId;
      const participant = meeting.participants.find(
        p => p.user && (p.user._id || p.user).toString() === userId.toString()
      );
      
      const isHost = participant && ['owner', 'moderator'].includes(participant.role);
      const isCreator = poll.createdBy.toString() === userId.toString();
      const isMeetingCreator = meeting.creator && meeting.creator.toString() === userId.toString();

      if (!isHost && !isCreator && !isMeetingCreator) {
        throw new Error('Only hosts or poll creator can end polls');
      }

      poll.isActive = false;
      poll.endedAt = new Date();
      await poll.save();

      logger.info('Poll ended', { pollId, userId });
      return poll;
    } catch (error) {
      logger.error('Error ending poll', { error: error.message, pollId, userId });
      throw error;
    }
  }

  /**
   * Get poll results
   */
  async getPollResults(pollId) {
    try {
      const poll = await Poll.findById(pollId)
        .populate('createdBy', 'username avatar')
        .populate('options.votes', 'username avatar');

      if (!poll) {
        throw new Error('Poll not found');
      }

      return {
        poll,
        results: poll.getResults(),
        totalVotes: poll.totalVotes
      };
    } catch (error) {
      logger.error('Error fetching poll results', { error: error.message, pollId });
      throw error;
    }
  }

  /**
   * Delete a poll
   */
  async deletePoll(pollId, userId) {
    try {
      const poll = await Poll.findById(pollId).populate('meetingId');
      if (!poll) {
        throw new Error('Poll not found');
      }

      // Verify user is host or poll creator
      const meeting = poll.meetingId;
      const participant = meeting.participants.find(
        p => p.user && (p.user._id || p.user).toString() === userId.toString()
      );
      
      const isHost = participant && ['owner', 'moderator'].includes(participant.role);
      const isCreator = poll.createdBy.toString() === userId.toString();
      const isMeetingCreator = meeting.creator && meeting.creator.toString() === userId.toString();

      if (!isHost && !isCreator && !isMeetingCreator) {
        throw new Error('Only hosts or poll creator can delete polls');
      }

      await Poll.findByIdAndDelete(pollId);

      logger.info('Poll deleted', { pollId, userId });
      return { success: true };
    } catch (error) {
      logger.error('Error deleting poll', { error: error.message, pollId, userId });
      throw error;
    }
  }
}

module.exports = new PollService();
