const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const chatsCollection = db.collection('chats');
    
    const chat = await chatsCollection.findOne({ _id: new mongoose.Types.ObjectId('697259cbf154f0a236e81ff8') });
    
    console.log('\nRaw Chat Document:');
    console.log(JSON.stringify(chat, null, 2));
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
