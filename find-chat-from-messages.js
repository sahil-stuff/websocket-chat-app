const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const messagesCollection = db.collection('messages');
    const chatsCollection = db.collection('chats');
    
    // Find recent messages
    const messages = await messagesCollection.find().sort({ createdAt: -1 }).limit(5).toArray();
    
    console.log('\nRecent messages:');
    messages.forEach(msg => {
      console.log('Chat ID:', msg.chat, 'Content:', msg.content);
    });
    
    if (messages.length > 0) {
      const chatId = messages[0].chat;
      console.log('\nChecking chat:', chatId);
      
      const chat = await chatsCollection.findOne({ _id: chatId });
      console.log('\nChat Document:');
      console.log(JSON.stringify(chat, null, 2));
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
