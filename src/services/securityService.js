/**
 * Security Service
 * 
 * Business logic for security operations (security questions, password reset)
 * 
 * @module services/securityService
 */

const { User, SecurityQuestion } = require('../models');
const { NotFoundError, ValidationError, UnauthorizedError } = require('../utils/errors');
const { hashPassword } = require('./authService');
const logger = require('../utils/logger');

/**
 * Setup security questions for a user
 * @param {String} userId - User ID
 * @param {Array} questionsData - Array of {question, answer}
 * @returns {Promise<Object>} Security questions record
 */
async function setupSecurityQuestions(userId, questionsData) {
  // Validate input
  if (!Array.isArray(questionsData) || questionsData.length < 2) {
    throw new ValidationError('At least 2 security questions required');
  }
  
  if (questionsData.length > 5) {
    throw new ValidationError('Maximum 5 security questions allowed');
  }
  
  // Validate each question
  for (const q of questionsData) {
    if (!q.question || !q.answer) {
      throw new ValidationError('Question and answer required for all entries');
    }
    if (q.answer.trim().length < 2) {
      throw new ValidationError('Answer must be at least 2 characters');
    }
  }
  
  // Check for duplicate questions
  const questions = questionsData.map(q => q.question);
  const uniqueQuestions = new Set(questions);
  if (uniqueQuestions.size !== questions.length) {
    throw new ValidationError('Duplicate questions not allowed');
  }
  
  // Hash answers
  const securityQuestion = new SecurityQuestion({ user: userId, questions: [] });
  
  for (const q of questionsData) {
    const hashedAnswer = await securityQuestion.hashAnswer(q.answer);
    securityQuestion.questions.push({
      question: q.question,
      answer: hashedAnswer
    });
  }
  
  // Save or update
  const existing = await SecurityQuestion.findOne({ user: userId });
  if (existing) {
    existing.questions = securityQuestion.questions;
    existing.updatedAt = new Date();
    await existing.save();
    logger.info('Security questions updated', { userId });
    return existing;
  } else {
    await securityQuestion.save();
    logger.info('Security questions created', { userId });
    return securityQuestion;
  }
}

/**
 * Get security questions for a user (without answers)
 * @param {String} userId - User ID
 * @returns {Promise<Array>} Array of questions
 */
async function getSecurityQuestions(userId) {
  const securityQuestion = await SecurityQuestion.findOne({ user: userId });
  
  if (!securityQuestion || securityQuestion.questions.length === 0) {
    throw new NotFoundError('No security questions set up');
  }
  
  // Return only questions, not answers
  return securityQuestion.questions.map(q => q.question);
}

/**
 * Get security questions by email (for password reset)
 * @param {String} email - User email
 * @returns {Promise<Object>} {userId, questions}
 */
async function getSecurityQuestionsByEmail(email) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  
  if (!user) {
    throw new NotFoundError('User not found');
  }
  
  const securityQuestion = await SecurityQuestion.findOne({ user: user._id });
  if (securityQuestion && securityQuestion.questions.length > 0) {
    return {
      userId: user._id,
      questions: securityQuestion.questions.map(q => q.question)
    };
  }

  // Fallback to legacy User.securityQuestions if SecurityQuestion collection has no doc yet
  if (Array.isArray(user.securityQuestions) && user.securityQuestions.length > 0) {
    return {
      userId: user._id,
      questions: user.securityQuestions.map(q => q.question)
    };
  }

  throw new NotFoundError('No security questions set up for this account');
}

/**
 * Verify security answers
 * @param {String} userId - User ID
 * @param {Array} answers - Array of answers
 * @returns {Promise<Boolean>} True if all answers correct
 */
async function verifySecurityAnswers(userId, answers) {
  const securityQuestion = await SecurityQuestion.findOne({ user: userId });
  
  if (securityQuestion && securityQuestion.questions.length > 0) {
    if (answers.length !== securityQuestion.questions.length) {
      throw new ValidationError('All questions must be answered');
    }
    for (let i = 0; i < answers.length; i++) {
      const isCorrect = await securityQuestion.verifyAnswer(i, answers[i]);
      if (!isCorrect) {
        logger.warn('Security answer verification failed', { userId, questionIndex: i });
        return false;
      }
    }
    logger.info('Security answers verified successfully', { userId });
    return true;
  }

  // Fallback to User.securityQuestions
  const user = await User.findById(userId).select('securityQuestions');
  if (!user || !Array.isArray(user.securityQuestions) || user.securityQuestions.length === 0) {
    throw new NotFoundError('No security questions found');
  }
  if (answers.length !== user.securityQuestions.length) {
    throw new ValidationError('All questions must be answered');
  }
  const bcrypt = require('bcrypt');
  for (let i = 0; i < answers.length; i++) {
    const isCorrect = await bcrypt.compare(
      String(answers[i] || '').toLowerCase().trim(),
      user.securityQuestions[i].answerHash
    );
    if (!isCorrect) {
      logger.warn('Security answer verification failed (legacy)', { userId, questionIndex: i });
      return false;
    }
  }
  return true;
}

/**
 * Reset password using security questions
 * @param {String} email - User email
 * @param {Array} answers - Array of answers
 * @param {String} newPassword - New password
 * @returns {Promise<void>}
 */
async function resetPasswordWithQuestions(email, answers, newPassword) {
  // Find user
  const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
  if (!user) {
    throw new NotFoundError('User not found');
  }
  
  // Verify answers
  const isVerified = await verifySecurityAnswers(user._id, answers);
  if (!isVerified) {
    throw new UnauthorizedError('Security answers incorrect');
  }
  
  // Validate new password
  const authService = require('./authService');
  const validation = authService.validatePasswordStrength(newPassword);
  if (!validation.isValid) {
    throw new ValidationError(validation.message);
  }
  
  // Update password (pre-save hook in User model hashes it)
  user.password = newPassword;
  await user.save();
  
  logger.info('Password reset via security questions', { userId: user._id });
}

/**
 * Check if user has security questions set up
 * @param {String} userId - User ID
 * @returns {Promise<Boolean>}
 */
async function hasSecurityQuestions(userId) {
  const securityQuestion = await SecurityQuestion.findOne({ user: userId });
  return securityQuestion && securityQuestion.questions.length > 0;
}

/**
 * Get predefined security questions list
 * @returns {Array<String>}
 */
function getPredefinedQuestions() {
  return SecurityQuestion.PREDEFINED_QUESTIONS;
}

module.exports = {
  setupSecurityQuestions,
  getSecurityQuestions,
  getSecurityQuestionsByEmail,
  verifySecurityAnswers,
  resetPasswordWithQuestions,
  hasSecurityQuestions,
  getPredefinedQuestions
};
