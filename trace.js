const Module = require('module');
const originalRequire = Module.prototype.require;
Module.prototype.require = function(path) {
  if (path.includes('voiceChannelHandlers')) console.log('Requiring handlers from', this.filename);
  if (path.includes('voiceChannelService')) console.log('Requiring service from', this.filename);
  return originalRequire.apply(this, arguments);
};
require('./index.js');
