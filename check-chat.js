const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const Chat = mongoose.model('Chat', new mongoose.Schema({}, { strict: false }));
    
    const chat = await Chat.findById('697259cbf154f0a236e81ff8')
      .populate('participants', 'handle name avatar');
    
    console.log('\nChat Details:');
    console.log('ID:', chat._id);
    console.log('Type:', chat.type);
    console.log('Name:', chat.name);
    console.log('isGroup:', chat.isGroup);
    console.log('Participants:', chat.participants.map(p => ({ id: p._id, handle: p.handle, name: p.name })));
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
