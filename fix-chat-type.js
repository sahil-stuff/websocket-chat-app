const mongoose = require('mongoose');
const Chat = require('./src/models/Chat');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const chatId = '697259cbf154f0a236e81ff8';
    
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
      console.log('Chat not found');
      process.exit(1);
    }
    
    console.log('\nBefore update:');
    console.log('Type:', chat.type);
    console.log('isGroup:', chat.isGroup);
    console.log('Name:', chat.name);
    console.log('Participants:', chat.participants.length);
    
    // Update to individual chat
    chat.type = 'individual';
    chat.isGroup = false;
    chat.name = undefined; // Remove name for individual chats
    
    await chat.save();
    
    console.log('\nAfter update:');
    console.log('Type:', chat.type);
    console.log('isGroup:', chat.isGroup);
    console.log('Name:', chat.name);
    
    console.log('\n✅ Chat updated successfully!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
