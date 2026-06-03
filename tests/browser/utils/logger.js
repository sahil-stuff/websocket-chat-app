/**
 * Logger Utility
 * Handles logging for test execution
 */

const fs = require('fs');
const path = require('path');
const config = require('../config/test-config');

class Logger {
  constructor() {
    this.logFile = config.logging.file;
    this.logLevel = config.logging.level;
    this.consoleEnabled = config.logging.console;
    
    // Ensure log directory exists
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    // Clear previous log file
    if (fs.existsSync(this.logFile)) {
      fs.unlinkSync(this.logFile);
    }
    
    this.levels = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
    };
  }

  shouldLog(level) {
    return this.levels[level] >= this.levels[this.logLevel];
  }

  formatMessage(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const levelStr = level.toUpperCase().padEnd(5);
    let msg = `[${timestamp}] [${levelStr}] ${message}`;
    
    if (data) {
      if (data instanceof Error) {
        msg += `\n  Error: ${data.message}\n  Stack: ${data.stack}`;
      } else if (typeof data === 'object') {
        msg += `\n  Data: ${JSON.stringify(data, null, 2)}`;
      } else {
        msg += `\n  Data: ${data}`;
      }
    }
    
    return msg;
  }

  writeToFile(message) {
    try {
      fs.appendFileSync(this.logFile, message + '\n');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  log(level, message, data = null) {
    if (!this.shouldLog(level)) return;
    
    const formattedMessage = this.formatMessage(level, message, data);
    
    // Write to file
    this.writeToFile(formattedMessage);
    
    // Write to console
    if (this.consoleEnabled) {
      const colors = {
        debug: '\x1b[36m', // Cyan
        info: '\x1b[32m',  // Green
        warn: '\x1b[33m',  // Yellow
        error: '\x1b[31m', // Red
      };
      
      const reset = '\x1b[0m';
      const color = colors[level] || '';
      
      console.log(`${color}${formattedMessage}${reset}`);
    }
  }

  debug(message, data = null) {
    this.log('debug', message, data);
  }

  info(message, data = null) {
    this.log('info', message, data);
  }

  warn(message, data = null) {
    this.log('warn', message, data);
  }

  error(message, data = null) {
    this.log('error', message, data);
  }

  section(title) {
    const separator = '='.repeat(80);
    this.info(`\n${separator}\n${title}\n${separator}`);
  }

  subsection(title) {
    const separator = '-'.repeat(80);
    this.info(`\n${separator}\n${title}\n${separator}`);
  }
}

module.exports = new Logger();
