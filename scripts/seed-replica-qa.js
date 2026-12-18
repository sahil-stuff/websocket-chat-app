#!/usr/bin/env node
/**
 * QA Seed Script for Local Docker MongoDB Replica Set
 * 
 * Idempotently seeds test data for 2-phone QA testing:
 * - Two test user accounts (qa_phone1@local.test, qa_phone2@local.test)
 * - Legacy Location records near New Delhi for P1.09 migration testing
 * - Sample Business and Event records near New Delhi
 * 
 * SAFETY: Refuses to run against production URIs (mongodb+srv, render, production)
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// ============================================================================
// SAFETY GUARDS
// ============================================================================

const REPLICA_URI = process.env.REPLICA_MONGODB_URI || 'mongodb://localhost:27018/websocket_chat?replicaSet=rs0&directConnection=true';

function validateUri(uri) {
  const lower = String(uri).toLowerCase();
  const forbidden = ['mongodb+srv', 'render', 'production'];
  for (const term of forbidden) {
    if (lower.includes(term)) {
      throw new Error(`[SAFETY] Refusing to run: URI contains forbidden term "${term}". This script is for local dev only.`);
    }
  }
  if (!lower.includes('localhost') && !lower.includes('127.0.0.1') && !lower.includes('replicaset')) {
    console.warn('[WARN] URI does not appear to be a local replica set. Proceeding anyway...');
  }
}

validateUri(REPLICA_URI);

// ============================================================================
// MODEL DEFINITIONS (inline to avoid external dependencies)
// ============================================================================

const userSchema = new mongoose.Schema({
  handle: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  name: { type: String, required: true, trim: true },
  bio: { type: String, default: '' },
  avatar: { type: String, default: null },
  location: {
    city: { type: String, default: '' },
    country: { type: String, default: '' },
    coordinates: {
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 }
    }
  },
  isVerified: { type: Boolean, default: false },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
  accountStatus: { type: String, enum: ['active', 'suspended', 'deleted'], default: 'active' },
  _seedId: { type: String, index: true }
}, { timestamps: true });

const locationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  coordinates: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  accuracy: { type: Number, min: 0, default: 20 },
  type: { type: String, enum: ['static', 'live', 'history'], default: 'static', index: true },
  isActive: { type: Boolean, default: true },
  isDeleted: { type: Boolean, default: false },
  visibility: { type: String, enum: ['everyone', 'friends', 'specific', 'nobody', 'public', 'private'], default: 'friends' },
  ghostMode: { type: Boolean, default: false },
  trackHistory: { type: Boolean, default: false },
  lastUpdate: { type: Date, default: Date.now },
  _seedId: { type: String, index: true }
}, { timestamps: true });

locationSchema.index({ coordinates: '2dsphere' });
locationSchema.index({ user: 1, type: 1, isActive: 1, isDeleted: 1 }, { 
  unique: true, 
  partialFilterExpression: { type: 'static', isActive: true, isDeleted: false },
  name: 'unique_user_static_location'
});

const businessSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, maxlength: 1000 },
  category: { type: String, required: true, enum: ['restaurant', 'cafe', 'bar', 'shop', 'gym', 'spa', 'hotel', 'entertainment', 'service', 'healthcare', 'education', 'other'], index: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  address: { street: String, city: String, state: String, country: String, postalCode: String, formatted: String },
  isActive: { type: Boolean, default: true, index: true },
  mapVisibility: { type: Boolean, default: true, index: true },
  _seedId: { type: String, index: true }
}, { timestamps: true });

businessSchema.index({ location: '2dsphere' });

const eventSchema = new mongoose.Schema({
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, maxlength: 100 },
  description: { type: String, maxlength: 2000 },
  category: { type: String, required: true, enum: ['social', 'sports', 'music', 'art', 'food', 'tech', 'business', 'education', 'health', 'other'], index: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  address: { street: String, city: String, state: String, country: String, formatted: String },
  startDate: { type: Date, required: true, index: true },
  endDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true, index: true },
  isCancelled: { type: Boolean, default: false },
  _seedId: { type: String, index: true }
}, { timestamps: true });

eventSchema.index({ location: '2dsphere' });

const datingProfileSchema = new mongoose.Schema({
  mainProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  displayName: { type: String, required: true, trim: true },
  bio: { type: String, default: '' },
  age: { type: Number, required: true, min: 18, max: 99 },
  gender: { type: String, required: true, enum: ['male', 'female', 'non-binary', 'other', 'prefer_not_to_say'] },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    country: { type: String, default: '' }
  },
  interests: [{ type: String }],
  isActive: { type: Boolean, default: true },
  _seedId: { type: String, index: true }
}, { timestamps: true });

const datingLocationSchema = new mongoose.Schema({
  datingProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'DatingProfile', required: true, unique: true, index: true },
  coordinates: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  accuracy: { type: Number, default: 20 },
  isApproximate: { type: Boolean, default: false },
  blurRadius: { type: Number, default: 1000 },
  lastSeenAt: { type: Date, default: Date.now },
  _seedId: { type: String, index: true }
}, { timestamps: true });

datingLocationSchema.index({ coordinates: '2dsphere' });

// ============================================================================
// CONSTANTS
// ============================================================================

const SALT_ROUNDS = 10;
const NEW_DELHI = { lat: 28.6139, lng: 77.2090 };

// Deterministic seed IDs for idempotent upserts
const SEED_IDS = {
  user1: 'qa_seed_user_phone1',
  user2: 'qa_seed_user_phone2',
  loc1: 'qa_seed_loc_user1_static',
  loc2: 'qa_seed_loc_user2_static',
  biz1: 'qa_seed_biz_cafe_near_user1',
  biz2: 'qa_seed_biz_gym_near_user2',
  evt1: 'qa_seed_evt_music_near_user1',
  evt2: 'qa_seed_evt_tech_near_user2',
  loc1History: 'qa_seed_loc_user1_history_1',
  datingProfile2: 'qa_seed_dating_profile_phone2',
  datingLocation2: 'qa_seed_dating_location_phone2'
};

// Test user data
const TEST_USERS = [
  {
    _seedId: SEED_IDS.user1,
    handle: 'qa_phone1',
    email: 'qa_phone1@local.test',
    password: 'TestPass123!',
    name: 'QA Phone 1',
    bio: 'Test user for 2-phone QA',
    location: { city: 'New Delhi', country: 'India', coordinates: { latitude: NEW_DELHI.lat, longitude: NEW_DELHI.lng } },
    isVerified: true,
    accountStatus: 'active'
  },
  {
    _seedId: SEED_IDS.user2,
    handle: 'qa_phone2',
    email: 'qa_phone2@local.test',
    password: 'TestPass123!',
    name: 'QA Phone 2',
    bio: 'Test user for 2-phone QA',
    location: { city: 'New Delhi', country: 'India', coordinates: { latitude: NEW_DELHI.lat + 0.01, longitude: NEW_DELHI.lng + 0.01 } },
    isVerified: true,
    accountStatus: 'active'
  }
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

function createLocationDoc(userId, seedId, latOffset = 0, lngOffset = 0) {
  return {
    _seedId: seedId,
    user: userId,
    coordinates: {
      type: 'Point',
      coordinates: [NEW_DELHI.lng + lngOffset, NEW_DELHI.lat + latOffset]
    },
    latitude: NEW_DELHI.lat + latOffset,
    longitude: NEW_DELHI.lng + lngOffset,
    accuracy: 15,
    type: 'static',
    isActive: true,
    isDeleted: false,
    visibility: 'friends',
    ghostMode: false,
    lastUpdate: new Date()
  };
}

function createBusinessDoc(ownerId, seedId, name, category, latOffset, lngOffset) {
  return {
    _seedId: seedId,
    owner: ownerId,
    name,
    description: `Seeded ${category} for QA testing`,
    category,
    location: {
      type: 'Point',
      coordinates: [NEW_DELHI.lng + lngOffset, NEW_DELHI.lat + latOffset]
    },
    address: {
      street: 'Test Street',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      postalCode: '110001',
      formatted: 'Test Street, New Delhi, Delhi 110001, India'
    },
    isActive: true,
    mapVisibility: true
  };
}

function createEventDoc(organizerId, seedId, title, category, latOffset, lngOffset, daysFromNow = 7) {
  const startDate = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  const endDate = new Date(startDate.getTime() + 3 * 60 * 60 * 1000);
  return {
    _seedId: seedId,
    organizer: organizerId,
    title,
    description: `Seeded ${category} event for QA testing`,
    category,
    location: {
      type: 'Point',
      coordinates: [NEW_DELHI.lng + lngOffset, NEW_DELHI.lat + latOffset]
    },
    address: {
      street: 'Test Venue',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      formatted: 'Test Venue, New Delhi, Delhi, India'
    },
    startDate,
    endDate,
    isActive: true,
    isCancelled: false
  };
}

// ============================================================================
// MAIN SEED FUNCTION
// ============================================================================

async function seed() {
  console.log('[SEED] Starting QA seed for local replica set...');
  console.log(`[SEED] URI: ${REPLICA_URI.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);

  await mongoose.connect(REPLICA_URI, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000
  });

  console.log('[SEED] Connected to MongoDB');

  // Register models (using existing names if already registered)
  const User = mongoose.models.User || mongoose.model('User', userSchema);
  const Location = mongoose.models.Location || mongoose.model('Location', locationSchema);
  const Business = mongoose.models.Business || mongoose.model('Business', businessSchema);
  const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
  const DatingProfile = mongoose.models.DatingProfile || mongoose.model('DatingProfile', datingProfileSchema);
  const DatingLocation = mongoose.models.DatingLocation || mongoose.model('DatingLocation', datingLocationSchema);

  // Do not call syncIndexes() on inline schemas to avoid dropping real model indexes

  // -------------------------------------------------------------------------
  // 1. UPSERT TEST USERS
  // -------------------------------------------------------------------------
  console.log('[SEED] Upserting test users...');
  const userDocs = [];
  for (const u of TEST_USERS) {
    const passwordHash = await hashPassword(u.password);
    const doc = await User.findOneAndUpdate(
      { _seedId: u._seedId },
      { ...u, password: passwordHash },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    userDocs.push(doc);
    console.log(`[SEED]   User: ${doc.email} (${doc._id})`);
  }

  const [user1, user2] = userDocs;

  // -------------------------------------------------------------------------
  // 2. UPSERT LEGACY LOCATION RECORDS (for P1.09 migration)
  // -------------------------------------------------------------------------
  console.log('[SEED] Upserting legacy Location records (type=static, isActive=true, isDeleted=false)...');
  const locData = [
    createLocationDoc(user1._id, SEED_IDS.loc1, 0, 0),
    createLocationDoc(user2._id, SEED_IDS.loc2, 0.005, -0.005)
  ];

  for (const ld of locData) {
    const doc = await Location.findOneAndUpdate(
      { _seedId: ld._seedId },
      ld,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`[SEED]   Location: ${doc._seedId} for user ${doc.user} at [${doc.latitude}, ${doc.longitude}]`);
  }

  // -------------------------------------------------------------------------
  // 3. UPSERT BUSINESS RECORDS
  // -------------------------------------------------------------------------
  console.log('[SEED] Upserting Business records...');
  const bizData = [
    createBusinessDoc(user1._id, SEED_IDS.biz1, 'QA Test Cafe', 'cafe', 0.002, 0.001),
    createBusinessDoc(user2._id, SEED_IDS.biz2, 'QA Test Gym', 'gym', -0.002, -0.001)
  ];

  for (const bd of bizData) {
    const doc = await Business.findOneAndUpdate(
      { _seedId: bd._seedId },
      bd,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`[SEED]   Business: ${doc.name} (${doc._seedId}) at [${doc.location.coordinates[1]}, ${doc.location.coordinates[0]}]`);
  }

  // -------------------------------------------------------------------------
  // 4. UPSERT EVENT RECORDS
  // -------------------------------------------------------------------------
  console.log('[SEED] Upserting Event records...');
  const evtData = [
    createEventDoc(user1._id, SEED_IDS.evt1, 'QA Music Night', 'music', 0.003, 0.002, 3),
    createEventDoc(user2._id, SEED_IDS.evt2, 'QA Tech Meetup', 'tech', -0.003, -0.002, 5)
  ];

  for (const ed of evtData) {
    const doc = await Event.findOneAndUpdate(
      { _seedId: ed._seedId },
      ed,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`[SEED]   Event: ${doc.title} (${doc._seedId}) at [${doc.location.coordinates[1]}, ${doc.location.coordinates[0]}] starts ${doc.startDate.toISOString()}`);
  }

  // -------------------------------------------------------------------------
  // 5. UPSERT QA LOCATION HISTORY FOR PHONE 1
  // -------------------------------------------------------------------------
  console.log('[SEED] Upserting Location History for qa_phone1...');
  const historyDoc = await Location.findOneAndUpdate(
    { _seedId: SEED_IDS.loc1History },
    {
      _seedId: SEED_IDS.loc1History,
      user: user1._id,
      coordinates: {
        type: 'Point',
        coordinates: [NEW_DELHI.lng + 0.001, NEW_DELHI.lat + 0.001]
      },
      latitude: NEW_DELHI.lat + 0.001,
      longitude: NEW_DELHI.lng + 0.001,
      accuracy: 12,
      type: 'history',
      trackHistory: true,
      isActive: true,
      isDeleted: false,
      lastUpdate: new Date()
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`[SEED]   History: ${historyDoc._seedId} for user ${historyDoc.user}`);

  // -------------------------------------------------------------------------
  // 6. UPSERT DATING PROFILE & LOCATION FOR PHONE 2
  // -------------------------------------------------------------------------
  console.log('[SEED] Upserting DatingProfile & DatingLocation for qa_phone2...');
  const dp2 = await DatingProfile.findOneAndUpdate(
    { mainProfile: user2._id },
    {
      _seedId: SEED_IDS.datingProfile2,
      mainProfile: user2._id,
      displayName: 'QA Phone 2',
      bio: 'Seeded dating profile for Phase 1 QA verification',
      age: 26,
      gender: 'female',
      location: {
        type: 'Point',
        coordinates: [NEW_DELHI.lng + 0.004, NEW_DELHI.lat + 0.004],
        address: 'Connaught Place, New Delhi',
        city: 'New Delhi',
        country: 'India'
      },
      interests: ['music', 'technology', 'travel'],
      isActive: true
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const dl2 = await DatingLocation.findOneAndUpdate(
    { datingProfile: dp2._id },
    {
      _seedId: SEED_IDS.datingLocation2,
      datingProfile: dp2._id,
      coordinates: {
        type: 'Point',
        coordinates: [NEW_DELHI.lng + 0.004, NEW_DELHI.lat + 0.004]
      },
      latitude: NEW_DELHI.lat + 0.004,
      longitude: NEW_DELHI.lng + 0.004,
      accuracy: 15,
      isApproximate: false,
      blurRadius: 500,
      lastSeenAt: new Date()
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`[SEED]   DatingProfile: ${dp2.displayName} (${dp2._id}) | DatingLocation: ${dl2._id}`);

  // -------------------------------------------------------------------------
  // VERIFICATION
  // -------------------------------------------------------------------------
  console.log('\n[SEED] Verification counts:');
  const counts = await Promise.all([
    User.countDocuments({ _seedId: { $in: [SEED_IDS.user1, SEED_IDS.user2] } }),
    Location.countDocuments({ _seedId: { $in: [SEED_IDS.loc1, SEED_IDS.loc2] } }),
    Business.countDocuments({ _seedId: { $in: [SEED_IDS.biz1, SEED_IDS.biz2] } }),
    Event.countDocuments({ _seedId: { $in: [SEED_IDS.evt1, SEED_IDS.evt2] } })
  ]);
  console.log(`[SEED]   Users: ${counts[0]}/2`);
  console.log(`[SEED]   Locations: ${counts[1]}/2`);
  console.log(`[SEED]   Businesses: ${counts[2]}/2`);
  console.log(`[SEED]   Events: ${counts[3]}/2`);

  await mongoose.disconnect();
  console.log('[SEED] Done. Disconnected.');
}

// ============================================================================
// ENTRY POINT
// ============================================================================

seed()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('[SEED] ERROR:', err.message);
    process.exit(1);
  });