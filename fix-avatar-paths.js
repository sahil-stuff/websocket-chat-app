/**
 * Fix Avatar Paths Script
 * Updates avatar paths in the database to match actual file extensions
 */

const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./src/models/User');

async function fixAvatarPaths() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
    console.log('Connected to MongoDB');

    // Find user with incorrect avatar path
    const user = await User.findOne({ handle: 'hehe_beka' });
    
    if (user) {
      console.log('Found user:', user.handle);
      console.log('Current avatar:', user.avatar);
      
      // Set avatar path
      user.avatar = 'public/avatars/women/woman11.jpg';
      await user.save();
      console.log('Updated avatar to:', user.avatar);
    } else {
      console.log('User not found');
    }

    // Close connection
    await mongoose.connection.close();
    console.log('Done!');
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixAvatarPaths();
