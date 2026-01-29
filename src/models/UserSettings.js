/**
 * User Settings Model
 * 
 * Stores user preferences and settings
 * 
 * @module models/UserSettings
 */

const mongoose = require('mongoose');

const userSettingsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Appearance Settings
  appearance: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system'
    },
    language: {
      type: String,
      default: 'en'
    },
    fontSize: {
      type: String,
      enum: ['small', 'medium', 'large'],
      default: 'medium'
    }
  },
  
  // Privacy Settings
  privacy: {
    profileVisibility: {
      type: String,
      enum: ['public', 'friends', 'private'],
      default: 'public'
    },
    whoCanMessageYou: {
      type: String,
      enum: ['everyone', 'friends', 'nobody'],
      default: 'everyone'
    },
    showOnlineStatus: {
      type: Boolean,
      default: true
    },
    showLastSeen: {
      type: Boolean,
      default: true
    },
    showMessagePreview: {
      type: Boolean,
      default: true
    },
    allowTagging: {
      type: Boolean,
      default: true
    },
    showLocation: {
      type: Boolean,
      default: false
    }
  },
  
  // Notification Settings
  notifications: {
    email: {
      enabled: {
        type: Boolean,
        default: true
      },
      messages: {
        type: Boolean,
        default: true
      },
      friendRequests: {
        type: Boolean,
        default: true
      },
      mentions: {
        type: Boolean,
        default: true
      },
      groupInvites: {
        type: Boolean,
        default: true
      }
    },
    push: {
      enabled: {
        type: Boolean,
        default: true
      },
      messages: {
        type: Boolean,
        default: true
      },
      friendRequests: {
        type: Boolean,
        default: true
      },
      mentions: {
        type: Boolean,
        default: true
      },
      calls: {
        type: Boolean,
        default: true
      }
    },
    inApp: {
      sound: {
        type: Boolean,
        default: true
      },
      desktop: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Account Settings (stored in User model, but tracked here for updates)
  lastAccountUpdate: {
    type: Date,
    default: null
  }
  
}, {
  timestamps: true
});

// Indexes
userSettingsSchema.index({ user: 1 });

// Static method to get or create settings for a user
userSettingsSchema.statics.getOrCreate = async function(userId) {
  let settings = await this.findOne({ user: userId });
  
  if (!settings) {
    settings = await this.create({ user: userId });
  }
  
  return settings;
};

module.exports = mongoose.model('UserSettings', userSettingsSchema);
