/**
 * Controllers Index
 * 
 * Central export point for all controllers
 * 
 * @module controllers
 */

const authController = require('./authController');
const userController = require('./userController');
const chatController = require('./chatController');
const messageController = require('./messageController');
const storyController = require('./storyController');

module.exports = {
    authController,
    userController,
    chatController,
    messageController,
    storyController
};
