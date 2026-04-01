const mongoose = require('mongoose');

const location3DSchema = new mongoose.Schema({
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
      required: true,
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords) {
          return coords.length === 2 && 
                 coords[0] >= -180 && coords[0] <= 180 &&
                 coords[1] >= -90 && coords[1] <= 90;
        },
        message: 'Invalid coordinates [longitude, latitude]'
      }
    }
  },
  category: {
    type: String,
    enum: ['restaurant', 'hotel', 'attraction', 'shop', 'service', 'other'],
    default: 'other'
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Geospatial index for location queries
location3DSchema.index({ location: '2dsphere' });
location3DSchema.index({ category: 1, isActive: 1 });
location3DSchema.index({ createdAt: -1 });

// Virtual for getting coordinates as [lng, lat]
location3DSchema.virtual('coordinates').get(function() {
  return this.location.coordinates;
});

// Method to calculate distance to another point
location3DSchema.methods.distanceTo = function(point) {
  const R = 6371; // Earth radius in km
  const lat1 = this.location.coordinates[1] * Math.PI / 180;
  const lat2 = point[1] * Math.PI / 180;
  const deltaLat = (point[1] - this.location.coordinates[1]) * Math.PI / 180;
  const deltaLng = (point[0] - this.location.coordinates[0]) * Math.PI / 180;

  const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
};

module.exports = mongoose.model('Location3D', location3DSchema);
