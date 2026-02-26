/**
 * LocationAnalytics Model
 * 
 * Stores daily analytics for location-based activities
 * 
 * @module models/LocationAnalytics
 * @requires mongoose
 */

const mongoose = require('mongoose');

const locationAnalyticsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  // Discovery stats
  discoveryViews: {
    type: Number,
    default: 0
  },
  
  discoveryLikes: {
    type: Number,
    default: 0
  },
  
  discoveryMatches: {
    type: Number,
    default: 0
  },
  
  // Location stats
  locationsVisited: {
    type: Number,
    default: 0
  },
  
  distanceTraveled: {
    type: Number,
    default: 0 // meters
  },
  
  // Business interactions
  businessesViewed: {
    type: Number,
    default: 0
  },
  
  promotionsViewed: {
    type: Number,
    default: 0
  },
  
  promotionsRedeemed: {
    type: Number,
    default: 0
  },
  
  // Event interactions
  eventsViewed: {
    type: Number,
    default: 0
  },
  
  eventsAttended: {
    type: Number,
    default: 0
  },
  
  // Geofence events
  geofencesEntered: {
    type: Number,
    default: 0
  },
  
  geofencesExited: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
locationAnalyticsSchema.index({ user: 1, date: -1 });
locationAnalyticsSchema.index({ date: -1 });

// Ensure one record per user per day
locationAnalyticsSchema.index({ user: 1, date: 1 }, { unique: true });

// Static method to get or create today's analytics
locationAnalyticsSchema.statics.getTodayAnalytics = async function(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let analytics = await this.findOne({ user: userId, date: today });
  
  if (!analytics) {
    analytics = await this.create({ user: userId, date: today });
  }
  
  return analytics;
};

// Static method to increment a metric
locationAnalyticsSchema.statics.incrementMetric = async function(userId, metric, value = 1) {
  const analytics = await this.getTodayAnalytics(userId);
  analytics[metric] += value;
  await analytics.save();
  return analytics;
};

// Static method to get user analytics for date range
locationAnalyticsSchema.statics.getUserAnalytics = function(userId, startDate, endDate) {
  return this.find({
    user: userId,
    date: {
      $gte: startDate,
      $lte: endDate
    }
  }).sort({ date: 1 });
};

const LocationAnalytics = mongoose.model('LocationAnalytics', locationAnalyticsSchema);

module.exports = LocationAnalytics;
