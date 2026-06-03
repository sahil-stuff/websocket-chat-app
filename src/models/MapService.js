/**
 * MapService Model
 * Unified MongoDB schema for map-specific service data.
 * Handles all service types that don't have dedicated domain models:
 * activities, workspaces, health, culture, transport, food, entertainment, marketplace
 *
 * @module models/MapService
 */

const mongoose = require('mongoose');

const mapServiceSchema = new mongoose.Schema({
  serviceType: {
    type: String,
    required: true,
    index: true,
    enum: ['activities', 'workspaces', 'health', 'culture', 'transport', 'food', 'entertainment', 'marketplace']
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    }
  },
  category: {
    type: String,
    trim: true
  },
  subcategory: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  icon: {
    type: String
  },
  color: {
    type: String
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  pricing: {
    isFree: { type: Boolean, default: true },
    amount: { type: Number },
    currency: { type: String, default: 'INR' },
    priceRange: { type: String, enum: ['Free', '$', '$$', '$$$', '$$$$'] }
  },
  media: {
    coverImage: { type: String },
    photos: [{ type: String }]
  },
  status: {
    isActive: { type: Boolean, default: true },
    isLive: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false }
  },
  capacity: {
    max: { type: Number },
    current: { type: Number, default: 0 }
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  contact: {
    phone: { type: String },
    email: { type: String },
    website: { type: String }
  },
  schedule: {
    startTime: { type: Date },
    endTime: { type: Date },
    daysOfWeek: [{ type: Number, min: 0, max: 6 }],
    isOpenNow: { type: Boolean }
  },
  promotions: [{
    title: { type: String },
    discount: { type: String },
    validUntil: { type: Date }
  }],
  // Seed data flag for easy cleanup
  _seedData: {
    type: Boolean,
    default: false
  },
  // Seed ID for idempotent upserts
  _seedId: {
    type: String,
    sparse: true
  }
}, {
  timestamps: true
});

// Compound index for geo-queries per service type
mapServiceSchema.index({ serviceType: 1, location: '2dsphere' });

// Index for active status filtering
mapServiceSchema.index({ serviceType: 1, 'status.isActive': 1 });

// Index for seed data cleanup
mapServiceSchema.index({ _seedData: 1 });

// Index for idempotent seed upserts
mapServiceSchema.index({ _seedId: 1 }, { sparse: true, unique: true });

module.exports = mongoose.model('MapService', mapServiceSchema);
