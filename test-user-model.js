const mongoose = require('mongoose');
const User = require('./src/models/User');

mongoose.connect('mongodb://localhost:27017/websocket_chat')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Test findByHandle
    console.log('\n1. Testing findByHandle:');
    const user1 = await User.findByHandle('yo_aevin');
    console.log('  Result:', user1 ? `Found: ${user1.handle}` : 'NOT FOUND');
    
    // Test direct query
    console.log('\n2. Testing direct query:');
    const user2 = await User.findOne({ handle: 'yo_aevin' });
    console.log('  Result:', user2 ? `Found: ${user2.handle}` : 'NOT FOUND');
    
    // Test regex query
    console.log('\n3. Testing regex query:');
    const user3 = await User.findOne({ handle: /^yo_aevin$/i });
    console.log('  Result:', user3 ? `Found: ${user3.handle}` : 'NOT FOUND');
    
    // List all handles
    console.log('\n4. All handles in DB:');
    const users = await User.find({}, { handle: 1, _id: 0 }).limit(5);
    users.forEach(u => console.log('  -', u.handle));
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
