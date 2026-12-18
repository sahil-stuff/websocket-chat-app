/**
 * Event Model
 * 
 * Stores events and activities with location
 * 
 * @module models/Event
 * @requires mongoose
 */

const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    index: true
  },
  
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 2000
  },
  
  category: {
    type: String,
    required: true,
    enum: [
      'social', 'sports', 'music', 'art', 'food', 'tech',
      'business', 'education', 'health', 'other'
    ],
    index: true
  },
  
  // Location
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    formatted: String
  },
  
  venue: String,
  
  // Date & time
  startDate: {
    type: Date,
    required: true,
    index: true
  },
  
  endDate: {
    type: Date,
    required: true
  },
  
  // Capacity
  capacity: {
    type: Number,
    min: 1
  },
  
  // Pricing
  isFree: {
    type: Boolean,
    default: true
  },
  
  ticketPrice: {
    type: Number,
    min: 0
  },
  
  currency: {
    type: String,
    default: 'USD'
  },
  
  // Media
  coverImage: String,
  photos: [String],
  
  // RSVPs
  attendeeCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  interestedCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  isCancelled: {
    type: Boolean,
    default: false
  },
  
  cancelledAt: Date,
  cancelReason: String
}, {
  timestamps: true
});

// Indexes
eventSchema.index({ location: '2dsphere' });
eventSchema.index({ 'location.coordinates': '2dsphere' });
eventSchema.index({ category: 1, startDate: 1, isActive: 1 });
eventSchema.index({ organizer: 1, isActive: 1 });
eventSchema.index({ startDate: 1, endDate: 1 });

// Check if event is upcoming
eventSchema.methods.isUpcoming = function() {
  return new Date() < this.startDate;
};

// Check if event is ongoing
eventSchema.methods.isOngoing = function() {
  const now = new Date();
  return now >= this.startDate && now <= this.endDate;
};

// Check if event is past
eventSchema.methods.isPast = function() {
  return new Date() > this.endDate;
};

// Check if event has capacity
eventSchema.methods.hasCapacity = function() {
  if (!this.capacity) return true;
  return this.attendeeCount < this.capacity;
};

// Static method to find nearby events
eventSchema.statics.findNearby = function(lat, lng, radius = 10000, filters = {}) {
  const query = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    isActive: true,
    isCancelled: false,
    ...filters
  };
  
  return this.find(query);
};

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
