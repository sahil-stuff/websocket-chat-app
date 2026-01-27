const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const Chat = mongoose.model('Chat', new mongoose.Schema({}, { strict: false, strictPopulate: false }));
    
    const chats = await Chat.find()
      .populate('participants', 'handle name')
      .limit(10);
    
    console.log('\nFound', chats.length, 'chats:');
    chats.forEach(chat => {
      console.log('\n---');
      console.log('ID:', chat._id);
      console.log('Type:', chat.type);
      console.log('Name:', chat.name || 'N/A');
      console.log('isGroup:', chat.isGroup);
      console.log('Participants:', chat.participants?.map(p => p.handle).join(', ') || 'N/A');
    });
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
