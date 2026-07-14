const mongoose = require('mongoose');
const friendController = require('./src/controllers/friendController');

async function test() {
    await mongoose.connect('mongodb+srv://websocketchathelp_db_user:5E0WUGjy2s7xb64l@cluster0.u8ops6h.mongodb.net/websocket_chat?retryWrites=true&w=majority&appName=Cluster0');
    console.log('Connected to MongoDB');
    
    // We need 2 users
    const User = require('./src/models/User');
    const sender = await User.findOne();
    const receiver = await User.findOne({ _id: { $ne: sender._id } });
    
    console.log(`Testing with sender ${sender.handle} and receiver ${receiver.handle}`);
    
    const req = {
        user: { handle: sender.handle },
        body: { to: receiver.handle }
    };
    
    const res = {
        status: function(code) {
            console.log('RES.STATUS', code);
            return this;
        },
        json: function(data) {
            console.log('RES.JSON', data);
            return this;
        }
    };
    
    await friendController.sendFriendRequest(req, res);
    console.log('Done');
    process.exit(0);
}
test().catch(console.error);
