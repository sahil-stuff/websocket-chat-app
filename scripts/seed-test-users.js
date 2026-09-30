/**
 * Seed Test Users Script
 * 
 * Creates or updates primary test accounts:
 * - Beka James (hehe_beka / bekajames@gmail.com)
 * - Aevin Black (yo_aevin / conwick007@gmail.com)
 * - Aevin Black Alt (yo_aevin_alt / blackaevin@gmail.com)
 * 
 * Password for all seeded accounts: Apply@2021
 */

const path = require('path');
const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const User = require('../src/models/User');

const testUsers = [
  {
    handle: 'hehe_beka',
    email: 'bekajames@gmail.com',
    password: 'Apply@2021',
    name: 'Beka James',
    bio: 'Profile of Beka James'
  },
  {
    handle: 'yo_aevin',
    email: 'conwick007@gmail.com',
    password: 'Apply@2021',
    name: 'Aevin Black',
    bio: 'Profile of Aevin Black'
  },
  {
    handle: 'yo_aevin_alt',
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021',
    name: 'Aevin Black (Alt)',
    bio: 'Profile of Aevin Black (Alt)'
  }
];

async function seedUsers() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB.');

    for (const userData of testUsers) {
      const existingUser = await User.findOne({ 
        $or: [{ email: userData.email }, { handle: userData.handle }] 
      });

      if (existingUser) {
        existingUser.password = userData.password;
        existingUser.name = userData.name;
        existingUser.bio = userData.bio;
        await existingUser.save();
        console.log(`  ✅ User updated: handle='${existingUser.handle}', email='${existingUser.email}'`);
      } else {
        const newUser = await User.create(userData);
        console.log(`  ✅ Created user: handle='${newUser.handle}', email='${newUser.email}'`);
      }
    }

    console.log('\n--- VERIFYING CREDENTIALS ---');
    for (const userData of testUsers) {
      const u = await User.findOne({ email: userData.email }).select('+password');
      if (u) {
        const match = await u.comparePassword(userData.password);
        console.log(`Email '${userData.email}' handle '${u.handle}': ${match ? '✅ MATCH' : '❌ FAILED'}`);
      }
    }

    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  } catch (err) {
    console.error('Error seeding users:', err);
    process.exit(1);
  }
}

seedUsers();
