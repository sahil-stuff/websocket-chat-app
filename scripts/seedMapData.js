#!/usr/bin/env node
/**
 * Seed Script for MapService Collection
 * Generates realistic test markers for all 8 MapService types within a configurable radius.
 *
 * Usage:
 *   node scripts/seedMapData.js                    # Seed all types
 *   node scripts/seedMapData.js --type=food        # Seed only food type
 *   node scripts/seedMapData.js --cleanup          # Remove all seed data
 *   node scripts/seedMapData.js --center=28.4595,77.0266  # Custom center
 *
 * @module scripts/seedMapData
 */

require('dotenv').config();
const mongoose = require('mongoose');
const MapService = require('../src/models/MapService');

// ============================================================
// CLI Argument Parsing
// ============================================================

const args = process.argv.slice(2);

function getArg(name) {
  const arg = args.find(a => a.startsWith(`--${name}=`));
  return arg ? arg.split('=')[1] : null;
}

const FLAG_CLEANUP = args.includes('--cleanup');
const FLAG_TYPE = getArg('type');
const FLAG_CENTER = getArg('center');

// Default center: Delhi, India
const DEFAULT_CENTER = { lat: 28.4595, lng: 77.0266 };
const center = FLAG_CENTER
  ? { lat: parseFloat(FLAG_CENTER.split(',')[0]), lng: parseFloat(FLAG_CENTER.split(',')[1]) }
  : DEFAULT_CENTER;

const RADIUS_KM = 15;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat';

// ============================================================
// Geo Utilities
// ============================================================

/**
 * Generate a random GeoJSON Point within a given radius of a center point.
 * @param {number} lat - Center latitude
 * @param {number} lng - Center longitude
 * @param {number} radiusKm - Max radius in kilometers
 * @returns {{ type: string, coordinates: [number, number] }}
 */
function randomPoint(lat, lng, radiusKm) {
  const radiusDeg = radiusKm / 111.32;
  const u = Math.random();
  const v = Math.random();
  const w = radiusDeg * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const dx = w * Math.cos(t);
  const dy = w * Math.sin(t);
  const newLat = lat + dy;
  const newLng = lng + dx / Math.cos(lat * Math.PI / 180);
  return { type: 'Point', coordinates: [newLng, newLat] };
}

/**
 * Generate a random rating between min and max (1 decimal).
 */
function randomRating(min = 3.0, max = 5.0) {
  return Math.round((min + Math.random() * (max - min)) * 10) / 10;
}

/**
 * Pick a random element from an array.
 */
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ============================================================
// Seed Data Definitions (8 MapService types)
// ============================================================

const SEED_DATA = {
  food: {
    names: [
      'Delhi Darbar', 'Spice Route Cafe', 'Tandoori Nights', 'Chai Point Express',
      'Biryani Blues', 'Momos Corner', 'The Curry House', 'Naan & Kabab',
      'Street Bites Delhi', 'Saffron Kitchen', 'Dosa Factory', 'Paratha Junction',
      'Mughlai Masala', 'Green Leaf Vegan', 'Butter Chicken Co.',
      'Kebab King', 'South Indian Tiffin', 'Wok This Way', 'Lassi Corner', 'Chaat Republic'
    ],
    categories: ['Restaurant', 'Cafe', 'Street Food', 'Fine Dining', 'Fast Food'],
    tags: ['indian', 'chinese', 'italian', 'vegan', 'street-food', 'biryani', 'pizza', 'coffee', 'desserts', 'thali'],
    descriptions: [
      'Authentic North Indian cuisine with a modern twist',
      'Cozy cafe serving artisan coffee and fresh pastries',
      'Famous street food stall with legendary momos',
      'Fine dining experience with panoramic city views',
      'Quick bites and refreshing beverages on the go'
    ],
    icon: '🍕',
    color: '#f97316'
  },
  activities: {
    names: [
      'Morning Yoga in the Park', 'Delhi Cycling Club', 'Rock Climbing Hub',
      'Sunrise Running Group', 'Weekend Cricket League', 'Badminton Arena',
      'Swimming Club Delhi', 'Skateboard Park Sessions', 'Trail Hiking Group',
      'Dance Fitness Class', 'Martial Arts Dojo', 'Tennis Academy Open Court',
      'Football Pickup Games', 'Archery Range Experience', 'Kayaking Adventures',
      'Zumba Fitness Studio', 'Boxing Bootcamp', 'Volleyball Beach Club',
      'Parkour Training Ground', 'Table Tennis League'
    ],
    categories: ['Sports', 'Fitness', 'Outdoor', 'Adventure', 'Wellness'],
    tags: ['yoga', 'cycling', 'running', 'cricket', 'swimming', 'hiking', 'dance', 'martial-arts', 'tennis', 'football'],
    descriptions: [
      'Join our community for daily morning sessions',
      'Weekly group rides through scenic Delhi routes',
      'All skill levels welcome — equipment provided',
      'Competitive and casual games every weekend',
      'Professional coaching with flexible timings'
    ],
    icon: '🏃',
    color: '#22c55e'
  },
  marketplace: {
    names: [
      'Vintage Vinyl Records', 'Handmade Jewelry Store', 'Tech Gadgets Hub',
      'Organic Farm Produce', 'Second-Hand Books Bazaar', 'Artisan Pottery Shop',
      'Custom Sneakers Delhi', 'Plant Paradise Nursery', 'Retro Furniture Finds',
      'Handloom Textiles', 'Spice Market Direct', 'Camera Gear Exchange',
      'Bicycle Marketplace', 'Art Prints Gallery', 'Sustainable Fashion Pop-up',
      'Antique Collectibles', 'DIY Craft Supplies', 'Pet Accessories Store',
      'Musical Instruments Hub', 'Home Decor Bazaar'
    ],
    categories: ['Electronics', 'Fashion', 'Books', 'Food & Produce', 'Art & Crafts'],
    tags: ['vintage', 'handmade', 'organic', 'second-hand', 'artisan', 'tech', 'fashion', 'plants', 'furniture', 'art'],
    descriptions: [
      'Curated collection of rare and vintage items',
      'Locally sourced, handcrafted with love',
      'Best deals on pre-owned electronics',
      'Farm-fresh organic produce delivered daily',
      'Unique finds you won\'t see anywhere else'
    ],
    icon: '🛍️',
    color: '#eab308'
  },
  workspaces: {
    names: [
      'CoWork Delhi Hub', 'The Quiet Desk', 'Startup Garage',
      'Innovation Lab Coworking', 'Freelancer\'s Den', 'Digital Nomad Space',
      'Creative Studio Loft', 'Tech Park Flex Desk', 'The Meeting Room Co.',
      'Focus Zone Library', 'Entrepreneur\'s Corner', 'Shared Office Plus',
      'Hot Desk Central', 'The Productivity Pod', 'Community Workspace',
      'Maker Space Delhi', 'Writers\' Retreat', 'Code & Coffee Hub',
      'Rooftop Office Lounge', 'The Hive Cowork'
    ],
    categories: ['Coworking', 'Private Office', 'Meeting Room', 'Hot Desk', 'Studio'],
    tags: ['wifi', 'ac', 'parking', 'cafeteria', '24x7', 'printer', 'conference-room', 'quiet', 'pet-friendly', 'rooftop'],
    descriptions: [
      'High-speed WiFi, AC, and unlimited coffee',
      'Private cabins with soundproofing for focused work',
      'Flexible plans starting at ₹199/day',
      'Community events and networking opportunities weekly',
      'Premium amenities in a prime location'
    ],
    icon: '💼',
    color: '#6b7280'
  },
  health: {
    names: [
      'Apollo Pharmacy', 'MedPlus Health Store', 'City Care Clinic',
      'Wellness First Diagnostics', 'Yoga Therapy Center', 'Delhi Eye Hospital',
      'Smile Dental Clinic', 'PhysioFit Rehab', 'Mental Health Matters',
      'Ayurveda Wellness Spa', 'Blood Bank Central', 'Vaccination Hub',
      'Nutrition Counseling Center', 'Orthopedic Specialist', 'Skin & Hair Clinic',
      'Homeopathy Healing Center', 'Cardiac Care Unit', 'Pediatric Wellness',
      'Acupuncture & Wellness', 'Sports Medicine Clinic'
    ],
    categories: ['Pharmacy', 'Clinic', 'Hospital', 'Wellness', 'Diagnostics'],
    tags: ['pharmacy', 'clinic', 'hospital', 'ayurveda', 'dental', 'eye-care', 'physio', 'mental-health', 'diagnostics', 'vaccination'],
    descriptions: [
      'Open 24/7 with home delivery available',
      'Experienced doctors with minimal wait times',
      'State-of-the-art diagnostic equipment',
      'Holistic wellness programs for all ages',
      'Affordable healthcare with insurance support'
    ],
    icon: '💊',
    color: '#10b981'
  },
  culture: {
    names: [
      'National Gallery of Modern Art', 'Delhi Art Walk', 'Heritage Museum Tour',
      'Sufi Music Night', 'Street Art Festival', 'Pottery Workshop Studio',
      'Classical Dance Academy', 'Photography Exhibition', 'Open Mic Poetry',
      'Film Screening Club', 'Calligraphy Classes', 'Sculpture Garden',
      'Theater Workshop', 'Indie Music Venue', 'Cultural Heritage Walk',
      'Kathak Dance Studio', 'Mural Painting Collective', 'Storytelling Circle',
      'Puppet Show Theater', 'Folk Art Gallery'
    ],
    categories: ['Museum', 'Gallery', 'Workshop', 'Performance', 'Festival'],
    tags: ['art', 'music', 'dance', 'theater', 'photography', 'pottery', 'heritage', 'film', 'poetry', 'sculpture'],
    descriptions: [
      'Explore centuries of Indian art and heritage',
      'Interactive workshops for beginners and experts',
      'Live performances every Friday and Saturday',
      'Guided tours through historic neighborhoods',
      'Community-driven cultural experiences'
    ],
    icon: '🎨',
    color: '#d946ef'
  },
  transport: {
    names: [
      'Metro Station Rajiv Chowk', 'Uber Pickup Point CP', 'Ola Auto Stand',
      'Delhi Bus Terminal ISBT', 'Bike Rental Station', 'EV Charging Hub',
      'Airport Express Link', 'Shared Cab Point', 'Cycle Docking Station',
      'Railway Station New Delhi', 'Shuttle Service Hub', 'Parking Garage Central',
      'Rickshaw Stand Chandni Chowk', 'Water Taxi Yamuna', 'Helipad Service',
      'E-Scooter Dock', 'Metro Station Hauz Khas', 'Bus Rapid Transit Stop',
      'Car Pool Pickup Zone', 'Auto Rickshaw Hub Saket'
    ],
    categories: ['Metro', 'Bus', 'Taxi', 'Bike Rental', 'EV Charging'],
    tags: ['metro', 'bus', 'taxi', 'bike', 'ev-charging', 'airport', 'railway', 'shuttle', 'parking', 'rickshaw'],
    descriptions: [
      'Frequent service every 3-5 minutes during peak hours',
      'Affordable rides with AC comfort',
      'Eco-friendly electric vehicles available',
      'Convenient pickup and drop-off points',
      '24/7 availability with real-time tracking'
    ],
    icon: '🚗',
    color: '#64748b'
  },
  entertainment: {
    names: [
      'PVR Cinemas Select City', 'Comedy Club Delhi', 'Escape Room Adventures',
      'Bowling Alley Fun Zone', 'Laser Tag Arena', 'Karaoke Nights Lounge',
      'Gaming Cafe XP', 'Trampoline Park', 'Go-Kart Racing Track',
      'VR Experience Center', 'Water Park Splash', 'Amusement Park World',
      'Night Club Hauz Khas', 'Live Music Bar', 'Stand-Up Comedy Open Mic',
      'Board Game Cafe', 'Paintball Arena', 'Ice Skating Rink',
      'Mini Golf Paradise', 'Arcade Gaming Zone'
    ],
    categories: ['Cinema', 'Gaming', 'Nightlife', 'Adventure', 'Family Fun'],
    tags: ['movies', 'comedy', 'gaming', 'bowling', 'karaoke', 'vr', 'nightclub', 'live-music', 'escape-room', 'water-park'],
    descriptions: [
      'Latest blockbusters in IMAX and 4DX',
      'Hilarious stand-up shows every weekend',
      'Immersive escape rooms for groups of 2-8',
      'Family-friendly fun for all ages',
      'Premium nightlife experience with top DJs'
    ],
    icon: '🎭',
    color: '#a855f7'
  }
};

// ============================================================
// Pricing Helpers
// ============================================================

const PRICE_RANGES = ['Free', '$', '$$', '$$$'];

function generatePricing(serviceType) {
  const isFree = Math.random() < 0.2;
  if (isFree) {
    return { isFree: true, amount: 0, currency: 'INR', priceRange: 'Free' };
  }
  const ranges = {
    food: [100, 2000],
    activities: [0, 500],
    marketplace: [50, 5000],
    workspaces: [199, 2000],
    health: [100, 3000],
    culture: [0, 1000],
    transport: [10, 500],
    entertainment: [200, 3000]
  };
  const [min, max] = ranges[serviceType] || [50, 1000];
  const amount = Math.round(min + Math.random() * (max - min));
  const priceRange = amount < 200 ? '$' : amount < 1000 ? '$$' : '$$$';
  return { isFree: false, amount, currency: 'INR', priceRange };
}

// ============================================================
// Schedule Helpers
// ============================================================

function generateSchedule() {
  const now = new Date();
  const daysOfWeek = [];
  const numDays = 3 + Math.floor(Math.random() * 5); // 3-7 days
  const allDays = [0, 1, 2, 3, 4, 5, 6];
  for (let i = 0; i < numDays; i++) {
    const idx = Math.floor(Math.random() * allDays.length);
    daysOfWeek.push(allDays.splice(idx, 1)[0]);
  }

  const startHour = 6 + Math.floor(Math.random() * 6); // 6am-12pm
  const endHour = 18 + Math.floor(Math.random() * 6); // 6pm-12am

  const startTime = new Date(now);
  startTime.setHours(startHour, 0, 0, 0);
  const endTime = new Date(now);
  endTime.setHours(endHour, 0, 0, 0);

  const currentDay = now.getDay();
  const currentHour = now.getHours();
  const isOpenNow = daysOfWeek.includes(currentDay) && currentHour >= startHour && currentHour < endHour;

  return { startTime, endTime, daysOfWeek: daysOfWeek.sort(), isOpenNow };
}

// ============================================================
// Marker Generation
// ============================================================

/**
 * Generate seed markers for a given service type.
 * @param {string} serviceType
 * @returns {Array<Object>}
 */
function generateMarkers(serviceType) {
  const config = SEED_DATA[serviceType];
  if (!config) {
    console.warn(`⚠️  Unknown service type: ${serviceType}`);
    return [];
  }

  return config.names.map((name, idx) => {
    const seedId = `seed-${serviceType}-${String(idx + 1).padStart(3, '0')}`;
    const numTags = 2 + Math.floor(Math.random() * 3);
    const tags = [];
    for (let i = 0; i < numTags; i++) {
      const tag = pick(config.tags);
      if (!tags.includes(tag)) tags.push(tag);
    }

    return {
      _seedId: seedId,
      _seedData: true,
      serviceType,
      name,
      description: pick(config.descriptions),
      location: randomPoint(center.lat, center.lng, RADIUS_KM),
      category: pick(config.categories),
      subcategory: null,
      tags,
      icon: config.icon,
      color: config.color,
      rating: randomRating(3.0, 5.0),
      pricing: generatePricing(serviceType),
      media: {
        coverImage: null,
        photos: []
      },
      status: {
        isActive: true,
        isLive: Math.random() < 0.15,
        isFeatured: Math.random() < 0.1
      },
      capacity: {
        max: 10 + Math.floor(Math.random() * 90),
        current: Math.floor(Math.random() * 30)
      },
      contact: {
        phone: `+91 ${9000000000 + Math.floor(Math.random() * 999999999)}`,
        email: `${serviceType}${idx + 1}@example.com`,
        website: `https://${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.example.com`
      },
      schedule: generateSchedule()
    };
  });
}

// ============================================================
// Database Operations
// ============================================================

async function seedType(serviceType) {
  const markers = generateMarkers(serviceType);
  let created = 0;
  let updated = 0;

  for (const marker of markers) {
    const result = await MapService.updateOne(
      { _seedId: marker._seedId },
      { $set: marker },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      created++;
    } else if (result.modifiedCount > 0) {
      updated++;
    }
  }

  return { type: serviceType, total: markers.length, created, updated };
}

async function cleanup(serviceType) {
  const filter = { _seedData: true };
  if (serviceType) {
    filter.serviceType = serviceType;
  }
  const result = await MapService.deleteMany(filter);
  return result.deletedCount;
}

// ============================================================
// Main Execution
// ============================================================

const SERVICE_TYPES = Object.keys(SEED_DATA);

async function main() {
  console.log('🌱 MapService Seed Script');
  console.log('========================');
  console.log(`📍 Center: ${center.lat}, ${center.lng}`);
  console.log(`📏 Radius: ${RADIUS_KM}km`);
  console.log(`🗄️  MongoDB: ${MONGODB_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@')}\n`);

  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  try {
    if (FLAG_CLEANUP) {
      // Cleanup mode
      console.log('🧹 Cleanup mode — removing seed data...\n');
      const typesToClean = FLAG_TYPE ? [FLAG_TYPE] : SERVICE_TYPES;

      const results = [];
      for (const type of typesToClean) {
        const deleted = await cleanup(type);
        results.push({ type, deleted });
      }

      // Print summary table
      console.log('┌──────────────────┬──────────┐');
      console.log('│ Service Type     │ Deleted  │');
      console.log('├──────────────────┼──────────┤');
      let totalDeleted = 0;
      for (const r of results) {
        totalDeleted += r.deleted;
        console.log(`│ ${r.type.padEnd(16)} │ ${String(r.deleted).padStart(8)} │`);
      }
      console.log('├──────────────────┼──────────┤');
      console.log(`│ ${'TOTAL'.padEnd(16)} │ ${String(totalDeleted).padStart(8)} │`);
      console.log('└──────────────────┴──────────┘');
      console.log(`\n✅ Cleanup complete. Removed ${totalDeleted} seed documents.`);

    } else {
      // Seed mode
      const typesToSeed = FLAG_TYPE ? [FLAG_TYPE] : SERVICE_TYPES;

      if (FLAG_TYPE && !SERVICE_TYPES.includes(FLAG_TYPE)) {
        console.error(`❌ Unknown service type: "${FLAG_TYPE}"`);
        console.error(`   Valid types: ${SERVICE_TYPES.join(', ')}`);
        process.exit(1);
      }

      console.log(`🌱 Seeding ${typesToSeed.length} service type(s)...\n`);

      const results = [];
      for (const type of typesToSeed) {
        const result = await seedType(type);
        results.push(result);
        console.log(`  ✓ ${type}: ${result.created} created, ${result.updated} updated (${result.total} total)`);
      }

      // Print summary table
      console.log('\n┌──────────────────┬───────┬─────────┬─────────┐');
      console.log('│ Service Type     │ Total │ Created │ Updated │');
      console.log('├──────────────────┼───────┼─────────┼─────────┤');
      let totalAll = 0;
      let totalCreated = 0;
      let totalUpdated = 0;
      for (const r of results) {
        totalAll += r.total;
        totalCreated += r.created;
        totalUpdated += r.updated;
        console.log(`│ ${r.type.padEnd(16)} │ ${String(r.total).padStart(5)} │ ${String(r.created).padStart(7)} │ ${String(r.updated).padStart(7)} │`);
      }
      console.log('├──────────────────┼───────┼─────────┼─────────┤');
      console.log(`│ ${'TOTAL'.padEnd(16)} │ ${String(totalAll).padStart(5)} │ ${String(totalCreated).padStart(7)} │ ${String(totalUpdated).padStart(7)} │`);
      console.log('└──────────────────┴───────┴─────────┴─────────┘');
      console.log(`\n✅ Seeding complete. ${totalAll} markers across ${typesToSeed.length} type(s).`);
    }
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed.');
  }
}

main().catch(err => {
  console.error('❌ Fatal error:', err.message);
  process.exit(1);
});
