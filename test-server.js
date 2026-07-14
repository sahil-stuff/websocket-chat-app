const app = require('./src/app');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const axios = require('axios');

async function test() {
    await mongoose.connect('mongodb+srv://websocketchathelp_db_user:5E0WUGjy2s7xb64l@cluster0.u8ops6h.mongodb.net/websocket_chat?retryWrites=true&w=majority&appName=Cluster0');
    const server = app.listen(5001, async () => {
        console.log('Test server running on 5001');
        
        const User = require('./src/models/User');
        const sender = await User.findOne({ handle: 'hehe_beka' });
        const receiver = await User.findOne({ handle: 'testuser123' });
        
        const token = jwt.sign({ id: sender._id.toString() }, 'dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1', { expiresIn: '1h' });
        
        try {
            const res = await axios.post('http://localhost:5001/api/friends/request', {
                to: receiver.handle
            }, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            console.log('SUCCESS:', res.data);
        } catch (error) {
            console.log('ERROR STATUS:', error.response.status);
            console.log('ERROR DATA:', error.response.data);
            console.log('ACTUAL STACK TRACE FROM SERVER:');
            // the server will print it to console because I modified friendController to include stack!
        }
        server.close();
        process.exit(0);
    });
}
test();
