const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const chatsCollection = db.collection('chats');
    
    const chatId = '697259cbf154f0a236e81ff8';
    
    // Update the chat to individual type
    const result = await chatsCollection.updateOne(
      { _id: new mongoose.Types.ObjectId(chatId) },
      { 
        $set: { 
          type: 'individual',
          isGroup: false
        },
        $unset: {
          name: ""  // Remove name field for individual chats
        }
      }
    );
    
    console.log('Update result:', result);
    
    if (result.matchedCount === 0) {
      console.log('Chat not found with ID:', chatId);
    } else {
      console.log('✅ Chat updated successfully!');
      
      // Verify the update
      const updatedChat = await chatsCollection.findOne({ _id: new mongoose.Types.ObjectId(chatId) });
      console.log('\nUpdated chat:');
      console.log('Type:', updatedChat.type);
      console.log('isGroup:', updatedChat.isGroup);
      console.log('Name:', updatedChat.name);
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
