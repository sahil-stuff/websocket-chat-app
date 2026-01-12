/**
 * Server Entry Point - Uses working index.js temporarily
 * 
 * This imports the working index.js server while we migrate
 * to the new architecture gradually.
 * 
 * @module server
 */

// For now, just use the working index.js
// We'll gradually migrate routes to src/ structure
const server = require('../index.js');

module.exports = server;
