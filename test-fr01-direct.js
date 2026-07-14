const mongoose = require('mongoose');
const friendService = require('./src/services/friendService');

async function test() {
    await mongoose.connect('mongodb+srv://websocketchathelp_db_user:5E0WUGjy2s7xb64l@cluster0.u8ops6h.mongodb.net/websocket_chat?retryWrites=true&w=majority&appName=Cluster0');
    console.log('Connected to MongoDB');
    
    // We need 2 users
    const User = require('./src/models/User');
    const sender = await User.findOne();
    const receiver = await User.findOne({ _id: { $ne: sender._id } });
    
    console.log(`Testing with sender ${sender.handle} and receiver ${receiver.handle}`);
    
    try {
        await friendService.sendFriendRequest(sender.handle, receiver.handle);
        console.log('Success!');
    } catch (err) {
        console.log('CAUGHT ERROR:', err);
        console.log('MESSAGE:', err.message);
    }
    process.exit(0);
}
test().catch(console.error);
