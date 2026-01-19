const mongoose = require('mongoose');
require('dotenv').config();

async function createTestUser() {
  await mongoose.connect(process.env.MONGODB_URI);
  const User = require('./src/models/User');
  
  // Check if user exists
  const existing = await User.findOne({ email: 'shahid.kahn006@gmail.com' });
  if (existing) {
    console.log('✅ User already exists!');
    process.exit(0);
  }
  
  // Create user
  const user = await User.create({
    handle: 'hehe_beka',
    name: 'James Beka',
    email: 'shahid.kahn006@gmail.com',
    password: 'Apply@2021',
    dateOfBirth: new Date('1995-01-01'),
    avatar: 'avatars/man1.png',
    gender: 'male'
  });
  
  console.log('✅ Test user created successfully!');
  console.log('   Email:', user.email);
  console.log('   Handle:', user.handle);
  console.log('   Name:', user.name);
  
  process.exit(0);
}

createTestUser().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
