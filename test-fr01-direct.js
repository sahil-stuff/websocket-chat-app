const mongoose = require('mongoose');
const friendService = require('./src/services/friendService');

async function test() {
    await mongoose.connect(process.env.MONGODB_URI);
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
