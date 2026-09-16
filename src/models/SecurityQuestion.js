/**
 * Security Question Model
 * 
 * Stores user security questions and hashed answers for password recovery
 * 
 * @module models/SecurityQuestion
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const securityQuestionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  questions: [{
    question: {
      type: String,
      required: true
    },
    answer: {
      type: String,
      required: true // Stored as hashed value
    }
  }],
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Predefined security questions
securityQuestionSchema.statics.PREDEFINED_QUESTIONS = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your elementary school?",
  "What is your favorite book?",
  "What was your childhood nickname?",
  "What is the name of your favorite teacher?",
  "What street did you grow up on?",
  "What is your favorite movie?",
  "What was the make of your first car?"
];

// Hash answer before saving
securityQuestionSchema.methods.hashAnswer = async function(answer) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(answer.toLowerCase().trim(), salt);
};

// Verify answer
securityQuestionSchema.methods.verifyAnswer = async function(questionIndex, answer) {
  if (!this.questions[questionIndex] || !answer || !this.questions[questionIndex].answer) {
    return false;
  }
  const ansStr = String(answer).toLowerCase().trim();
  const hashStr = String(this.questions[questionIndex].answer);
  if (!hashStr.startsWith('$2')) {
    return ansStr === hashStr.toLowerCase().trim();
  }
  try {
    return await bcrypt.compare(ansStr, hashStr);
  } catch (err) {
    return false;
  }
};

// Index
securityQuestionSchema.index({ user: 1 });

module.exports = mongoose.model('SecurityQuestion', securityQuestionSchema);
