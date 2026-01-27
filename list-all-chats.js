const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const chatsCollection = db.collection('chats');
    
    const chats = await chatsCollection.find({}).toArray();
    
    console.log('\nTotal chats:', chats.length);
    
    chats.forEach((chat, index) => {
      console.log(`\n--- Chat ${index + 1} ---`);
      console.log('ID:', chat._id);
      console.log('Type:', chat.type);
      console.log('isGroup:', chat.isGroup);
      console.log('Name:', chat.name || 'N/A');
      console.log('Participants:', chat.participants?.length || 0);
    });
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
