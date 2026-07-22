/**
 * EventRSVP Model
 * 
 * Stores event RSVPs and attendance
 * 
 * @module models/EventRSVP
 * @requires mongoose
 */

const mongoose = require('mongoose');

const eventRSVPSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  status: {
    type: String,
    enum: ['attending', 'interested', 'not_going'],
    required: true,
    index: true
  },
  
  checkedIn: {
    type: Boolean,
    default: false
  },
  
  checkInTime: Date,
  
  // Ticket info (if paid event)
  ticketId: String,
  ticketPurchasedAt: Date,

  isAnonymous: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
eventRSVPSchema.index({ event: 1, user: 1 }, { unique: true });
eventRSVPSchema.index({ user: 1, status: 1, createdAt: -1 });

// Update event counts when RSVP changes
eventRSVPSchema.post('save', async function() {
  const Event = mongoose.model('Event');
  const event = await Event.findById(this.event);
  
  if (event) {
    const attendingCount = await this.constructor.countDocuments({
      event: this.event,
      status: 'attending'
    });
    
    const interestedCount = await this.constructor.countDocuments({
      event: this.event,
      status: 'interested'
    });
    
    event.attendeeCount = attendingCount;
    event.interestedCount = interestedCount;
    await event.save();
  }
});

// Static method to get user's RSVPs
eventRSVPSchema.statics.getUserRSVPs = function(userId, status = null) {
  const query = { user: userId };
  if (status) query.status = status;
  return this.find(query).populate('event').sort({ createdAt: -1 });
};

// Static method to get event attendees
eventRSVPSchema.statics.getEventAttendees = function(eventId, status = null) {
  const query = { event: eventId };
  if (status) query.status = status;
  return this.find(query).populate('user', 'name handle avatar').sort({ createdAt: -1 });
};

const EventRSVP = mongoose.model('EventRSVP', eventRSVPSchema);

module.exports = EventRSVP;
