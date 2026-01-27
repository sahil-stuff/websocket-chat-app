const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    
    // List all collections
    const collections = await db.listCollections().toArray();
    console.log('\nCollections:', collections.map(c => c.name).join(', '));
    
    // Check messages
    const messagesCount = await db.collection('messages').countDocuments();
    console.log('\nMessages count:', messagesCount);
    
    if (messagesCount > 0) {
      const message = await db.collection('messages').findOne({}, { sort: { createdAt: -1 } });
      console.log('\nSample message keys:', Object.keys(message));
      console.log('Sample message:', message);
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
