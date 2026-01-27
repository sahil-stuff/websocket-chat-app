const mongoose = require('mongoose');
const Chat = require('./src/models/Chat');
const User = require('./src/models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Find users
    const user1 = await User.findOne({ handle: 'hehe_beka' });
    const user2 = await User.findOne({ handle: 'yo_aevin' });
    
    if (!user1 || !user2) {
      console.log('Users not found');
      process.exit(1);
    }
    
    console.log('User 1:', user1.handle, user1._id);
    console.log('User 2:', user2.handle, user2._id);
    
    // Find chat between these users
    const chat = await Chat.findOne({
      participants: { $all: [user1._id, user2._id] },
      type: { $in: ['individual', 'group', undefined, null] }
    });
    
    if (!chat) {
      console.log('\nNo chat found, creating new individual chat...');
      
      const newChat = await Chat.create({
        type: 'individual',
        participants: [user1._id, user2._id],
        creator: user1._id,
        isGroup: false
      });
      
      console.log('✅ New chat created:', newChat._id);
      console.log('Type:', newChat.type);
      console.log('isGroup:', newChat.isGroup);
      process.exit(0);
    }
    
    console.log('\nFound chat:', chat._id);
    console.log('Type:', chat.type);
    console.log('isGroup:', chat.isGroup);
    console.log('Name:', chat.name);
    
    if (chat.type !== 'individual' || chat.isGroup) {
      console.log('\nFixing chat type...');
      chat.type = 'individual';
      chat.isGroup = false;
      chat.name = undefined;
      await chat.save();
      console.log('✅ Chat fixed!');
    } else {
      console.log('✅ Chat is already correct');
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
